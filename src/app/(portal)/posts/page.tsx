import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Pagination } from '@/components/Pagination';
import { PostCardGrid } from '@/components/PostCard';
import { parseCategoryParam, parsePageParam } from '@/lib/portal-params';
import {
  getPostCategories,
  getPostsPage,
} from '@/server/services/portal-posts';
import { PostsSkeleton } from './_components/PostsSkeleton';
import styles from './page.module.scss';

const PAGE_SIZE = 9;

type PostsSearchParams = Promise<{
  page?: string | string[];
  category?: string | string[];
}>;

function postsPath(category: string | undefined, page = 1) {
  const params = new URLSearchParams();
  if (category) params.set('category', category);
  if (page > 1) params.set('page', String(page));
  const query = params.toString();
  return query ? `/posts?${query}` : '/posts';
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: PostsSearchParams;
}): Promise<Metadata> {
  const params = await searchParams;
  const page = parsePageParam(params.page) ?? 1;
  const category = parseCategoryParam(params.category) ?? undefined;
  return {
    title: page > 1 ? `Posts - Page ${page}` : 'Posts',
    alternates: { canonical: postsPath(category, page) },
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
  const params = await searchParams;
  const page = parsePageParam(params.page);
  const category = parseCategoryParam(params.category);
  if (page === null || category === null) notFound();
  const categories = await getPostCategories();
  if (category && !categories.some((c) => c.slug === category)) notFound();
  return (
    <>
      {categories.length > 0 && (
        <nav aria-label="Categories" className={styles.categories}>
          <Link
            aria-current={category ? undefined : 'page'}
            className={styles.category}
            href="/posts"
          >
            All
          </Link>
          {categories.map((c) => (
            <Link
              aria-current={category === c.slug ? 'page' : undefined}
              className={styles.category}
              href={postsPath(c.slug)}
              key={c.id}
            >
              {c.name}
            </Link>
          ))}
        </nav>
      )}
      <Suspense fallback={<PostsSkeleton />} key={`${category}-${page}`}>
        <PostsGrid category={category} page={page} />
      </Suspense>
    </>
  );
}

async function PostsGrid({
  page,
  category,
}: {
  page: number;
  category: string | undefined;
}) {
  const { items, total } = await getPostsPage(page, PAGE_SIZE, category);
  const totalPages = Math.ceil(total / PAGE_SIZE);
  if (page > 1 && page > totalPages) notFound();

  if (items.length === 0) {
    return <p className={styles.empty}>No posts yet.</p>;
  }

  return (
    <>
      <PostCardGrid posts={items} />
      <Pagination
        basePath={postsPath(category)}
        className={styles.pagination}
        currentPage={page}
        totalPages={totalPages}
      />
    </>
  );
}
