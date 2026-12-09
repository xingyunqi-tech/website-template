import type { Metadata } from 'next';
import { type CSSProperties, Suspense } from 'react';
// reset 仅在 portal 子树生效，避免影响 admin 子树的 AntD 组件默认样式
import '@/styles/reset.css';
import { DEFAULT_PORTAL_LOGO } from '@/constants/portal';
import { env } from '@/env';
import { LANGS, languageOf, localizeHref } from '@/i18n/config';
import { getMessages } from '@/i18n/messages';
import { type LangParams, resolveLang } from '@/i18n/params';
import { shareImages } from '@/lib/frontend-config';
import { pickI18nText } from '@/lib/i18n-text';
import { InAppHistoryTracker } from '@/lib/in-app-history';
import {
  getFrontendConfig,
  getPortalConfig,
  getPortalTitle,
} from '@/server/services/config';
import { PageDoors } from './_components/PageDoors';
import { PortalFooter } from './_components/PortalFooter';
import { PortalHeader } from './_components/PortalHeader';
import { Preloader } from './_components/Preloader';
import { ScrollChrome } from './_components/ScrollChrome';
import { SmoothScroll } from './_components/SmoothScroll';

const SITE_URL = env.BETTER_AUTH_URL ?? 'http://localhost:3000';

// 语言段只有固定几种取值，全部预渲染
export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: {
  params: LangParams;
}): Promise<Metadata> {
  const lang = await resolveLang(params);
  const { locale } = languageOf(lang);
  const [siteName, cfg] = await Promise.all([
    getPortalTitle(locale),
    getFrontendConfig(),
  ]);
  const description =
    pickI18nText(cfg.seo?.defaultDescription, locale, '') || undefined;
  return {
    // absolute：不再套根布局的标题模板，避免出现「站名 | 站名」
    title: { absolute: siteName, template: `%s | ${siteName}` },
    description,
    // openGraph 会整块覆盖根布局的同名字段，分享图要在这里带上；
    // 标题与描述不写，由 Next 取当前页面的值
    openGraph: {
      type: 'website',
      siteName,
      locale: locale.replace('-', '_'),
      images: shareImages(cfg),
    },
  };
}

// App Shell 在同一路由的所有链接间共用，不能依赖具体网址；
// 语言来自路由参数，因此读取放在 Suspense 内
export default function PortalLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: LangParams;
}) {
  return (
    <Suspense>
      <PortalFrame params={params}>{children}</PortalFrame>
    </Suspense>
  );
}

async function PortalFrame({
  children,
  params,
}: {
  children: React.ReactNode;
  params: LangParams;
}) {
  const lang = await resolveLang(params);
  const language = languageOf(lang);
  const [cfg, siteName] = await Promise.all([
    getPortalConfig(lang),
    getPortalTitle(language.locale),
  ]);
  const primaryColor = cfg.basic?.primaryColor || '#ff7a1a';
  const logo = cfg.basic?.logoImage || DEFAULT_PORTAL_LOGO;
  const home = localizeHref('/', lang);
  const organization = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: siteName,
    url: `${SITE_URL}${home === '/' ? '' : home}`,
    logo: new URL(logo, SITE_URL).href,
    description: cfg.seo?.defaultDescription || undefined,
  };

  return (
    <>
      <InAppHistoryTracker />
      <script
        // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD 以原始文本输出，已转义 <
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(organization).replace(/</g, '\\u003c'),
        }}
        type="application/ld+json"
      />
      {/* 根布局的 <html lang> 固定为默认语言，其他语言在这一层声明；
          data-script 供样式按文字体系调整标题字号 */}
      <div
        className="portal-root"
        data-script={language.script}
        lang={language.htmlLang}
        style={
          {
            '--portal-primary': primaryColor,
          } as CSSProperties
        }
      >
        <Preloader name={siteName} />
        <SmoothScroll />
        <PortalHeader
          ctaHref={cfg.nav?.ctaHref && localizeHref(cfg.nav.ctaHref, lang)}
          ctaText={cfg.nav?.ctaText}
          lang={lang}
          links={(cfg.nav?.links ?? [])
            .filter((l) => l.label && l.href)
            .map((l) => ({ label: l.label, href: localizeHref(l.href, lang) }))}
          logo={logo}
          siteName={siteName}
          transparentOnHome={cfg.home?.hero?.enabled ?? false}
        />
        <main>{children}</main>
        <PortalFooter lang={lang} />
        <ScrollChrome hint={getMessages(lang).chrome.scrollHint} />
        <PageDoors />
      </div>
    </>
  );
}
