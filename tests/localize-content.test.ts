import { describe, expect, it } from 'vitest';
import {
  contentTranslationsSchema,
  pruneTranslations,
} from '@/lib/content-translations';
import { localizeContent, localizeName } from '@/lib/localize-content';

const post = {
  id: 1,
  title: '中文标题',
  summary: '中文摘要',
  content: '<p>中文正文</p>',
  translations: null as Parameters<typeof localizeContent>[0]['translations'],
};

describe('localizeContent', () => {
  it('默认语言原样返回', () => {
    const row = {
      ...post,
      translations: { 'en-US': { title: 'English title' } },
    };
    expect(localizeContent(row, 'zh')).toBe(row);
  });

  it('没有译文时回退默认语言', () => {
    expect(localizeContent(post, 'en')).toBe(post);
    expect(localizeContent({ ...post, translations: {} }, 'en').title).toBe(
      '中文标题',
    );
  });

  it('逐字段回退：只译了标题时，摘要与正文仍用默认语言', () => {
    const row = localizeContent(
      { ...post, translations: { 'en-US': { title: ' English title ' } } },
      'en',
    );
    expect(row.title).toBe('English title');
    expect(row.summary).toBe('中文摘要');
    expect(row.content).toBe('<p>中文正文</p>');
  });

  it('有译文正文但没有译文摘要时，摘要留空，不混用默认语言的摘要', () => {
    const row = localizeContent(
      {
        ...post,
        translations: { 'en-US': { content: '<p>English body</p>' } },
      },
      'en',
    );
    expect(row.content).toBe('<p>English body</p>');
    expect(row.summary).toBeNull();
    expect(row.title).toBe('中文标题');
  });

  it('只有空标签的译文正文视为没有', () => {
    const row = localizeContent(
      { ...post, translations: { 'en-US': { content: '<p> </p>' } } },
      'en',
    );
    expect(row.content).toBe('<p>中文正文</p>');
    expect(row.summary).toBe('中文摘要');
  });
});

describe('localizeName', () => {
  it('有译名用译名，否则回退默认语言', () => {
    const row = {
      name: '公司动态',
      translations: { 'en-US': { name: 'News' } },
    };
    expect(localizeName(row, 'en')).toBe('News');
    expect(localizeName(row, 'zh')).toBe('公司动态');
    expect(localizeName({ name: '公司动态', translations: null }, 'en')).toBe(
      '公司动态',
    );
  });
});

describe('pruneTranslations', () => {
  it('undefined 表示不修改，null 表示清空', () => {
    expect(pruneTranslations(undefined)).toBeUndefined();
    expect(pruneTranslations(null)).toBeNull();
  });

  it('去掉空字段、空语言与默认语言的键，全空时为 null', () => {
    expect(
      pruneTranslations({
        'zh-CN': { title: '不该存在这里' },
        'en-US': { title: '  Title ', summary: '   ', content: '<p></p>' },
      }),
    ).toEqual({ 'en-US': { title: 'Title' } });
    expect(
      pruneTranslations({ 'en-US': { title: '', content: '<p> </p>' } }),
    ).toBeNull();
  });

  it('正文保留原始 HTML', () => {
    expect(pruneTranslations({ 'en-US': { content: '<p>Body</p> ' } })).toEqual(
      { 'en-US': { content: '<p>Body</p> ' } },
    );
  });
});

describe('contentTranslationsSchema', () => {
  it('接受部分语言，拒绝未知语言与超长标题', () => {
    expect(
      contentTranslationsSchema.safeParse({ 'en-US': { title: 'ok' } }).success,
    ).toBe(true);
    expect(contentTranslationsSchema.safeParse({}).success).toBe(true);
    expect(
      contentTranslationsSchema.safeParse({ 'xx-XX': { title: 'no' } }).success,
    ).toBe(false);
    expect(
      contentTranslationsSchema.safeParse({
        'en-US': { title: 'a'.repeat(513) },
      }).success,
    ).toBe(false);
  });
});
