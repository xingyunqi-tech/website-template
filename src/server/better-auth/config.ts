import type { BetterAuthPlugin } from 'better-auth';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { emailOTP } from 'better-auth/plugins';

import { env } from '@/env';
import { parseAuthMethod } from '@/lib/auth-methods';
import { db } from '@/server/db';
import { account, session, user, verification } from '@/server/db/auth-schema';
import { isAdminEmail } from '@/server/services/admin-check';
import { canSendEmail, sendEmailOtp } from '@/server/services/email';
import { parseRateLimit } from '@/server/services/rate-limiter';

const useSecureCookies = env.BETTER_AUTH_URL?.startsWith('https://') ?? false;

// 将 env 中「次数/窗口毫秒」格式的限流配置转换为 better-auth customRules 所需的
// { window(秒), max } 结构（better-auth 的 window 单位为秒）。
function otpRule(value: string, defaultMax: number, defaultWindowMs: number) {
  const [max, windowMs] = parseRateLimit(value, defaultMax, defaultWindowMs);
  return { window: Math.ceil(windowMs / 1000), max };
}

const method = parseAuthMethod(env.AUTH_METHOD);

const plugins: BetterAuthPlugin[] = [];

if (method === 'email-otp') {
  plugins.push(
    emailOTP({
      async sendVerificationOTP({ email, otp }) {
        // 仅向管理员白名单发信：后台是唯一登录入口，非白名单邮箱拿不到验证码即无法注册
        if (!isAdminEmail(email)) return;
        await sendEmailOtp(email, otp);
      },
      otpLength: 6,
      expiresIn: 600, // 10 分钟，留足邮件投递延迟余量
      // 允许的错误次数：插件默认 3 太低，手输验证码很容易因几次手误就触顶。
      // 注意：达到上限后插件会直接删除该验证码，之后即使输对也会判为「不正确」，
      // 必须重新获取——这正是「输错几次后输对仍报错」问题的根源，由 env 统一放宽。
      allowedAttempts: env.OTP_ALLOWED_ATTEMPTS,
    }),
  );
}

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  trustedOrigins: env.BETTER_AUTH_URL ? [env.BETTER_AUTH_URL] : [],
  // 密码账号由 scripts/seed-admin.ts 创建；disableSignUp 禁用注册端点，外部无法自行注册。
  emailAndPassword: {
    enabled: method === 'email-password',
    disableSignUp: true,
  },
  session: {
    expiresIn: 60 * 60, // 1 小时过期
    updateAge: 5 * 60, // 活跃用户每 5 分钟自动续期
  },
  advanced: {
    useSecureCookies,
    // nginx 以 $remote_addr 覆写 X-Real-IP；X-Forwarded-For 首段可被客户端伪造。
    // 不信任代理头时传空数组，better-auth 不读任何头，与 getClientIp 口径一致。
    ipAddress: {
      ipAddressHeaders: env.TRUST_PROXY_HEADERS ? ['x-real-ip'] : [],
    },
  },
  // 覆盖 better-auth 内置（生产默认开启）的 OTP 限流规则，阈值统一由 env 配置。
  // customRules 的 window 单位为「秒」，会覆盖插件自带规则，避免误伤正常用户。
  rateLimit: {
    enabled: env.DISABLE_AUTH_RATE_LIMIT ? false : undefined,
    customRules: {
      // 邮箱验证码校验：插件默认 3次/60s 过严，手输验证码很容易因输错耗尽额度而被锁，
      // 导致「先输错再输对」也被判为「操作太频繁」。暴力破解已由 allowedAttempts 与
      // proxy authIpLimiter 双重兜底，这里放宽。
      '/sign-in/email-otp': otpRule(env.RATE_LIMIT_OTP_VERIFY, 10, 60_000),
      // 与 proxy 的 otpSendLimiter 使用同一阈值；插件默认 3次/60s
      '/email-otp/send-verification-otp': otpRule(
        env.RATE_LIMIT_OTP_SEND,
        10,
        60_000,
      ),
    },
  },
  hooks: {
    // better-auth 只把发信异常记日志，接口仍返回成功；SMTP 未配置时在此报错。
    // 判断与邮箱无关，不会泄露哪些邮箱是管理员
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === '/email-otp/send-verification-otp' && !canSendEmail()) {
        throw new APIError('SERVICE_UNAVAILABLE', {
          message: '邮件服务未配置，无法发送验证码，请联系管理员',
        });
      }
    }),
  },
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: { user, session, account, verification },
  }),
  plugins,
});

export type Session = typeof auth.$Infer.Session;
