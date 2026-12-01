import type { Metadata } from 'next';
import { getQueryClient, HydrateClient, trpc } from '@/lib/trpc/server';
import { PostList } from './post-list';

export const metadata: Metadata = {
  title: 'Posts',
};

export default async function PostsPage() {
  await getQueryClient().prefetchQuery(trpc.posts.list.queryOptions({}));
  return (
    <HydrateClient>
      <section className="mx-auto max-w-5xl px-6 py-24">
        <h1 className="text-4xl font-semibold">Posts</h1>
        <PostList />
      </section>
    </HydrateClient>
  );
}
