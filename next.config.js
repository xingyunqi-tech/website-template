import { env } from './src/env.js';

/**
 * @typedef {{ protocol: 'http' | 'https'; hostname: string }} RemotePattern
 */

// 把 OSS / S3 / S3 兼容服务的 base URL 解析为 next/image 的 remotePatterns，
// 让管理员上传到对象存储的图片可以经 next/image 渲染。
/** @returns {RemotePattern[]} */
const buildRemotePatterns = () => {
  /** @type {string[]} */
  const urls = [env.OSS_BASE_URL, env.S3_BASE_URL, env.S3_ENDPOINT].filter(
    /** @returns {v is string} */
    (v) => typeof v === 'string' && v.length > 0,
  );

  /** @type {RemotePattern[]} */
  const patterns = [];
  for (const raw of urls) {
    try {
      const u = new URL(raw);
      const protocol = u.protocol === 'http:' ? 'http' : 'https';
      patterns.push({
        protocol,
        hostname: u.hostname,
        // port/pathname 不限定，避免 CDN 子路径变化导致校验失败
      });
    } catch {
      // 无效 URL 跳过，由 env 校验层负责告警
    }
  }
  return patterns;
};

/** @type {import("next").NextConfig} */
const config = {
  output: 'standalone',
  poweredByHeader: false,
  reactCompiler: true,
  cacheComponents: true,
  partialPrefetching: true,
  cacheLife: {
    // 数据源读取失败时的降级结果：1s 后即重新读取
    fallback: { stale: 30, revalidate: 1, expire: 300 },
  },
  generateBuildId: () => process.env.BUILD_ID || null,
  images: {
    remotePatterns: buildRemotePatterns(),
  },
  // 浏览器默认请求 /favicon.ico，指向 app/icon.svg 输出的图标
  rewrites: async () => [{ source: '/favicon.ico', destination: '/icon.svg' }],
  experimental: {
    // proxy 默认只缓冲 10MB 请求体，需覆盖上传接口的 100MB 视频上限及 multipart 开销
    proxyClientMaxBodySize: '110mb',
  },
};

export default config;
