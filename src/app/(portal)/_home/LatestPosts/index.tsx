import Link from 'next/link';
import { PostCardGrid } from '@/components/PostCard';
import { postExcerpt } from '@/lib/post-excerpt';
import type { posts } from '@/server/db/schema';
import shared from '../shared.module.scss';
import styles from './index.module.scss';

type PostRow = typeof posts.$inferSelect;

export function HomeLatestPosts({
  title,
  posts: items,
}: {
  title?: string;
  posts: PostRow[];
}) {
  return (
    <section className={`${shared.section} ${styles.wrap}`}>
      <div className={styles.head}>
        {title && <h2 className={shared.sectionTitle}>{title}</h2>}
        <Link className={styles.more} href="/posts">
          View all <span aria-hidden>→</span>
        </Link>
      </div>
      <PostCardGrid
        posts={items.map((p) => ({
          id: p.id,
          slug: p.slug,
          title: p.title,
          publishedAt: p.publishedAt,
          coverImage: p.coverImage,
          excerpt: postExcerpt(p, 120),
        }))}
      />
    </section>
  );
}
