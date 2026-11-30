'use client';

import dayjs from 'dayjs';
import Link from 'next/link';
import { useState } from 'react';
import { Pagination } from '@/components/Pagination';
import { api } from '@/lib/trpc/react';

const PAGE_SIZE = 10;

export function PostList() {
  const { data: items = [], isLoading } = api.posts.list.useQuery({});
  const [page, setPage] = useState(1);
  const totalPages = Math.ceil(items.length / PAGE_SIZE);
  const pageItems = items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  if (isLoading) return null;

  if (items.length === 0) {
    return <p className="mt-8 text-gray-500">No posts yet.</p>;
  }

  return (
    <>
      <ul className="mt-8 divide-y divide-gray-200">
        {pageItems.map((item) => (
          <li className="py-6" key={item.id}>
            <Link
              className="text-xl hover:underline"
              href={`/posts/${item.id}`}
            >
              {item.title}
            </Link>
            <p className="mt-2 text-sm text-gray-500">
              {dayjs(item.publishedAt).format('YYYY-MM-DD')}
            </p>
          </li>
        ))}
      </ul>
      <Pagination
        className="mt-12"
        currentPage={page}
        onPageChange={setPage}
        totalPages={totalPages}
      />
    </>
  );
}
