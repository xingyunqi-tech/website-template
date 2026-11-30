import { adminRouter } from '@/server/api/routers/admin';
import { leadsRouter } from '@/server/api/routers/leads';
import { pageRouter } from '@/server/api/routers/page';
import { postsRouter } from '@/server/api/routers/posts';
import { createCallerFactory, createTRPCRouter } from '@/server/api/trpc';

export const appRouter = createTRPCRouter({
  sys: adminRouter,
  page: pageRouter,
  leads: leadsRouter,
  posts: postsRouter,
});

export type AppRouter = typeof appRouter;

export const createCaller = createCallerFactory(appRouter);
