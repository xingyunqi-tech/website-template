import dayjs from 'dayjs';
import SafeHtml from '@/components/SafeHtml';
import type { posts } from '@/server/db/schema';
import { BackLink } from './back-link';

type PostRow = typeof posts.$inferSelect;

export default function PostDetailView({ post }: { post: PostRow }) {
  return (
    <article className="mx-auto max-w-3xl px-6 py-24">
      <h1 className="text-4xl font-semibold">{post.title}</h1>
      <p className="mt-4 text-sm text-gray-500">
        {dayjs(post.publishedAt).format('YYYY-MM-DD')}
      </p>
      {post.content && (
        <SafeHtml className="rich-text mt-10 text-lg" html={post.content} />
      )}
      <BackLink className="mt-12 inline-block underline">
        ← Back to Posts
      </BackLink>
    </article>
  );
}
