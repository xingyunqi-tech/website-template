import { z } from 'zod';
import { DEFAULT_LOCALE, LOCALES, type LocaleKey } from '@/i18n/config';

/**
 * 内容的译文。表里原有的 title / summary / content（分类为 name）是默认语言，
 * 其他语言统一存在 translations 这一个 JSON 列里，按 locale 分组：
 *   { "en-US": { "title": "...", "summary": "...", "content": "..." } }
 * 新增语言不需要改表结构。
 */
export interface ContentTranslation {
  title?: string | null;
  summary?: string | null;
  content?: string | null;
}
export type ContentTranslations = Partial<
  Record<LocaleKey, ContentTranslation>
>;

export interface NameTranslation {
  name?: string | null;
}
export type NameTranslations = Partial<Record<LocaleKey, NameTranslation>>;

const localeKey = z.enum(LOCALES);

export const contentTranslationsSchema = z.partialRecord(
  localeKey,
  z.object({
    title: z.string().max(512).nullish(),
    summary: z.string().max(512).nullish(),
    content: z.string().max(200_000).nullish(),
  }),
);

export const nameTranslationsSchema = z.partialRecord(
  localeKey,
  z.object({ name: z.string().max(64).nullish() }),
);

/** 富文本是否有实际内容（空段落、只有标签都算空） */
export const hasText = (value: string | null | undefined): value is string =>
  !!value && value.replace(/<[^>]+>/g, '').trim().length > 0;

/**
 * 入库前整理译文：去掉默认语言的键（它存在主列里）、空字段与空语言；
 * 全空时返回 null。传入 undefined 表示「不修改」，原样返回。
 */
export function pruneTranslations<T extends Record<string, unknown>>(
  translations: Partial<Record<LocaleKey, T>> | null | undefined,
): Partial<Record<LocaleKey, T>> | null | undefined {
  if (translations === undefined) return undefined;
  if (translations === null) return null;
  const result: Partial<Record<LocaleKey, T>> = {};
  for (const locale of LOCALES) {
    if (locale === DEFAULT_LOCALE) continue;
    const fields = translations[locale];
    if (!fields) continue;
    const kept: Record<string, string> = {};
    for (const [key, value] of Object.entries(fields)) {
      if (typeof value !== 'string') continue;
      // 正文保留原始 HTML，其余字段去掉首尾空白
      if (key === 'content') {
        if (hasText(value)) kept[key] = value;
      } else if (value.trim()) {
        kept[key] = value.trim();
      }
    }
    if (Object.keys(kept).length > 0) result[locale] = kept as T;
  }
  return Object.keys(result).length > 0 ? result : null;
}
