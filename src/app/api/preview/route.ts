import { draftMode } from 'next/headers';
import { redirect } from 'next/navigation';
import { NextResponse } from 'next/server';
import { isValidSlug } from '@/lib/slug';
import { getSession } from '@/server/better-auth/server';
import { isAdminEmail } from '@/server/services/admin-check';

const PREVIEW_PATHS = {
  post: (slug: string) => `/posts/${slug}`,
  page: (slug: string) => `/${slug}`,
} as const;

export async function GET(request: Request) {
  const session = await getSession();
  if (!session?.user || !isAdminEmail(session.user.email)) {
    return NextResponse.json({ error: '无权限' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type');
  const slug = searchParams.get('slug') ?? '';
  if ((type !== 'post' && type !== 'page') || !isValidSlug(slug)) {
    return NextResponse.json({ error: '参数错误' }, { status: 400 });
  }

  (await draftMode()).enable();
  redirect(PREVIEW_PATHS[type](slug));
}
