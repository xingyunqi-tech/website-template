'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { usePortalLayout } from '@/context/portal-layout-context';
import styles from './index.module.scss';

export interface PortalHeaderLink {
  label: string;
  href: string;
}

interface PortalHeaderProps {
  logo: string;
  siteName: string;
  links: PortalHeaderLink[];
  ctaText?: string;
  ctaHref?: string;
  /** 首页存在 Hero 时，滚动到顶部显示透明背景 */
  transparentOnHome: boolean;
}

const SCROLL_THRESHOLD = 24;

function isActive(pathname: string | null, href: string): boolean {
  if (pathname === null) return false;
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

// 动态路由预渲染时 pathname 未知，先渲染不带高亮状态的导航
export function PortalHeader(props: PortalHeaderProps) {
  return (
    <Suspense fallback={<HeaderView {...props} pathname={null} />}>
      <HeaderWithPathname {...props} />
    </Suspense>
  );
}

function HeaderWithPathname(props: PortalHeaderProps) {
  const pathname = usePathname();
  return <HeaderView {...props} pathname={pathname} />;
}

function HeaderView({
  logo,
  siteName,
  links,
  ctaText,
  ctaHref,
  transparentOnHome,
  pathname,
}: PortalHeaderProps & { pathname: string | null }) {
  const { layoutVisible } = usePortalLayout();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > SCROLL_THRESHOLD);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  if (!layoutVisible.header) return null;

  const transparent = transparentOnHome && pathname === '/' && !scrolled;

  return (
    <header
      className={`${styles.header} ${transparent ? styles.transparent : ''}`}
    >
      <Link aria-label={siteName} className={styles.logo} href="/">
        <img alt={siteName} className={styles.logoImg} src={logo} />
      </Link>
      <nav className={styles.menu}>
        {links.map((link) => (
          <Link
            className={`${styles.link} ${isActive(pathname, link.href) ? styles.active : ''}`}
            href={link.href}
            key={`${link.href}-${link.label}`}
          >
            {link.label}
          </Link>
        ))}
        {ctaText && ctaHref && !isActive(pathname, ctaHref) && (
          <Link className={styles.cta} href={ctaHref}>
            {ctaText}
          </Link>
        )}
      </nav>
    </header>
  );
}
