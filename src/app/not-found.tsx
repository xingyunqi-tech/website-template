import Link from 'next/link';
import styles from './root-status.module.scss';

export default function NotFoundPage() {
  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <h1 className={styles.title}>404</h1>
        <p className={styles.text}>Page not found</p>
        <Link className={styles.action} href="/">
          Back to home
        </Link>
      </div>
    </main>
  );
}
