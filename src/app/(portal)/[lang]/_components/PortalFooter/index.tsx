import Link from 'next/link';
import { FloatingCartons } from '@/components/FloatingCartons';
import { DEFAULT_PORTAL_LOGO } from '@/constants/portal';
import { type Lang, languageOf, localizeHref } from '@/i18n/config';
import { getMessages } from '@/i18n/messages';
import { getPortalConfig, getPortalTitle } from '@/server/services/config';
import styles from './index.module.scss';

interface SocialLink {
  label: string;
  url: string;
}

function buildSocialLinks(
  social: Record<string, string> | undefined,
): SocialLink[] {
  if (!social) return [];
  const items: SocialLink[] = [];
  if (social.linkedin) items.push({ label: 'LinkedIn', url: social.linkedin });
  if (social.x) items.push({ label: 'X', url: social.x });
  if (social.youtube) items.push({ label: 'YouTube', url: social.youtube });
  if (social.weibo) items.push({ label: '微博', url: social.weibo });
  return items;
}

export async function PortalFooter({ lang }: { lang: Lang }) {
  const [cfg, siteName] = await Promise.all([
    getPortalConfig(lang),
    getPortalTitle(languageOf(lang).locale),
  ]);
  const t = getMessages(lang).footer;
  const footer = cfg.footer ?? {};
  const tagline = footer.tagline || '';
  const address = footer.address || '';
  const copyright = footer.copyright || '';
  const icp = footer.icp || '';
  const icpLink = footer.icpLink || 'https://beian.miit.gov.cn/';
  const email = cfg.social?.email || '';
  const logo = cfg.basic?.logoImage || DEFAULT_PORTAL_LOGO;
  const navLinks = (cfg.nav?.links ?? []).filter((l) => l.label && l.href);
  const socialLinks = buildSocialLinks(
    cfg.social as Record<string, string> | undefined,
  );

  return (
    <footer className={styles.footer} id="site-footer">
      <div className={styles.drift}>
        <FloatingCartons count={9} maxSize={13} minSize={6} />
      </div>
      <div className={styles.top}>
        <div className={styles.brand}>
          <Link
            aria-label={siteName}
            className={styles.logo}
            href={localizeHref('/', lang)}
          >
            <img alt={siteName} src={logo} />
          </Link>
          {tagline && <p className={styles.tagline}>{tagline}</p>}
        </div>

        <div className={styles.columns}>
          {navLinks.length > 0 && (
            <nav aria-label={t.explore} className={styles.column}>
              <h2 className={styles.heading}>{t.explore}</h2>
              <ul className={styles.list}>
                {navLinks.map((link) => (
                  <li key={`${link.href}-${link.label}`}>
                    <Link
                      className={styles.link}
                      href={localizeHref(link.href, lang)}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          {(email || address) && (
            <div className={styles.column}>
              <h2 className={styles.heading}>{t.contact}</h2>
              <ul className={styles.list}>
                {email && (
                  <li>
                    <a className={styles.link} href={`mailto:${email}`}>
                      {email}
                    </a>
                  </li>
                )}
                {address && <li className={styles.address}>{address}</li>}
              </ul>
            </div>
          )}

          {socialLinks.length > 0 && (
            <div className={styles.column}>
              <h2 className={styles.heading}>{t.follow}</h2>
              <ul className={styles.list}>
                {socialLinks.map((s) => (
                  <li key={s.label}>
                    <a
                      className={styles.link}
                      href={s.url}
                      rel="noreferrer"
                      target="_blank"
                    >
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {(copyright || icp) && (
        <div className={styles.bottom}>
          {copyright && <span>{copyright}</span>}
          {icp && (
            <a
              className={styles.link}
              href={icpLink}
              rel="noreferrer"
              target="_blank"
            >
              {icp}
            </a>
          )}
        </div>
      )}
    </footer>
  );
}
