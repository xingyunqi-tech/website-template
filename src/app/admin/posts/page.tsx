'use client';

import { PlusOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  App,
  Button,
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
import { Suspense, useEffect, useRef, useState } from 'react';
import { EllipsisCell } from '@/components/antd/EllipsisCell';
import { isTranslated } from '@/components/antd/TranslationFields';
import { useFrontendConfig } from '@/hooks/use-frontend-config';
import { TRANSLATION_LANGUAGES } from '@/i18n/config';
import { formatSiteDate } from '@/lib/site-date';
import { type TrpcErrorLike, trpcErrorMessage } from '@/lib/trpc/error-message';
import { type RouterOutputs, useTRPC } from '@/lib/trpc/react';
import { PageBody, Toolbar } from '../_components/PageBody';
import { type PostDetail, PostDrawer } from './_components/PostDrawer';

type PostItem = RouterOutputs['posts']['adminList']['items'][number];
type StatusFilter = 'all' | 'published' | 'draft';

const PAGE_SIZE = 20;

// useSearchParams 在预渲染时需要 Suspense 边界
export default function AdminPostsPage() {
  return (
    <Suspense>
      <AdminPostsSwitch />
    </Suspense>
  );
}

// /admin/posts?view=cases：只管理「案例」分类下的文章。
// 两个视图的页码和筛选条件互相独立，用 key 隔开
function AdminPostsSwitch() {
  const casesView = useSearchParams().get('view') === 'cases';
  return (
    <AdminPostsView casesView={casesView} key={casesView ? 'cases' : 'posts'} />
  );
}

function AdminPostsView({ casesView }: { casesView: boolean }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const { message, modal } = App.useApp();
  const noun = casesView ? '案例' : '文章';
  const casesSlug = useFrontendConfig().cases?.category;

  // session 每次打开都递增，用作 key，让每次编辑从全新的状态开始
  const [editor, setEditor] = useState<{
    session: number;
    initial: PostDetail | null;
  } | null>(null);
  const sessionRef = useRef(0);
  const [openingId, setOpeningId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<number | 'none' | undefined>();
  const [status, setStatus] = useState<StatusFilter>('all');

  const { data: categories } = useQuery(
    trpc.postCategories.list.queryOptions(),
  );
  const casesId = categories?.find((c) => c.slug === casesSlug)?.id;

  const { data, isLoading, isFetching } = useQuery({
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

  // 当前页超出范围时（例如删掉了末页最后一条）回到最后一页；缓存里的总数可能过期，等读取完再判断
  const lastPage = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE_SIZE));
  const outOfRange = !!data && !isFetching && page > lastPage;
  useEffect(() => {
    if (outOfRange) setPage(lastPage);
  }, [outOfRange, lastPage]);

  /** 内容变化会影响每一页，让列表的所有缓存失效 */
  const refreshLists = () =>
    void queryClient.invalidateQueries(trpc.posts.adminList.pathFilter());

  const del = useMutation(
    trpc.posts.adminDelete.mutationOptions({
      onSuccess: () => {
        message.success('已删除');
        refreshLists();
      },
      onError: () => message.error('删除失败'),
    }),
  );
  const togglePublish = useMutation(
    trpc.posts.adminTogglePublish.mutationOptions({
      onSuccess: (_, vars) => {
        message.success(vars.isPublished ? '已上线' : '已下线');
        refreshLists();
      },
      onError: () => message.error('操作失败'),
    }),
  );

  const openEditor = (initial: PostDetail | null) => {
    sessionRef.current += 1;
    setEditor({ session: sessionRef.current, initial });
  };

  const openEdit = async (r: PostItem) => {
    setOpeningId(r.id);
    try {
      const detail = await queryClient.fetchQuery({
        ...trpc.posts.adminGet.queryOptions({ id: r.id }),
        staleTime: 0,
        gcTime: 0,
      });
      openEditor(detail);
    } catch (err) {
      message.error(trpcErrorMessage(err as TrpcErrorLike, `读取${noun}失败`));
    } finally {
      setOpeningId(null);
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
          <Button
            icon={<PlusOutlined />}
            onClick={() => openEditor(null)}
            type="primary"
          >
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

      {editor && (
        <PostDrawer
          defaultCategoryId={casesView ? casesId : undefined}
          initial={editor.initial}
          key={editor.session}
          noun={noun}
          onClosed={() => setEditor(null)}
          onSaved={refreshLists}
        />
      )}
    </PageBody>
  );
}
