'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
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
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useState,
} from 'react';
import ConfigEditor, {
  countMissingTranslations,
  type EditMode,
  type LinkOption,
  LinkOptionsContext,
  SchemaForm,
} from '@/components/antd/ConfigEditor';
import { frontendConfigSchema } from '@/constants/frontend-config';
import { UploadScope, useUploadScope } from '@/hooks/use-upload';
import { TRANSLATION_LANGUAGES } from '@/i18n/config';
import type { JsonSchema } from '@/lib/config-schema';
import { type FrontendConfig, mergeConfig } from '@/lib/frontend-config';
import { isSameValue, mergeDraft } from '@/lib/merge-draft';
import { trpcErrorMessage } from '@/lib/trpc/error-message';
import { type RouterOutputs, useTRPC } from '@/lib/trpc/react';

const SECTIONS = Object.entries(frontendConfigSchema) as [
  keyof FrontendConfig,
  (typeof frontendConfigSchema)[keyof typeof frontendConfigSchema],
][];

const sectionId = (key: string) => `setting-${key}`;

const sectionTitle = (key: string | undefined) =>
  SECTIONS.find(([k]) => k === key)?.[1].title ?? key ?? '';

type StoredConfig = RouterOutputs['page']['getFrontendConfig'];

/** 某一版本的完整配置；version 是乐观锁的版本号 */
const toSnapshot = (stored: StoredConfig | undefined) => ({
  config: mergeConfig(stored?.value),
  version: stored?.updatedAt?.toISOString() ?? null,
});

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
  const queryClient = useQueryClient();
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
  const latest = useMemo(() => toSnapshot(stored), [stored]);
  // draft 基于哪个版本修改而来；保存时用它的版本号做乐观锁
  const [base, setBase] = useState(latest);
  const [draft, setDraft] = useState(base.config);
  // 编辑期间合并过别人的修改时，列出双方都改过的区块；null 表示没有合并过
  const [mergedWith, setMergedWith] = useState<string[] | null>(null);
  const [editMode, setEditMode] = useState<EditMode>('visual');
  // 加载圈等水合完成后再显示：配置查询在服务端和浏览器首帧的加载状态可能不同，
  // 直接用它决定首帧结构会造成水合不一致
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const [jsonError, setJsonError] = useState<string | null>(null);
  const { uploading, report } = useUploadScope();

  const isDirty = useMemo(
    () => !isSameValue(draft, base.config),
    [draft, base],
  );

  const rebaseDraft = useEffectEvent(() => {
    // JSON 有语法错误时，编辑器里的文本还没进入 draft，等改好再合并；
    // 上传结果按下标写回列表项，上传期间不合并，避免列表顺序变化
    if (jsonError || uploading || latest.version === base.version) return;
    const { value, conflicts } = mergeDraft(base.config, draft, latest.config);
    if (isDirty) {
      const sections = conflicts.map(([key]) => sectionTitle(key));
      setMergedWith((prev) => [...new Set([...(prev ?? []), ...sections])]);
    }
    setBase(latest);
    setDraft(value);
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: 读到新版本、JSON 恢复有效或上传结束时触发
  useEffect(() => rebaseDraft(), [latest, jsonError, uploading]);

  /** 保存成功后以服务端返回的内容为基准；提交之后又改动的部分留在草稿里 */
  const acceptSaved = async (
    saved: StoredConfig,
    submitted: FrontendConfig,
  ) => {
    const queryKey = trpc.page.getFrontendConfig.queryKey();
    // 进行中的读取可能带回保存前的内容；等取消完成再写入缓存
    await queryClient.cancelQueries({ queryKey });
    const next = toSnapshot(saved);
    queryClient.setQueryData(queryKey, saved);
    setBase(next);
    setDraft((cur) => mergeDraft(submitted, cur, next.config).value);
    setMergedWith(null);
  };

  const handleConflict = () => {
    void message.warning('配置刚被其他管理员修改，请确认合并结果后重新保存');
    void refetch();
  };

  const saveMutation = useMutation(
    trpc.page.saveFrontendConfig.mutationOptions({
      onSuccess: (saved, vars) => {
        message.success('配置已保存');
        return acceptSaved(saved, vars.value as FrontendConfig);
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
      onSuccess: (saved) => {
        message.success('已恢复默认配置');
        return acceptSaved(saved, draft);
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

  const canSave = isDirty && !jsonError && !uploading;

  // 各语言还有多少个字段没翻译，显示在页头，改完即时更新
  const missing = useMemo(
    () =>
      countMissingTranslations(
        frontendConfigSchema as Record<string, JsonSchema>,
        draft as Record<string, unknown>,
      ),
    [draft],
  );

  const handleSave = useCallback(() => {
    if (jsonError) {
      void message.error('请先修正 JSON 格式错误');
      return;
    }
    saveMutation.mutate({ value: draft, expectedUpdatedAt: base.version });
  }, [saveMutation, draft, jsonError, message, base.version]);

  const handleReset = useCallback(() => {
    modal.confirm({
      title: '恢复默认配置',
      content: '确定要恢复默认配置吗？所有自定义修改将丢失。',
      centered: true,
      onOk: () => {
        resetMutation.mutate({ value: {}, expectedUpdatedAt: base.version });
      },
    });
  }, [resetMutation, modal, base.version]);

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
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px 16px',
          padding: '20px 0 16px',
          marginBottom: 8,
          background: token.colorBgLayout,
        }}
      >
        <Space align="center" size={[12, 8]} wrap>
          <Typography.Text type="secondary">
            品牌、导航、首页区块、SEO 与页脚，保存后门户即时生效
          </Typography.Text>
          {TRANSLATION_LANGUAGES.map((l) => {
            const count = missing[l.locale] ?? 0;
            return (
              <Tag color={count > 0 ? 'gold' : 'green'} key={l.locale}>
                {count > 0
                  ? `${l.label}：${count} 项未翻译`
                  : `${l.label}：已全部翻译`}
              </Tag>
            );
          })}
          {isDirty && <Tag color="warning">有未保存的修改</Tag>}
        </Space>
        <Space>
          <Radio.Group
            disabled={uploading}
            onChange={(e) => setEditMode(e.target.value as EditMode)}
            optionType="button"
            value={editMode}
          >
            <Tooltip title={visualDisabledTip}>
              <Radio.Button
                disabled={uploading || !!visualDisabledTip}
                value="visual"
              >
                可视模式
              </Radio.Button>
            </Tooltip>
            <Radio.Button value="code">代码模式</Radio.Button>
          </Radio.Group>
          <Button
            danger
            disabled={uploading}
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
            {uploading ? '上传中…' : '保存配置'}
          </Button>
        </Space>
      </div>

      {mergedWith && (
        <Alert
          closable
          description={
            mergedWith.length > 0
              ? `双方都改过的内容保留了你的版本，请核对：${mergedWith.join('、')}`
              : '你的修改都已保留，确认后即可保存。'
          }
          onClose={() => setMergedWith(null)}
          showIcon
          style={{ marginBottom: 16 }}
          title="其他管理员更新了配置，已合并到你的草稿"
          type="warning"
        />
      )}

      <UploadScope value={report}>
        <Spin spinning={hydrated && isLoading}>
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
                        onChange={(update) =>
                          setDraft((prev) => ({
                            ...prev,
                            [key]: update(
                              (prev[key] ?? {}) as Record<string, unknown>,
                            ),
                          }))
                        }
                        schema={section.properties}
                        uploading={uploading}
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
                onChange={(update) =>
                  setDraft((prev) => update(prev) as FrontendConfig)
                }
                onValidityChange={setJsonError}
                schema={frontendConfigSchema}
                value={draft}
              />
            </Card>
          )}
        </Spin>
      </UploadScope>
    </div>
  );
}
