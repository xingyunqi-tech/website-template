import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ScrollScene } from '@/components/ContainerScene/ScrollScene';
import { RollText } from '@/components/RollText';
import { localizeHref } from '@/i18n/config';
import { getMessages } from '@/i18n/messages';
import { pageAlternates } from '@/i18n/metadata';
import { type LangParams, resolveLang } from '@/i18n/params';
import { getContainerBrand, getPortalConfig } from '@/server/services/config';
import inner from '../_components/inner-page.module.scss';
import { PageHero } from '../_components/PageHero';
import { splitLines } from '../_components/split-lines';
import { Rail } from './_components/Rail';
import styles from './page.module.scss';
import { businessKeyframes } from './scene';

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

const pad = (n: number) => String(n).padStart(2, '0');

async function Business({ params }: { params: LangParams }) {
  const lang = await resolveLang(params);
  const [{ business }, brand] = await Promise.all([
    getPortalConfig(lang),
    getContainerBrand(),
  ]);
  const t = getMessages(lang).pages;
  const items = business.items.filter((item) => item.title);

  return (
    <div className={inner.scenePage}>
      {/* 固定的 3D 画面：页头一幕，之后每项业务一幕 */}
      <ScrollScene
        brand={brand}
        desktopOnly
        keyframes={businessKeyframes(items.length)}
        shift
      />

      <section className={styles.lead} data-chapter={0}>
        <PageHero
          flush
          index="02"
          kicker={business.kicker}
          subtitle={business.subtitle}
          title={business.title}
        />
      </section>

      {items.length > 0 && (
        // 横向长卷：竖向滚动带动面板横移，业务名以更快的速度滑过
        <Rail firstChapter={1} keys={items.map((item) => item.title)}>
          {items.map((item, idx) => (
            <article
              className={styles.panel}
              data-rail-panel
              key={`${item.title}-${idx}`}
            >
              <h2 className={styles.giant} data-rail-title>
                {item.title}
              </h2>
              <div className={styles.info}>
                <p className={`${inner.mono} ${styles.count}`}>
                  {pad(idx + 1)} / {pad(items.length)}
                </p>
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
                    <RollText text={t.ask} />
                    <span aria-hidden>→</span>
                  </Link>
                </div>
              </div>
              {item.image && (
                <div className={styles.media}>
                  <img alt={item.title} src={item.image} />
                </div>
              )}
            </article>
          ))}
        </Rail>
      )}
    </div>
  );
}
