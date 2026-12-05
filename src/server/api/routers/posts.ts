import { TRPCError } from '@trpc/server';
import { and, desc, eq, getTableColumns, sql } from 'drizzle-orm';
import { z } from 'zod';
import { mediaUrlSchema } from '@/lib/media-url';
import { postExcerpt } from '@/lib/post-excerpt';
import { generateSlug, slugSchema } from '@/lib/slug';
import type { db as Db } from '@/server/db';
import { postCategories, posts } from '@/server/db/schema';
import {
  assertUpdated,
  isUniqueViolation,
  rethrowUniqueConflict,
  SLUG_CONFLICT_MESSAGE,
} from '@/server/db/utils';
import { expireCacheTags, POSTS_TAG } from '@/server/services/cache-tags';
import { deleteFileIfChanged } from '@/server/services/storage';
import { adminProcedure, createTRPCRouter, publicProcedure } from '../trpc';

const postWriteSchema = z.object({
  title: z.string().min(1).max(512),
  slug: slugSchema.or(z.literal('')).optional(),
  categoryId: z.number().int().positive().nullish(),
  publishedAt: z.date(),
  content: z.string().max(200_000).nullish(),
  summary: z.string().max(512).nullish(),
  coverImage: mediaUrlSchema.nullable().optional(),
  isPublished: z.boolean().optional(),
});

async function categoryIdBySlug(db: typeof Db, slug: string) {
  const [row] = await db
    .select({ id: postCategories.id })
    .from(postCategories)
    .where(eq(postCategories.slug, slug))
    .limit(1);
  return row?.id ?? null;
}

