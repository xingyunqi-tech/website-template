import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Home',
};

export default function HomePage() {
  return (
    <section className="mx-auto max-w-5xl px-6 py-24">
      <h1 className="text-4xl font-semibold">Welcome</h1>
      <p className="mt-4 text-lg text-gray-600">
        This is the portal home page. Replace it with your own content.
      </p>
      <div className="mt-8 flex gap-4">
        <Link className="underline" href="/posts">
          Posts
        </Link>
        <Link className="underline" href="/contact">
          Contact
        </Link>
      </div>
    </section>
  );
}
