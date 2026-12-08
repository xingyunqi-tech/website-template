import Link from 'next/link';
import SafeHtml from '@/components/SafeHtml';
import { type Lang, localizeHref } from '@/i18n/config';
import { getMessages } from '@/i18n/messages';
import dayjs from '@/lib/dayjs';
import type { posts } from '@/server/db/schema';
import { BackLink } from '../BackLink';
import styles from './index.module.scss';

type PostRow = typeof posts.$inferSelect;
type AdjacentPost = { id: number; slug: string; title: string } | null;

export default function PostDetailView({
  post,
  adjacent,
  isCase = false,
  lang,
}: {
  /** 案例文章：返回链接指向案例页 */
  isCase?: boolean;
  lang: Lang;
  post: PostRow;
  adjacent: { prev: AdjacentPost; next: AdjacentPost };
}) {
  const t = getMessages(lang).posts;
  return (
    <article className={styles.article}>
      <header className={styles.head}>
        <BackLink
          className={styles.back}
          href={localizeHref(isCase ? '/cases' : '/posts', lang)}
        >
          {isCase ? t.backToCases : t.back}
        </BackLink>
        <time
          className={styles.date}
          dateTime={dayjs(post.publishedAt).toISOString()}
        >
          {dayjs(post.publishedAt).format('YYYY-MM-DD')}
        </time>
        <h1 className={styles.title}>{post.title}</h1>
        {post.summary && <p className={styles.summary}>{post.summary}</p>}
      </header>

      {post.coverImage && (
        <img alt={post.title} className={styles.cover} src={post.coverImage} />
      )}

      {post.content && (
        <SafeHtml className={`rich-text ${styles.body}`} html={post.content} />
      )}

      {(adjacent.prev || adjacent.next) && (
        <nav aria-label={t.more} className={styles.adjacent}>
          {adjacent.prev ? (
            <Link
              className={styles.adjacentItem}
              href={localizeHref(`/posts/${adjacent.prev.slug}`, lang)}
            >
              <span className={styles.adjacentLabel}>{t.older}</span>
              <span className={styles.adjacentTitle}>
                {adjacent.prev.title}
              </span>
            </Link>
          ) : (
            <span />
          )}
          {adjacent.next && (
            <Link
              className={`${styles.adjacentItem} ${styles.alignEnd}`}
              href={localizeHref(`/posts/${adjacent.next.slug}`, lang)}
            >
              <span className={styles.adjacentLabel}>{t.newer}</span>
              <span className={styles.adjacentTitle}>
                {adjacent.next.title}
              </span>
            </Link>
          )}
        </nav>
      )}
    </article>
  );
}
