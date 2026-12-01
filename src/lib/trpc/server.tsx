import 'server-only';

import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { createTRPCOptionsProxy } from '@trpc/tanstack-react-query';
import { cache } from 'react';

import { type AppRouter, appRouter, createCaller } from '@/server/api/root';
import { createTRPCContext } from '@/server/api/trpc';
import { createQueryClient } from './query-client';

// RSC 只调用公开查询：不读取请求头，页面可走静态渲染 / ISR，ctx.session 恒为 null
const createContext = cache(() =>
  createTRPCContext({ headers: new Headers({ 'x-trpc-source': 'rsc' }) }),
);

export const getQueryClient = cache(createQueryClient);

export const api = createCaller(createContext);

export const trpc = createTRPCOptionsProxy<AppRouter>({
  router: appRouter,
  ctx: createContext,
  queryClient: getQueryClient,
});

export function HydrateClient(props: { children: React.ReactNode }) {
  return (
    <HydrationBoundary state={dehydrate(getQueryClient())}>
      {props.children}
    </HydrationBoundary>
  );
}
