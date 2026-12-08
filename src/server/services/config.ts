import 'server-only';
import { eq } from 'drizzle-orm';
import { cacheLife, cacheTag } from 'next/cache';
import { cache } from 'react';
import {
  DEFAULT_LOCALE,
  type Lang,
  LOCALE_OF,
  type LocaleKey,
} from '@/i18n/config';
import {
  type FrontendConfig,
  type LocalizedFrontendConfig,
  localizeConfig,
  mergeConfig,
} from '@/lib/frontend-config';
import { pickI18nText } from '@/lib/i18n-text';
import { db } from '@/server/db';
import { systemConfig } from '@/server/db/schema';

const FRONTEND_CONFIG_KEY = 'frontend';
const SITE_NAME_FALLBACK = 'Website';
// 跨请求缓存 tag —— admin 保存配置时通过 revalidateTag(FRONTEND_CONFIG_TAG) 立即失效
export const FRONTEND_CONFIG_TAG = 'frontend-config';

// 读取失败时回退为空配置，并以 1s revalidate 短暂缓存，下次请求即重新读库
async function readStoredFrontendConfig(): Promise<Partial<FrontendConfig>> {
  'use cache';
  cacheTag(FRONTEND_CONFIG_TAG);
  try {
    const row = await db
      .select({ value: systemConfig.value })
      .from(systemConfig)
      .where(eq(systemConfig.key, FRONTEND_CONFIG_KEY))
      .limit(1);
    cacheLife('minutes');
    const stored = row[0]?.value;
    return typeof stored === 'object' && stored !== null
      ? (stored as Partial<FrontendConfig>)
      : {};
  } catch (error) {
    console.warn(
      '[config] getFrontendConfig 读取失败，已降级为默认配置:',
      error,
    );
    cacheLife('fallback');
    return {};
  }
}

// 门户前端配置（systemConfig 表 key='frontend' 下的 JSONB）与默认值合并后返回
export const getFrontendConfig = cache(
  async (): Promise<FrontendConfig> =>
    mergeConfig(await readStoredFrontendConfig()),
);

// 门户页面用：多语言字段已按当前语言取值，缺失时回退默认语言
export const getPortalConfig = cache(
  async (lang: Lang): Promise<LocalizedFrontendConfig> =>
    localizeConfig(await getFrontendConfig(), LOCALE_OF[lang]),
);

// 后台站点名（admin 顶栏、登录页 logo）。优先 basic.systemTitle，回退到 fallback。
export async function getSiteName(
  lang: LocaleKey = DEFAULT_LOCALE,
): Promise<string> {
  const cfg = await getFrontendConfig();
  return pickI18nText(cfg.basic?.systemTitle, lang, SITE_NAME_FALLBACK);
}

// 门户 SEO 标题。优先 seo.defaultTitle，缺失时回退 basic.systemTitle、再回退 fallback。
export async function getPortalTitle(
  lang: LocaleKey = DEFAULT_LOCALE,
): Promise<string> {
  const cfg = await getFrontendConfig();
  return pickI18nText(
    cfg.seo?.defaultTitle,
    lang,
    pickI18nText(cfg.basic?.systemTitle, lang, SITE_NAME_FALLBACK),
  );
}

// 印在 3D 集装箱侧面的字样。箱体贴图只画西文，固定取英文站名
export async function getContainerBrand(): Promise<string> {
  const cfg = await getFrontendConfig();
  return pickI18nText(cfg.basic?.systemTitle, 'en-US', 'XINGYUNQI');
}
