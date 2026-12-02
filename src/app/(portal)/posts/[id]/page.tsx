import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { parsePostId } from '@/lib/portal-params';
import { postExcerpt } from '@/lib/post-excerpt';
import {
  getAdjacentPosts,
  getPublishedPost,
} from '@/server/services/portal-posts';
import PostDetailView from './_components/PostDetailView';

type PostParams = Promise<{ id: string }>;

async function getPostRow(rawId: string) {
  const id = parsePostId(rawId);
  return id === null ? null : getPublishedPost(id);
}

export async function generateMetadata({
  params,
}: {
  params: PostParams;
}): Promise<Metadata> {
  const { id } = await params;
  const row = await getPostRow(id);
  if (!row) return { title: 'Posts' };

  const description = postExcerpt(row) || undefined;
  return {
    title: row.title,
    description,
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
  const { id } = await params;
  const row = await getPostRow(id);
  if (!row) notFound();
  const adjacent = await getAdjacentPosts(row.id);
  return <PostDetailView adjacent={adjacent} post={row} />;
}
