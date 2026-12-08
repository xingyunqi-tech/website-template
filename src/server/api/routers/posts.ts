import { TRPCError } from '@trpc/server';
import {
  and,
  desc,
  eq,
  getTableColumns,
  ilike,
  isNull,
  ne,
  or,
  sql,
} from 'drizzle-orm';
import { z } from 'zod';
import { DEFAULT_LANG, LANGS } from '@/i18n/config';
import {
  contentTranslationsSchema,
  pruneTranslations,
} from '@/lib/content-translations';
import { localizeContent } from '@/lib/localize-content';
import { mediaUrlSchema } from '@/lib/media-url';
import { postExcerpt } from '@/lib/post-excerpt';
import { generateSlug, slugSchema } from '@/lib/slug';
import type { db as Db } from '@/server/db';
import { postCategories, posts } from '@/server/db/schema';
import {
  assertUpdated,
  escapeLikePattern,
  isUniqueViolation,
  rethrowUniqueConflict,
  SLUG_CONFLICT_MESSAGE,
} from '@/server/db/utils';
import { expireCacheTags, POSTS_TAG } from '@/server/services/cache-tags';
import { deleteFileIfChanged } from '@/server/services/storage';
import { adminProcedure, createTRPCRouter, publicProcedure } from '../trpc';

const langSchema = z.enum(LANGS).default(DEFAULT_LANG);

const postWriteSchema = z.object({
  title: z.string().min(1).max(512),
  slug: slugSchema.or(z.literal('')).optional(),
  categoryId: z.number().int().positive().nullish(),
  publishedAt: z.date(),
  content: z.string().max(200_000).nullish(),
  summary: z.string().max(512).nullish(),
  translations: contentTranslationsSchema.nullish(),
  coverImage: mediaUrlSchema.nullable().optional(),
  isPublished: z.boolean().optional(),
});

const idSchema = z.number().int().positive().max(2_147_483_647);

/** 不属于指定分类（含未分类）的文章 */
const outsideCategory = (categoryId: number) =>
  or(isNull(posts.categoryId), ne(posts.categoryId, categoryId));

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
        limit: z.number().int().min(1).max(50).optional(),
        /** 排除该分类下的文章（如单独成页的案例） */
        excludeCategoryId: idSchema.optional(),
      }),
    )
    .query(async ({ input, ctx }) => {
      const query = ctx.db
        .select()
        .from(posts)
        .where(
          and(
            eq(posts.isPublished, true),
            input.excludeCategoryId === undefined
              ? undefined
              : outsideCategory(input.excludeCategoryId),
          ),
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
        /** 未指定 category 时，排除该分类下的文章 */
        excludeCategoryId: idSchema.optional(),
        lang: langSchema,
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
        categoryId === null && input.excludeCategoryId !== undefined
          ? outsideCategory(input.excludeCategoryId)
          : undefined,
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
            translations: posts.translations,
          })
          .from(posts)
          .where(published)
          .orderBy(desc(posts.publishedAt), desc(posts.id))
          .limit(pageSize)
          .offset((page - 1) * pageSize),
        ctx.db.$count(posts, published),
      ]);
      const items = rows.map((row) => {
        const { content, summary, translations, ...rest } = localizeContent(
          row,
          input.lang,
        );
        return { ...rest, excerpt: postExcerpt({ summary, content }) };
      });
      return { items, total, page, pageSize };
    }),

  adjacent: publicProcedure
    .input(
      z.object({
        id: idSchema,
        /** 单独成页的分类：上一篇/下一篇不跨越这个分类的边界 */
        separateCategoryId: idSchema.optional(),
        lang: langSchema,
      }),
    )
    .query(async ({ input, ctx }) => {
      const separate = input.separateCategoryId;
      const published = and(
        eq(posts.isPublished, true),
        separate === undefined
          ? undefined
          : sql`coalesce(${posts.categoryId} = ${separate}, false) = coalesce((select ${posts.categoryId} from ${posts} where ${posts.id} = ${input.id}) = ${separate}, false)`,
      );
      const cols = {
        id: posts.id,
        slug: posts.slug,
        title: posts.title,
        translations: posts.translations,
      };
      const pick = (row: typeof prev) =>
        row
          ? {
              id: row.id,
              slug: row.slug,
              title: localizeContent(row, input.lang).title,
            }
          : null;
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
      return { prev: pick(prev), next: pick(next) };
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

  adminList: adminProcedure
    .input(
      z
        .object({
          page: z.number().int().min(1).default(1),
          pageSize: z.number().int().min(1).max(100).default(20),
          /** 按标题模糊搜索 */
          search: z.string().trim().max(128).optional(),
          /** 只看某个分类；'none' 表示未分类 */
          categoryId: z.union([idSchema, z.literal('none')]).optional(),
          /** 排除某个分类（文章列表不混入案例） */
          excludeCategoryId: idSchema.optional(),
          isPublished: z.boolean().optional(),
        })
        .default({ page: 1, pageSize: 20 }),
    )
    .query(async ({ input, ctx }) => {
      const { page, pageSize } = input;
      const offset = (page - 1) * pageSize;
      const where = and(
        input.search
          ? ilike(posts.title, `%${escapeLikePattern(input.search)}%`)
          : undefined,
        input.categoryId === 'none'
          ? isNull(posts.categoryId)
          : input.categoryId === undefined
            ? undefined
            : eq(posts.categoryId, input.categoryId),
        input.categoryId === undefined && input.excludeCategoryId !== undefined
          ? outsideCategory(input.excludeCategoryId)
          : undefined,
        input.isPublished === undefined
          ? undefined
          : eq(posts.isPublished, input.isPublished),
      );
      const [rows, total] = await Promise.all([
        ctx.db
          .select({
            ...getTableColumns(posts),
            categoryName: postCategories.name,
          })
          .from(posts)
          .leftJoin(postCategories, eq(posts.categoryId, postCategories.id))
          .where(where)
          .orderBy(desc(posts.publishedAt), desc(posts.id))
          .limit(pageSize)
          .offset(offset),
        ctx.db.$count(posts, where),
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
          .values({
            ...input,
            translations: pruneTranslations(input.translations),
            slug,
          })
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
      const { id, slug, translations, ...rest } = input;
      const fields = {
        ...rest,
        translations: pruneTranslations(translations),
      };
      const data = slug ? { ...fields, slug } : fields;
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
