'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  App,
  Button,
  DatePicker,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Table,
  Tag,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useState } from 'react';
import { EllipsisCell } from '@/components/antd/EllipsisCell';
import { ImageUploader } from '@/components/antd/ImageUploader';
import {
  collectTranslations,
  initialBodies,
  type TranslatedBodies,
  TranslationFields,
} from '@/components/antd/TranslationFields';
import { RichTextEditor } from '@/components/RichTextEditor';
import type { ContentTranslations } from '@/lib/content-translations';
import dayjs, { type Dayjs } from '@/lib/dayjs';
import { validateSlugField } from '@/lib/slug';
import { type TrpcErrorLike, trpcErrorMessage } from '@/lib/trpc/error-message';
import { type RouterOutputs, useTRPC } from '@/lib/trpc/react';

type PostItem = RouterOutputs['posts']['adminList']['items'][number];
type PostDetail = RouterOutputs['posts']['adminGet'];

const POST_FIELD_LABELS = {
  title: '标题',
  slug: 'URL 别名',
  summary: '摘要',
  content: '正文',
  coverImage: '封面图片',
};

export default function AdminPostsView() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const { message, modal } = App.useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PostDetail | null>(null);
  const [openingId, setOpeningId] = useState<number | null>(null);
  const [coverImage, setCoverImage] = useState<string>('');
  const [content, setContent] = useState('');
  const [bodies, setBodies] = useState<TranslatedBodies>({});
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [form] = Form.useForm();

  const { data: categories } = useQuery(
    trpc.postCategories.list.queryOptions(),
  );

  const { data, isLoading, refetch } = useQuery(
    trpc.posts.adminList.queryOptions({
      page,
      pageSize,
    }),
  );

  const create = useMutation(
    trpc.posts.adminCreate.mutationOptions({
      onSuccess: () => {
        message.success('已添加');
        setModalOpen(false);
        void refetch();
      },
      onError: (err) =>
        message.error(trpcErrorMessage(err, '操作失败', POST_FIELD_LABELS)),
    }),
  );

  const update = useMutation(
    trpc.posts.adminUpdate.mutationOptions({
      onSuccess: () => {
        message.success('已保存');
        setModalOpen(false);
        void refetch();
      },
      onError: (err) =>
        message.error(trpcErrorMessage(err, '操作失败', POST_FIELD_LABELS)),
    }),
  );

  const del = useMutation(
    trpc.posts.adminDelete.mutationOptions({
      onSuccess: () => {
        message.success('已删除');
        void refetch();
      },
      onError: () => message.error('删除失败'),
    }),
  );

  const togglePublish = useMutation(
    trpc.posts.adminTogglePublish.mutationOptions({
      onSuccess: () => void refetch(),
      onError: () => message.error('操作失败'),
    }),
  );

  const openCreate = () => {
    setEditing(null);
    setCoverImage('');
    setContent('');
    setBodies(initialBodies(null));
    setModalOpen(true);
  };

  const openEdit = async (r: PostItem) => {
    setOpeningId(r.id);
    try {
      const detail = await queryClient.fetchQuery({
        ...trpc.posts.adminGet.queryOptions({ id: r.id }),
        staleTime: 0,
        gcTime: 0,
      });
      setEditing(detail);
      setCoverImage(detail.coverImage ?? '');
      setContent(detail.content ?? '');
      setBodies(initialBodies(detail.translations));
      setModalOpen(true);
    } catch (err) {
      message.error(trpcErrorMessage(err as TrpcErrorLike, '读取文章失败'));
    } finally {
      setOpeningId(null);
    }
  };

  const handleSubmit = (vals: Record<string, unknown>) => {
    const payload = {
      ...vals,
      publishedAt: (vals.publishedAt as Dayjs).toDate(),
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
    if (editing) {
      update.mutate({ id: editing.id, ...payload } as Parameters<
        typeof update.mutate
      >[0]);
    } else {
      create.mutate(payload as Parameters<typeof create.mutate>[0]);
    }
  };

  const handleDelete = (r: PostItem) => {
    modal.confirm({
      title: '确认删除？',
      content: r.title,
      okType: 'danger',
      onOk: () => del.mutate({ id: r.id }),
    });
  };

  const columns: ColumnsType<PostItem> = [
    {
      title: '#',
      width: 56,
      align: 'center',
      render: (_, __, idx) => (page - 1) * pageSize + idx + 1,
    },
    {
      title: '封面',
      dataIndex: 'coverImage',
      width: 72,
      render: (v: string | null) =>
        v ? (
          <img
            alt=""
            src={v}
            style={{
              width: 48,
              height: 32,
              objectFit: 'cover',
              borderRadius: 4,
            }}
          />
        ) : (
          <div
            style={{
              width: 48,
              height: 32,
              background: '#f0f0f0',
              borderRadius: 4,
            }}
          />
        ),
    },
    {
      title: '标题',
      dataIndex: 'title',
      ellipsis: { showTitle: false },
      render: (v: string) => <EllipsisCell value={v} />,
    },
    {
      title: '分类',
      dataIndex: 'categoryName',
      width: 120,
      render: (v: string | null) => v ?? '-',
    },
    {
      title: '发布日期',
      dataIndex: 'publishedAt',
      width: 130,
      render: (v: Date) => dayjs(v).format('YYYY-MM-DD'),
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
          <Button
            loading={openingId === r.id}
            onClick={() => void openEdit(r)}
            size="small"
            type="link"
          >
            编辑
          </Button>
          <Button
            href={`/api/preview?type=post&slug=${r.slug}`}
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
            onClick={() => handleDelete(r)}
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
        <Button onClick={openCreate} type="primary">
          + 添加文章
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={data?.items ?? []}
        loading={isLoading}
        pagination={{
          current: page,
          pageSize,
          total: data?.total ?? 0,
          onChange: setPage,
          showSizeChanger: false,
        }}
        rowKey="id"
        size="middle"
      />

      <Modal
        destroyOnHidden
        footer={null}
        onCancel={() => setModalOpen(false)}
        open={modalOpen}
        title={editing ? '编辑文章' : '添加文章'}
        width={960}
      >
        <Form
          form={form}
          initialValues={
            editing
              ? {
                  ...editing,
                  categoryId: editing.categoryId ?? undefined,
                  publishedAt: dayjs(editing.publishedAt),
                }
              : { publishedAt: dayjs() }
          }
          layout="vertical"
          onFinish={handleSubmit}
          preserve={false}
          style={{ marginTop: 16 }}
        >
          <Form.Item label="标题" name="title" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item
            extra="用于文章地址 /posts/<别名>；留空则根据标题自动生成"
            label="URL 别名"
            name="slug"
            rules={[{ validator: validateSlugField }]}
          >
            <Input placeholder="例如 company-news-2026" />
          </Form.Item>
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
            rules={[{ required: true }]}
          >
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            extra="用于列表卡片与 SEO 描述，留空则从正文自动截取"
            label="摘要"
            name="summary"
          >
            <Input.TextArea maxLength={512} rows={3} showCount />
          </Form.Item>
          <Form.Item label="封面图片">
            <ImageUploader
              module="portal"
              onChange={(url) => setCoverImage(url ?? '')}
              value={coverImage}
            />
          </Form.Item>
          <Form.Item label="正文内容">
            <RichTextEditor
              defaultValue={content}
              key={editing?.id ?? 'new'}
              onChange={setContent}
              onUploadError={(msg) => message.error(msg)}
            />
          </Form.Item>
          <TranslationFields
            bodies={bodies}
            editorKey={editing?.id ?? 'new'}
            onBodyChange={(locale, html) =>
              setBodies((prev) => ({ ...prev, [locale]: html }))
            }
            onUploadError={(msg) => message.error(msg)}
          />
          <Form.Item>
            <Button
              block
              htmlType="submit"
              loading={create.isPending || update.isPending}
              type="primary"
            >
              保存
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
