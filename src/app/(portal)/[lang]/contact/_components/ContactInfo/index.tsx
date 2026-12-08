import type { Lang } from '@/i18n/config';
import { getMessages } from '@/i18n/messages';
import { getPortalConfig } from '@/server/services/config';
import styles from './index.module.scss';

export async function ContactInfo({ lang }: { lang: Lang }) {
  const cfg = await getPortalConfig(lang);
  const t = getMessages(lang).contact;
  const address = cfg.footer?.address;
  const email = cfg.social?.email;

  if (!address && !email) return null;

  return (
    <dl className={styles.info}>
      {email && (
        <div className={styles.item}>
          <dt className={styles.label}>{t.email}</dt>
          <dd>
            <a className={styles.link} href={`mailto:${email}`}>
              {email}
            </a>
          </dd>
        </div>
      )}
      {address && (
        <div className={styles.item}>
          <dt className={styles.label}>{t.address}</dt>
          <dd className={styles.value}>{address}</dd>
        </div>
      )}
    </dl>
  );
}
