import Link from 'next/link';
import { DEFAULT_LANG, type Lang, localizeHref } from '@/i18n/config';
import dayjs from '@/lib/dayjs';
import styles from './index.module.scss';

export interface PostCardData {
  id: number;
  slug: string;
  title: string;
  publishedAt: Date;
  coverImage: string | null;
  excerpt: string;
}

type Tone = 'light' | 'dark';

export function PostCard({
  post,
  tone = 'light',
  lang = DEFAULT_LANG,
}: {
  post: PostCardData;
  tone?: Tone;
  lang?: Lang;
}) {
  return (
    <Link
      className={`${styles.card} ${tone === 'dark' ? styles.dark : ''}`}
      href={localizeHref(`/posts/${post.slug}`, lang)}
    >
      <div className={styles.cover}>
        {post.coverImage ? (
          <img alt={post.title} src={post.coverImage} />
        ) : (
          // 没有封面图时只放装饰底纹；标题在下方已经有一遍
          <span aria-hidden className={styles.coverFallback} />
        )}
      </div>
      <time
        className={styles.date}
        dateTime={dayjs(post.publishedAt).toISOString()}
      >
        {dayjs(post.publishedAt).format('YYYY-MM-DD')}
      </time>
      <h3 className={styles.title}>{post.title}</h3>
      {post.excerpt && <p className={styles.excerpt}>{post.excerpt}</p>}
    </Link>
  );
}

export function PostCardGrid({
  posts,
  tone,
  lang,
}: {
  posts: PostCardData[];
  tone?: Tone;
  lang?: Lang;
}) {
  return (
    <ul className={styles.grid}>
      {posts.map((post) => (
        <li key={post.id}>
          <PostCard lang={lang} post={post} tone={tone} />
        </li>
      ))}
    </ul>
  );
}
