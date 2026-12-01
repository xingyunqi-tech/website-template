'use client';

import styles from './root-status.module.scss';

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <h1 className={styles.title}>Something went wrong</h1>
        <p className={styles.text}>
          Sorry, an unexpected error occurred while loading this page.
        </p>
        <button className={styles.action} onClick={reset} type="button">
          Try again
        </button>
      </div>
    </main>
  );
}
