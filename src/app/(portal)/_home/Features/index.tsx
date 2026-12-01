import shared from '../shared.module.scss';
import type { FeaturesConfig } from '../types';
import styles from './index.module.scss';

export function HomeFeatures({ title, subtitle, items = [] }: FeaturesConfig) {
  const visible = items.filter((item) => item.title || item.description);
  if (visible.length === 0) return null;

  return (
    <section className={shared.section}>
      {(title || subtitle) && (
        <div className={shared.sectionHead}>
          {title && <h2 className={shared.sectionTitle}>{title}</h2>}
          {subtitle && <p className={shared.sectionSubtitle}>{subtitle}</p>}
        </div>
      )}
      <ul className={styles.grid}>
        {visible.map((item, idx) => (
          <li className={styles.card} key={`${item.title}-${idx}`}>
            {item.icon ? (
              <img alt="" className={styles.icon} src={item.icon} />
            ) : (
              <span className={styles.index}>
                {String(idx + 1).padStart(2, '0')}
              </span>
            )}
            {item.title && <h3 className={styles.title}>{item.title}</h3>}
            {item.description && (
              <p className={styles.description}>{item.description}</p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
