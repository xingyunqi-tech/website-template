import type { CSSProperties } from 'react';
import { Reveal } from '../Reveal';
import shared from '../shared.module.scss';
import type { FeaturesConfig } from '../types';
import styles from './index.module.scss';
import { Spotlight } from './Spotlight';

interface FeatureItem {
  title: string;
  description: string;
  icon?: string;
}

export function HomeFeatures({
  title,
  subtitle,
  items = [],
}: FeaturesConfig & { items?: FeatureItem[] }) {
  const visible = items.filter((item) => item.title || item.description);
  if (visible.length === 0) return null;

  return (
    <section className={`${shared.section} ${styles.section}`}>
      <Reveal>
        {(title || subtitle) && (
          <div className={shared.sectionHead} data-reveal>
            {title && <h2 className={shared.sectionTitle}>{title}</h2>}
            {subtitle && <p className={shared.sectionSubtitle}>{subtitle}</p>}
          </div>
        )}
        <Spotlight className={styles.list}>
          {visible.map((item, idx) => (
            <li
              className={styles.cell}
              data-reveal
              key={`${item.title}-${idx}`}
              style={{ '--reveal-index': idx + 1 } as CSSProperties}
            >
              <div className={`${shared.glass} ${styles.card}`}>
                {item.icon ? (
                  <img alt="" className={styles.icon} src={item.icon} />
                ) : (
                  <span className={styles.index}>
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                )}
                <div className={styles.body}>
                  {item.title && <h3 className={styles.title}>{item.title}</h3>}
                  {item.description && (
                    <p className={styles.description}>{item.description}</p>
                  )}
                </div>
              </div>
            </li>
          ))}
        </Spotlight>
      </Reveal>
    </section>
  );
}
