import { DEFAULT_LANG, type Lang, LOCALE_OF } from '@/i18n/config';
import {
  type ContentTranslations,
  hasText,
  type NameTranslations,
} from '@/lib/content-translations';

interface Translatable {
  title: string;
  summary?: string | null;
  content?: string | null;
  translations?: ContentTranslations | null;
}

/**
 * 按语言取文章 / 单页的标题、摘要与正文。
 * 逐字段回退：某个字段没有该语言的译文就用默认语言，页面不会因此 404。
 */
export function localizeContent<T extends Translatable>(row: T, lang: Lang): T {
  if (lang === DEFAULT_LANG) return row;
  const translated = row.translations?.[LOCALE_OF[lang]];
  if (!translated) return row;
  const hasBody = hasText(translated.content);
  return {
    ...row,
    title: translated.title?.trim() || row.title,
    // 有译文正文但没写译文摘要时，摘要留空，让列表从译文正文截取
    summary: translated.summary?.trim() || (hasBody ? null : row.summary),
    content: hasBody ? translated.content : row.content,
  };
}

/** 分类名：没有该语言的译名时回退默认语言 */
export function localizeName(
  row: { name: string; translations?: NameTranslations | null },
  lang: Lang,
): string {
  if (lang === DEFAULT_LANG) return row.name;
  return row.translations?.[LOCALE_OF[lang]]?.name?.trim() || row.name;
}
