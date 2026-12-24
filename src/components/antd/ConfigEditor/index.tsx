'use client';

import {
  DeleteOutlined,
  HolderOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import { json } from '@codemirror/lang-json';
import { oneDark } from '@codemirror/theme-one-dark';
import {
  DndContext,
  type DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import CodeMirror from '@uiw/react-codemirror';
import {
  Alert,
  AutoComplete,
  Button,
  Card,
  Checkbox,
  Col,
  ColorPicker,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Radio,
  Rate,
  Row,
  Select,
  Slider,
  Space,
  Switch,
  TimePicker,
  theme,
} from 'antd';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ImageUploader } from '@/components/antd/ImageUploader';
import {
  DEFAULT_LANGUAGE,
  DEFAULT_LOCALE,
  LANGUAGES,
  TRANSLATION_LANGUAGES,
} from '@/i18n/config';
import {
  extractDefaults,
  type IObjectSchema,
  type IStringSchema,
  type JsonSchema,
} from '@/lib/config-schema';
import dayjs from '@/lib/dayjs';

// ==================== 常量 ====================

export interface LinkOption {
  label: string;
  value: string;
}

/** inputType 为 'link' 的字段可选的站内链接 */
export const LinkOptionsContext = createContext<LinkOption[]>([]);

// ==================== 子组件 ====================

/**
 * 多语言文本：每种语言一行，同时可见，行首标出语言。
 * 行由语言注册表生成，新增语言后这里自动多出一行。
 * 默认语言已填而某种语言留空时，那一行标黄提示「未翻译」。
 */
function I18nField({
  value,
  onChange,
  disabled,
  rows,
}: {
  value: Record<string, string>;
  onChange: (v: Record<string, string>) => void;
  disabled?: boolean;
  /** 大于 1 时使用多行输入框 */
  rows?: number;
}) {
  const multiline = !!rows && rows > 1;
  const hasDefault = !!(value[DEFAULT_LOCALE] ?? '').trim();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {LANGUAGES.map((l) => {
        const text = value[l.locale] ?? '';
        const missing =
          l.locale !== DEFAULT_LOCALE && hasDefault && !text.trim();
        const shared = {
          disabled,
          lang: l.htmlLang,
          placeholder: missing
            ? `未翻译，门户将显示${DEFAULT_LANGUAGE.label}`
            : undefined,
          status: missing ? ('warning' as const) : undefined,
          value: text,
        };
        return (
          <div
            key={l.locale}
            style={{
              display: 'flex',
              alignItems: multiline ? 'flex-start' : 'center',
              gap: 8,
            }}
          >
            <span
              style={{
                flex: 'none',
                width: 34,
                marginTop: multiline ? 5 : 0,
                padding: '2px 0',
                borderRadius: 4,
                background: 'var(--ant-color-fill-secondary)',
                color: 'var(--ant-color-text-secondary)',
                fontSize: 12,
                fontWeight: 600,
                lineHeight: '18px',
                textAlign: 'center',
              }}
              title={l.label}
            >
              {l.short}
            </span>
            {multiline ? (
              <Input.TextArea
                {...shared}
                onChange={(e) =>
                  onChange({ ...value, [l.locale]: e.target.value })
                }
                rows={rows}
              />
            ) : (
              <Input
                {...shared}
                onChange={(e) =>
                  onChange({ ...value, [l.locale]: e.target.value })
                }
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

/** 统计各语言还有多少个多语言字段没翻译（默认语言已填、该语言留空） */
export function countMissingTranslations(
  schema: Record<string, JsonSchema>,
  value: Record<string, any> | undefined,
): Record<string, number> {
  const missing: Record<string, number> = Object.fromEntries(
    TRANSLATION_LANGUAGES.map((l) => [l.locale, 0]),
  );
  const walk = (
    props: Record<string, JsonSchema>,
    data: Record<string, any> | undefined,
  ) => {
    for (const [key, field] of Object.entries(props)) {
      const fieldValue = data?.[key];
      if (field.type === 'object') {
        walk(field.properties, fieldValue);
      } else if (field.type === 'array' && field.items.type === 'object') {
        const itemProps = field.items.properties;
        for (const item of (fieldValue ?? []) as Record<string, any>[]) {
          walk(itemProps, item);
        }
      } else if (field.type === 'string' && field.inputType === 'i18n') {
        const text =
          fieldValue && typeof fieldValue === 'object'
            ? (fieldValue as Record<string, string>)
            : {};
        if (!(text[DEFAULT_LOCALE] ?? '').trim()) continue;
        for (const l of TRANSLATION_LANGUAGES) {
          if (!(text[l.locale] ?? '').trim()) {
            missing[l.locale] = (missing[l.locale] ?? 0) + 1;
          }
        }
      }
    }
  };
  walk(schema, value);
  return missing;
}

/** 取一个列表项里第一段可读文字，显示在卡片标题上，方便一眼找到要改的那项 */
function itemSummary(
  props: Record<string, JsonSchema>,
  item: Record<string, any> | undefined,
): string {
  for (const [key, field] of Object.entries(props)) {
    if (field.type !== 'string') continue;
    const fieldValue = item?.[key];
    const text =
      typeof fieldValue === 'string'
        ? fieldValue
        : fieldValue && typeof fieldValue === 'object'
          ? ((fieldValue as Record<string, string>)[DEFAULT_LOCALE] ?? '')
          : '';
    if (text.trim()) return text.trim().split('\n')[0] ?? '';
  }
  return '';
}

/** 可拖拽排序的一项：把拖拽手柄交给内容自己摆放 */
function SortableItem({
  id,
  children,
}: {
  id: string;
  children: (handle: ReactNode) => ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      style={{
        position: 'relative',
        zIndex: isDragging ? 10 : undefined,
        transform: CSS.Translate.toString(transform),
        transition,
        opacity: isDragging ? 0.85 : 1,
      }}
    >
      {children(
        <span
          ref={setActivatorNodeRef}
          style={{
            display: 'inline-flex',
            padding: 4,
            color: 'var(--ant-color-text-tertiary)',
            cursor: 'grab',
            touchAction: 'none',
          }}
          title="拖动调整顺序"
          {...attributes}
          {...listeners}
        >
          <HolderOutlined />
        </span>,
      )}
    </div>
  );
}

/** 列表项的拖拽排序容器。项没有稳定的 id，用下标当标识 */
function SortableList({
  count,
  disabled,
  onMove,
  children,
}: {
  count: number;
  disabled?: boolean;
  onMove: (from: number, to: number) => void;
  children: ReactNode;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );
  // DndContext 默认用自增计数生成无障碍属性的 id，服务端和浏览器数出来的不一样，
  // 会触发水合不一致；传入 useId 生成的稳定 id
  const contextId = useId();
  const ids = Array.from({ length: count }, (_, i) => `item-${i}`);
  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    onMove(ids.indexOf(String(active.id)), ids.indexOf(String(over.id)));
  };
  return (
    <DndContext
      id={contextId}
      modifiers={[restrictToVerticalAxis]}
      onDragEnd={handleDragEnd}
      sensors={sensors}
    >
      <SortableContext
        disabled={disabled}
        items={ids}
        strategy={verticalListSortingStrategy}
      >
        {children}
      </SortableContext>
    </DndContext>
  );
}

/** 由最新的值算出新值；上传等异步操作完成时，渲染时的 value 可能已经过期 */
type Update<T> = (prev: T) => T;
export type ConfigUpdate = Update<Record<string, any>>;

interface SchemaFieldsProps {
  schema: Record<string, JsonSchema>;
  value: Record<string, any>;
  onChange: (update: ConfigUpdate) => void;
  disabled?: boolean;
  /** 上传结果按下标写回列表项，上传期间锁定列表的顺序和删除 */
  uploading?: boolean;
}

const fieldDefault = (schema?: JsonSchema): any =>
  schema && schema.type !== 'object' ? schema.defaultValue : undefined;

function SchemaFields({
  schema,
  value,
  onChange,
  disabled,
  uploading,
}: SchemaFieldsProps) {
  const linkOptions = useContext(LinkOptionsContext);
  const handleFieldUpdate = (key: string, update: Update<any>) => {
    onChange((prev) => ({
      ...prev,
      [key]: update(prev?.[key] ?? fieldDefault(schema[key])),
    }));
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: SchemaFields is a module-level function, always stable
  const renderField = useCallback(
    (
      fieldSchema: JsonSchema,
      fieldValue: any,
      onFieldUpdate: (update: Update<any>) => void,
    ) => {
      const onFieldChange = (v: any) => onFieldUpdate(() => v);
      switch (fieldSchema.type) {
        case 'string': {
          if (fieldSchema.enumType && fieldSchema.inputType === 'radio') {
            return (
              <Radio.Group
                buttonStyle="solid"
                disabled={disabled}
                onChange={(e) => onFieldChange(e.target.value)}
                options={fieldSchema.enumType.map((v) => ({
                  value: v,
                  label: v,
                }))}
                optionType="button"
                value={fieldValue}
              />
            );
          }
          if (fieldSchema.inputType === 'i18n') {
            // 改为多语言之前保存的纯字符串，归入默认语言
            const i18nValue = (
              typeof fieldValue === 'string'
                ? { [DEFAULT_LOCALE]: fieldValue }
                : fieldValue && typeof fieldValue === 'object'
                  ? fieldValue
                  : {}
            ) as Record<string, string>;
            return (
              <I18nField
                disabled={disabled}
                onChange={onFieldChange}
                rows={fieldSchema.rows}
                value={i18nValue}
              />
            );
          }
          if (fieldSchema.enumType) {
            return (
              <Select
                disabled={disabled}
                onChange={onFieldChange}
                options={fieldSchema.enumType.map((v) => ({
                  value: v,
                  label: v,
                }))}
                style={{ width: '100%' }}
                value={fieldValue}
              />
            );
          }
          if (fieldSchema.inputType === 'textarea') {
            return (
              <Input.TextArea
                disabled={disabled}
                onChange={(e) => onFieldChange(e.target.value)}
                rows={3}
                value={fieldValue}
              />
            );
          }
          if (fieldSchema.inputType === 'password') {
            return (
              <Input.Password
                disabled={disabled}
                onChange={(e) => onFieldChange(e.target.value)}
                value={fieldValue}
              />
            );
          }
          if (fieldSchema.inputType === 'color') {
            return (
              <ColorPicker
                disabled={disabled}
                onChange={(_, hex) => onFieldChange(hex)}
                showText
                value={fieldValue || undefined}
              />
            );
          }
          if (fieldSchema.inputType === 'image') {
            const moduleName =
              (fieldSchema as IStringSchema).uploadModule ?? 'portal';
            return (
              <ImageUploader
                accept="image"
                module={moduleName}
                onChange={(url) => onFieldChange(url ?? '')}
                value={fieldValue}
              />
            );
          }
          if (fieldSchema.inputType === 'file') {
            const moduleName =
              (fieldSchema as IStringSchema).uploadModule ?? 'portal';
            return (
              <ImageUploader
                accept="pdf"
                module={moduleName}
                onChange={(url) => onFieldChange(url ?? '')}
                value={fieldValue}
              />
            );
          }
          if (fieldSchema.inputType === 'link') {
            return (
              <AutoComplete
                disabled={disabled}
                filterOption={(input, option) =>
                  `${option?.label ?? ''} ${option?.value ?? ''}`
                    .toLowerCase()
                    .includes(input.toLowerCase())
                }
                onChange={(v: string) => onFieldChange(v)}
                options={linkOptions.map((o) => ({
                  value: o.value,
                  label: `${o.label}（${o.value}）`,
                }))}
                placeholder="选择站内页面，或输入 / 开头的路径、https:// 外链"
                value={fieldValue}
              />
            );
          }
          if (fieldSchema.inputType === 'url') {
            return (
              <Input
                disabled={disabled}
                onChange={(e) => onFieldChange(e.target.value)}
                placeholder="https://"
                type="url"
                value={fieldValue}
              />
            );
          }
          if (fieldSchema.inputType === 'date') {
            return (
              <DatePicker
                disabled={disabled}
                onChange={(_, d) => onFieldChange(d)}
                style={{ width: '100%' }}
                value={fieldValue ? dayjs(fieldValue) : null}
              />
            );
          }
          if (fieldSchema.inputType === 'time') {
            return (
              <TimePicker
                disabled={disabled}
                onChange={(_, t) => onFieldChange(t)}
                style={{ width: '100%' }}
                value={fieldValue ? dayjs(fieldValue, 'HH:mm:ss') : null}
              />
            );
          }
          if (fieldSchema.inputType === 'datetime') {
            return (
              <DatePicker
                disabled={disabled}
                onChange={(_, d) => onFieldChange(d)}
                showTime
                style={{ width: '100%' }}
                value={fieldValue ? dayjs(fieldValue) : null}
              />
            );
          }
          if (fieldSchema.inputType === 'daterange') {
            const dates = fieldValue ? String(fieldValue).split(',') : [];
            return (
              <DatePicker.RangePicker
                disabled={disabled}
                onChange={(_, ds) =>
                  onFieldChange(ds.filter(Boolean).join(','))
                }
                style={{ width: '100%' }}
                value={
                  dates.length === 2 && dates[0]
                    ? [dayjs(dates[0]), dayjs(dates[1] ?? '')]
                    : null
                }
              />
            );
          }
          if (fieldSchema.inputType === 'datetimerange') {
            const dates = fieldValue ? String(fieldValue).split(',') : [];
            return (
              <DatePicker.RangePicker
                disabled={disabled}
                onChange={(_, ds) =>
                  onFieldChange(ds.filter(Boolean).join(','))
                }
                showTime
                style={{ width: '100%' }}
                value={
                  dates.length === 2 && dates[0]
                    ? [dayjs(dates[0]), dayjs(dates[1] ?? '')]
                    : null
                }
              />
            );
          }
          return (
            <Input
              disabled={disabled}
              onChange={(e) => onFieldChange(e.target.value)}
              value={fieldValue}
            />
          );
        }

        case 'number': {
          if (fieldSchema.inputType === 'rate') {
            return (
              <Rate
                count={fieldSchema.max ?? 5}
                disabled={disabled}
                onChange={onFieldChange}
                value={fieldValue}
              />
            );
          }
          if (fieldSchema.inputType === 'slider') {
            return (
              <Slider
                disabled={disabled}
                max={fieldSchema.max ?? 100}
                min={fieldSchema.min ?? 0}
                onChange={onFieldChange}
                step={fieldSchema.step ?? 1}
                value={fieldValue}
              />
            );
          }
          return (
            <InputNumber
              disabled={disabled}
              max={fieldSchema.max}
              min={fieldSchema.min}
              onChange={(v) => onFieldChange(v ?? fieldSchema.defaultValue)}
              step={fieldSchema.step}
              style={{ width: '100%' }}
              value={fieldValue}
            />
          );
        }

        case 'boolean':
          return (
            <Switch
              checked={fieldValue}
              disabled={disabled}
              onChange={onFieldChange}
            />
          );

        case 'array': {
          const { items } = fieldSchema;
          const list = (fieldValue || []) as any[];

          if (
            items.type === 'string' &&
            fieldSchema.enumType &&
            fieldSchema.inputType === 'checkbox'
          ) {
            return (
              <Checkbox.Group
                disabled={disabled}
                onChange={onFieldChange as any}
                options={fieldSchema.enumType.map((v) => ({
                  value: v,
                  label: v,
                }))}
                value={list}
              />
            );
          }
          if (items.type === 'string' && fieldSchema.enumType) {
            return (
              <Select
                disabled={disabled}
                mode="multiple"
                onChange={onFieldChange}
                options={fieldSchema.enumType.map((v) => ({
                  value: v,
                  label: v,
                }))}
                style={{ width: '100%' }}
                value={list}
              />
            );
          }
          if (items.type === 'string') {
            return (
              <Select
                disabled={disabled}
                mode="tags"
                onChange={onFieldChange}
                placeholder="输入后回车添加"
                style={{ width: '100%' }}
                tokenSeparators={[',']}
                value={list}
              />
            );
          }

          const handleAdd = () => {
            const newItem =
              items.type === 'object'
                ? extractDefaults(items.properties)
                : items.type === 'number'
                  ? (items.defaultValue ?? 0)
                  : '';
            onFieldUpdate((prev) => [...(prev ?? []), newItem]);
          };
          const handleRemove = (idx: number) =>
            onFieldUpdate((prev: any[]) => prev.filter((_, i) => i !== idx));
          const handleItemUpdate = (idx: number, update: Update<any>) =>
            onFieldUpdate((prev: any[]) =>
              prev.map((item, i) => (i === idx ? update(item) : item)),
            );

          if (items.type === 'number') {
            return (
              <div>
                {list.map((item, idx) => (
                  <Space key={idx} style={{ display: 'flex', marginBottom: 8 }}>
                    <InputNumber
                      disabled={disabled}
                      max={items.max}
                      min={items.min}
                      onChange={(v) => handleItemUpdate(idx, () => v ?? 0)}
                      step={items.step}
                      value={item}
                    />
                    <Button
                      danger
                      disabled={disabled}
                      icon={<DeleteOutlined />}
                      onClick={() => handleRemove(idx)}
                      size="small"
                    />
                  </Space>
                ))}
                <Button
                  block
                  disabled={disabled}
                  icon={<PlusOutlined />}
                  onClick={handleAdd}
                  type="dashed"
                >
                  添加
                </Button>
              </div>
            );
          }

          if (items.type === 'object') {
            return (
              <div>
                <SortableList
                  count={list.length}
                  disabled={uploading}
                  onMove={(from, to) =>
                    onFieldUpdate((prev) => arrayMove(prev, from, to))
                  }
                >
                  {list.map((item, idx) => {
                    const summary = itemSummary(items.properties, item);
                    return (
                      <SortableItem id={`item-${idx}`} key={idx}>
                        {(handle) => (
                          <Card
                            extra={
                              <Button
                                danger
                                disabled={disabled || uploading}
                                icon={<DeleteOutlined />}
                                onClick={() => handleRemove(idx)}
                                size="small"
                                type="text"
                              />
                            }
                            size="small"
                            style={{ marginBottom: 8 }}
                            title={
                              <Space size={6}>
                                {!disabled && handle}
                                <span>
                                  {items.title} {idx + 1}
                                </span>
                                {summary && (
                                  <span
                                    style={{
                                      color: 'var(--ant-color-text-secondary)',
                                      fontWeight: 400,
                                    }}
                                  >
                                    · {summary}
                                  </span>
                                )}
                              </Space>
                            }
                          >
                            <SchemaFields
                              disabled={disabled}
                              onChange={(update) =>
                                handleItemUpdate(idx, update)
                              }
                              schema={items.properties}
                              uploading={uploading}
                              value={item || {}}
                            />
                          </Card>
                        )}
                      </SortableItem>
                    );
                  })}
                </SortableList>
                <Button
                  block
                  disabled={disabled}
                  icon={<PlusOutlined />}
                  onClick={handleAdd}
                  type="dashed"
                >
                  添加{items.title}
                </Button>
              </div>
            );
          }

          return null;
        }

        case 'object':
          return (
            <SchemaFields
              disabled={disabled}
              onChange={onFieldUpdate}
              schema={(fieldSchema as IObjectSchema).properties}
              uploading={uploading}
              value={fieldValue || {}}
            />
          );

        default:
          return <Input disabled value={String(fieldValue ?? '')} />;
      }
    },
    [disabled, linkOptions, uploading],
  );

  return (
    <Row gutter={[16, 0]}>
      {Object.entries(schema).map(([key, fieldSchema]) => {
        const fieldValue = value[key] ?? fieldDefault(fieldSchema);
        const isBlock =
          fieldSchema.type === 'object' ||
          (fieldSchema.type === 'array' && fieldSchema.items.type !== 'string');
        const span = fieldSchema.span ?? (isBlock ? 24 : 12);

        if (isBlock) {
          return (
            <Col key={key} span={span}>
              <Card
                size="small"
                style={{ marginBottom: 16 }}
                title={fieldSchema.title}
              >
                {fieldSchema.description && (
                  <p
                    style={{
                      color: 'var(--ant-color-text-tertiary)',
                      marginBottom: 12,
                    }}
                  >
                    {fieldSchema.description}
                  </p>
                )}
                {renderField(fieldSchema, fieldValue, (update) =>
                  handleFieldUpdate(key, update),
                )}
              </Card>
            </Col>
          );
        }

        return (
          <Col key={key} span={span}>
            <Form.Item
              label={fieldSchema.title}
              style={{ marginBottom: 16 }}
              tooltip={fieldSchema.description}
            >
              {renderField(fieldSchema, fieldValue, (update) =>
                handleFieldUpdate(key, update),
              )}
            </Form.Item>
          </Col>
        );
      })}
    </Row>
  );
}

export function SchemaForm({
  schema,
  value,
  onChange,
  disabled,
  uploading,
}: SchemaFieldsProps) {
  return (
    <Form layout="vertical" size="middle">
      <SchemaFields
        disabled={disabled}
        onChange={onChange}
        schema={schema}
        uploading={uploading}
        value={value}
      />
    </Form>
  );
}

// ==================== 主组件 ====================

export type EditMode = 'visual' | 'code';

interface ConfigEditorProps {
  schema: Record<string, JsonSchema>;
  value: Record<string, any>;
  onChange: (update: ConfigUpdate) => void;
  /** 受控编辑模式 */
  mode: EditMode;
  /** JSON 错误提示通知父组件，用于禁用保存按钮 */
  onValidityChange?: (error: string | null) => void;
}

export default function ConfigEditor({
  schema,
  value,
  onChange,
  mode,
  onValidityChange,
}: ConfigEditorProps) {
  const { token } = theme.useToken();
  const isDark =
    token.colorBgBase === '#141414' || token.colorBgBase === '#000';
  const [jsonText, setJsonText] = useState(() =>
    JSON.stringify(value, null, 2),
  );
  const [jsonError, setJsonError] = useState<string | null>(null);
  const skipSyncRef = useRef(false);

  // value 来自父组件 → 同步到 jsonText（跳过自身编辑触发的回流）
  useEffect(() => {
    if (skipSyncRef.current) {
      skipSyncRef.current = false;
      return;
    }
    setJsonText(JSON.stringify(value, null, 2));
    setJsonError(null);
    onValidityChange?.(null);
  }, [value, onValidityChange]);

  // 切到 code 时用最新 value 重置文本，清掉残留错误
  // biome-ignore lint/correctness/useExhaustiveDependencies: 仅响应 mode 切换；value 变化由上方 effect 单独处理
  useEffect(() => {
    if (mode === 'code') {
      setJsonText(JSON.stringify(value, null, 2));
      setJsonError(null);
      onValidityChange?.(null);
    }
  }, [mode]);

  const handleCodeChange = useCallback(
    (text: string) => {
      setJsonText(text);
      try {
        const parsed = JSON.parse(text);
        if (typeof parsed !== 'object' || parsed === null) {
          const msg = '配置必须是 JSON 对象';
          setJsonError(msg);
          onValidityChange?.(msg);
          return;
        }
        setJsonError(null);
        onValidityChange?.(null);
        skipSyncRef.current = true;
        onChange(() => parsed);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'JSON 格式错误';
        setJsonError(msg);
        onValidityChange?.(msg);
      }
    },
    [onChange, onValidityChange],
  );

  const codeExtensions = useMemo(() => [json()], []);

  return (
    <div>
      {mode === 'visual' ? (
        <SchemaForm onChange={onChange} schema={schema} value={value} />
      ) : (
        <>
          {jsonError && (
            <Alert
              description={jsonError}
              message="JSON 格式错误"
              showIcon
              style={{ marginBottom: 12 }}
              type="error"
            />
          )}
          <CodeMirror
            extensions={codeExtensions}
            height="calc(100vh - 320px)"
            onChange={handleCodeChange}
            style={{ borderRadius: 4, overflow: 'hidden' }}
            theme={isDark ? oneDark : undefined}
            value={jsonText}
          />
        </>
      )}
    </div>
  );
}
