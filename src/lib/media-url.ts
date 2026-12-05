import { z } from 'zod';

const MEDIA_URL_MAX_LENGTH = 2048;

// 站内上传路径（/uploads/...，不含 .. 段与反斜杠）或 http(s) 绝对地址
export function isMediaUrl(value: string): boolean {
  if (value.startsWith('/uploads/')) {
    return (
      !value.includes('\\') && !value.split(/[/?#]/).some((s) => s === '..')
    );
  }
  try {
    const { protocol } = new URL(value);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

export const mediaUrlSchema = z
  .string()
  .max(MEDIA_URL_MAX_LENGTH)
  .refine(isMediaUrl, '仅支持上传后的站内地址或 http(s) 地址');
