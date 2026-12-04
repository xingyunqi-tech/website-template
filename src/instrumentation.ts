export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { env } = await import('@/env');
  if (env.NODE_ENV === 'production' && !env.TRUST_PROXY_HEADERS) {
    console.warn(
      '[security] TRUST_PROXY_HEADERS=false：无法识别客户端 IP，所有 IP 维度限流（全局 / 登录 / 验证码 / 联系表单）共用同一个计数桶，' +
        '少量请求即可让全站触发限流。经受信代理（nginx / CDN）转发时请设为 true。',
    );
  }
}
