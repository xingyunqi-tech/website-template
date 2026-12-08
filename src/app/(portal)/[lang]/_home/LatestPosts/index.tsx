import Link from 'next/link';
import { PostCardGrid } from '@/components/PostCard';
import { type Lang, localizeHref } from '@/i18n/config';
import { localizeContent } from '@/lib/localize-content';
import { postExcerpt } from '@/lib/post-excerpt';
import type { posts } from '@/server/db/schema';
import { Reveal } from '../Reveal';
import shared from '../shared.module.scss';
import styles from './index.module.scss';

type PostRow = typeof posts.$inferSelect;

export function HomeLatestPosts({
  title,
  moreText,
  lang,
  posts: items,
}: {
  title?: string;
  moreText: string;
  lang: Lang;
  posts: PostRow[];
}) {
  return (
    <section className={`${shared.section} ${styles.wrap}`}>
      <Reveal>
        <div className={styles.head} data-reveal>
          {title && <h2 className={shared.sectionTitle}>{title}</h2>}
          <Link className={styles.more} href={localizeHref('/posts', lang)}>
            {moreText} <span aria-hidden>→</span>
          </Link>
        </div>
        <div data-reveal>
          <PostCardGrid
            lang={lang}
            posts={items.map((stored) => {
              const p = localizeContent(stored, lang);
              return {
                id: p.id,
                slug: p.slug,
                title: p.title,
                publishedAt: p.publishedAt,
                coverImage: p.coverImage,
                excerpt: postExcerpt(p, 120),
              };
            })}
            tone="dark"
          />
        </div>
      </Reveal>
    </section>
  );
}
