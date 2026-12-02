import 'server-only';
import { eq } from 'drizzle-orm';
import { draftMode } from 'next/headers';
import { getSession } from '@/server/better-auth/server';
import { db } from '@/server/db';
import { pages, posts } from '@/server/db/schema';
import { isAdminEmail } from '@/server/services/admin-check';

export async function isAdminPreview(): Promise<boolean> {
  if (!(await draftMode()).isEnabled) return false;
  const session = await getSession();
  return !!session?.user && isAdminEmail(session.user.email);
}

export async function getPreviewPost(slug: string) {
  const [row] = await db
    .select()
    .from(posts)
    .where(eq(posts.slug, slug))
    .limit(1);
  return row ?? null;
}

export async function getPreviewPage(slug: string) {
  const [row] = await db
    .select()
    .from(pages)
    .where(eq(pages.slug, slug))
    .limit(1);
  return row ?? null;
}
