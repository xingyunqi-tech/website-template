import type { Metadata } from 'next';
import { ContactForm } from './_components/ContactForm';
import { ContactInfo } from './_components/ContactInfo';
import styles from './page.module.scss';

export const metadata: Metadata = {
  title: 'Contact Us',
};

export default function ContactPage() {
  return (
    <section className={styles.page}>
      <div className={styles.layout}>
        <aside className={styles.panel}>
          <p className={styles.eyebrow}>Contact</p>
          <h1 className={styles.title}>Let&apos;s talk</h1>
          <p className={styles.lead}>
            Tell us about your project, timeline and goals. We usually reply
            within one business day.
          </p>
          <ContactInfo />
        </aside>
        <div className={styles.formCard}>
          <ContactForm />
        </div>
      </div>
    </section>
  );
}
