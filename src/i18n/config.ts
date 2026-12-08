import type { LocaleKey } from '@/constants/locale';

/** 网址里的语言段。中文为默认语言，网址不带前缀；英文带 /en */
export const LANGS = ['zh', 'en'] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = 'zh';

/** 语言段 → 配置与内容里使用的 locale 键 */
export const LOCALE_OF: Record<Lang, LocaleKey> = {
  zh: 'zh-CN',
  en: 'en-US',
};

/** 语言段 → <html lang> / hreflang 取值 */
export const HTML_LANG: Record<Lang, string> = { zh: 'zh-CN', en: 'en' };

export const isLang = (value: string | undefined): value is Lang =>
  LANGS.includes(value as Lang);

/** 把浏览器地址拆成语言与去掉语言前缀后的路径：/en/posts → { lang: 'en', path: '/posts' } */
export function splitLang(pathname: string): { lang: Lang; path: string } {
  const [, first, ...rest] = pathname.split('/');
  if (isLang(first)) {
    return { lang: first, path: `/${rest.join('/')}` };
  }
  return { lang: DEFAULT_LANG, path: pathname || '/' };
}

/**
 * 给站内链接加上语言前缀；外链、锚点、邮件等原样返回。
 * 后台与接口不分语言，也不加前缀。
 */
export function localizeHref(href: string, lang: Lang): string {
  if (!href.startsWith('/') || href.startsWith('//')) return href;
  if (/^\/(api|admin|signin)(\/|$|\?)/.test(href)) return href;
  if (lang === DEFAULT_LANG) return href;
  return href === '/' ? `/${lang}` : `/${lang}${href}`;
}

/** 同一页面在各语言下的地址，用于 hreflang 与语言切换 */
export function alternateHrefs(path: string): Record<Lang, string> {
  return {
    zh: localizeHref(path, 'zh'),
    en: localizeHref(path, 'en'),
  };
}
