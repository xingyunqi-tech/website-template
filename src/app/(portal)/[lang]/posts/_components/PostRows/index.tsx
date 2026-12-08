import Link from 'next/link';
import type { PostCardData } from '@/components/PostCard';
import { type Lang, localizeHref } from '@/i18n/config';
import dayjs from '@/lib/dayjs';
import styles from './index.module.scss';

/**
 * 动态列表：一篇一行的条目，偏阅读。
 * 第一行放大做头条；悬停时整行提亮、箭头转向。
 */
export function PostRows({
  posts,
  lang,
  lead = false,
}: {
  posts: PostCardData[];
  lang: Lang;
  /** 第一行是否放大为头条（一般只在第一页） */
  lead?: boolean;
}) {
  return (
    <ul className={`${styles.rows} ${lead ? styles.withLead : ''}`}>
      {posts.map((post, idx) => (
        <li key={post.id}>
          <Link
            className={styles.row}
            href={localizeHref(`/posts/${post.slug}`, lang)}
          >
            <span className={styles.meta}>
              <span className={styles.no}>
                {String(idx + 1).padStart(2, '0')}
              </span>
              <time dateTime={dayjs(post.publishedAt).toISOString()}>
                {dayjs(post.publishedAt).format('YYYY-MM-DD')}
              </time>
            </span>
            <span className={styles.text}>
              <span className={styles.title}>{post.title}</span>
              {post.excerpt && (
                <span className={styles.excerpt}>{post.excerpt}</span>
              )}
            </span>
            <span aria-hidden className={styles.arrow}>
              →
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
