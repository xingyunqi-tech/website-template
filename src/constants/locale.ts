export const LOCALES = ['zh-CN', 'en-US'] as const;
export type LocaleKey = (typeof LOCALES)[number];
