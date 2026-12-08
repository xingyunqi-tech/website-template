import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { isLang, localizeHref } from '@/i18n/config';
import { getMessages } from '@/i18n/messages';
import { pageAlternates } from '@/i18n/metadata';
import { postExcerpt } from '@/lib/post-excerpt';
import { isValidSlug } from '@/lib/slug';
import {
  getAdjacentPosts,
  getPublishedPost,
} from '@/server/services/portal-posts';
import {
  getPreviewPost,
  isAdminPreview,
} from '@/server/services/portal-preview';
import { PreviewBanner } from '../../_components/PreviewBanner';
import PostDetailView from './_components/PostDetailView';

type PostParams = Promise<{ lang: string; slug: string }>;

async function getPostRow(slug: string) {
  return isValidSlug(slug) ? getPublishedPost(slug) : null;
}

export async function generateMetadata({
  params,
}: {
  params: PostParams;
}): Promise<Metadata> {
  const { lang: rawLang, slug } = await params;
  const lang = isLang(rawLang) ? rawLang : 'zh';
  const row = await getPostRow(slug);
  if (!row) return { title: getMessages(lang).posts.title };

  const description = postExcerpt(row) || undefined;
  return {
    title: row.title,
    description,
    alternates: pageAlternates(`/posts/${row.slug}`, lang),
    openGraph: {
      title: row.title,
      description,
      type: 'article',
      publishedTime: row.publishedAt.toISOString(),
      images: row.coverImage ? [{ url: row.coverImage }] : undefined,
    },
  };
}

export default function PostDetailPage({ params }: { params: PostParams }) {
  return (
    <Suspense>
      <PostDetail params={params} />
    </Suspense>
  );
}

async function PostDetail({ params }: { params: PostParams }) {
  const { lang: rawLang, slug } = await params;
  if (!isLang(rawLang)) notFound();
  const lang = rawLang;
  const preview = isValidSlug(slug) && (await isAdminPreview());
  const row = preview ? await getPreviewPost(slug) : await getPostRow(slug);
  if (!row) notFound();
  const adjacent = await getAdjacentPosts(row.id);
  return (
    <>
      <PostDetailView adjacent={adjacent} lang={lang} post={row} />
      {preview && <PreviewBanner path={localizeHref(`/posts/${slug}`, lang)} />}
    </>
  );
}
