import { adminRouter } from '@/server/api/routers/admin';
import { leadsRouter } from '@/server/api/routers/leads';
import { overviewRouter } from '@/server/api/routers/overview';
import { pageRouter } from '@/server/api/routers/page';
import { pagesRouter } from '@/server/api/routers/pages';
import { postCategoriesRouter } from '@/server/api/routers/post-categories';
import { postsRouter } from '@/server/api/routers/posts';
import { createCallerFactory, createTRPCRouter } from '@/server/api/trpc';

export const appRouter = createTRPCRouter({
  sys: adminRouter,
  overview: overviewRouter,
  page: pageRouter,
  leads: leadsRouter,
  posts: postsRouter,
  postCategories: postCategoriesRouter,
  pages: pagesRouter,
});

export type AppRouter = typeof appRouter;

export const createCaller = createCallerFactory(appRouter);
