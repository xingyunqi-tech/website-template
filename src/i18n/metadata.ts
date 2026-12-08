import type { Metadata } from 'next';
import { alternateHrefs, HTML_LANG, type Lang } from './config';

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
      [HTML_LANG.zh]: hrefs.zh,
      [HTML_LANG.en]: hrefs.en,
      'x-default': hrefs.zh,
    },
  };
}
