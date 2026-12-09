// 全局测试环境初始化（environment: 'node'）
import { vi } from 'vitest';

// revalidateTag、cacheTag、cacheLife 依赖 Next 运行时，测试中替换为可断言的空实现
vi.mock('next/cache', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/cache')>()),
  revalidateTag: vi.fn(),
  cacheTag: vi.fn(),
  cacheLife: vi.fn(),
}));
