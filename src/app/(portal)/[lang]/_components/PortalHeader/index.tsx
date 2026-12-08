'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { alternateHrefs, type Lang, splitLang } from '@/i18n/config';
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
  lang: Lang;
  /** 语言切换按钮：显示的文字与无障碍说明 */
  switchText: string;
  switchLabel: string;
  /** 首页存在 Hero 时，滚动到顶部显示透明背景 */
  transparentOnHome: boolean;
}

const SCROLL_THRESHOLD = 24;

// 两边都去掉语言前缀后再比较
function isActive(pathname: string | null, href: string): boolean {
  if (pathname === null) return false;
  const current = splitLang(pathname).path.replace(/\/$/, '') || '/';
  const target = splitLang(href.split('?')[0] ?? href).path;
  if (target === '/') return current === '/';
  return current === target || current.startsWith(`${target}/`);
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
  lang,
  switchText,
  switchLabel,
  transparentOnHome,
  pathname,
}: PortalHeaderProps & { pathname: string | null }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > SCROLL_THRESHOLD);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  const path = pathname === null ? null : splitLang(pathname).path;
  const onHome = path === '/' || path === '';
  const transparent = transparentOnHome && onHome && !scrolled;
  const other: Lang = lang === 'zh' ? 'en' : 'zh';
  // 切到同一页面的另一语言；路径未知时回到该语言首页
  const switchHref = alternateHrefs(path || '/')[other];
  const homeHref = alternateHrefs('/')[lang];

  return (
    <header
      className={`${styles.header} ${transparent ? styles.transparent : ''}`}
    >
      <Link aria-label={siteName} className={styles.logo} href={homeHref}>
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
        <Link
          aria-label={switchLabel}
          className={styles.lang}
          href={switchHref}
          hrefLang={other === 'zh' ? 'zh-CN' : 'en'}
          lang={other === 'zh' ? 'zh-CN' : 'en'}
        >
          {switchText}
        </Link>
      </nav>
    </header>
  );
}
