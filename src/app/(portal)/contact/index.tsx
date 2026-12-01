import { ContactForm } from './ContactForm';
import { ContactInfo } from './ContactInfo';
import styles from './index.module.scss';

export default function ContactView() {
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
