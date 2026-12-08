import { and, count, desc, eq, gte } from 'drizzle-orm';
import { DEFAULT_LANG } from '@/i18n/config';
import { leads, pages, postCategories, posts } from '@/server/db/schema';
import { getPortalConfig } from '@/server/services/config';
import { adminProcedure, createTRPCRouter } from '../trpc';

/** 咨询趋势统计的天数 */
const TREND_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

const dayKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** 后台概览页的数据：各类内容的数量、咨询的处理情况与近期趋势 */
export const overviewRouter = createTRPCRouter({
  get: adminProcedure.query(async ({ ctx }) => {
    const { cases } = await getPortalConfig(DEFAULT_LANG);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const since = new Date(today.getTime() - (TREND_DAYS - 1) * DAY_MS);

    const [leadStatus, postRows, pageRows, recentLeads, trendRows] =
      await Promise.all([
        ctx.db
          .select({ status: leads.status, total: count() })
          .from(leads)
          .groupBy(leads.status),
        ctx.db
          .select({
            categorySlug: postCategories.slug,
            isPublished: posts.isPublished,
            total: count(),
          })
          .from(posts)
          .leftJoin(postCategories, eq(posts.categoryId, postCategories.id))
          .groupBy(postCategories.slug, posts.isPublished),
        ctx.db
          .select({ isPublished: pages.isPublished, total: count() })
          .from(pages)
          .groupBy(pages.isPublished),
        ctx.db
          .select({
            id: leads.id,
            firstName: leads.firstName,
            lastName: leads.lastName,
            company: leads.company,
            message: leads.message,
            status: leads.status,
            createdAt: leads.createdAt,
          })
          .from(leads)
          .orderBy(desc(leads.createdAt))
          .limit(6),
        ctx.db
          .select({ createdAt: leads.createdAt })
          .from(leads)
          .where(and(gte(leads.createdAt, since))),
      ]);

    // 案例是「案例」分类下的文章，和其他文章分开计数
    const tally = { published: 0, draft: 0 };
    const postCount = { ...tally };
    const caseCount = { ...tally };
    for (const row of postRows) {
      const target =
        cases.category && row.categorySlug === cases.category
          ? caseCount
          : postCount;
      target[row.isPublished ? 'published' : 'draft'] += row.total;
    }
    const pageCount = { ...tally };
    for (const row of pageRows) {
      pageCount[row.isPublished ? 'published' : 'draft'] += row.total;
    }

    const perDay = new Map<string, number>();
    for (const row of trendRows) {
      const key = dayKey(row.createdAt);
      perDay.set(key, (perDay.get(key) ?? 0) + 1);
    }
    const trend = Array.from({ length: TREND_DAYS }, (_, i) => {
      const date = dayKey(new Date(since.getTime() + i * DAY_MS));
      return { date, total: perDay.get(date) ?? 0 };
    });

    return {
      leads: Object.fromEntries(
        leadStatus.map((row) => [row.status, row.total]),
      ) as Partial<Record<(typeof leadStatus)[number]['status'], number>>,
      posts: postCount,
      cases: caseCount,
      pages: pageCount,
      casesCategory: cases.category || null,
      recentLeads,
      trend,
    };
  }),
});
