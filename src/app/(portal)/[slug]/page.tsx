import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import SafeHtml from '@/components/SafeHtml';
import { postExcerpt } from '@/lib/post-excerpt';
import { isValidSlug } from '@/lib/slug';
import { getPublishedPage } from '@/server/services/portal-pages';
import {
  getPreviewPage,
  isAdminPreview,
} from '@/server/services/portal-preview';
import { PreviewBanner } from '../_components/PreviewBanner';
import styles from './page.module.scss';

type PageParams = Promise<{ slug: string }>;

async function getPageRow(slug: string) {
  return isValidSlug(slug) ? getPublishedPage(slug) : null;
}

export async function generateMetadata({
  params,
}: {
  params: PageParams;
}): Promise<Metadata> {
  const { slug } = await params;
  const row = await getPageRow(slug);
  if (!row) return {};
  return {
    title: row.title,
    description: postExcerpt(row) || undefined,
    alternates: { canonical: `/${row.slug}` },
  };
}

export default function SinglePage({ params }: { params: PageParams }) {
  return (
    <Suspense>
      <SinglePageContent params={params} />
    </Suspense>
  );
}

async function SinglePageContent({ params }: { params: PageParams }) {
  const { slug } = await params;
  const preview = isValidSlug(slug) && (await isAdminPreview());
  const row = preview ? await getPreviewPage(slug) : await getPageRow(slug);
  if (!row) notFound();
  return (
    <article className={styles.article}>
      <h1 className={styles.title}>{row.title}</h1>
      {row.content && (
        <SafeHtml className={`rich-text ${styles.body}`} html={row.content} />
      )}
      {preview && <PreviewBanner path={`/${slug}`} />}
    </article>
  );
}
