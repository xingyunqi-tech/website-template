// 全局测试环境初始化（environment: 'node'）
import { vi } from 'vitest';

// revalidateTag 依赖 Next 请求上下文，测试中替换为可断言的空实现
vi.mock('next/cache', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/cache')>()),
  revalidateTag: vi.fn(),
}));
