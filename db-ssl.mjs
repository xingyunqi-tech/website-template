import { existsSync, readFileSync } from 'node:fs';

const CA_CERT_PATH = '/app/certs/global-bundle.pem';
const MODES = ['verify', 'require', 'disable'];

/**
 * 传给 postgres.js 的 ssl 相关选项（展开到连接选项中），由 DATABASE_SSL 决定：
 * - 未设置（默认）：不含 ssl 键，由 URL 的 sslmode 决定，URL 未指定时不走 TLS
 * - disable：不走 TLS
 * - require：加密但不校验证书
 * - verify：校验证书，CA_CERT_PATH 存在时用它作 CA，否则用系统 CA
 * URL 带 sslmode=disable 时始终不走 TLS。
 *
 * @param {{ url: string; mode?: string }} options
 * @returns {{ ssl?: false | { ca: string } | { rejectUnauthorized: boolean } }}
 */
export function resolveDbSslOptions({ url, mode: rawMode }) {
  const mode = rawMode?.replace(/^["']|["']$/g, '');
  if (!mode) return {};
  if (!MODES.includes(mode)) {
    throw new Error(
      `DATABASE_SSL 只能是 ${MODES.join(' / ')}，当前为 "${mode}"`,
    );
  }
  if (/[?&]sslmode=disable\b/.test(url) || mode === 'disable') {
    return { ssl: false };
  }
  if (mode === 'require') return { ssl: { rejectUnauthorized: false } };
  if (existsSync(CA_CERT_PATH)) {
    return { ssl: { ca: readFileSync(CA_CERT_PATH).toString() } };
  }
  return { ssl: { rejectUnauthorized: true } };
}
