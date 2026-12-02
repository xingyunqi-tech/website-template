export type UploadAccept = 'image' | 'pdf' | 'video';

export const UPLOAD_INPUT_ACCEPT: Record<UploadAccept, string> = {
  image: 'image/jpeg,image/png,image/webp',
  pdf: 'application/pdf,.pdf',
  video: 'video/mp4,video/webm',
};

export const UPLOAD_MAX_SIZE_MB: Record<UploadAccept, number> = {
  image: 5,
  pdf: 20,
  video: 100,
};

export class UploadError extends Error {}

export async function uploadToServer(
  file: File,
  options: { module: string; accept: UploadAccept; maxSizeMb?: number },
): Promise<string> {
  const limit = options.maxSizeMb ?? UPLOAD_MAX_SIZE_MB[options.accept];
  if (file.size > limit * 1024 * 1024) {
    throw new UploadError(`文件大小不能超过 ${limit}MB`);
  }
  const fd = new FormData();
  fd.append('file', file);
  let res: Response;
  try {
    res = await fetch(
      `/api/upload?module=${encodeURIComponent(options.module)}&accept=${options.accept}`,
      { method: 'POST', body: fd },
    );
  } catch {
    throw new UploadError('上传失败，请重试');
  }
  const data = (await res.json().catch(() => ({}))) as {
    url?: string;
    error?: string;
  };
  if (!res.ok || !data.url) {
    throw new UploadError(data.error ?? '上传失败');
  }
  return data.url;
}
