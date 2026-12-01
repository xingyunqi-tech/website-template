import Link from 'next/link';
import shared from '../shared.module.scss';
import type { CtaConfig } from '../types';
import styles from './index.module.scss';

export function HomeCta({
  title,
  description,
  buttonText,
  buttonHref,
}: CtaConfig) {
  if (!title && !description) return null;

  return (
    <section className={styles.wrap}>
      <div className={styles.box}>
        <div>
          {title && <h2 className={styles.title}>{title}</h2>}
          {description && <p className={styles.description}>{description}</p>}
        </div>
        {buttonText && buttonHref && (
          <Link
            className={`${shared.btnPrimary} ${styles.btn}`}
            href={buttonHref}
          >
            {buttonText}
            <span aria-hidden>→</span>
          </Link>
        )}
      </div>
    </section>
  );
}
