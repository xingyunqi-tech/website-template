import { TRPCError } from '@trpc/server';
import { and, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import {
  contentTranslationsSchema,
  pruneTranslations,
} from '@/lib/content-translations';
import { RESERVED_PAGE_SLUGS, slugSchema } from '@/lib/slug';
import { pages } from '@/server/db/schema';
import {
  assertUpdated,
  rethrowUniqueConflict,
  SLUG_CONFLICT_MESSAGE,
} from '@/server/db/utils';
import { expireCacheTags, PAGES_TAG } from '@/server/services/cache-tags';
import { adminProcedure, createTRPCRouter, publicProcedure } from '../trpc';

const pageWriteSchema = z.object({
  title: z.string().trim().min(1).max(512),
  slug: slugSchema.refine((v) => !RESERVED_PAGE_SLUGS.has(v), {
    message: '该 URL 别名为系统保留',
  }),
  summary: z.string().max(512).nullish(),
  content: z.string().max(200_000).nullish(),
  translations: contentTranslationsSchema.nullish(),
  isPublished: z.boolean().optional(),
});

export const pagesRouter = createTRPCRouter({
  getBySlug: publicProcedure
    .input(z.object({ slug: slugSchema }))
    .query(async ({ input, ctx }) => {
      const [row] = await ctx.db
        .select()
        .from(pages)
        .where(and(eq(pages.slug, input.slug), eq(pages.isPublished, true)))
        .limit(1);
      if (!row) throw new TRPCError({ code: 'NOT_FOUND' });
      return row;
    }),

  listPublished: publicProcedure.query(({ ctx }) =>
    ctx.db
      .select({ slug: pages.slug, updatedAt: pages.updatedAt })
      .from(pages)
      .where(eq(pages.isPublished, true)),
  ),

  adminList: adminProcedure.query(({ ctx }) =>
    ctx.db
      .select({
        id: pages.id,
        slug: pages.slug,
        title: pages.title,
        isPublished: pages.isPublished,
        updatedAt: pages.updatedAt,
        createdAt: pages.createdAt,
      })
      .from(pages)
      .orderBy(desc(pages.createdAt)),
  ),

  adminGet: adminProcedure
    .input(z.object({ id: z.number().int() }))
    .query(async ({ input, ctx }) => {
      const [row] = await ctx.db
        .select()
        .from(pages)
        .where(eq(pages.id, input.id))
        .limit(1);
      if (!row) throw new TRPCError({ code: 'NOT_FOUND' });
      return row;
    }),

  adminCreate: adminProcedure
    .input(pageWriteSchema)
    .mutation(async ({ input, ctx }) => {
      const [row] = await ctx.db
        .insert(pages)
        .values({
          ...input,
          translations: pruneTranslations(input.translations),
        })
        .returning({ id: pages.id })
        .catch(rethrowUniqueConflict(SLUG_CONFLICT_MESSAGE));
      expireCacheTags(PAGES_TAG);
      return row;
    }),

  adminUpdate: adminProcedure
    .input(z.object({ id: z.number().int() }).merge(pageWriteSchema))
    .mutation(async ({ input, ctx }) => {
      const { id, translations, ...rest } = input;
      const data = {
        ...rest,
        translations: pruneTranslations(translations),
      };
      const result = await ctx.db
        .update(pages)
        .set(data)
        .where(eq(pages.id, id))
        .returning({ id: pages.id })
        .catch(rethrowUniqueConflict(SLUG_CONFLICT_MESSAGE));
      assertUpdated(result);
      expireCacheTags(PAGES_TAG);
      return { success: true };
    }),

  adminDelete: adminProcedure
    .input(z.object({ id: z.number().int() }))
    .mutation(async ({ input, ctx }) => {
      const result = await ctx.db
        .delete(pages)
        .where(eq(pages.id, input.id))
        .returning({ id: pages.id });
      assertUpdated(result);
      expireCacheTags(PAGES_TAG);
      return { success: true };
    }),

  adminTogglePublish: adminProcedure
    .input(z.object({ id: z.number().int(), isPublished: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      const result = await ctx.db
        .update(pages)
        .set({ isPublished: input.isPublished })
        .where(eq(pages.id, input.id))
        .returning({ id: pages.id });
      assertUpdated(result);
      expireCacheTags(PAGES_TAG);
      return { success: true };
    }),
});
