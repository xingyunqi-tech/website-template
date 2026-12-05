import 'server-only';

import { cache } from 'react';

import { createCaller } from '@/server/api/root';
import { createTRPCContext } from '@/server/api/trpc';

// RSC 只调用公开查询：不读取请求头，页面可走静态渲染 / ISR，ctx.session 恒为 null
const createContext = cache(() =>
  createTRPCContext({ headers: new Headers({ 'x-trpc-source': 'rsc' }) }),
);

export const api = createCaller(createContext);
