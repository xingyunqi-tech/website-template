import type { Metadata } from 'next';
import { Suspense } from 'react';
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

async function Process({ params }: { params: LangParams }) {
  const lang = await resolveLang(params);
  const { process } = await getPortalConfig(lang);
  const steps = process.steps.filter((s) => s.title);
  const solutions = process.solutions.filter((s) => s.name);

  return (
    <div className={inner.page}>
      <div className={inner.blueprint}>
        <PageHero
          index="01"
          kicker={process.kicker}
          subtitle={process.subtitle}
          title={process.title}
        />
        {steps.length > 0 && (
          <section className={inner.section}>
            <ol className={styles.steps}>
              {steps.map((step, idx) => (
                <li className={styles.step} key={`${step.title}-${idx}`}>
                  <span className={styles.no}>
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <h2 className={styles.stepTitle}>{step.title}</h2>
                  {step.description && (
                    <p className={styles.stepText}>{step.description}</p>
                  )}
                  {splitLines(step.points).length > 0 && (
                    <ul className={inner.points}>
                      {splitLines(step.points).map((point) => (
                        <li key={point}>{point}</li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>

      {solutions.length > 0 && (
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
      )}
    </div>
  );
}
