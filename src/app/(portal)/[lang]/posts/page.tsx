import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Pagination } from '@/components/Pagination';
import { PostCardGrid } from '@/components/PostCard';
import { type Lang, localizeHref } from '@/i18n/config';
import { getMessages } from '@/i18n/messages';
import { pageAlternates } from '@/i18n/metadata';
import { type LangParams, resolveLang } from '@/i18n/params';
import { localizeName } from '@/lib/localize-content';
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
  params: routeParams,
  searchParams,
}: {
  params: LangParams;
  searchParams: PostsSearchParams;
}): Promise<Metadata> {
  const lang = await resolveLang(routeParams);
  const t = getMessages(lang).posts;
  const params = await searchParams;
  const page = parsePageParam(params.page) ?? 1;
  const category = parseCategoryParam(params.category) ?? undefined;
  return {
    title: page > 1 ? t.pageTitle.replace('{page}', String(page)) : t.title,
    alternates: pageAlternates(postsPath(category, page), lang),
  };
}

export default function PostsPage(props: {
  params: LangParams;
  searchParams: PostsSearchParams;
}) {
  return (
    <Suspense>
      <Posts {...props} />
    </Suspense>
  );
}

async function Posts({
  params,
  searchParams,
}: {
  params: LangParams;
  searchParams: PostsSearchParams;
}) {
  const lang = await resolveLang(params);
  const t = getMessages(lang).posts;
  return (
    <section className={styles.page}>
      <header className={styles.head}>
        <h1 className={styles.title}>{t.title}</h1>
        <p className={styles.subtitle}>{t.subtitle}</p>
      </header>
      <Suspense fallback={<PostsSkeleton />}>
        <PostsResults lang={lang} searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function PostsResults({
  lang,
  searchParams,
}: {
  lang: Lang;
  searchParams: PostsSearchParams;
}) {
  const t = getMessages(lang).posts;
  const params = await searchParams;
  const page = parsePageParam(params.page);
  const category = parseCategoryParam(params.category);
  if (page === null || category === null) notFound();
  const categories = await getPostCategories();
  if (category && !categories.some((c) => c.slug === category)) notFound();
  return (
    <>
      {categories.length > 0 && (
        <nav aria-label={t.categories} className={styles.categories}>
          <Link
            aria-current={category ? undefined : 'page'}
            className={styles.category}
            href={localizeHref('/posts', lang)}
          >
            {t.all}
          </Link>
          {categories.map((c) => (
            <Link
              aria-current={category === c.slug ? 'page' : undefined}
              className={styles.category}
              href={localizeHref(postsPath(c.slug), lang)}
              key={c.id}
            >
              {localizeName(c, lang)}
            </Link>
          ))}
        </nav>
      )}
      <Suspense fallback={<PostsSkeleton />} key={`${category}-${page}`}>
        <PostsGrid category={category} lang={lang} page={page} />
      </Suspense>
    </>
  );
}

async function PostsGrid({
  page,
  category,
  lang,
}: {
  page: number;
  category: string | undefined;
  lang: Lang;
}) {
  const messages = getMessages(lang);
  const { items, total } = await getPostsPage(page, PAGE_SIZE, category, lang);
  const totalPages = Math.ceil(total / PAGE_SIZE);
  if (page > 1 && page > totalPages) notFound();

  if (items.length === 0) {
    return <p className={styles.empty}>{messages.posts.empty}</p>;
  }

  return (
    <>
      <PostCardGrid lang={lang} posts={items} />
      <Pagination
        basePath={localizeHref(postsPath(category), lang)}
        className={styles.pagination}
        currentPage={page}
        labels={messages.pagination}
        totalPages={totalPages}
      />
    </>
  );
}
