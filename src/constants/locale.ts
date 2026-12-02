export const LOCALES = ['zh-CN', 'en-US'] as const;
export type LocaleKey = (typeof LOCALES)[number];

export const THEME_STYLES = ['light', 'dark'] as const;
export type ThemeStyleKey = (typeof THEME_STYLES)[number];
