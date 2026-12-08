import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ScrollScene } from '@/components/ContainerScene/ScrollScene';
import { pageAlternates } from '@/i18n/metadata';
import { type LangParams, resolveLang } from '@/i18n/params';
import { getContainerBrand, getPortalConfig } from '@/server/services/config';
import inner from '../_components/inner-page.module.scss';
import { PageHero } from '../_components/PageHero';
import { splitLines } from '../_components/split-lines';
import { Chapter } from '../_home/Chapter';
import styles from './page.module.scss';
import { processKeyframes } from './scene';

export async function generateMetadata({
  params,
}: {
  params: LangParams;
}): Promise<Metadata> {
  const lang = await resolveLang(params);
  const cfg = await getPortalConfig(lang);
  return {
    title: cfg.process.kicker || undefined,
    description: cfg.process.subtitle || undefined,
    alternates: pageAlternates('/process', lang),
  };
}

export default function ProcessPage({ params }: { params: LangParams }) {
  return (
    <Suspense>
      <Process params={params} />
    </Suspense>
  );
}

const pad = (n: number) => String(n).padStart(2, '0');

async function Process({ params }: { params: LangParams }) {
  const lang = await resolveLang(params);
  const [{ process }, brand] = await Promise.all([
    getPortalConfig(lang),
    getContainerBrand(),
  ]);
  const steps = process.steps.filter((s) => s.title);
  const solutions = process.solutions.filter((s) => s.name);

  return (
    <div className={inner.scenePage}>
      {/* 固定的 3D 画面：页头一幕，之后每个步骤一幕；右半屏的画框只在步骤幕出现 */}
      <ScrollScene
        brand={brand}
        desktopOnly
        keyframes={processKeyframes(steps.length)}
        shift
      >
        <div className={styles.frame}>
          <span className={`${styles.corner} ${styles.tl}`} />
          <span className={`${styles.corner} ${styles.tr}`} />
          <span className={`${styles.corner} ${styles.bl}`} />
          <span className={`${styles.corner} ${styles.br}`} />
          <span className={`${styles.tag} ${styles.tagTop}`}>
            {brand} — 20′ GP
          </span>
          <span className={`${styles.tag} ${styles.tagBottom}`}>
            1 TEU · 33 m³
          </span>
          <span className={styles.ruler} />
        </div>
      </ScrollScene>

      <Chapter fadeIn={false} fadeOut={steps.length > 0} index={0}>
        <div className={styles.lead}>
          <PageHero
            flush
            index="01"
            kicker={process.kicker}
            subtitle={process.subtitle}
            title={process.title}
          />
        </div>
      </Chapter>

      {steps.map((step, idx) => (
        <Chapter
          fadeOut={idx < steps.length - 1}
          index={idx + 1}
          key={`${step.title}-${idx}`}
        >
          <div className={styles.step}>
            <p className={`${inner.mono} ${styles.count}`}>
              {pad(idx + 1)} / {pad(steps.length)}
            </p>
            <span aria-hidden className={styles.no}>
              {pad(idx + 1)}
            </span>
            <h2 className={styles.stepTitle}>{step.title}</h2>
            {step.description && (
              <p className={styles.stepText}>{step.description}</p>
            )}
            {splitLines(step.points).length > 0 && (
              // 要点做成指向画框的标注线
              <ul className={styles.callouts}>
                {splitLines(step.points).map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            )}
          </div>
        </Chapter>
      ))}

      {solutions.length > 0 && (
        <div className={inner.solid}>
          <section className={`${inner.section} ${styles.solutions}`}>
            {process.solutionsTitle && (
              <h2 className={inner.sectionTitle}>{process.solutionsTitle}</h2>
            )}
            <ul>
              {solutions.map((item, idx) => (
                <li className={styles.row} key={`${item.name}-${idx}`}>
                  <span className={`${inner.mono} ${styles.rowNo}`}>
                    {String.fromCharCode(65 + (idx % 26))}
                  </span>
                  <h3 className={styles.rowTitle}>{item.name}</h3>
                  {item.audience && (
                    <span className={`${inner.mono} ${styles.rowMeta}`}>
                      {item.audience}
                    </span>
                  )}
                  {item.description && (
                    <p className={styles.rowText}>{item.description}</p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
