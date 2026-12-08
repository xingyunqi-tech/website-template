import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import SafeHtml from '@/components/SafeHtml';
import { DEFAULT_LANG, isLang, localizeHref } from '@/i18n/config';
import { pageAlternates } from '@/i18n/metadata';
import { localizeContent } from '@/lib/localize-content';
import { postExcerpt } from '@/lib/post-excerpt';
import { isValidSlug } from '@/lib/slug';
import { getPublishedPage } from '@/server/services/portal-pages';
import {
  getPreviewPage,
  isAdminPreview,
} from '@/server/services/portal-preview';
import { PreviewBanner } from '../_components/PreviewBanner';
import styles from './page.module.scss';

type PageParams = Promise<{ lang: string; slug: string }>;

async function getPageRow(slug: string) {
  return isValidSlug(slug) ? getPublishedPage(slug) : null;
}

export async function generateMetadata({
  params,
}: {
  params: PageParams;
}): Promise<Metadata> {
  const { lang: rawLang, slug } = await params;
  const lang = isLang(rawLang) ? rawLang : DEFAULT_LANG;
  const stored = await getPageRow(slug);
  if (!stored) return {};
  const row = localizeContent(stored, lang);
  return {
    title: row.title,
    description: postExcerpt(row) || undefined,
    alternates: pageAlternates(`/${row.slug}`, lang),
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
  const { lang, slug } = await params;
  if (!isLang(lang)) notFound();
  const preview = isValidSlug(slug) && (await isAdminPreview());
  const stored = preview ? await getPreviewPage(slug) : await getPageRow(slug);
  if (!stored) notFound();
  const row = localizeContent(stored, lang);
  return (
    <article className={styles.article}>
      <h1 className={styles.title}>{row.title}</h1>
      {row.content && (
        <SafeHtml className={`rich-text ${styles.body}`} html={row.content} />
      )}
      {preview && <PreviewBanner path={localizeHref(`/${slug}`, lang)} />}
    </article>
  );
}
