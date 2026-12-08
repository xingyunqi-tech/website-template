import Link from 'next/link';
import { Chapter } from '../Chapter';
import shared from '../shared.module.scss';
import type { HeroConfig } from '../types';
import styles from './index.module.scss';

export function HomeHero({
  eyebrow,
  title,
  tagline,
  subtitle,
  backgroundImage,
  primaryText,
  primaryHref,
  secondaryText,
  secondaryHref,
}: HeroConfig) {
  return (
    <Chapter className={styles.hero} fadeIn={false} index={0}>
      {backgroundImage && (
        <div
          aria-hidden
          className={styles.image}
          style={{ backgroundImage: `url(${JSON.stringify(backgroundImage)})` }}
        />
      )}
      <div className={styles.head}>
        {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
        {title && <h1 className={styles.title}>{title}</h1>}
      </div>
      <div className={styles.copy}>
        {tagline && <p className={styles.tagline}>{tagline}</p>}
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
    </Chapter>
  );
}
