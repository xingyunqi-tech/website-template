import styles from './index.module.scss';

interface Props {
  /** 两位序号，如 01 */
  index?: string;
  kicker?: string;
  title?: string;
  subtitle?: string;
  /** 去掉自带的内边距，由外层容器决定位置 */
  flush?: boolean;
}

/** 内页页头：小标题、超大标题与副标题 */
export function PageHero({
  index,
  kicker,
  title,
  subtitle,
  flush = false,
}: Props) {
  return (
    <header className={`${styles.hero} ${flush ? styles.flush : ''}`}>
      {(index || kicker) && (
        <p className={styles.kicker}>
          {[index, kicker].filter(Boolean).join(' — ')}
        </p>
      )}
      {title && <h1 className={styles.title}>{title}</h1>}
      {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
    </header>
  );
}
