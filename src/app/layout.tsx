import type { Metadata } from 'next';
import {
  IBM_Plex_Mono,
  Noto_Sans_SC,
  Roboto,
  Space_Grotesk,
} from 'next/font/google';
import '@/styles/globals.css';
import { env } from '@/env';
import { DEFAULT_LANGUAGE } from '@/i18n/config';
import { pickI18nText } from '@/lib/i18n-text';
import { TRPCReactProvider } from '@/lib/trpc/react';
import { getFrontendConfig, getPortalTitle } from '@/server/services/config';

const roboto = Roboto({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--font-roboto',
  display: 'swap',
});

// 标题用的西文展示字体；同时用于绘制集装箱侧面的品牌字样
const display = Space_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-display',
  display: 'swap',
});

// 中文字体按字符分片按需加载，不做预加载
const notoSansSC = Noto_Sans_SC({
  weight: ['400', '500', '700', '900'],
  variable: '--font-noto-sc',
  display: 'swap',
  preload: false,
});

const mono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

const SITE_URL = env.BETTER_AUTH_URL ?? 'http://localhost:3000';
const FALLBACK_DESCRIPTION = 'Website description';

export async function generateMetadata(): Promise<Metadata> {
  const [siteName, cfg] = await Promise.all([
    getPortalTitle(DEFAULT_LANGUAGE.locale),
    getFrontendConfig(),
  ]);
  const description =
    pickI18nText(cfg.seo?.defaultDescription, DEFAULT_LANGUAGE.locale, '') ||
    FALLBACK_DESCRIPTION;
  const keywords = Array.isArray(cfg.seo?.keywords) ? cfg.seo.keywords : [];
  const ogImage = cfg.seo?.ogImage || cfg.basic?.logoImage || '';
  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: siteName,
      template: `%s | ${siteName}`,
    },
    description,
    keywords: keywords.length > 0 ? keywords : undefined,
    openGraph: {
      type: 'website',
      siteName,
      locale: DEFAULT_LANGUAGE.locale.replace('-', '_'),
      description,
      images: ogImage ? [{ url: ogImage }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      className={`${roboto.variable} ${display.variable} ${notoSansSC.variable} ${mono.variable}`}
      lang={DEFAULT_LANGUAGE.htmlLang}
    >
      <body>
        <TRPCReactProvider>{children}</TRPCReactProvider>
      </body>
    </html>
  );
}
