'use client';

import { PlusOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  App,
  Button,
  Card,
  DatePicker,
  Drawer,
  Form,
  Input,
  Segmented,
  Select,
  Space,
  Switch,
  Table,
  Tag,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { EllipsisCell } from '@/components/antd/EllipsisCell';
import { ImageUploader } from '@/components/antd/ImageUploader';
import {
  collectTranslations,
  initialBodies,
  isTranslated,
  LocaleTabs,
  type TranslatedBodies,
} from '@/components/antd/TranslationFields';
import { RichTextEditor } from '@/components/RichTextEditor';
import { useFrontendConfig } from '@/hooks/use-frontend-config';
import { TRANSLATION_LANGUAGES } from '@/i18n/config';
import type { ContentTranslations } from '@/lib/content-translations';
import dayjs, { type Dayjs } from '@/lib/dayjs';
import { formatSiteDate, withSiteDate } from '@/lib/site-date';
import { validateSlugField } from '@/lib/slug';
import { type TrpcErrorLike, trpcErrorMessage } from '@/lib/trpc/error-message';
import { type RouterOutputs, useTRPC } from '@/lib/trpc/react';
import { PageBody, Toolbar } from '../_components/PageBody';

type PostItem = RouterOutputs['posts']['adminList']['items'][number];
type PostDetail = RouterOutputs['posts']['adminGet'];
type StatusFilter = 'all' | 'published' | 'draft';

const POST_FIELD_LABELS = {
  title: '标题',
  slug: 'URL 别名',
  summary: '摘要',
  content: '正文',
  coverImage: '封面图片',
};

const PAGE_SIZE = 20;

// useSearchParams 在预渲染时需要 Suspense 边界
export default function AdminPostsPage() {
  return (
    <Suspense>
      <AdminPostsView />
    </Suspense>
  );
}

function AdminPostsView() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const { message, modal } = App.useApp();
  // /admin/posts?view=cases：只管理「案例」分类下的文章
  const casesView = useSearchParams().get('view') === 'cases';
  const noun = casesView ? '案例' : '文章';
  const casesSlug = useFrontendConfig().cases?.category;

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<PostDetail | null>(null);
  const [openingId, setOpeningId] = useState<number | null>(null);
  const [coverImage, setCoverImage] = useState<string>('');
  const [content, setContent] = useState('');
  const [bodies, setBodies] = useState<TranslatedBodies>({});
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<number | 'none' | undefined>();
  const [status, setStatus] = useState<StatusFilter>('all');
  const [form] = Form.useForm();

  const { data: categories } = useQuery(
    trpc.postCategories.list.queryOptions(),
  );
  const casesId = categories?.find((c) => c.slug === casesSlug)?.id;

  const { data, isLoading, refetch } = useQuery({
    ...trpc.posts.adminList.queryOptions({
      page,
      pageSize: PAGE_SIZE,
      search: search || undefined,
      categoryId: casesView ? casesId : category,
      // 文章列表不混入案例；案例有自己的入口
      excludeCategoryId: casesView ? undefined : casesId,
      isPublished: status === 'all' ? undefined : status === 'published',
    }),
    // 案例视图要等分类加载完才知道筛哪个分类
    enabled: !casesView || casesId !== undefined,
  });

  const onError = (err: TrpcErrorLike) =>
    message.error(trpcErrorMessage(err, '操作失败', POST_FIELD_LABELS));
  const onSaved = (text: string) => () => {
    message.success(text);
    setDrawerOpen(false);
    void refetch();
  };

  const create = useMutation(
    trpc.posts.adminCreate.mutationOptions({
      onSuccess: onSaved('已添加'),
      onError,
    }),
  );
  const update = useMutation(
    trpc.posts.adminUpdate.mutationOptions({
      onSuccess: onSaved('已保存'),
      onError,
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
      onSuccess: (_, vars) => {
        message.success(vars.isPublished ? '已上线' : '已下线');
        void refetch();
      },
      onError: () => message.error('操作失败'),
    }),
  );

  const openCreate = () => {
    setEditing(null);
    setCoverImage('');
    setContent('');
    setBodies(initialBodies(null));
    setDrawerOpen(true);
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
      setDrawerOpen(true);
    } catch (err) {
      message.error(trpcErrorMessage(err as TrpcErrorLike, `读取${noun}失败`));
    } finally {
      setOpeningId(null);
    }
  };

  const handleSubmit = (vals: Record<string, unknown>) => {
    const payload = {
      ...vals,
      publishedAt: withSiteDate(
        editing?.publishedAt ?? new Date(),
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
    if (editing) {
      update.mutate({ id: editing.id, ...payload } as Parameters<
        typeof update.mutate
      >[0]);
    } else {
      create.mutate(payload as Parameters<typeof create.mutate>[0]);
    }
  };

  const resetPage = () => setPage(1);

  const columns: ColumnsType<PostItem> = [
    {
      title: '封面',
      dataIndex: 'coverImage',
      width: 76,
      render: (v: string | null) =>
        v ? (
          <img
            alt=""
            src={v}
            style={{
              width: 52,
              height: 36,
              objectFit: 'cover',
              borderRadius: 6,
            }}
          />
        ) : (
          <div
            style={{
              width: 52,
              height: 36,
              background: 'var(--ant-color-fill-secondary)',
              borderRadius: 6,
            }}
          />
        ),
    },
    {
      title: '标题',
      dataIndex: 'title',
      // 其余列都是定宽；窄屏下表格横向滚动，标题列不被挤没
      width: 300,
      ellipsis: { showTitle: false },
      render: (v: string) => <EllipsisCell value={v} />,
    },
    ...(casesView
      ? []
      : ([
          {
            title: '分类',
            dataIndex: 'categoryName',
            width: 120,
            render: (v: string | null) => v ?? '-',
          },
        ] satisfies ColumnsType<PostItem>)),
    {
      title: '译文',
      width: 40 + TRANSLATION_LANGUAGES.length * 44,
      render: (_, r) => (
        <Space size={4}>
          {TRANSLATION_LANGUAGES.map((l) => (
            <Tag
              color={
                isTranslated(r.translations, l.locale) ? 'green' : undefined
              }
              key={l.locale}
              style={{ marginInlineEnd: 0 }}
              title={`${l.label}：${isTranslated(r.translations, l.locale) ? '已翻译' : '未翻译'}`}
              variant="filled"
            >
              {l.short}
            </Tag>
          ))}
        </Space>
      ),
    },
    {
      title: '发布日期',
      dataIndex: 'publishedAt',
      width: 120,
      render: (v: Date) => formatSiteDate(v),
    },
    {
      title: '上线',
      dataIndex: 'isPublished',
      width: 76,
      render: (v: boolean, r) => (
        <Switch
          aria-label={v ? '下线' : '上线'}
          checked={v}
          loading={
            togglePublish.isPending && togglePublish.variables?.id === r.id
          }
          onChange={(checked) =>
            togglePublish.mutate({ id: r.id, isPublished: checked })
          }
          size="small"
        />
      ),
    },
    {
      title: '操作',
      width: 170,
      fixed: 'right',
      render: (_, r) => (
        <Space size={0}>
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
    <PageBody>
      <Toolbar
        actions={
          <Button icon={<PlusOutlined />} onClick={openCreate} type="primary">
            添加{noun}
          </Button>
        }
      >
        <Input.Search
          allowClear
          onSearch={(value) => {
            setSearch(value.trim());
            resetPage();
          }}
          placeholder="搜索标题"
          style={{ width: 240 }}
        />
        {!casesView && (
          <Select
            allowClear
            onChange={(value) => {
              setCategory(value);
              resetPage();
            }}
            options={[
              ...(categories ?? [])
                .filter((c) => c.id !== casesId)
                .map((c) => ({
                  value: c.id as number | 'none',
                  label: c.name,
                })),
              { value: 'none' as const, label: '未分类' },
            ]}
            placeholder="全部分类"
            style={{ width: 160 }}
            value={category}
          />
        )}
        <Segmented<StatusFilter>
          onChange={(value) => {
            setStatus(value);
            resetPage();
          }}
          options={[
            { value: 'all', label: '全部' },
            { value: 'published', label: '已上线' },
            { value: 'draft', label: '草稿' },
          ]}
          value={status}
        />
      </Toolbar>

      <Table
        columns={columns}
        dataSource={data?.items ?? []}
        loading={isLoading}
        pagination={{
          current: page,
          pageSize: PAGE_SIZE,
          total: data?.total ?? 0,
          onChange: setPage,
          showSizeChanger: false,
          showTotal: (total) => `共 ${total} 篇`,
        }}
        rowKey="id"
        scroll={{ x: 'max-content' }}
        size="middle"
      />

      <Drawer
        destroyOnHidden
        extra={
          <Space>
            <Button onClick={() => setDrawerOpen(false)}>取消</Button>
            <Button
              loading={create.isPending || update.isPending}
              onClick={() => form.submit()}
              type="primary"
            >
              保存
            </Button>
          </Space>
        }
        onClose={() => setDrawerOpen(false)}
        open={drawerOpen}
        size="min(1180px, 94vw)"
        title={editing ? `编辑${noun}` : `添加${noun}`}
      >
        <Form
          form={form}
          initialValues={
            editing
              ? {
                  ...editing,
                  categoryId: editing.categoryId ?? undefined,
                  publishedAt: dayjs(formatSiteDate(editing.publishedAt)),
                }
              : {
                  publishedAt: dayjs(formatSiteDate(new Date())),
                  // 在案例入口里新建，默认归到案例分类
                  categoryId: casesView ? casesId : undefined,
                }
          }
          layout="vertical"
          onFinish={handleSubmit}
          onFinishFailed={() => message.error('请先填写必填项')}
          preserve={false}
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
                        key={editing?.id ?? 'new'}
                        onChange={setContent}
                        onUploadError={(msg) => message.error(msg)}
                      />
                    </Form.Item>
                  </>
                }
                bodies={bodies}
                editorKey={editing?.id ?? 'new'}
                onBodyChange={(locale, html) =>
                  setBodies((prev) => ({ ...prev, [locale]: html }))
                }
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
                  onChange={(url) => setCoverImage(url ?? '')}
                  value={coverImage}
                />
              </Form.Item>
            </Card>
          </div>
        </Form>
      </Drawer>
    </PageBody>
  );
}
