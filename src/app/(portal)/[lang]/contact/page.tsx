import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getMessages } from '@/i18n/messages';
import { pageAlternates } from '@/i18n/metadata';
import { type LangParams, resolveLang } from '@/i18n/params';
import { ContactForm } from './_components/ContactForm';
import { ContactInfo } from './_components/ContactInfo';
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
  return (
    <section className={styles.page}>
      <div className={styles.layout}>
        <aside className={styles.panel}>
          <p className={styles.eyebrow}>{t.eyebrow}</p>
          <h1 className={styles.title}>{t.title}</h1>
          <p className={styles.lead}>{t.lead}</p>
          <ContactInfo lang={lang} />
        </aside>
        <div className={styles.formCard}>
          <ContactForm messages={t} />
        </div>
      </div>
    </section>
  );
}
