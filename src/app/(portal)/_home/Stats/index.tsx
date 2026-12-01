import type { StatItem } from '../types';
import styles from './index.module.scss';

export function HomeStats({ items }: { items: StatItem[] }) {
  const visible = items.filter((item) => item.value);
  if (visible.length === 0) return null;

  return (
    <section className={styles.stats}>
      <ul className={styles.list}>
        {visible.map((item, idx) => (
          <li className={styles.item} key={`${item.value}-${idx}`}>
            <span className={styles.value}>{item.value}</span>
            {item.label && <span className={styles.label}>{item.label}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
