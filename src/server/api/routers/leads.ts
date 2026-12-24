import { TRPCError } from '@trpc/server';
import { and, desc, eq, ilike, lt, or } from 'drizzle-orm';
import { after } from 'next/server';
import { z } from 'zod';
import {
  LEAD_EXPORT_BATCH,
  LEAD_FIELD_MAX,
  LEAD_STATUSES,
} from '@/constants/leads';
import type { db as Db } from '@/server/db';
import { leads } from '@/server/db/schema';
import { escapeLikePattern } from '@/server/db/utils';
import {
  type LeadNotificationPayload,
  sendLeadNotification,
} from '@/server/services/email';
import { getClientIp } from '@/server/services/get-client-ip';
import { contactLimiter } from '@/server/services/rate-limiter';
import { adminProcedure, createTRPCRouter, publicProcedure } from '../trpc';

// 发送通知邮件并回写发送状态。邮件失败不抛错，避免影响用户提交体验。
async function sendLeadAndRecordStatus(
  db: typeof Db,
  leadId: number | undefined,
  payload: LeadNotificationPayload,
) {
  try {
    await sendLeadNotification(payload);
    if (leadId) {
      await db
        .update(leads)
        .set({ emailSendStatus: 'sent', emailSentAt: new Date() })
        .where(eq(leads.id, leadId));
    }
  } catch (err) {
    console.error('[leads] sendLeadNotification failed:', err);
    if (leadId) {
      const msg = err instanceof Error ? err.message : String(err);
      await db
        .update(leads)
        .set({
          emailSendStatus: 'failed',
          emailError: msg.slice(0, 2000),
        })
        .where(eq(leads.id, leadId));
    }
  }
}

const contactSubmitSchema = z.object({
  firstName: z.string().min(1).max(LEAD_FIELD_MAX.firstName),
  lastName: z.string().min(1).max(LEAD_FIELD_MAX.lastName),
  email: z.email().max(LEAD_FIELD_MAX.email),
  company: z.string().max(LEAD_FIELD_MAX.company).optional(),
  jobTitle: z.string().max(LEAD_FIELD_MAX.jobTitle).optional(),
  phone: z.string().max(LEAD_FIELD_MAX.phone).optional(),
  message: z.string().min(1).max(LEAD_FIELD_MAX.message),
  website: z.string().max(256).optional(),
  elapsedMs: z.number().int().nonnegative().optional(),
});

// 蜜罐字段被填写或填表用时过短，视为机器人提交
const MIN_FILL_MS = 3000;

function isLikelyBot(input: { website?: string; elapsedMs?: number }) {
  return (
    !!input.website ||
    (input.elapsedMs !== undefined && input.elapsedMs < MIN_FILL_MS)
  );
}

function buildWhere(input: {
  search?: string;
  status?: (typeof LEAD_STATUSES)[number];
}) {
  const conditions = [];
  if (input.status) conditions.push(eq(leads.status, input.status));
  if (input.search) {
    const pattern = `%${escapeLikePattern(input.search)}%`;
    conditions.push(
      or(
        ilike(leads.firstName, pattern),
        ilike(leads.lastName, pattern),
        ilike(leads.email, pattern),
        ilike(leads.company, pattern),
      ),
    );
  }
  return conditions.length > 0 ? and(...conditions) : undefined;
}

export const leadsRouter = createTRPCRouter({
  submitContact: publicProcedure
    .input(contactSubmitSchema)
    .mutation(async ({ input: raw, ctx }) => {
      const { website, elapsedMs, ...input } = raw;
      const ip = getClientIp(ctx.headers);
      const { allowed, retryAfterMs } = await contactLimiter.check(ip);
      if (!allowed) {
        throw new TRPCError({
          code: 'TOO_MANY_REQUESTS',
          message: `请求过于频繁，请 ${Math.ceil(retryAfterMs / 1000)} 秒后重试`,
        });
      }
      if (isLikelyBot({ website, elapsedMs })) {
        return { success: true };
      }
      const [row] = await ctx.db
        .insert(leads)
        .values({ ...input, source: 'contact', ip })
        .returning({ id: leads.id });
      // 响应返回后再发信，SMTP 慢或失败不阻塞表单；通过 email_send_status 留痕，admin 可补救
      after(() =>
        sendLeadAndRecordStatus(ctx.db, row?.id, {
          source: 'contact',
          ...input,
        }),
      );
      return { success: true };
    }),

  // 后台接口
  adminList: adminProcedure
    .input(
      z.object({
        page: z.number().int().min(1).default(1),
        pageSize: z.number().int().min(1).max(100).default(20),
        search: z.string().max(256).optional(),
        status: z.enum(LEAD_STATUSES).optional(),
      }),
    )
    .query(async ({ input, ctx }) => {
      const { page, pageSize } = input;
      const offset = (page - 1) * pageSize;
      const where = buildWhere(input);

      const [rows, countRows] = await Promise.all([
        ctx.db
          .select()
          .from(leads)
          .where(where)
          .orderBy(desc(leads.createdAt))
          .limit(pageSize)
          .offset(offset),
        ctx.db.$count(leads, where),
      ]);

      return { items: rows, total: countRows, page, pageSize };
    }),

  // 分批导出，按 nextCursor 取下一批；用 mutation 以经过 auditMiddleware 留痕
  adminExportAll: adminProcedure
    .input(
      z.object({
        search: z.string().max(256).optional(),
        status: z.enum(LEAD_STATUSES).optional(),
        /** 上一批最后一条的 id */
        cursor: z.number().int().optional(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const items = await ctx.db
        .select()
        .from(leads)
        .where(
          and(
            buildWhere(input),
            input.cursor === undefined ? undefined : lt(leads.id, input.cursor),
          ),
        )
        .orderBy(desc(leads.id))
        .limit(LEAD_EXPORT_BATCH);
      return {
        items,
        nextCursor:
          items.length === LEAD_EXPORT_BATCH ? items.at(-1)?.id : undefined,
      };
    }),

  adminGet: adminProcedure
    .input(z.object({ id: z.number().int() }))
    .query(async ({ input, ctx }) => {
      const [row] = await ctx.db
        .select()
        .from(leads)
        .where(eq(leads.id, input.id))
        .limit(1);
      if (!row) throw new TRPCError({ code: 'NOT_FOUND' });
      return row;
    }),

  adminUpdateStatus: adminProcedure
    .input(
      z.object({
        id: z.number().int(),
        status: z.enum(LEAD_STATUSES),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const result = await ctx.db
        .update(leads)
        .set({ status: input.status })
        .where(eq(leads.id, input.id))
        .returning({ id: leads.id });
      if (result.length === 0) {
        throw new TRPCError({ code: 'NOT_FOUND' });
      }
      return { success: true };
    }),
});
