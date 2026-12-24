'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import {
  App,
  Button,
  Card,
  DatePicker,
  Drawer,
  Form,
  Input,
  Select,
  Space,
} from 'antd';
import { useState } from 'react';
import { ImageUploader } from '@/components/antd/ImageUploader';
import {
  collectTranslations,
  initialBodies,
  LocaleTabs,
  type TranslatedBodies,
} from '@/components/antd/TranslationFields';
import { RichTextEditor } from '@/components/RichTextEditor';
import { useDiscardConfirm } from '@/hooks/use-discard-confirm';
import { UploadScope, useUploadScope } from '@/hooks/use-upload';
import type { ContentTranslations } from '@/lib/content-translations';
import dayjs, { type Dayjs } from '@/lib/dayjs';
import { formatSiteDate, withSiteDate } from '@/lib/site-date';
import { validateSlugField } from '@/lib/slug';
import { type TrpcErrorLike, trpcErrorMessage } from '@/lib/trpc/error-message';
import { type RouterOutputs, useTRPC } from '@/lib/trpc/react';

export type PostDetail = RouterOutputs['posts']['adminGet'];

const POST_FIELD_LABELS = {
  title: '标题',
  slug: 'URL 别名',
  summary: '摘要',
  content: '正文',
  coverImage: '封面图片',
};

interface PostDrawerProps {
  /** 要编辑的文章；null 表示新建 */
  initial: PostDetail | null;
  /** 界面上的称呼：文章 / 案例 */
  noun: string;
  /** 新建时默认选中的分类 */
  defaultCategoryId?: number;
  onSaved: () => void;
  /** 关闭动画结束后调用 */
  onClosed: () => void;
}

/** 文章编辑抽屉，挂载即打开；编辑状态只属于这一次打开 */
export function PostDrawer({
  initial,
  noun,
  defaultCategoryId,
  onSaved,
  onClosed,
}: PostDrawerProps) {
  const trpc = useTRPC();
  const { message } = App.useApp();
  const confirmDiscard = useDiscardConfirm();
  const { uploading, report } = useUploadScope();
  const [open, setOpen] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [coverImage, setCoverImage] = useState(initial?.coverImage ?? '');
  const [content, setContent] = useState(initial?.content ?? '');
  const [bodies, setBodies] = useState<TranslatedBodies>(() =>
    initialBodies(initial?.translations),
  );
  const [form] = Form.useForm();

  const { data: categories } = useQuery(
    trpc.postCategories.list.queryOptions(),
  );

  const markDirty = () => setDirty(true);
  const requestClose = () =>
    confirmDiscard(dirty || uploading, () => setOpen(false));

  const onError = (err: TrpcErrorLike) =>
    message.error(trpcErrorMessage(err, '操作失败', POST_FIELD_LABELS));
  const onSuccess = (text: string) => () => {
    message.success(text);
    setOpen(false);
    onSaved();
  };
  const create = useMutation(
    trpc.posts.adminCreate.mutationOptions({
      onSuccess: onSuccess('已添加'),
      onError,
    }),
  );
  const update = useMutation(
    trpc.posts.adminUpdate.mutationOptions({
      onSuccess: onSuccess('已保存'),
      onError,
    }),
  );

  const handleSubmit = (vals: Record<string, unknown>) => {
    const payload = {
      ...vals,
      publishedAt: withSiteDate(
        initial?.publishedAt ?? new Date(),
        (vals.publishedAt as Dayjs).format('YYYY-MM-DD'),
      ),
      content,
      slug: (vals.slug as string | undefined)?.trim() ?? '',
      categoryId: (vals.categoryId as number | undefined) ?? null,
      summary: (vals.summary as string | undefined)?.trim() || null,
      translations: collectTranslations(
        vals.translations as ContentTranslations | undefined,
        bodies,
      ),
      coverImage: coverImage || null,
    };
    if (initial) {
      update.mutate({ id: initial.id, ...payload } as Parameters<
        typeof update.mutate
      >[0]);
    } else {
      create.mutate(payload as Parameters<typeof create.mutate>[0]);
    }
  };

  return (
    <Drawer
      afterOpenChange={(visible) => {
        if (!visible) onClosed();
      }}
      destroyOnHidden
      extra={
        <Space>
          <Button onClick={requestClose}>取消</Button>
          <Button
            disabled={uploading}
            loading={create.isPending || update.isPending}
            onClick={() => form.submit()}
            type="primary"
          >
            {uploading ? '上传中…' : '保存'}
          </Button>
        </Space>
      }
      onClose={requestClose}
      open={open}
      size="min(1180px, 94vw)"
      title={initial ? `编辑${noun}` : `添加${noun}`}
    >
      <UploadScope value={report}>
        <Form
          form={form}
          initialValues={
            initial
              ? {
                  ...initial,
                  categoryId: initial.categoryId ?? undefined,
                  publishedAt: dayjs(formatSiteDate(initial.publishedAt)),
                }
              : {
                  publishedAt: dayjs(formatSiteDate(new Date())),
                  categoryId: defaultCategoryId,
                }
          }
          layout="vertical"
          onFinish={handleSubmit}
          onFinishFailed={() => message.error('请先填写必填项')}
          onValuesChange={markDirty}
        >
          {/* 左边按语言分页签写内容，右边是与语言无关的发布设置 */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'flex-start',
              gap: 24,
            }}
          >
            <div style={{ flex: '1 1 560px', minWidth: 0 }}>
              <LocaleTabs
                base={
                  <>
                    <Form.Item
                      label="标题"
                      name="title"
                      rules={[{ required: true, message: '请填写标题' }]}
                    >
                      <Input maxLength={512} />
                    </Form.Item>
                    <Form.Item
                      extra="用于列表与 SEO 描述，留空则从正文自动截取"
                      label="摘要"
                      name="summary"
                    >
                      <Input.TextArea maxLength={512} rows={3} showCount />
                    </Form.Item>
                    <Form.Item label="正文">
                      <RichTextEditor
                        defaultValue={content}
                        onChange={(html) => {
                          setContent(html);
                          markDirty();
                        }}
                        onUploadError={(msg) => message.error(msg)}
                      />
                    </Form.Item>
                  </>
                }
                bodies={bodies}
                editorKey={initial?.id ?? 'new'}
                onBodyChange={(locale, html) => {
                  setBodies((prev) => ({ ...prev, [locale]: html }));
                  markDirty();
                }}
                onUploadError={(msg) => message.error(msg)}
              />
            </div>
            <Card
              size="small"
              style={{ flex: '0 1 320px', position: 'sticky', top: 0 }}
              title="发布设置"
            >
              <Form.Item label="分类" name="categoryId">
                <Select
                  allowClear
                  options={(categories ?? []).map((c) => ({
                    value: c.id,
                    label: c.name,
                  }))}
                  placeholder="未分类"
                />
              </Form.Item>
              <Form.Item
                label="发布日期"
                name="publishedAt"
                rules={[{ required: true, message: '请选择发布日期' }]}
              >
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item
                extra="地址为 /posts/<别名>；留空则根据标题自动生成"
                label="URL 别名"
                name="slug"
                rules={[{ validator: validateSlugField }]}
              >
                <Input placeholder="例如 company-news-2026" />
              </Form.Item>
              <Form.Item label="封面图片" style={{ marginBottom: 0 }}>
                <ImageUploader
                  module="portal"
                  onChange={(url) => {
                    setCoverImage(url ?? '');
                    markDirty();
                  }}
                  value={coverImage}
                />
              </Form.Item>
            </Card>
          </div>
        </Form>
      </UploadScope>
    </Drawer>
  );
}
