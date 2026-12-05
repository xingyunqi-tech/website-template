import 'server-only';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { env } from '@/env';

/**
 * 上传文件到配置的存储后端（local / OSS / S3）。
 * 返回文件的公开访问 URL。
 * downloadName 为 PDF 等需要"下载而非内联打开"的场景指定，会被写入
 * Content-Disposition: attachment header，让浏览器走下载流程而不是直接渲染。
 */
export async function uploadFile(
  module: string,
  fileName: string,
  buffer: Buffer,
  contentType: string,
  downloadName?: string,
): Promise<string> {
  const key = `uploads/${module}/${fileName}`;
  if (env.STORAGE_PROVIDER === 'local') {
    return uploadToLocal(module, fileName, buffer);
  }
  return uploadToBucket(key, buffer, contentType, downloadName);
}

// 按 RFC 5987 编码非 ASCII 文件名，让 Content-Disposition 在所有浏览器都正确显示
function buildContentDisposition(downloadName: string): string {
  const ascii = downloadName.replace(/[^\x20-\x7e]/g, '_');
  const encoded = encodeURIComponent(downloadName).replace(/['()]/g, escape);
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

async function uploadToLocal(
  module: string,
  fileName: string,
  buffer: Buffer,
): Promise<string> {
  const uploadDir = join(process.cwd(), 'public', 'uploads', module);
  await mkdir(uploadDir, { recursive: true });
  await writeFile(join(uploadDir, fileName), buffer);
  return `/uploads/${module}/${fileName}`;
}

/**
 * 从 URL 中解析出存储 key（uploads/<module>/<file>）。
 * 同时兼容 OSS / S3 的绝对 URL 与 local 的相对路径 /uploads/...。
 * 不属于本系统上传的外链返回 null（避免误删第三方资源）。
 */
function parseStorageKey(url: string): string | null {
  if (!url) return null;
  let pathname: string;
  try {
    pathname = new URL(url).pathname;
  } catch {
    pathname = url;
  }
  const stripped = pathname.replace(/^\//, '');
  return stripped.startsWith('uploads/') ? stripped : null;
}

/**
 * 删除上传时产生的对象。仅识别本系统的 uploads/ 前缀路径，避免误删外链。
 * 删除失败仅记日志：旧图泄漏的损失远小于"误删导致页面图崩"。
 */
export async function deleteFile(
  url: string | null | undefined,
): Promise<void> {
  if (!url) return;
  const key = parseStorageKey(url);
  if (!key) return;

  try {
    if (env.STORAGE_PROVIDER === 'local') {
      const uploadsRoot = resolve(process.cwd(), 'public', 'uploads');
      const fullPath = resolve(process.cwd(), 'public', key);
      if (!fullPath.startsWith(uploadsRoot + sep)) return;
      await unlink(fullPath).catch((err) => {
        if (err?.code !== 'ENOENT') throw err;
      });
      return;
    }
    const { client, bucket } = await createBucketClient();
    const { DeleteObjectCommand } = await import('@aws-sdk/client-s3');
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
  } catch (err) {
    console.error(`[storage] deleteFile failed for ${key}:`, err);
  }
}

/**
 * 旧 URL 与新 URL 不同时异步删除旧文件。fire-and-forget，不阻塞业务。
 * 用于 adminUpdate 场景：替换封面图时清理被替换的旧图。
 */
export function deleteFileIfChanged(
  oldUrl: string | null | undefined,
  newUrl: string | null | undefined,
): void {
  if (oldUrl && oldUrl !== newUrl) {
    void deleteFile(oldUrl);
  }
}

async function uploadToBucket(
  key: string,
  buffer: Buffer,
  contentType: string,
  downloadName?: string,
): Promise<string> {
  const { client, bucket, publicBase } = await createBucketClient();
  const { PutObjectCommand } = await import('@aws-sdk/client-s3');
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: buffer,
      ContentType: contentType,
      ...(downloadName
        ? { ContentDisposition: buildContentDisposition(downloadName) }
        : {}),
    }),
  );
  return `${publicBase}/${key}`;
}

async function createBucketClient() {
  const { S3Client } = await import('@aws-sdk/client-s3');

  if (env.STORAGE_PROVIDER === 'oss') {
    const { region, accessKeyId, accessKeySecret, bucket, baseUrl } =
      requireOssConfig();
    // OSS 的 S3 兼容接口只支持 virtual-hosted 风格，且不支持 aws-chunked 编码
    const client = new S3Client({
      region: region.replace(/^oss-/, ''),
      endpoint: `https://s3.${region}.aliyuncs.com`,
      credentials: { accessKeyId, secretAccessKey: accessKeySecret },
      forcePathStyle: false,
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
    });
    return {
      client,
      bucket,
      publicBase: baseUrl ?? `https://${bucket}.${region}.aliyuncs.com`,
    };
  }

  const { region, accessKeyId, secretAccessKey, bucket, endpoint, baseUrl } =
    requireS3Config();
  const client = new S3Client({
    region,
    // 未提供 Access Key 时不传 credentials，自动使用 IAM Role（EC2/ECS 环境）
    ...(accessKeyId && secretAccessKey
      ? { credentials: { accessKeyId, secretAccessKey } }
      : {}),
    ...(endpoint ? { endpoint } : {}),
    // 使用自定义 endpoint 时强制 path-style，兼容 MinIO 等服务
    forcePathStyle: !!endpoint,
  });
  const defaultBase = endpoint
    ? `${endpoint}/${bucket}`
    : `https://${bucket}.s3.${region}.amazonaws.com`;
  return { client, bucket, publicBase: baseUrl ?? defaultBase };
}

function requireOssConfig() {
  const {
    OSS_REGION,
    OSS_ACCESS_KEY_ID,
    OSS_ACCESS_KEY_SECRET,
    OSS_BUCKET,
    OSS_BASE_URL,
  } = env;
  if (
    !OSS_REGION ||
    !OSS_ACCESS_KEY_ID ||
    !OSS_ACCESS_KEY_SECRET ||
    !OSS_BUCKET
  ) {
    throw new Error(
      'STORAGE_PROVIDER=oss 时必须配置 OSS_REGION / OSS_ACCESS_KEY_ID / OSS_ACCESS_KEY_SECRET / OSS_BUCKET',
    );
  }
  return {
    region: OSS_REGION,
    accessKeyId: OSS_ACCESS_KEY_ID,
    accessKeySecret: OSS_ACCESS_KEY_SECRET,
    bucket: OSS_BUCKET,
    baseUrl: OSS_BASE_URL,
  };
}

function requireS3Config() {
  const {
    S3_REGION,
    S3_ACCESS_KEY_ID,
    S3_SECRET_ACCESS_KEY,
    S3_BUCKET,
    S3_ENDPOINT,
    S3_BASE_URL,
  } = env;
  if (!S3_REGION || !S3_BUCKET) {
    throw new Error('STORAGE_PROVIDER=s3 时必须配置 S3_REGION / S3_BUCKET');
  }
  return {
    region: S3_REGION,
    accessKeyId: S3_ACCESS_KEY_ID,
    secretAccessKey: S3_SECRET_ACCESS_KEY,
    bucket: S3_BUCKET,
    endpoint: S3_ENDPOINT,
    baseUrl: S3_BASE_URL,
  };
}
