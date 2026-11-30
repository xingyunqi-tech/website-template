'use client';

import Link from 'next/link';
import styles from './index.module.scss';

const NAV_LINKS = [
  { label: 'HOME', href: '/' },
  { label: 'POSTS', href: '/posts' },
  { label: 'CONTACT', href: '/contact' },
];

interface PortalNavProps {
  className?: string;
}

export function PortalNav({ className }: PortalNavProps) {
  return (
    <div className={`${styles.nav} ${className ?? ''}`}>
      <Link className={styles.logoLink} href="/">
        <img
          alt="Logo"
          className={styles.logoImg}
          src="/assets/icons/logo-light.svg"
        />
      </Link>
      <nav className={styles.navList}>
        {NAV_LINKS.map((link) => (
          <Link className={styles.navItem} href={link.href} key={link.label}>
            {link.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
