import { asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import {
  nameTranslationsSchema,
  pruneTranslations,
} from '@/lib/content-translations';
import { slugSchema } from '@/lib/slug';
import { postCategories } from '@/server/db/schema';
import {
  assertUpdated,
  rethrowUniqueConflict,
  SLUG_CONFLICT_MESSAGE,
} from '@/server/db/utils';
import {
  expireCacheTags,
  POST_CATEGORIES_TAG,
} from '@/server/services/cache-tags';
import { adminProcedure, createTRPCRouter, publicProcedure } from '../trpc';

const categoryWriteSchema = z.object({
  name: z.string().trim().min(1).max(64),
  translations: nameTranslationsSchema.nullish(),
  slug: slugSchema,
  sortOrder: z.number().int().min(0).max(9999).default(0),
});

export const postCategoriesRouter = createTRPCRouter({
  list: publicProcedure.query(({ ctx }) =>
    ctx.db
      .select()
      .from(postCategories)
      .orderBy(asc(postCategories.sortOrder), asc(postCategories.id)),
  ),

  adminCreate: adminProcedure
    .input(categoryWriteSchema)
    .mutation(async ({ input, ctx }) => {
      const [row] = await ctx.db
        .insert(postCategories)
        .values({
          ...input,
          translations: pruneTranslations(input.translations),
        })
        .returning({ id: postCategories.id })
        .catch(rethrowUniqueConflict(SLUG_CONFLICT_MESSAGE));
      expireCacheTags(POST_CATEGORIES_TAG);
      return row;
    }),

  adminUpdate: adminProcedure
    .input(z.object({ id: z.number().int() }).merge(categoryWriteSchema))
    .mutation(async ({ input, ctx }) => {
      const { id, translations, ...rest } = input;
      const data = {
        ...rest,
        translations: pruneTranslations(translations),
      };
      const result = await ctx.db
        .update(postCategories)
        .set(data)
        .where(eq(postCategories.id, id))
        .returning({ id: postCategories.id })
        .catch(rethrowUniqueConflict(SLUG_CONFLICT_MESSAGE));
      assertUpdated(result);
      expireCacheTags(POST_CATEGORIES_TAG);
      return { success: true };
    }),

  // 拖拽排序：按传入的 id 顺序重写 sortOrder
  adminReorder: adminProcedure
    .input(z.object({ ids: z.array(z.number().int()).min(1).max(500) }))
    .mutation(async ({ input, ctx }) => {
      await ctx.db.transaction(async (tx) => {
        for (const [index, id] of input.ids.entries()) {
          await tx
            .update(postCategories)
            .set({ sortOrder: index })
            .where(eq(postCategories.id, id));
        }
      });
      expireCacheTags(POST_CATEGORIES_TAG);
      return { success: true };
    }),

  adminDelete: adminProcedure
    .input(z.object({ id: z.number().int() }))
    .mutation(async ({ input, ctx }) => {
      const result = await ctx.db
        .delete(postCategories)
        .where(eq(postCategories.id, input.id))
        .returning({ id: postCategories.id });
      assertUpdated(result);
      expireCacheTags(POST_CATEGORIES_TAG);
      return { success: true };
    }),
});
