import styles from './index.module.scss';

interface Props {
  /** 两位序号，如 01 */
  index?: string;
  kicker?: string;
  title?: string;
  subtitle?: string;
}

/** 内页页头：小标题、超大标题与副标题 */
export function PageHero({ index, kicker, title, subtitle }: Props) {
  return (
    <header className={styles.hero}>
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
