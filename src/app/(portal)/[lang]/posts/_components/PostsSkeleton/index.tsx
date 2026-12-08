import styles from '../../page.module.scss';

const PLACEHOLDERS = Array.from({ length: 6 }, (_, i) => i);

/** 列表加载中的占位：形状与一行一条的文章条目一致，加载完成时不跳动 */
export function PostsSkeleton() {
  return (
    <ul aria-hidden className={styles.skeletonRows}>
      {PLACEHOLDERS.map((i) => (
        <li className={styles.skeletonRow} key={i}>
          <div className={`${styles.skeletonBlock} ${styles.skeletonMeta}`} />
          <div className={styles.skeletonText}>
            <div
              className={`${styles.skeletonBlock} ${styles.skeletonTitle}`}
            />
            <div className={`${styles.skeletonBlock} ${styles.skeletonLine}`} />
          </div>
          <div className={`${styles.skeletonBlock} ${styles.skeletonArrow}`} />
        </li>
      ))}
    </ul>
  );
}
