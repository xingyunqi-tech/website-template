'use client';

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { type FrontendConfig, mergeConfig } from '@/lib/frontend-config';
import { useTRPC } from '@/lib/trpc/react';

/**
 * 响应式前端配置 Hook（仅限 admin 上下文）
 * 从服务端拉取已保存配置，与默认值深合并后返回完整配置
 */
export function useFrontendConfig(): FrontendConfig {
  const trpc = useTRPC();
  const { data } = useQuery(trpc.page.getFrontendConfig.queryOptions());
  return useMemo(() => mergeConfig(data?.value ?? {}), [data?.value]);
}
