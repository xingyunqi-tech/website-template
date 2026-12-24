import { headers } from 'next/headers';
import { cache } from 'react';
import { auth } from '.';

/** 只读会话，不续期：用于无法下发 Cookie 的场景（RSC、跳转） */
export const getSession = cache(async () =>
  auth.api.getSession({
    headers: await headers(),
    query: { disableRefresh: true },
  }),
);

/** 读取会话并按需续期；续期的 Set-Cookie 写入 resHeaders，须随响应返回浏览器 */
export async function renewSession(reqHeaders: Headers, resHeaders: Headers) {
  const { headers: authHeaders, response } = await auth.api.getSession({
    headers: reqHeaders,
    returnHeaders: true,
  });
  for (const cookie of authHeaders.getSetCookie()) {
    resHeaders.append('set-cookie', cookie);
  }
  return response;
}
