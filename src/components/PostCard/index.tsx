import Link from 'next/link';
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

export function PostCard({ post }: { post: PostCardData }) {
  return (
    <Link className={styles.card} href={`/posts/${post.slug}`}>
      <div className={styles.cover}>
        {post.coverImage ? (
          <img alt={post.title} src={post.coverImage} />
        ) : (
          <span className={styles.coverFallback}>{post.title}</span>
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

export function PostCardGrid({ posts }: { posts: PostCardData[] }) {
  return (
    <ul className={styles.grid}>
      {posts.map((post) => (
        <li key={post.id}>
          <PostCard post={post} />
        </li>
      ))}
    </ul>
  );
}
