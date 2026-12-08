'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { RollText } from '@/components/RollText';
import { alternateHrefs, LANGUAGES, type Lang, splitLang } from '@/i18n/config';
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
  /** 首页存在 Hero 时，滚动到顶部显示透明背景 */
  transparentOnHome: boolean;
}

/** 浏览器当前地址；预渲染阶段未知，为 null */
interface Location {
  pathname: string;
  search: string;
}

const SCROLL_THRESHOLD = 24;

// 两边都去掉语言前缀后再比较
function isActive(location: Location | null, href: string): boolean {
  if (location === null) return false;
  const current = splitLang(location.pathname).path.replace(/\/$/, '') || '/';
  const target = splitLang(href.split('?')[0] ?? href).path;
  if (target === '/') return current === '/';
  return current === target || current.startsWith(`${target}/`);
}

// 动态路由预渲染时地址未知，先渲染不带高亮状态的导航
export function PortalHeader(props: PortalHeaderProps) {
  return (
    <Suspense fallback={<HeaderView {...props} location={null} />}>
      <HeaderWithLocation {...props} />
    </Suspense>
  );
}

function HeaderWithLocation(props: PortalHeaderProps) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  return <HeaderView {...props} location={{ pathname, search }} />;
}

function HeaderView({
  logo,
  siteName,
  links,
  ctaText,
  ctaHref,
  lang,
  transparentOnHome,
  location,
}: PortalHeaderProps & { location: Location | null }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > SCROLL_THRESHOLD);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  const path = location ? splitLang(location.pathname).path : null;
  const onHome = path === '/' || path === '';
  const transparent = transparentOnHome && onHome && !scrolled;
  // 同一页面（含筛选、页码等查询参数）在各语言下的地址；地址未知时回到各语言首页
  const query = location?.search ? `?${location.search}` : '';
  const sameIn = alternateHrefs(`${path || '/'}${query}`);

  return (
    <header
      className={`${styles.header} ${transparent ? styles.transparent : ''}`}
    >
      <Link
        aria-label={siteName}
        className={styles.logo}
        href={alternateHrefs('/')[lang]}
      >
        <img alt={siteName} className={styles.logoImg} src={logo} />
      </Link>
      <nav className={styles.menu}>
        {links.map((link) => (
          <Link
            className={`${styles.link} ${isActive(location, link.href) ? styles.active : ''}`}
            href={link.href}
            key={`${link.href}-${link.label}`}
          >
            <RollText text={link.label} />
          </Link>
        ))}
        {ctaText && ctaHref && !isActive(location, ctaHref) && (
          <Link className={styles.cta} href={ctaHref}>
            <RollText text={ctaText} />
          </Link>
        )}
        {/* 除当前语言外每种语言一个入口；用该语言自己的名称标注 */}
        {LANGUAGES.filter((l) => l.code !== lang).map((l) => (
          <Link
            aria-label={l.label}
            className={styles.lang}
            href={sameIn[l.code]}
            hrefLang={l.htmlLang}
            key={l.code}
            lang={l.htmlLang}
          >
            {l.short}
          </Link>
        ))}
      </nav>
    </header>
  );
}
