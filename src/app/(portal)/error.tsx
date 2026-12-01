'use client';

import Link from 'next/link';
import styles from './status-page.module.scss';

export default function PortalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className={styles.page}>
      <div>
        <p className={styles.code}>Oops</p>
        <h1 className={styles.title}>Something went wrong</h1>
        <p className={styles.text}>
          An unexpected error occurred while loading this page. Please try
          again.
        </p>
        <div className={styles.actions}>
          <button className={styles.primary} onClick={reset} type="button">
            Try again
          </button>
          <Link className={styles.secondary} href="/">
            Back to home
          </Link>
        </div>
      </div>
    </section>
  );
}
