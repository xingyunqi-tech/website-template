import Link from 'next/link';
import shared from '../shared.module.scss';
import type { HeroConfig } from '../types';
import styles from './index.module.scss';

export function HomeHero({
  eyebrow,
  title,
  subtitle,
  backgroundImage,
  primaryText,
  primaryHref,
  secondaryText,
  secondaryHref,
}: HeroConfig) {
  return (
    <section className={styles.hero} data-chapter="0">
      {backgroundImage && (
        <div
          aria-hidden
          className={styles.image}
          style={{ backgroundImage: `url(${JSON.stringify(backgroundImage)})` }}
        />
      )}
      <div className={styles.content}>
        {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
        {title && <h1 className={styles.title}>{title}</h1>}
        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        <div className={styles.actions}>
          {primaryText && primaryHref && (
            <Link className={shared.btnPrimary} href={primaryHref}>
              {primaryText}
              <span aria-hidden>→</span>
            </Link>
          )}
          {secondaryText && secondaryHref && (
            <Link className={shared.btnGhost} href={secondaryHref}>
              {secondaryText}
            </Link>
          )}
        </div>
      </div>
      <div aria-hidden className={styles.scrollHint}>
        <span className={styles.mouse}>
          <span />
        </span>
        Scroll
      </div>
    </section>
  );
}
