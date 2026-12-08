import { DEFAULT_LOCALE } from '@/i18n/config';

export type I18nText = string | Record<string, string> | undefined | null;

// 从多语言对象（或纯字符串）中挑出当前语言文案，按 lang → 默认语言 → 任意值 → fallback 顺序回退
export function pickI18nText(
  text: I18nText,
  lang: string = DEFAULT_LOCALE,
  fallback = '',
): string {
  if (!text) return fallback;
  if (typeof text === 'string') return text;
  return (
    text[lang] ||
    text[DEFAULT_LOCALE] ||
    Object.values(text).find((v) => v) ||
    fallback
  );
}
