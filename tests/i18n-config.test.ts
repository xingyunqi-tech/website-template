import { describe, expect, it } from 'vitest';
import {
  alternateHrefs,
  DEFAULT_LANG,
  HTML_LANG,
  LANGS,
  LANGUAGES,
  LOCALE_OF,
  localizeHref,
  splitLang,
} from '@/i18n/config';
import { getMessages } from '@/i18n/messages';
import { pageAlternates } from '@/i18n/metadata';

describe('语言清单', () => {
  it('第一项是默认语言，语言段与 locale 各不重复', () => {
    expect(DEFAULT_LANG).toBe(LANGUAGES[0].code);
    expect(new Set(LANGS).size).toBe(LANGUAGES.length);
    expect(new Set(Object.values(LOCALE_OF)).size).toBe(LANGUAGES.length);
  });

  it('每种语言都有语言包，且键结构与默认语言一致', () => {
    const shape = (value: unknown): unknown =>
      value && typeof value === 'object'
        ? Object.fromEntries(
            Object.entries(value)
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([k, v]) => [k, shape(v)]),
          )
        : 'text';
    const base = shape(getMessages(DEFAULT_LANG));
    for (const lang of LANGS) {
      expect(shape(getMessages(lang))).toEqual(base);
    }
  });
});

describe('splitLang', () => {
  it('默认语言的地址不带前缀', () => {
    expect(splitLang('/')).toEqual({ lang: 'zh', path: '/' });
    expect(splitLang('/posts/a')).toEqual({ lang: 'zh', path: '/posts/a' });
  });

  it('识别语言前缀并去掉它', () => {
    expect(splitLang('/en')).toEqual({ lang: 'en', path: '/' });
    expect(splitLang('/en/posts/a')).toEqual({ lang: 'en', path: '/posts/a' });
  });

  it('只是以语言段开头的别名不算语言前缀', () => {
    expect(splitLang('/english')).toEqual({ lang: 'zh', path: '/english' });
  });
});

describe('localizeHref', () => {
  it('默认语言原样返回', () => {
    expect(localizeHref('/posts', 'zh')).toBe('/posts');
    expect(localizeHref('/', 'zh')).toBe('/');
  });

  it('其他语言加前缀，保留查询串', () => {
    expect(localizeHref('/', 'en')).toBe('/en');
    expect(localizeHref('/?a=1', 'en')).toBe('/en?a=1');
    expect(localizeHref('/posts?category=news&page=2', 'en')).toBe(
      '/en/posts?category=news&page=2',
    );
  });

  it('外链、锚点、邮件、后台与接口不加前缀', () => {
    for (const href of [
      'https://example.com/a',
      '//cdn.example.com/a.js',
      '#top',
      'mailto:a@example.com',
      '/admin',
      '/admin/posts',
      '/api/health',
      '/signin?callbackUrl=/admin',
    ]) {
      expect(localizeHref(href, 'en')).toBe(href);
    }
  });
});

describe('alternateHrefs / pageAlternates', () => {
  it('为每种语言给出同一页面的地址', () => {
    const hrefs = alternateHrefs('/contact');
    expect(Object.keys(hrefs).sort()).toEqual([...LANGS].sort());
    expect(hrefs.zh).toBe('/contact');
    expect(hrefs.en).toBe('/en/contact');
  });

  it('canonical 指向当前语言，hreflang 覆盖全部语言并带 x-default', () => {
    const alternates = pageAlternates('/posts', 'en');
    expect(alternates.canonical).toBe('/en/posts');
    const languages = alternates.languages as Record<string, string>;
    for (const lang of LANGS) {
      expect(languages[HTML_LANG[lang]]).toBe(alternateHrefs('/posts')[lang]);
    }
    expect(languages['x-default']).toBe('/posts');
  });
});
