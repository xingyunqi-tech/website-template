import type { Metadata } from 'next';
import {
  alternateHrefs,
  DEFAULT_LANG,
  HTML_LANG,
  LANGS,
  type Lang,
} from './config';

/**
 * 页面的 canonical 与各语言对应地址（hreflang）。
 * path 为不带语言前缀的站内路径，可含查询串。
 */
export function pageAlternates(
  path: string,
  lang: Lang,
): NonNullable<Metadata['alternates']> {
  const hrefs = alternateHrefs(path);
  return {
    canonical: hrefs[lang],
    languages: {
      ...Object.fromEntries(LANGS.map((l) => [HTML_LANG[l], hrefs[l]])),
      'x-default': hrefs[DEFAULT_LANG],
    },
  };
}
