import { nanoid } from 'nanoid';
import { NextResponse } from 'next/server';

import { renewSession } from '@/server/better-auth/server';
import { isAdminEmail } from '@/server/services/admin-check';
import { uploadLimiter } from '@/server/services/rate-limiter';
import { uploadFile } from '@/server/services/storage';

const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_PDF_SIZE = 20 * 1024 * 1024; // 20MB
const MAX_VIDEO_SIZE = 100 * 1024 * 1024; // 100MB
const MAX_SIZE: Record<AcceptType, number> = {
  image: MAX_IMAGE_SIZE,
  pdf: MAX_PDF_SIZE,
  video: MAX_VIDEO_SIZE,
};
const FORMAT_ERROR: Record<AcceptType, string> = {
  image: '仅支持 jpg/png/webp 格式图片',
  pdf: '仅支持 PDF 格式文件',
  video: '仅支持 mp4/webm 格式视频',
};
const ALLOWED_MODULES = ['portal', 'misc'] as const;
const ACCEPT_TYPES = ['image', 'pdf', 'video'] as const;
type AcceptType = (typeof ACCEPT_TYPES)[number];

type DetectedFile = { ext: string; mime: string; kind: AcceptType };

// 通过文件头魔术字节判断真实格式，不依赖客户端提供的 MIME type
function detectFileType(buffer: Buffer): DetectedFile | null {
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg', kind: 'image' };
  }
  // PNG: 89 50 4E 47
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { ext: 'png', mime: 'image/png', kind: 'image' };
  }
  // WebP: RIFF....WEBP
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return { ext: 'webp', mime: 'image/webp', kind: 'image' };
  }
  // PDF: 25 50 44 46 2D ("%PDF-")
  if (
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46 &&
    buffer[4] === 0x2d
  ) {
    return { ext: 'pdf', mime: 'application/pdf', kind: 'pdf' };
  }
  // MP4: ....ftyp，排除 QuickTime（brand "qt  "）
  if (
    buffer.toString('latin1', 4, 8) === 'ftyp' &&
    buffer.toString('latin1', 8, 12) !== 'qt  '
  ) {
    return { ext: 'mp4', mime: 'video/mp4', kind: 'video' };
  }
  // WebM: 1A 45 DF A3
  if (
    buffer[0] === 0x1a &&
    buffer[1] === 0x45 &&
    buffer[2] === 0xdf &&
    buffer[3] === 0xa3
  ) {
    return { ext: 'webm', mime: 'video/webm', kind: 'video' };
  }
  return null;
}

export async function POST(request: Request) {
  const resHeaders = new Headers();
  const response = await handleUpload(request, resHeaders);
  for (const [name, value] of resHeaders) response.headers.append(name, value);
  return response;
}

async function handleUpload(request: Request, resHeaders: Headers) {
  try {
    // 仅 admin 可上传：先校验登录态，再校验邮箱白名单
    const session = await renewSession(request.headers, resHeaders);
    if (!session?.user) {
      return NextResponse.json({ error: '请先登录' }, { status: 401 });
    }
    if (!isAdminEmail(session.user.email)) {
      return NextResponse.json({ error: '无权限' }, { status: 403 });
    }
    const rateLimitKey = session.user.id;

    const rateCheck = await uploadLimiter.check(rateLimitKey);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error: `上传过于频繁，请 ${Math.ceil(rateCheck.retryAfterMs / 1000)} 秒后重试`,
        },
        { status: 429 },
      );
    }

    const formData = await request.formData();
    const file = formData.get('file');

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: '请选择文件' }, { status: 400 });
    }

    const url = new URL(request.url);
    const acceptParam = url.searchParams.get('accept') ?? 'image';
    const accept = ACCEPT_TYPES.includes(acceptParam as AcceptType)
      ? (acceptParam as AcceptType)
      : 'image';

    const maxSize = MAX_SIZE[accept];
    if (file.size > maxSize) {
      return NextResponse.json(
        {
          error: `文件大小不能超过 ${Math.floor(maxSize / 1024 / 1024)}MB`,
        },
        { status: 400 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    const detected = detectFileType(buffer);
    if (!detected || detected.kind !== accept) {
      return NextResponse.json(
        { error: FORMAT_ERROR[accept] },
        { status: 400 },
      );
    }

    const moduleParam = url.searchParams.get('module') ?? 'misc';
    const module = ALLOWED_MODULES.includes(
      moduleParam as (typeof ALLOWED_MODULES)[number],
    )
      ? moduleParam
      : 'misc';

    const fileName = `${Date.now()}-${nanoid()}.${detected.ext}`;
    // PDF 强制下载（避免浏览器内联渲染 + 潜在 PDF JS 引擎风险）；图片仍内联展示
    const downloadName = detected.kind === 'pdf' ? file.name : undefined;
    const fileUrl = await uploadFile(
      module,
      fileName,
      buffer,
      detected.mime,
      downloadName,
    );

    return NextResponse.json({ url: fileUrl, name: file.name });
  } catch (err) {
    console.error('[upload] 失败', err);
    return NextResponse.json({ error: '上传失败，请重试' }, { status: 500 });
  }
}
