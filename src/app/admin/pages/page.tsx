'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import {
  App,
  Button,
  Drawer,
  Form,
  Input,
  Space,
  Spin,
  Table,
  Tag,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useEffect, useRef, useState } from 'react';
import { EllipsisCell } from '@/components/antd/EllipsisCell';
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
import dayjs from '@/lib/dayjs';
import { slugify, validateSlugField } from '@/lib/slug';
import { type TrpcErrorLike, trpcErrorMessage } from '@/lib/trpc/error-message';
import { type RouterOutputs, useTRPC } from '@/lib/trpc/react';

type PageItem = RouterOutputs['pages']['adminList'][number];
type PageDetail = RouterOutputs['pages']['adminGet'];

const PAGE_FIELD_LABELS = {
  title: '标题',
  slug: 'URL 别名',
  summary: '摘要',
  content: '正文',
};

interface PageForm {
  title: string;
  slug: string;
  summary?: string;
  translations?: ContentTranslations;
}

export default function AdminPagesPage() {
  const trpc = useTRPC();
  const { message, modal } = App.useApp();
  // session 每次打开都递增，用作 key，让每次编辑从全新的状态开始
  const [editing, setEditing] = useState<{
    session: number;
    pageId: number | null;
  } | null>(null);
  const sessionRef = useRef(0);
  const openEditor = (pageId: number | null) => {
    sessionRef.current += 1;
    setEditing({ session: sessionRef.current, pageId });
  };

  const { data, isLoading, refetch } = useQuery(
    trpc.pages.adminList.queryOptions(),
  );
  const onError = (err: { message: string }) =>
    message.error(err.message || '操作失败');

  const del = useMutation(
    trpc.pages.adminDelete.mutationOptions({
      onSuccess: () => {
        message.success('已删除');
        void refetch();
      },
      onError,
    }),
  );
  const togglePublish = useMutation(
    trpc.pages.adminTogglePublish.mutationOptions({
      onSuccess: () => void refetch(),
      onError,
    }),
  );

  const columns: ColumnsType<PageItem> = [
    {
      title: '标题',
      dataIndex: 'title',
      ellipsis: { showTitle: false },
      render: (v: string) => <EllipsisCell value={v} />,
    },
    {
      title: '访问地址',
      dataIndex: 'slug',
      render: (v: string, r) =>
        r.isPublished ? (
          <a href={`/${v}`} rel="noreferrer" target="_blank">
            /{v}
          </a>
        ) : (
          `/${v}`
        ),
    },
    {
      title: '更新时间',
      dataIndex: 'updatedAt',
      width: 170,
      render: (v: Date | null, r) =>
        dayjs(v ?? r.createdAt).format('YYYY-MM-DD HH:mm'),
    },
    {
      title: '状态',
      dataIndex: 'isPublished',
      width: 80,
      render: (v: boolean) => (
        <Tag color={v ? 'success' : 'default'}>{v ? '已上线' : '草稿'}</Tag>
      ),
    },
    {
      title: '操作',
      width: 210,
      render: (_, r) => (
        <Space>
          <Button onClick={() => openEditor(r.id)} size="small" type="link">
            编辑
          </Button>
          <Button
            href={`/api/preview?type=page&slug=${r.slug}`}
            size="small"
            target="_blank"
            type="link"
          >
            预览
          </Button>
          <Button
            onClick={() =>
              modal.confirm({
                title: r.isPublished ? '确认下线？' : '确认上线？',
                content: r.title,
                okType: r.isPublished ? 'danger' : 'primary',
                onOk: () =>
                  togglePublish.mutate({
                    id: r.id,
                    isPublished: !r.isPublished,
                  }),
              })
            }
            size="small"
            type="link"
          >
            {r.isPublished ? '下线' : '上线'}
          </Button>
          <Button
            danger
            onClick={() =>
              modal.confirm({
                title: '确认删除？',
                content: r.title,
                okType: 'danger',
                onOk: () => del.mutate({ id: r.id }),
              })
            }
            size="small"
            type="link"
          >
            删除
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <div
        style={{
          marginBottom: 16,
          display: 'flex',
          justifyContent: 'flex-end',
        }}
      >
        <Button onClick={() => openEditor(null)} type="primary">
          + 添加页面
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={data ?? []}
        loading={isLoading}
        pagination={false}
        rowKey="id"
        size="middle"
      />

      {editing && (
        <PageDrawer
          key={editing.session}
          onClosed={() => setEditing(null)}
          onSaved={() => void refetch()}
          pageId={editing.pageId}
        />
      )}
    </div>
  );
}

/** 单页编辑抽屉，挂载即打开；pageId 为 null 表示新建 */
function PageDrawer({
  pageId,
  onSaved,
  onClosed,
}: {
  pageId: number | null;
  onSaved: () => void;
  /** 关闭动画结束后调用 */
  onClosed: () => void;
}) {
  const trpc = useTRPC();
  const { message } = App.useApp();
  const confirmDiscard = useDiscardConfirm();
  const { uploading, report } = useUploadScope();
  const [open, setOpen] = useState(true);
  const [dirty, setDirty] = useState(false);
  const detail = useQuery({
    ...trpc.pages.adminGet.queryOptions({ id: pageId ?? 0 }),
    enabled: pageId !== null,
    // 每次打开都从服务端读取最新内容，编辑期间不自动重新读取
    gcTime: 0,
    staleTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  useEffect(() => {
    if (!detail.isError) return;
    message.error(trpcErrorMessage(detail.error, '读取页面失败'));
    setOpen(false);
  }, [detail.isError, detail.error, message]);

  return (
    <Drawer
      afterOpenChange={(visible) => {
        if (!visible) onClosed();
      }}
      destroyOnHidden
      onClose={() => confirmDiscard(dirty || uploading, () => setOpen(false))}
      open={open}
      size="min(980px, 94vw)"
      title={pageId === null ? '添加页面' : '编辑页面'}
    >
      {pageId !== null && !detail.data ? (
        <Spin style={{ display: 'block', margin: '48px auto' }} />
      ) : (
        <UploadScope value={report}>
          <PageEditor
            initial={detail.data ?? null}
            onDirty={() => setDirty(true)}
            onSaved={() => {
              message.success('已保存');
              setOpen(false);
              onSaved();
            }}
            uploading={uploading}
          />
        </UploadScope>
      )}
    </Drawer>
  );
}

function PageEditor({
  initial,
  uploading,
  onDirty,
  onSaved,
}: {
  initial: PageDetail | null;
  /** 有文件正在上传，此时不能保存 */
  uploading: boolean;
  onDirty: () => void;
  onSaved: () => void;
}) {
  const trpc = useTRPC();
  const { message } = App.useApp();
  const [form] = Form.useForm<PageForm>();
  const [content, setContent] = useState(initial?.content ?? '');
  const [bodies, setBodies] = useState<TranslatedBodies>(() =>
    initialBodies(initial?.translations),
  );

  const onError = (err: TrpcErrorLike) =>
    message.error(trpcErrorMessage(err, '操作失败', PAGE_FIELD_LABELS));
  const create = useMutation(
    trpc.pages.adminCreate.mutationOptions({ onSuccess: onSaved, onError }),
  );
  const update = useMutation(
    trpc.pages.adminUpdate.mutationOptions({ onSuccess: onSaved, onError }),
  );

  const handleSubmit = (vals: PageForm) => {
    const payload = {
      title: vals.title,
      slug: vals.slug.trim(),
      summary: vals.summary?.trim() || null,
      content,
      translations: collectTranslations(vals.translations, bodies),
    };
    if (initial) {
      update.mutate({ id: initial.id, ...payload });
    } else {
      create.mutate(payload);
    }
  };

  return (
    <Form<PageForm>
      form={form}
      initialValues={
        initial
          ? {
              title: initial.title,
              slug: initial.slug,
              summary: initial.summary ?? undefined,
              translations: initial.translations ?? undefined,
            }
          : undefined
      }
      layout="vertical"
      onFinish={handleSubmit}
      onValuesChange={(changed: Partial<PageForm>) => {
        onDirty();
        if (
          !initial &&
          changed.title !== undefined &&
          !form.isFieldTouched('slug')
        ) {
          form.setFieldValue('slug', slugify(changed.title));
        }
      }}
    >
      <Form.Item
        extra="页面访问地址为 /<别名>，可在门户设置的导航菜单中直接选择"
        label="URL 别名"
        name="slug"
        rules={[{ required: true }, { validator: validateSlugField }]}
      >
        <Input placeholder="例如 about-us" />
      </Form.Item>
      <LocaleTabs
        base={
          <>
            <Form.Item label="标题" name="title" rules={[{ required: true }]}>
              <Input maxLength={512} />
            </Form.Item>
            <Form.Item
              extra="显示在页头标题旁，也用于 SEO 描述；留空则从正文自动截取"
              label="摘要"
              name="summary"
            >
              <Input.TextArea maxLength={512} rows={2} showCount />
            </Form.Item>
            <Form.Item label="正文">
              <RichTextEditor
                defaultValue={content}
                onChange={(html) => {
                  setContent(html);
                  onDirty();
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
          onDirty();
        }}
        onUploadError={(msg) => message.error(msg)}
        summaryRows={2}
      />
      <Form.Item>
        <Button
          block
          disabled={uploading}
          htmlType="submit"
          loading={create.isPending || update.isPending}
          type="primary"
        >
          {uploading ? '上传中…' : '保存'}
        </Button>
      </Form.Item>
    </Form>
  );
}
