'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { App, Button, Form, Input, Modal, Space, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useState } from 'react';
import { DraggableTable } from '@/components/antd/DraggableTable';
import { TRANSLATION_LANGUAGES } from '@/i18n/config';
import type { NameTranslations } from '@/lib/content-translations';
import { slugify, validateSlugField } from '@/lib/slug';
import { type TrpcErrorLike, trpcErrorMessage } from '@/lib/trpc/error-message';
import { type RouterOutputs, useTRPC } from '@/lib/trpc/react';

type CategoryItem = RouterOutputs['postCategories']['list'][number];

interface CategoryForm {
  name: string;
  translations?: NameTranslations | null;
  slug: string;
}

export default function AdminPostCategoriesPage() {
  const trpc = useTRPC();
  const { message, modal } = App.useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryItem | null>(null);
  // 每次打开都递增，用作 key，让表单从全新的状态开始
  const [session, setSession] = useState(0);

  const { data, isLoading, refetch } = useQuery(
    trpc.postCategories.list.queryOptions(),
  );

  const onSaved = () => {
    message.success('已保存');
    setModalOpen(false);
    void refetch();
  };
  const onError = (err: TrpcErrorLike) =>
    message.error(
      trpcErrorMessage(err, '操作失败', {
        name: '名称',
        slug: 'URL 别名',
      }),
    );

  const create = useMutation(
    trpc.postCategories.adminCreate.mutationOptions({
      onSuccess: onSaved,
      onError,
    }),
  );
  const update = useMutation(
    trpc.postCategories.adminUpdate.mutationOptions({
      onSuccess: onSaved,
      onError,
    }),
  );
  const del = useMutation(
    trpc.postCategories.adminDelete.mutationOptions({
      onSuccess: () => {
        message.success('已删除');
        void refetch();
      },
      onError,
    }),
  );

  const reorder = useMutation(
    trpc.postCategories.adminReorder.mutationOptions({
      onSuccess: () => {
        message.success('顺序已保存');
        void refetch();
      },
      onError: (err) => {
        onError(err);
        void refetch();
      },
    }),
  );

  const openEdit = (r: CategoryItem | null) => {
    setEditing(r);
    setSession((n) => n + 1);
    setModalOpen(true);
  };

  const handleSubmit = (vals: CategoryForm) => {
    const payload = { ...vals, slug: vals.slug.trim() };
    if (editing) {
      // 顺序由拖拽决定，编辑时保持原位
      update.mutate({
        id: editing.id,
        ...payload,
        sortOrder: editing.sortOrder,
      });
    } else {
      // 新分类排到最后
      const last = Math.max(-1, ...(data ?? []).map((c) => c.sortOrder));
      create.mutate({ ...payload, sortOrder: Math.min(last + 1, 9999) });
    }
  };

  const columns: ColumnsType<CategoryItem> = [
    { title: '名称', dataIndex: 'name' },
    { title: 'URL 别名', dataIndex: 'slug' },
    ...TRANSLATION_LANGUAGES.map((l) => ({
      title: `名称（${l.label}）`,
      render: (_: unknown, r: CategoryItem) =>
        r.translations?.[l.locale]?.name ?? (
          <Typography.Text type="secondary">未翻译</Typography.Text>
        ),
    })),
    {
      title: '操作',
      width: 140,
      render: (_, r) => (
        <Space>
          <Button onClick={() => openEdit(r)} size="small" type="link">
            编辑
          </Button>
          <Button
            danger
            onClick={() =>
              modal.confirm({
                title: '确认删除？',
                content: `删除后，该分类下的文章变为未分类：${r.name}`,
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
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Typography.Text type="secondary">拖动左侧手柄调整顺序</Typography.Text>
        <Button onClick={() => openEdit(null)} type="primary">
          + 添加分类
        </Button>
      </div>

      {/* 拖动每行左侧的手柄调整顺序，松手即保存；门户的分类按这个顺序显示 */}
      <DraggableTable
        columns={columns}
        dataSource={data ?? []}
        loading={isLoading || reorder.isPending}
        onOrderChange={(rows) => reorder.mutate({ ids: rows.map((r) => r.id) })}
        pagination={false}
        size="middle"
      />

      <Modal
        destroyOnHidden
        footer={null}
        onCancel={() => setModalOpen(false)}
        open={modalOpen}
        title={editing ? '编辑分类' : '添加分类'}
      >
        <CategoryEditor
          editing={editing}
          key={session}
          onSubmit={handleSubmit}
          saving={create.isPending || update.isPending}
        />
      </Modal>
    </div>
  );
}

function CategoryEditor({
  editing,
  saving,
  onSubmit,
}: {
  /** 要编辑的分类；null 表示新建 */
  editing: CategoryItem | null;
  saving: boolean;
  onSubmit: (vals: CategoryForm) => void;
}) {
  const [form] = Form.useForm<CategoryForm>();
  return (
    <Form<CategoryForm>
      form={form}
      initialValues={editing ?? undefined}
      layout="vertical"
      onFinish={onSubmit}
      onValuesChange={(changed: Partial<CategoryForm>) => {
        if (
          !editing &&
          changed.name !== undefined &&
          !form.isFieldTouched('slug')
        ) {
          form.setFieldValue('slug', slugify(changed.name));
        }
      }}
      style={{ marginTop: 16 }}
    >
      <Form.Item label="名称" name="name" rules={[{ required: true }]}>
        <Input maxLength={64} />
      </Form.Item>
      {TRANSLATION_LANGUAGES.map((l) => (
        <Form.Item
          extra={`/${l.code} 下显示；留空时回退默认语言的名称`}
          key={l.locale}
          label={`名称（${l.label}）`}
          name={['translations', l.locale, 'name']}
        >
          <Input lang={l.htmlLang} maxLength={64} />
        </Form.Item>
      ))}
      <Form.Item
        extra="用于列表筛选地址 /posts?category=<别名>"
        label="URL 别名"
        name="slug"
        rules={[{ required: true }, { validator: validateSlugField }]}
      >
        <Input placeholder="例如 news" />
      </Form.Item>
      <Form.Item>
        <Button block htmlType="submit" loading={saving} type="primary">
          保存
        </Button>
      </Form.Item>
    </Form>
  );
}
