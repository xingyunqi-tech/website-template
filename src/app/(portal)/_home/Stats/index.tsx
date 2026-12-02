import type { CSSProperties } from 'react';
import { Reveal } from '../Reveal';
import shared from '../shared.module.scss';
import type { StatItem } from '../types';
import { CountUp } from './CountUp';
import styles from './index.module.scss';

export function HomeStats({ items }: { items: StatItem[] }) {
  const visible = items.filter((item) => item.value);
  if (visible.length === 0) return null;

  return (
    <section className={styles.stats} data-chapter="2">
      <Reveal>
        <ul className={`${shared.glass} ${styles.list}`} data-reveal>
          {visible.map((item, idx) => (
            <li
              className={styles.item}
              data-reveal
              key={`${item.value}-${idx}`}
              style={{ '--reveal-index': idx + 1 } as CSSProperties}
            >
              <span className={styles.value}>
                <CountUp value={item.value} />
              </span>
              {item.label && <span className={styles.label}>{item.label}</span>}
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
