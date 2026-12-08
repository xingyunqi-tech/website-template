import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getMessages } from '@/i18n/messages';
import { pageAlternates } from '@/i18n/metadata';
import { type LangParams, resolveLang } from '@/i18n/params';
import { getContainerBrand, getPortalConfig } from '@/server/services/config';
import inner from '../_components/inner-page.module.scss';
import { PageHero } from '../_components/PageHero';
import { ContactForm } from './_components/ContactForm';
import { ContactInfo } from './_components/ContactInfo';
import { ContactScene } from './_components/ContactScene';
import styles from './page.module.scss';

export async function generateMetadata({
  params,
}: {
  params: LangParams;
}): Promise<Metadata> {
  const lang = await resolveLang(params);
  return {
    title: getMessages(lang).contact.metaTitle,
    alternates: pageAlternates('/contact', lang),
  };
}

export default function ContactPage({ params }: { params: LangParams }) {
  return (
    <Suspense>
      <Contact params={params} />
    </Suspense>
  );
}

async function Contact({ params }: { params: LangParams }) {
  const lang = await resolveLang(params);
  const t = getMessages(lang).contact;
  const [cfg, brand] = await Promise.all([
    getPortalConfig(lang),
    getContainerBrand(),
  ]);
  // 后台没填邮箱和地址时不留空栏，表单独占一行
  const hasInfo = !!(cfg.footer?.address || cfg.social?.email);
  return (
    <div className={`${inner.page} ${styles.page}`}>
      <ContactScene brand={brand} />
      <PageHero
        index="05"
        kicker={t.eyebrow}
        subtitle={t.lead}
        title={t.title}
      />
      <section className={`${inner.section} ${styles.layout}`}>
        {hasInfo && (
          <aside className={styles.panel}>
            <ContactInfo lang={lang} />
          </aside>
        )}
        <div className={styles.formCard}>
          <ContactForm messages={t} />
        </div>
      </section>
    </div>
  );
}
