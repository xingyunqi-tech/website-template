import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Pagination } from '@/components/Pagination';
import { PostCardGrid } from '@/components/PostCard';
import { parsePageParam } from '@/lib/portal-params';
import { getPostsPage } from '@/server/services/portal-posts';
import { PostsSkeleton } from './_components/PostsSkeleton';
import styles from './page.module.scss';

const PAGE_SIZE = 9;

type PostsSearchParams = Promise<{ page?: string | string[] }>;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: PostsSearchParams;
}): Promise<Metadata> {
  const page = parsePageParam((await searchParams).page);
  return {
    title: page && page > 1 ? `Posts - Page ${page}` : 'Posts',
    alternates: {
      canonical: page && page > 1 ? `/posts?page=${page}` : '/posts',
    },
  };
}

export default function PostsPage({
  searchParams,
}: {
  searchParams: PostsSearchParams;
}) {
  return (
    <section className={styles.page}>
      <header className={styles.head}>
        <h1 className={styles.title}>Posts</h1>
        <p className={styles.subtitle}>News, insights and updates.</p>
      </header>
      <Suspense fallback={<PostsSkeleton />}>
        <PostsResults searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function PostsResults({
  searchParams,
}: {
  searchParams: PostsSearchParams;
}) {
  const page = parsePageParam((await searchParams).page);
  if (page === null) notFound();
  return (
    <Suspense fallback={<PostsSkeleton />} key={page}>
      <PostsGrid page={page} />
    </Suspense>
  );
}

async function PostsGrid({ page }: { page: number }) {
  const { items, total } = await getPostsPage(page, PAGE_SIZE);
  const totalPages = Math.ceil(total / PAGE_SIZE);
  if (page > 1 && page > totalPages) notFound();

  if (items.length === 0) {
    return <p className={styles.empty}>No posts yet.</p>;
  }

  return (
    <>
      <PostCardGrid posts={items} />
      <Pagination
        basePath="/posts"
        className={styles.pagination}
        currentPage={page}
        totalPages={totalPages}
      />
    </>
  );
}
