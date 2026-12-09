import { frontendConfigSchema } from '@/constants/frontend-config';
import { DEFAULT_OG_IMAGE } from '@/constants/portal';
import type { LocaleKey } from '@/i18n/config';
import {
  buildSchemaZod,
  deepMerge,
  extractDefaults,
  type Localized,
  localizeValues,
  pruneToSchema,
} from '@/lib/config-schema';
import { pickI18nText } from '@/lib/i18n-text';

export const defaultFrontendConfig = extractDefaults(frontendConfigSchema);
export type FrontendConfig = typeof defaultFrontendConfig;

export function mergeConfig(
  customConfig: Partial<FrontendConfig> = {},
): FrontendConfig {
  return deepMerge(
    defaultFrontendConfig as FrontendConfig,
    pruneToSchema(
      frontendConfigSchema,
      customConfig,
    ) as Partial<FrontendConfig>,
  );
}

/** 分享图：优先 SEO 配置的 OG Image，其次 Logo，都未配置时用默认图 */
export function shareImages(config: FrontendConfig) {
  const url = config.seo?.ogImage || config.basic?.logoImage;
  return [url ? { url } : DEFAULT_OG_IMAGE];
}

export const frontendConfigZod =
  buildSchemaZod<FrontendConfig>(frontendConfigSchema);

/** 多语言字段已按某一语言取值后的配置，门户页面渲染用 */
export type LocalizedFrontendConfig = Localized<FrontendConfig>;

export function localizeConfig(
  config: FrontendConfig,
  locale: LocaleKey,
): LocalizedFrontendConfig {
  return localizeValues(frontendConfigSchema, config, (text) =>
    pickI18nText(text, locale),
  ) as LocalizedFrontendConfig;
}
