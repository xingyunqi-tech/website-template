import { frontendConfigSchema } from '@/constants/frontend-config';
import {
  buildSchemaZod,
  deepMerge,
  extractDefaults,
} from '@/lib/config-schema';

export const defaultFrontendConfig = extractDefaults(frontendConfigSchema);
export type FrontendConfig = typeof defaultFrontendConfig;

export function mergeConfig(
  customConfig: Partial<FrontendConfig> = {},
): FrontendConfig {
  return deepMerge(defaultFrontendConfig as FrontendConfig, customConfig);
}

export const frontendConfigZod =
  buildSchemaZod<FrontendConfig>(frontendConfigSchema);
