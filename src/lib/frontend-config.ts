import { frontendConfigSchema } from '@/constants/frontend-config';
import type { LocaleKey } from '@/constants/locale';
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
