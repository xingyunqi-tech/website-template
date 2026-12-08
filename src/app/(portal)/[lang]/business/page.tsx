import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { localizeHref } from '@/i18n/config';
import { getMessages } from '@/i18n/messages';
import { pageAlternates } from '@/i18n/metadata';
import { type LangParams, resolveLang } from '@/i18n/params';
import { getPortalConfig } from '@/server/services/config';
import inner from '../_components/inner-page.module.scss';
import { PageHero } from '../_components/PageHero';
import { splitLines } from '../_components/split-lines';
import styles from './page.module.scss';

export async function generateMetadata({
  params,
}: {
  params: LangParams;
}): Promise<Metadata> {
  const lang = await resolveLang(params);
  const cfg = await getPortalConfig(lang);
  return {
    title: cfg.business.kicker || undefined,
    description: cfg.business.subtitle || undefined,
    alternates: pageAlternates('/business', lang),
  };
}

export default function BusinessPage({ params }: { params: LangParams }) {
  return (
    <Suspense>
      <Business params={params} />
    </Suspense>
  );
}

async function Business({ params }: { params: LangParams }) {
  const lang = await resolveLang(params);
  const { business } = await getPortalConfig(lang);
  const t = getMessages(lang).pages;
  const items = business.items.filter((item) => item.title);

  return (
    <div className={inner.page}>
      <PageHero
        index="02"
        kicker={business.kicker}
        subtitle={business.subtitle}
        title={business.title}
      />
      <section className={inner.section}>
        {items.map((item, idx) => (
          <article className={styles.block} key={`${item.title}-${idx}`}>
            <div className={styles.text}>
              <p className={`${inner.mono} ${styles.no}`}>
                {String(idx + 1).padStart(2, '0')}
              </p>
              <h2 className={styles.title}>{item.title}</h2>
              {item.description && (
                <p className={styles.description}>{item.description}</p>
              )}
              {splitLines(item.points).length > 0 && (
                <ul className={inner.points}>
                  {splitLines(item.points).map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              )}
              <div>
                <Link
                  className={inner.pill}
                  href={localizeHref('/contact', lang)}
                >
                  {t.ask}
                  <span aria-hidden>→</span>
                </Link>
              </div>
            </div>
            <div className={styles.media}>
              {item.image ? (
                <img alt={item.title} src={item.image} />
              ) : (
                <span aria-hidden className={inner.mono}>
                  {t.imagePlaceholder}
                </span>
              )}
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
