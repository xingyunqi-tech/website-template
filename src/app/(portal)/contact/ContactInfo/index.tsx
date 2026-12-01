import { getFrontendConfig } from '@/server/services/config';
import styles from './index.module.scss';

export async function ContactInfo() {
  const cfg = await getFrontendConfig();
  const address = cfg.footer?.address;
  const email = cfg.social?.email;

  if (!address && !email) return null;

  return (
    <dl className={styles.info}>
      {email && (
        <div className={styles.item}>
          <dt className={styles.label}>Email</dt>
          <dd>
            <a className={styles.link} href={`mailto:${email}`}>
              {email}
            </a>
          </dd>
        </div>
      )}
      {address && (
        <div className={styles.item}>
          <dt className={styles.label}>Address</dt>
          <dd className={styles.value}>{address}</dd>
        </div>
      )}
    </dl>
  );
}
