'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import {
  App,
  Button,
  Form,
  Input,
  InputNumber,
  Modal,
  Space,
  Table,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useState } from 'react';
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
  sortOrder: number;
}

export default function AdminPostCategoriesPage() {
  const trpc = useTRPC();
  const { message, modal } = App.useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryItem | null>(null);
  const [form] = Form.useForm<CategoryForm>();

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
        sortOrder: '排序',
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

  const openEdit = (r: CategoryItem | null) => {
    setEditing(r);
    setModalOpen(true);
  };

  const handleSubmit = (vals: CategoryForm) => {
    const payload = { ...vals, slug: vals.slug.trim() };
    if (editing) {
      update.mutate({ id: editing.id, ...payload });
    } else {
      create.mutate(payload);
    }
  };

  const columns: ColumnsType<CategoryItem> = [
    { title: '名称', dataIndex: 'name' },
    { title: 'URL 别名', dataIndex: 'slug' },
    { title: '排序', dataIndex: 'sortOrder', width: 100 },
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
          justifyContent: 'flex-end',
        }}
      >
        <Button onClick={() => openEdit(null)} type="primary">
          + 添加分类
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

      <Modal
        destroyOnHidden
        footer={null}
        onCancel={() => setModalOpen(false)}
        open={modalOpen}
        title={editing ? '编辑分类' : '添加分类'}
      >
        <Form<CategoryForm>
          form={form}
          initialValues={editing ?? { sortOrder: 0 }}
          layout="vertical"
          onFinish={handleSubmit}
          onValuesChange={(changed: Partial<CategoryForm>) => {
            if (
              !editing &&
              changed.name !== undefined &&
              !form.isFieldTouched('slug')
            ) {
              form.setFieldValue('slug', slugify(changed.name));
            }
          }}
          preserve={false}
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
          <Form.Item extra="数字越小越靠前" label="排序" name="sortOrder">
            <InputNumber max={9999} min={0} style={{ width: '100%' }} />
          </Form.Item>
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
