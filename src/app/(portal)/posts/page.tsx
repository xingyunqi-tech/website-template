import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Pagination } from '@/components/Pagination';
import { PostCardGrid } from '@/components/PostCard';
import { api } from '@/lib/trpc/server';
import styles from './index.module.scss';
import { PostsSkeleton } from './posts-skeleton';

const PAGE_SIZE = 9;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}): Promise<Metadata> {
  const page = parsePage((await searchParams).page);
  return {
    title: page && page > 1 ? `Posts - Page ${page}` : 'Posts',
    alternates: {
      canonical: page && page > 1 ? `/posts?page=${page}` : '/posts',
    },
  };
}

function parsePage(raw: string | string[] | undefined): number | null {
  if (raw === undefined) return 1;
  if (typeof raw !== 'string' || !/^[1-9]\d{0,3}$/.test(raw)) return null;
  return Number(raw);
}

export default async function PostsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const page = parsePage((await searchParams).page);
  if (page === null) notFound();

  return (
    <section className={styles.page}>
      <header className={styles.head}>
        <h1 className={styles.title}>Posts</h1>
        <p className={styles.subtitle}>News, insights and updates.</p>
      </header>
      <Suspense fallback={<PostsSkeleton />} key={page}>
        <PostsGrid page={page} />
      </Suspense>
    </section>
  );
}

async function PostsGrid({ page }: { page: number }) {
  const { items, total } = await api.posts.paged({
    page,
    pageSize: PAGE_SIZE,
  });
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
