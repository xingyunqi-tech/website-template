'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import {
  Anchor,
  App,
  Button,
  Card,
  Radio,
  Space,
  Spin,
  Tag,
  Tooltip,
  Typography,
  theme,
} from 'antd';
import { useCallback, useEffect, useMemo, useState } from 'react';
import ConfigEditor, {
  type EditMode,
  type LinkOption,
  LinkOptionsContext,
  SchemaForm,
} from '@/components/antd/ConfigEditor';
import { frontendConfigSchema } from '@/constants/frontend-config';
import { type FrontendConfig, mergeConfig } from '@/lib/frontend-config';
import { trpcErrorMessage } from '@/lib/trpc/error-message';
import { useTRPC } from '@/lib/trpc/react';

const SECTIONS = Object.entries(frontendConfigSchema) as [
  keyof FrontendConfig,
  (typeof frontendConfigSchema)[keyof typeof frontendConfigSchema],
][];

const sectionId = (key: string) => `setting-${key}`;

const BUILTIN_LINKS: LinkOption[] = [
  { label: '首页', value: '/' },
  { label: '方案', value: '/process' },
  { label: '业务', value: '/business' },
  { label: '案例', value: '/cases' },
  { label: '文章列表', value: '/posts' },
  { label: '联系我们', value: '/contact' },
];

export default function AdminSettingPage() {
  const { token } = theme.useToken();
  const trpc = useTRPC();
  const { message, modal } = App.useApp();
  const {
    data: stored,
    isLoading,
    refetch,
  } = useQuery(trpc.page.getFrontendConfig.queryOptions());
  const { data: pageList } = useQuery(trpc.pages.adminList.queryOptions());
  const { data: categoryList } = useQuery(
    trpc.postCategories.list.queryOptions(),
  );
  const linkOptions = useMemo<LinkOption[]>(
    () => [
      ...BUILTIN_LINKS,
      ...(categoryList ?? []).map((c) => ({
        label: `文章分类：${c.name}`,
        value: `/posts?category=${c.slug}`,
      })),
      ...(pageList ?? []).map((p) => ({
        label: p.isPublished ? `页面：${p.title}` : `页面：${p.title}（草稿）`,
        value: `/${p.slug}`,
      })),
    ],
    [categoryList, pageList],
  );
  // 持有读取时的 updatedAt 作为乐观锁版本号，保存/重置时回传给后端
  const expectedUpdatedAt = useMemo(
    () =>
      stored?.updatedAt instanceof Date
        ? stored.updatedAt.toISOString()
        : (stored?.updatedAt ?? null),
    [stored?.updatedAt],
  );

  const handleConflict = useCallback(() => {
    void message.error('配置已被其他管理员修改，已为你拉取最新版本');
    void refetch();
  }, [message, refetch]);

  const saveMutation = useMutation(
    trpc.page.saveFrontendConfig.mutationOptions({
      onSuccess: () => {
        message.success('配置已保存');
        void refetch();
      },
      onError: (err) => {
        if (err.data?.code === 'CONFLICT') {
          handleConflict();
        } else {
          message.error(
            trpcErrorMessage(err, '保存失败，请重试', { value: '配置项' }),
          );
        }
      },
    }),
  );
  const resetMutation = useMutation(
    trpc.page.saveFrontendConfig.mutationOptions({
      onSuccess: () => {
        message.success('已恢复默认配置');
        void refetch();
      },
      onError: (err) => {
        if (err.data?.code === 'CONFLICT') {
          handleConflict();
        } else {
          message.error('恢复失败，请重试');
        }
      },
    }),
  );

  const savedConfig = useMemo(
    () => mergeConfig(stored?.value ?? {}),
    [stored?.value],
  );
  const [draft, setDraft] = useState<FrontendConfig>(savedConfig);
  const [editMode, setEditMode] = useState<EditMode>('visual');
  const [jsonError, setJsonError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(savedConfig);
  }, [savedConfig]);

  const isDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(savedConfig),
    [draft, savedConfig],
  );

  const canSave = isDirty && !jsonError;

  const handleSave = useCallback(() => {
    if (jsonError) {
      void message.error('请先修正 JSON 格式错误');
      return;
    }
    saveMutation.mutate({ value: draft, expectedUpdatedAt });
  }, [saveMutation, draft, jsonError, message, expectedUpdatedAt]);

  const handleReset = useCallback(() => {
    modal.confirm({
      title: '恢复默认配置',
      content: '确定要恢复默认配置吗？所有自定义修改将丢失。',
      centered: true,
      onOk: () => {
        resetMutation.mutate({ value: {}, expectedUpdatedAt });
      },
    });
  }, [resetMutation, modal, expectedUpdatedAt]);

  const visualDisabledTip =
    jsonError && editMode === 'code' ? '请先修正 JSON 格式错误' : '';

  return (
    <div style={{ padding: '0 24px 48px' }}>
      <div
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          padding: '20px 0 16px',
          marginBottom: 8,
          background: token.colorBgLayout,
        }}
      >
        <Space align="center" size={12}>
          <Typography.Text type="secondary">
            品牌、导航、首页区块、SEO 与页脚，保存后门户即时生效
          </Typography.Text>
          {isDirty && <Tag color="warning">有未保存的修改</Tag>}
        </Space>
        <Space>
          <Radio.Group
            onChange={(e) => setEditMode(e.target.value as EditMode)}
            optionType="button"
            value={editMode}
          >
            <Tooltip title={visualDisabledTip}>
              <Radio.Button disabled={!!visualDisabledTip} value="visual">
                可视模式
              </Radio.Button>
            </Tooltip>
            <Radio.Button value="code">代码模式</Radio.Button>
          </Radio.Group>
          <Button
            danger
            loading={resetMutation.isPending}
            onClick={handleReset}
          >
            恢复默认
          </Button>
          <Button
            disabled={!canSave}
            loading={saveMutation.isPending}
            onClick={handleSave}
            type="primary"
          >
            保存配置
          </Button>
        </Space>
      </div>

      <Spin spinning={isLoading}>
        {editMode === 'visual' ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '180px minmax(0, 1fr)',
              gap: 24,
              alignItems: 'start',
            }}
          >
            <Anchor
              items={SECTIONS.map(([key, section]) => ({
                key,
                href: `#${sectionId(key)}`,
                title: section.title,
              }))}
              offsetTop={104}
              targetOffset={112}
            />
            <LinkOptionsContext value={linkOptions}>
              <div
                style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
              >
                {SECTIONS.map(([key, section]) => (
                  <Card
                    id={sectionId(key)}
                    key={key}
                    style={{ scrollMarginTop: 112 }}
                    title={
                      <div style={{ padding: '4px 0' }}>
                        <div>{section.title}</div>
                        {'description' in section && section.description && (
                          <Typography.Text
                            style={{ fontSize: 13, fontWeight: 400 }}
                            type="secondary"
                          >
                            {section.description}
                          </Typography.Text>
                        )}
                      </div>
                    }
                  >
                    <SchemaForm
                      onChange={(v) =>
                        setDraft((prev) => ({ ...prev, [key]: v }))
                      }
                      schema={section.properties}
                      value={(draft[key] ?? {}) as Record<string, unknown>}
                    />
                  </Card>
                ))}
              </div>
            </LinkOptionsContext>
          </div>
        ) : (
          <Card>
            <ConfigEditor
              mode="code"
              onChange={(v) => setDraft(v as FrontendConfig)}
              onValidityChange={setJsonError}
              schema={frontendConfigSchema}
              value={draft}
            />
          </Card>
        )}
      </Spin>
    </div>
  );
}
