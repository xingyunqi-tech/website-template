import { describe, expect, it } from 'vitest';
import {
  type ConfigSchema,
  extractDefaults,
  localizeValues,
} from '@/lib/config-schema';
import {
  defaultFrontendConfig,
  frontendConfigZod,
  localizeConfig,
  mergeConfig,
} from '@/lib/frontend-config';
import { pickI18nText } from '@/lib/i18n-text';

const schema = {
  section: {
    type: 'object',
    title: '区块',
    properties: {
      title: {
        type: 'string',
        title: '标题',
        inputType: 'i18n',
        defaultValue: { 'zh-CN': '标题', 'en-US': 'Title' },
      },
      href: { type: 'string', title: '链接', defaultValue: '/a' },
      items: {
        type: 'array',
        title: '列表',
        items: {
          type: 'object',
          title: '项',
          properties: {
            label: {
              type: 'string',
              title: '名称',
              inputType: 'i18n',
              defaultValue: { 'zh-CN': '', 'en-US': '' },
            },
          },
        },
        defaultValue: [{ label: { 'zh-CN': '甲', 'en-US': 'A' } }],
      },
    },
  },
} as const satisfies ConfigSchema;

const pick = (locale: string) => (text: string | Record<string, string>) =>
  pickI18nText(text, locale);

describe('pickI18nText', () => {
  it('按 指定语言 → 默认语言 → 任意值 回退', () => {
    expect(pickI18nText({ 'zh-CN': '中', 'en-US': 'En' }, 'en-US')).toBe('En');
    expect(pickI18nText({ 'zh-CN': '中', 'en-US': '' }, 'en-US')).toBe('中');
    expect(pickI18nText({ 'ja-JP': '日' }, 'en-US')).toBe('日');
    expect(pickI18nText('纯字符串', 'en-US')).toBe('纯字符串');
    expect(pickI18nText(null, 'en-US', '兜底')).toBe('兜底');
  });
});

describe('localizeValues', () => {
  it('把嵌套对象与数组里的多语言字段换成字符串，其他字段不动', () => {
    const defaults = extractDefaults(schema);
    expect(localizeValues(schema, defaults, pick('en-US'))).toEqual({
      section: { title: 'Title', href: '/a', items: [{ label: 'A' }] },
    });
  });

  it('兼容改为多语言之前保存的纯字符串', () => {
    const value = { section: { title: '旧标题', href: '/a', items: [] } };
    expect(localizeValues(schema, value, pick('en-US'))).toEqual(value);
  });
});

describe('门户配置', () => {
  it('默认配置按任一语言取值后，文案字段都是字符串', () => {
    for (const locale of ['zh-CN', 'en-US'] as const) {
      const cfg = localizeConfig(defaultFrontendConfig, locale);
      expect(typeof cfg.home.hero.title).toBe('string');
      expect(typeof cfg.nav.links[0]?.label).toBe('string');
      expect(typeof cfg.footer.tagline).toBe('string');
    }
    expect(
      localizeConfig(defaultFrontendConfig, 'en-US').nav.links[0]?.label,
    ).toBe('Home');
  });

  it('保存校验同时接受多语言对象与旧的纯字符串', () => {
    expect(
      frontendConfigZod.safeParse({
        home: { hero: { title: { 'zh-CN': '甲', 'en-US': 'A' } } },
      }).success,
    ).toBe(true);
    expect(
      frontendConfigZod.safeParse({ home: { hero: { title: '旧标题' } } })
        .success,
    ).toBe(true);
    expect(
      frontendConfigZod.safeParse({ home: { hero: { title: 123 } } }).success,
    ).toBe(false);
  });

  it('已保存的纯字符串覆盖默认的多语言对象后仍能取值', () => {
    const merged = mergeConfig({
      home: { hero: { title: '旧标题' } },
    } as unknown as Parameters<typeof mergeConfig>[0]);
    expect(localizeConfig(merged, 'en-US').home.hero.title).toBe('旧标题');
  });
});
