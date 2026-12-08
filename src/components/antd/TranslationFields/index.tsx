'use client';

import { Divider, Form, Input } from 'antd';
import { RichTextEditor } from '@/components/RichTextEditor';
import { type LocaleKey, TRANSLATION_LANGUAGES } from '@/i18n/config';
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

interface Props {
  bodies: TranslatedBodies;
  onBodyChange: (locale: LocaleKey, html: string) => void;
  onUploadError: (message: string) => void;
  /** 切换编辑对象时用于重建编辑器 */
  editorKey: string | number;
  summaryRows?: number;
}

/**
 * 文章 / 单页表单里的译文区：默认语言之外每种语言一组「标题、摘要、正文」。
 * 标题与摘要是表单字段 translations.<locale>.title / summary，正文由外层状态保存。
 */
export function TranslationFields({
  bodies,
  onBodyChange,
  onUploadError,
  editorKey,
  summaryRows = 3,
}: Props) {
  return (
    <>
      {TRANSLATION_LANGUAGES.map((l) => (
        <div key={l.locale}>
          <Divider titlePlacement="start">{l.label}（选填）</Divider>
          <Form.Item
            extra={`/${l.code} 下显示；各项留空时回退默认语言的内容`}
            label={`标题（${l.label}）`}
            name={['translations', l.locale, 'title']}
          >
            <Input lang={l.htmlLang} maxLength={512} />
          </Form.Item>
          <Form.Item
            label={`摘要（${l.label}）`}
            name={['translations', l.locale, 'summary']}
          >
            <Input.TextArea
              lang={l.htmlLang}
              maxLength={512}
              rows={summaryRows}
              showCount
            />
          </Form.Item>
          <Form.Item label={`正文（${l.label}）`}>
            <RichTextEditor
              defaultValue={bodies[l.locale] ?? ''}
              key={`${l.locale}-${editorKey}`}
              onChange={(html) => onBodyChange(l.locale, html)}
              onUploadError={onUploadError}
            />
          </Form.Item>
        </div>
      ))}
    </>
  );
}
