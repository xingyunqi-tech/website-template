import styles from '../../page.module.scss';

const PLACEHOLDERS = Array.from({ length: 6 }, (_, i) => i);

export function PostsSkeleton() {
  return (
    <ul aria-hidden className={styles.skeletonGrid}>
      {PLACEHOLDERS.map((i) => (
        <li key={i}>
          <div className={`${styles.skeletonBlock} ${styles.skeletonCover}`} />
          <div className={`${styles.skeletonBlock} ${styles.skeletonDate}`} />
          <div className={`${styles.skeletonBlock} ${styles.skeletonTitle}`} />
          <div className={`${styles.skeletonBlock} ${styles.skeletonLine}`} />
        </li>
      ))}
    </ul>
  );
}
