import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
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

type PostParams = Promise<{ slug: string }>;

async function getPostRow(slug: string) {
  return isValidSlug(slug) ? getPublishedPost(slug) : null;
}

export async function generateMetadata({
  params,
}: {
  params: PostParams;
}): Promise<Metadata> {
  const { slug } = await params;
  const row = await getPostRow(slug);
  if (!row) return { title: 'Posts' };

  const description = postExcerpt(row) || undefined;
  return {
    title: row.title,
    description,
    alternates: { canonical: `/posts/${row.slug}` },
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
  const { slug } = await params;
  const preview = isValidSlug(slug) && (await isAdminPreview());
  const row = preview ? await getPreviewPost(slug) : await getPostRow(slug);
  if (!row) notFound();
  const adjacent = await getAdjacentPosts(row.id);
  return (
    <>
      <PostDetailView adjacent={adjacent} post={row} />
      {preview && <PreviewBanner path={`/posts/${slug}`} />}
    </>
  );
}
