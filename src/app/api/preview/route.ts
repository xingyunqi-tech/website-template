import { draftMode } from 'next/headers';
import { NextResponse } from 'next/server';
import { isValidSlug } from '@/lib/slug';
import { auth } from '@/server/better-auth';
import { isAdminEmail } from '@/server/services/admin-check';

const PREVIEW_PATHS = {
  post: (slug: string) => `/posts/${slug}`,
  page: (slug: string) => `/${slug}`,
} as const;

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user || !isAdminEmail(session.user.email)) {
    return NextResponse.json({ error: '无权限' }, { status: 403 });
  }

  const url = new URL(request.url);
  const type = url.searchParams.get('type');
  const slug = url.searchParams.get('slug') ?? '';
  if ((type !== 'post' && type !== 'page') || !isValidSlug(slug)) {
    return NextResponse.json({ error: '参数错误' }, { status: 400 });
  }

  (await draftMode()).enable();
  return NextResponse.redirect(new URL(PREVIEW_PATHS[type](slug), url));
}