export const postsRouter = createTRPCRouter({
  list: publicProcedure
    .input(
      z.object({
        year: z.number().int().min(1900).max(2100).optional(),
        limit: z.number().int().min(1).max(50).optional(),
      }),
    )
    .query(async ({ input, ctx }) => {
      const query = ctx.db
        .select()
        .from(posts)
        .where(
          input.year
            ? and(
                eq(posts.isPublished, true),
                sql<boolean>`extract(year from ${posts.publishedAt})::int = ${input.year}`,
              )
            : eq(posts.isPublished, true),
        )
        .orderBy(desc(posts.publishedAt));
      return input.limit ? query.limit(input.limit) : query;
    }),

  listPublished: publicProcedure.query(({ ctx }) =>
    ctx.db
      .select({ slug: posts.slug, updatedAt: posts.updatedAt })
      .from(posts)
      .where(eq(posts.isPublished, true))
      .orderBy(desc(posts.publishedAt), desc(posts.id)),
  ),

  paged: publicProcedure
    .input(
      z.object({
        page: z.number().int().min(1).max(10_000).default(1),
        pageSize: z.number().int().min(1).max(50).default(9),
        category: slugSchema.optional(),
      }),
    )
    .query(async ({ input, ctx }) => {
      const { page, pageSize } = input;
      let categoryId: number | null = null;
      if (input.category) {
        categoryId = await categoryIdBySlug(ctx.db, input.category);
        if (categoryId === null) {
          return { items: [], total: 0, page, pageSize };
        }
      }
      const published = and(
        eq(posts.isPublished, true),
        categoryId === null ? undefined : eq(posts.categoryId, categoryId),
      );
      const [rows, total] = await Promise.all([
        ctx.db
          .select({
            id: posts.id,
            slug: posts.slug,
            title: posts.title,
            publishedAt: posts.publishedAt,
            coverImage: posts.coverImage,
            summary: posts.summary,
            content: posts.content,
          })
          .from(posts)
          .where(published)
          .orderBy(desc(posts.publishedAt), desc(posts.id))
          .limit(pageSize)
          .offset((page - 1) * pageSize),
        ctx.db.$count(posts, published),
      ]);
      const items = rows.map(({ content, summary, ...rest }) => ({
        ...rest,
        excerpt: postExcerpt({ summary, content }),
      }));
      return { items, total, page, pageSize };
    }),

  adjacent: publicProcedure
    .input(z.object({ id: z.number().int().positive().max(2_147_483_647) }))
    .query(async ({ input, ctx }) => {
      const published = eq(posts.isPublished, true);
      const cols = { id: posts.id, slug: posts.slug, title: posts.title };
      const current = sql`((select ${posts.publishedAt} from ${posts} where ${posts.id} = ${input.id}), ${input.id})`;
      const key = sql`(${posts.publishedAt}, ${posts.id})`;
      const [[prev], [next]] = await Promise.all([
        ctx.db
          .select(cols)
          .from(posts)
          .where(and(published, sql`${key} < ${current}`))
          .orderBy(desc(posts.publishedAt), desc(posts.id))
          .limit(1),
        ctx.db
          .select(cols)
          .from(posts)
          .where(and(published, sql`${key} > ${current}`))
          .orderBy(posts.publishedAt, posts.id)
          .limit(1),
      ]);
      return { prev: prev ?? null, next: next ?? null };
    }),

  getBySlug: publicProcedure
    .input(z.object({ slug: slugSchema }))
    .query(async ({ input, ctx }) => {
      const [row] = await ctx.db
        .select()
        .from(posts)
        .where(and(eq(posts.slug, input.slug), eq(posts.isPublished, true)))
        .limit(1);
      if (!row) throw new TRPCError({ code: 'NOT_FOUND' });
      return row;
    }),

  availableYears: publicProcedure.query(async ({ ctx }) => {
    // Postgres 要求 SELECT DISTINCT 的 ORDER BY 表达式必须出现在 select 列表中，
    // 因此 orderBy 这里必须复用 select 中带 ::int cast 的同一表达式
    const yearExpr = sql<number>`extract(year from ${posts.publishedAt})::int`;
    const rows = await ctx.db
      .selectDistinct({ year: yearExpr })
      .from(posts)
      .where(eq(posts.isPublished, true))
      .orderBy(desc(yearExpr));
    return rows.map((r) => r.year);
  }),

  adminList: adminProcedure
    .input(
      z
        .object({
          page: z.number().int().min(1).default(1),
          pageSize: z.number().int().min(1).max(100).default(20),
        })
        .default({ page: 1, pageSize: 20 }),
    )
    .query(async ({ input, ctx }) => {
      const { page, pageSize } = input;
      const offset = (page - 1) * pageSize;
      const [rows, total] = await Promise.all([
        ctx.db
          .select({
            ...getTableColumns(posts),
            categoryName: postCategories.name,
          })
          .from(posts)
          .leftJoin(postCategories, eq(posts.categoryId, postCategories.id))
          .orderBy(desc(posts.publishedAt))
          .limit(pageSize)
          .offset(offset),
        ctx.db.$count(posts),
      ]);
      return { items: rows, total, page, pageSize };
    }),

  adminGet: adminProcedure
    .input(z.object({ id: z.number().int() }))
    .query(async ({ input, ctx }) => {
      const [row] = await ctx.db
        .select()
        .from(posts)
        .where(eq(posts.id, input.id))
        .limit(1);
      if (!row) throw new TRPCError({ code: 'NOT_FOUND' });
      return row;
    }),

  adminCreate: adminProcedure
    .input(postWriteSchema)
    .mutation(async ({ input, ctx }) => {
      const insert = (slug: string) =>
        ctx.db
          .insert(posts)
          .values({ ...input, slug })
          .returning({ id: posts.id });
      const insertWithGeneratedSlug = async () => {
        const generated = generateSlug(input.title);
        try {
          return await insert(generated);
        } catch (err) {
          if (!isUniqueViolation(err)) throw err;
          return insert(
            `${generated.slice(0, 190)}-${Date.now().toString(36)}`,
          ).catch(rethrowUniqueConflict(SLUG_CONFLICT_MESSAGE));
        }
      };
      const [row] = input.slug
        ? await insert(input.slug).catch(
            rethrowUniqueConflict(SLUG_CONFLICT_MESSAGE),
          )
        : await insertWithGeneratedSlug();
      expireCacheTags(POSTS_TAG);
      return row;
    }),

  adminUpdate: adminProcedure
    .input(z.object({ id: z.number().int() }).merge(postWriteSchema))
    .mutation(async ({ input, ctx }) => {
      const { id, slug, ...rest } = input;
      const data = slug ? { ...rest, slug } : rest;
      const [before] = await ctx.db
        .select({ coverImage: posts.coverImage })
        .from(posts)
        .where(eq(posts.id, id))
        .limit(1);
      const result = await ctx.db
        .update(posts)
        .set(data)
        .where(eq(posts.id, id))
        .returning({ id: posts.id })
        .catch(rethrowUniqueConflict(SLUG_CONFLICT_MESSAGE));
      assertUpdated(result);
      expireCacheTags(POSTS_TAG);
      if (data.coverImage !== undefined) {
        deleteFileIfChanged(before?.coverImage, data.coverImage);
      }
      return { success: true };
    }),

  adminDelete: adminProcedure
    .input(z.object({ id: z.number().int() }))
    .mutation(async ({ input, ctx }) => {
      const [before] = await ctx.db
        .select({ coverImage: posts.coverImage })
        .from(posts)
        .where(eq(posts.id, input.id))
        .limit(1);
      const result = await ctx.db
        .delete(posts)
        .where(eq(posts.id, input.id))
        .returning({ id: posts.id });
      assertUpdated(result);
      expireCacheTags(POSTS_TAG);
      deleteFileIfChanged(before?.coverImage, null);
      return { success: true };
    }),

  adminTogglePublish: adminProcedure
    .input(z.object({ id: z.number().int(), isPublished: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      const result = await ctx.db
        .update(posts)
        .set({ isPublished: input.isPublished })
        .where(eq(posts.id, input.id))
        .returning({ id: posts.id });
      assertUpdated(result);
      expireCacheTags(POSTS_TAG);
      return { success: true };
    }),
});
