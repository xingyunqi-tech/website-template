import { expect, type Page } from '@playwright/test';

// 需以 AUTH_METHOD=email-password 启动，并预先用 scripts/seed-admin.ts 创建该管理员
export const email = process.env.E2E_ADMIN_EMAIL;
export const password = process.env.E2E_ADMIN_PASSWORD;

// 被限流（429）时按 X-Retry-After / Retry-After 等待后重试
export async function signIn(page: Page) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await page.request.post('/api/auth/sign-in/email', {
      data: { email, password },
      headers: { origin: 'http://localhost:3000' },
    });
    if (res.status() !== 429) {
      expect(res.ok(), await res.text()).toBe(true);
      return;
    }
    const headers = res.headers();
    const retryAfter = Number(
      headers['x-retry-after'] ?? headers['retry-after'] ?? 10,
    );
    await page.waitForTimeout((retryAfter + 1) * 1000);
  }
  throw new Error('登录持续被限流');
}

export async function trpcMutation<T>(page: Page, path: string, json: unknown) {
  const res = await page.request.post(`/api/trpc/${path}`, { data: json });
  expect(res.ok(), await res.text()).toBe(true);
  return ((await res.json()) as { result: { data: { json: T } } }).result.data
    .json;
}
