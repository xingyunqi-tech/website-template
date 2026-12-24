import { expect, it, vi } from 'vitest';
import { RateLimiter } from '@/server/services/rate-limiter';

// 使用进程内后端，不依赖 Redis
vi.hoisted(() => {
  delete process.env.REDIS_URL;
});

it('不同限流器对同一个 IP 独立计数', async () => {
  const global = new RateLimiter('test-global', 5, 60_000);
  const auth = new RateLimiter('test-auth', 2, 60_000);
  const ip = '203.0.113.9';

  for (let i = 0; i < 5; i++) await global.check(ip);

  expect((await global.check(ip)).allowed).toBe(false);
  expect((await auth.check(ip)).allowed).toBe(true);
  expect((await auth.check(ip)).allowed).toBe(true);
  expect((await auth.check(ip)).allowed).toBe(false);
});
