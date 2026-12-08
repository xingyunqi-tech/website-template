/**
 * 站点支持的语言，唯一的定义处。新增语言：在这里加一项，再补一个语言包文件即可；
 * 路由、语言切换、hreflang、站点地图、后台多语言页签都从这张表派生。
 *
 * - code：网址里的语言段
 * - locale：配置与内容里使用的键
 * - htmlLang：lang 属性与 hreflang 的取值
 * - label / short：语言自己的名称，用于切换入口与后台页签
 * - script：文字体系，用来区分排版（西文词更长，标题字号要小一档）
 *
 * 第一项是默认语言：网址不带前缀，也是其他语言缺内容时的回退。
 */
export const LANGUAGES = [
  {
    code: 'zh',
    locale: 'zh-CN',
    htmlLang: 'zh-CN',
    label: '中文',
    short: '中',
    script: 'cjk',
  },
  {
    code: 'en',
    locale: 'en-US',
    htmlLang: 'en',
    label: 'English',
    short: 'EN',
    script: 'latin',
  },
] as const;

export type Language = (typeof LANGUAGES)[number];
export type Lang = Language['code'];
export type LocaleKey = Language['locale'];

export const LANGS = LANGUAGES.map((l) => l.code) as [Lang, ...Lang[]];
export const LOCALES = LANGUAGES.map((l) => l.locale) as [
  LocaleKey,
  ...LocaleKey[],
];

export const DEFAULT_LANGUAGE: Language = LANGUAGES[0];
export const DEFAULT_LANG: Lang = DEFAULT_LANGUAGE.code;
export const DEFAULT_LOCALE: LocaleKey = DEFAULT_LANGUAGE.locale;

/** 默认语言之外的语言：内容译文、后台「其他语言」页签用 */
export const TRANSLATION_LANGUAGES = LANGUAGES.filter(
  (l) => l.code !== DEFAULT_LANG,
);

const BY_CODE = Object.fromEntries(LANGUAGES.map((l) => [l.code, l])) as {
  [K in Lang]: Extract<Language, { code: K }>;
};

export const languageOf = (lang: Lang): Language => BY_CODE[lang];

/** 语言段 → 配置与内容里使用的 locale 键 */
export const LOCALE_OF = Object.fromEntries(
  LANGUAGES.map((l) => [l.code, l.locale]),
) as Record<Lang, LocaleKey>;

/** 语言段 → lang 属性 / hreflang 取值 */
export const HTML_LANG = Object.fromEntries(
  LANGUAGES.map((l) => [l.code, l.htmlLang]),
) as Record<Lang, string>;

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
  if (href === '/') return `/${lang}`;
  return href.startsWith('/?') ? `/${lang}${href.slice(1)}` : `/${lang}${href}`;
}

/** 同一页面在各语言下的地址，用于 hreflang 与语言切换；path 不带语言前缀 */
export function alternateHrefs(path: string): Record<Lang, string> {
  return Object.fromEntries(
    LANGS.map((lang) => [lang, localizeHref(path, lang)]),
  ) as Record<Lang, string>;
}
