import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
// reset 仅在 portal 子树生效，避免影响 admin 子树的 AntD 组件默认样式
import '@/styles/reset.css';
import { DEFAULT_PORTAL_LOGO } from '@/constants/portal';
import { HTML_LANG, LANGS, LOCALE_OF, localizeHref } from '@/i18n/config';
import { getMessages } from '@/i18n/messages';
import { type LangParams, resolveLang } from '@/i18n/params';
import { pickI18nText } from '@/lib/i18n-text';
import { InAppHistoryTracker } from '@/lib/in-app-history';
import {
  getFrontendConfig,
  getPortalConfig,
  getPortalTitle,
} from '@/server/services/config';
import { PortalFooter } from './_components/PortalFooter';
import { PortalHeader } from './_components/PortalHeader';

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
  const locale = LOCALE_OF[lang];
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
    openGraph: {
      type: 'website',
      siteName,
      locale: locale.replace('-', '_'),
      description,
    },
  };
}

export default async function PortalLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: LangParams;
}) {
  const lang = await resolveLang(params);
  const [cfg, siteName] = await Promise.all([
    getPortalConfig(lang),
    getPortalTitle(LOCALE_OF[lang]),
  ]);
  const primaryColor = cfg.basic?.primaryColor || '#ff7a1a';
  const messages = getMessages(lang);

  return (
    <>
      <InAppHistoryTracker />
      {/* 根布局的 <html lang> 固定为中文，英文页在这一层声明语言 */}
      <div
        className="portal-root"
        lang={HTML_LANG[lang]}
        style={
          {
            '--portal-primary': primaryColor,
          } as CSSProperties
        }
      >
        <PortalHeader
          ctaHref={cfg.nav?.ctaHref && localizeHref(cfg.nav.ctaHref, lang)}
          ctaText={cfg.nav?.ctaText}
          lang={lang}
          links={(cfg.nav?.links ?? [])
            .filter((l) => l.label && l.href)
            .map((l) => ({ label: l.label, href: localizeHref(l.href, lang) }))}
          logo={cfg.basic?.logoImage || DEFAULT_PORTAL_LOGO}
          siteName={siteName}
          switchLabel={messages.nav.switchLabel}
          switchText={messages.nav.switchTo}
          transparentOnHome={cfg.home?.hero?.enabled ?? false}
        />
        <main>{children}</main>
        <PortalFooter lang={lang} />
      </div>
    </>
  );
}
