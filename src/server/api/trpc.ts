/**
 * YOU PROBABLY DON'T NEED TO EDIT THIS FILE, UNLESS:
 * 1. You want to modify request context (see Part 1).
 * 2. You want to create a new middleware or type of procedure (see Part 3).
 *
 * TL;DR - This is where all the tRPC server stuff is created and plugged in. The pieces you will
 * need to use are documented accordingly near the end.
 */

import { initTRPC, TRPCError } from '@trpc/server';
import superjson from 'superjson';
import { type core, ZodError, z } from 'zod';

import { renewSession } from '@/server/better-auth/server';
import { db } from '@/server/db';
import { adminAuditLog } from '@/server/db/schema';
import { isAdminEmail } from '@/server/services/admin-check';
import { getClientIp } from '@/server/services/get-client-ip';

/**
 * 1. CONTEXT
 *
 * This section defines the "contexts" that are available in the backend API.
 *
 * These allow you to access things when processing a request, like the database, the session, etc.
 *
 * This helper generates the "internals" for a tRPC context. The API handler and RSC clients each
 * wrap this and provides the required context.
 *
 * @see https://trpc.io/docs/server/context
 */
export const createTRPCContext = async ({
  headers,
  resHeaders = new Headers(),
}: {
  headers: Headers;
  /** HTTP 响应头，会话续期时写入 Set-Cookie */
  resHeaders?: Headers;
}) => {
  const session = await renewSession(headers, resHeaders);
  return { db, session, headers };
};

const enLocaleError = z.locales.en().localeError;
const zhLocaleError = z.locales.zhCN().localeError;

const localeMessage = (
  map: typeof enLocaleError,
  issue: core.$ZodIssue,
): string | undefined => {
  const result = map(issue as never);
  return typeof result === 'string' ? result : result?.message;
};

const DEFAULT_INVALID_TYPE_PREFIX = 'Invalid input: expected ';

function translateIssue(issue: core.$ZodIssue): string {
  // 最终 issue 不含 input，locale 无法还原「实际类型」，invalid_type 单独译
  if (
    issue.code === 'invalid_type' &&
    issue.message.startsWith(DEFAULT_INVALID_TYPE_PREFIX)
  ) {
    return `无效输入：期望 ${issue.expected}`;
  }
  return issue.message === localeMessage(enLocaleError, issue)
    ? (localeMessage(zhLocaleError, issue) ?? issue.message)
    : issue.message;
}

// zod 默认（英文）报错译为中文，schema 中自定义的报错文案保持不变；
// 嵌套字段在文案前附上首段之后的路径
function toZhMessage(issue: core.$ZodIssue): string {
  const message = translateIssue(issue);
  const subPath = issue.path.slice(1).join('.');
  return subPath ? `${subPath}：${message}` : message;
}

// 未捕获异常（如 DrizzleQueryError）的 message 含 SQL 与参数，只保留在服务端日志
function publicMessage(error: TRPCError): string {
  const isUnhandled =
    error.code === 'INTERNAL_SERVER_ERROR' &&
    error.cause !== undefined &&
    !(error.cause instanceof TRPCError);
  return isUnhandled ? 'Internal server error' : error.message;
}

// 审计日志里的失败原因；入参校验失败时逐行列出「字段：原因」
function auditErrorMessage(error: TRPCError): string {
  if (!(error.cause instanceof ZodError)) return publicMessage(error);
  return error.cause.issues
    .map((issue) => [...issue.path.slice(0, 1), toZhMessage(issue)].join('：'))
    .join('\n');
}

/**
 * 2. INITIALIZATION
 *
 * This is where the tRPC API is initialized, connecting the context and transformer. We also parse
 * ZodErrors so that you get typesafety on the frontend if your procedure fails due to validation
 * errors on the backend.
 */
const t = initTRPC.context<typeof createTRPCContext>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      message: publicMessage(error),
      data: {
        ...shape.data,
        zodError:
          error.cause instanceof ZodError
            ? error.cause.flatten(toZhMessage)
            : null,
      },
    };
  },
});

/**
 * Create a server-side caller.
 *
 * @see https://trpc.io/docs/server/server-side-calls
 */
export const createCallerFactory = t.createCallerFactory;

/**
 * 3. ROUTER & PROCEDURE (THE IMPORTANT BIT)
 *
 * These are the pieces you use to build your tRPC API. You should import these a lot in the
 * "/src/server/api/routers" directory.
 */

