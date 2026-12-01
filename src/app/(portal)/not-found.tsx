import Link from 'next/link';
import styles from './status-page.module.scss';

export default function PortalNotFound() {
  return (
    <section className={styles.page}>
      <div>
        <p className={styles.code}>404</p>
        <h1 className={styles.title}>Page not found</h1>
        <p className={styles.text}>
          The page you are looking for does not exist or has been moved.
        </p>
        <div className={styles.actions}>
          <Link className={styles.primary} href="/">
            Back to home
          </Link>
          <Link className={styles.secondary} href="/posts">
            Browse posts
          </Link>
        </div>
      </div>
    </section>
  );
}
