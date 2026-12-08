'use client';

import { Badge, Form, Input, Space, Tabs } from 'antd';
import type { ReactNode } from 'react';
import { RichTextEditor } from '@/components/RichTextEditor';
import {
  DEFAULT_LANGUAGE,
  type LocaleKey,
  TRANSLATION_LANGUAGES,
} from '@/i18n/config';
import type { ContentTranslations } from '@/lib/content-translations';

/** 各语言译文正文（富文本）的编辑状态，按 locale 存放 */
export type TranslatedBodies = Partial<Record<LocaleKey, string>>;

export const initialBodies = (
  translations: ContentTranslations | null | undefined,
): TranslatedBodies =>
  Object.fromEntries(
    TRANSLATION_LANGUAGES.map((l) => [
      l.locale,
      translations?.[l.locale]?.content ?? '',
    ]),
  );

/** 把表单里的译文标题、摘要与编辑器里的译文正文合成 translations 字段 */
export function collectTranslations(
  fields: ContentTranslations | undefined,
  bodies: TranslatedBodies,
): ContentTranslations {
  return Object.fromEntries(
    TRANSLATION_LANGUAGES.map((l) => [
      l.locale,
      { ...fields?.[l.locale], content: bodies[l.locale] ?? '' },
    ]),
  );
}

/** 富文本去掉标签后是否还有文字 */
const hasBody = (html: string | undefined) =>
  !!html?.replace(/<[^>]*>/g, '').trim();

/** 某种语言的译文是否填过任何内容，用于列表与页签上的状态标记 */
export function isTranslated(
  translations: ContentTranslations | null | undefined,
  locale: LocaleKey,
) {
  const entry = translations?.[locale];
  return !!(
    entry?.title?.trim() ||
    entry?.summary?.trim() ||
    hasBody(entry?.content ?? undefined)
  );
}

interface Props {
  /** 默认语言页签里的内容：标题、摘要、正文等原文字段 */
  base: ReactNode;
  bodies: TranslatedBodies;
  onBodyChange: (locale: LocaleKey, html: string) => void;
  onUploadError: (message: string) => void;
  /** 切换编辑对象时用于重建编辑器 */
  editorKey: string | number;
  summaryRows?: number;
}

/**
 * 文章 / 单页编辑器的语言页签：每种语言一个页签，默认语言放原文，其余放译文。
 * 页签由语言注册表生成，新增语言后这里自动多出一个页签，无需改动表单。
 * 译文的标题与摘要是表单字段 translations.<locale>.title / summary，正文由外层状态保存。
 */
export function LocaleTabs({
  base,
  bodies,
  onBodyChange,
  onUploadError,
  editorKey,
  summaryRows = 3,
}: Props) {
  const form = Form.useFormInstance();
  const fields = Form.useWatch('translations', form) as
    | ContentTranslations
    | undefined;

  return (
    <Tabs
      items={[
        {
          key: DEFAULT_LANGUAGE.locale,
          label: `${DEFAULT_LANGUAGE.label} · 默认`,
          // 隐藏的页签也要渲染：否则里面的表单字段不会注册，提交时丢值
          forceRender: true,
          children: base,
        },
        ...TRANSLATION_LANGUAGES.map((l) => {
          const filled =
            isTranslated(fields, l.locale) || hasBody(bodies[l.locale]);
          return {
            key: l.locale,
            forceRender: true,
            label: (
              <Space size={8}>
                {l.label}
                <Badge
                  status={filled ? 'success' : 'default'}
                  text={filled ? '已翻译' : '未翻译'}
                />
              </Space>
            ),
            children: (
              <>
                <Form.Item
                  extra={`/${l.code} 下显示；各项留空时回退${DEFAULT_LANGUAGE.label}的内容`}
                  label="标题"
                  name={['translations', l.locale, 'title']}
                >
                  <Input lang={l.htmlLang} maxLength={512} />
                </Form.Item>
                <Form.Item
                  label="摘要"
                  name={['translations', l.locale, 'summary']}
                >
                  <Input.TextArea
                    lang={l.htmlLang}
                    maxLength={512}
                    rows={summaryRows}
                    showCount
                  />
                </Form.Item>
                <Form.Item label="正文">
                  <RichTextEditor
                    defaultValue={bodies[l.locale] ?? ''}
                    key={`${l.locale}-${editorKey}`}
                    onChange={(html) => onBodyChange(l.locale, html)}
                    onUploadError={onUploadError}
                  />
                </Form.Item>
              </>
            ),
          };
        }),
      ]}
    />
  );
}