/**
 * This is how you create new routers and sub-routers in your tRPC API.
 *
 * @see https://trpc.io/docs/router
 */
export const createTRPCRouter = t.router;

/**
 * Public (unauthenticated) procedure
 *
 * This is the base piece you use to build new queries and mutations on your tRPC API. It does not
 * guarantee that a user querying is authorized, but you can still access user session data if they
 * are logged in.
 */
export const publicProcedure = t.procedure;

/**
 * Protected (authenticated) procedure
 *
 * If you want a query or mutation to ONLY be accessible to logged in users, use this. It verifies
 * the session is valid and guarantees `ctx.session.user` is not null.
 *
 * @see https://trpc.io/docs/procedures
 */
export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.session?.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: '登录已过期，请在新标签页登录后重试',
    });
  }
  return next({
    ctx: {
      // 将 session 类型收窄为非空
      session: { ...ctx.session, user: ctx.session.user },
    },
  });
});

/**
 * 对输入参数进行脱敏，移除密码、token 等敏感字段。
 */
function sanitizeInput(input: unknown): unknown {
  if (!input || typeof input !== 'object') return input;
  if (Array.isArray(input)) return input.map(sanitizeInput);
  // 子串匹配，覆盖 newPassword / confirmPassword / apiToken 等驼峰命名。
  // 注意：不要用 endsWith('code')，会误伤 zipCode / countryCode / errorCode /
  // productCode 等业务字段。验证码用更精确的命名匹配：verificationCode /
  // verifyCode / authCode / otpCode（"verify*Code" / "*OtpCode"）。
  const sensitivePatterns = ['password', 'secret', 'token', 'otp'];
  const exactSensitiveKeys = new Set(['code', 'pin', 'pincode', 'captcha']);
  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    const lower = key.toLowerCase();
    const isSensitive =
      sensitivePatterns.some((p) => lower.includes(p)) ||
      exactSensitiveKeys.has(lower) ||
      /(?:verif(?:y|ication)|auth|otp)code$/.test(lower);
    sanitized[key] = isSensitive ? '***' : sanitizeInput(value);
  }
  return sanitized;
}

/**
 * 审计日志中间件 —— 记录所有 admin mutation 操作到 adminAuditLog 表。
 *
 * 设计：写入采用 fire-and-forget（不 await），让业务响应不被 DB I/O 阻塞。
 * Standalone 长进程下，Node 事件循环会自然 flush 写入；如果未来迁移到 serverless
 * 需要响应后保活异步任务，请改用 next/server 的 after() 执行写入。
 *
 * 日志清理（保留窗口）已从此中间件移除：原先每条 mutation 都额外查 systemConfig
 * 3 个 key，吞性能。改为按需在 getAuditLogStats / setAuditPurgeConfig 入口触发。
 */
const auditMiddleware = t.middleware(
  async ({ ctx, next, path, type, getRawInput }) => {
    if (type !== 'mutation') return next({ ctx });
    if (!ctx.session?.user) return next({ ctx });

    const sessionUser = ctx.session.user;
    const rawInput = await getRawInput();
    const rawIp = getClientIp(ctx.headers);
    const ip = rawIp === 'unknown' ? null : rawIp;
    const ua = ctx.headers.get('user-agent') ?? null;

    // 后续过程出错时 next() 返回 ok: false，不会抛出
    const result = await next({ ctx });
    void db
      .insert(adminAuditLog)
      .values({
        userId: sessionUser.id,
        userEmail: sessionUser.email,
        action: path,
        input: sanitizeInput(rawInput) as Record<string, unknown>,
        result: result.ok ? 'success' : 'error',
        errorMessage: result.ok ? null : auditErrorMessage(result.error),
        ipAddress: ip,
        userAgent: ua,
      })
      .catch((err) => console.error('[AuditLog] 写入失败:', err));
    return result;
  },
);

/**
 * 管理员专用过程 —— 邮箱在 ADMIN_EMAILS 白名单中即可访问。
 * 继承自 protectedProcedure，确保登录态校验保持一致。
 * 所有 mutation 操作自动记录审计日志。
 */
export const adminProcedure = protectedProcedure
  .use(({ ctx, next }) => {
    if (!isAdminEmail(ctx.session.user.email)) {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Admin access required',
      });
    }
    return next({ ctx });
  })
  .use(auditMiddleware);
