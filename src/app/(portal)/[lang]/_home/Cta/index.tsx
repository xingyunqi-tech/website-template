import Link from 'next/link';
import { FloatingCartons } from '@/components/FloatingCartons';
import { Reveal } from '../Reveal';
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
      <div className={styles.drift}>
        <FloatingCartons count={18} maxSize={26} minSize={10} />
      </div>
      <Reveal>
        <div className={styles.inner}>
          {title && (
            <h2 className={styles.title} data-reveal>
              {title}
            </h2>
          )}
          {description && (
            <p
              className={styles.description}
              data-reveal
              style={{ '--reveal-index': 1 } as React.CSSProperties}
            >
              {description}
            </p>
          )}
          {buttonText && buttonHref && (
            <div
              className={styles.action}
              data-reveal
              style={{ '--reveal-index': 2 } as React.CSSProperties}
            >
              <Link className={shared.btnPrimary} href={buttonHref}>
                {buttonText}
                <span aria-hidden>→</span>
              </Link>
            </div>
          )}
        </div>
      </Reveal>
    </section>
  );
}
