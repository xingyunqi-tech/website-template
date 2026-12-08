import { z } from 'zod';

// 原生深合并，替代 lodash-es/merge
export function deepMerge<T extends Record<string, any>>(
  target: T,
  source: Partial<T>,
): T {
  const result = { ...target };
  for (const key in source) {
    const sv = source[key];
    if (
      sv !== null &&
      typeof sv === 'object' &&
      !Array.isArray(sv) &&
      typeof result[key] === 'object'
    ) {
      result[key] = deepMerge(result[key], sv as any);
    } else if (sv !== undefined) {
      result[key] = sv as any;
    }
  }
  return result;
}

// ==================== Schema 类型定义 ====================

export interface IBaseSchema {
  title: string;
  description?: string;
  span?: number;
}

export interface IStringSchema extends IBaseSchema {
  type: 'string';
  inputType?:
    | 'text'
    | 'password'
    | 'textarea'
    | 'color'
    | 'url'
    | 'link'
    | 'image'
    | 'file'
    | 'date'
    | 'time'
    | 'datetime'
    | 'daterange'
    | 'datetimerange'
    | 'radio'
    | 'i18n';
  accept?: string;
  enumType?: readonly string[];
  /** image / file 类型上传到 /api/upload 时的 module，默认 'portal' */
  uploadModule?: 'portal' | 'misc';
  /** inputType 为 'i18n' 时：大于 1 则用多行输入框 */
  rows?: number;
  defaultValue?: string | Record<string, string>;
}

export interface INumberSchema extends IBaseSchema {
  type: 'number';
  inputType?: 'input' | 'slider' | 'rate';
  min?: number;
  max?: number;
  step?: number;
  defaultValue?: number;
}

export interface IBooleanSchema extends IBaseSchema {
  type: 'boolean';
  defaultValue?: boolean;
}

export interface IArraySchema extends IBaseSchema {
  type: 'array';
  items: JsonSchema;
  enumType?: readonly string[];
  inputType?: 'checkbox';
  defaultValue?: readonly any[];
}

export interface IObjectSchema extends IBaseSchema {
  type: 'object';
  properties: Record<string, JsonSchema>;
}

export type JsonSchema =
  | IStringSchema
  | INumberSchema
  | IBooleanSchema
  | IArraySchema
  | IObjectSchema;

/** 顶层 section 均为 object，ConfigSchema 约束整体结构 */
export type ConfigSchema = Record<string, IObjectSchema>;

// ==================== 类型推断 ====================

export type InferValue<T> = T extends { type: infer Type }
  ? Type extends 'string'
    ? T extends { inputType: 'i18n' }
      ? Record<string, string>
      : string
    : Type extends 'number'
      ? number
      : Type extends 'boolean'
        ? boolean
        : Type extends 'array'
          ? T extends { items: infer I }
            ? Array<InferValue<I>>
            : never
          : Type extends 'object'
            ? T extends { properties: infer P }
              ? { [K in keyof P]: InferValue<P[K]> }
              : never
            : never
  : never;

export function extractDefaults<T extends Record<string, JsonSchema>>(
  schema: T,
): { [K in keyof T]: InferValue<T[K]> } {
  const result: Record<string, any> = {};
  for (const [key, s] of Object.entries(schema)) {
    if (s.type === 'object') {
      result[key] = extractDefaults(s.properties);
    } else {
      result[key] = s.defaultValue;
    }
  }
  return result as { [K in keyof T]: InferValue<T[K]> };
}

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function pruneNode(node: JsonSchema, value: unknown): unknown {
  if (node.type === 'object') {
    return isPlainObject(value) ? pruneToSchema(node.properties, value) : value;
  }
  if (node.type === 'array' && Array.isArray(value)) {
    return value.map((item) => pruneNode(node.items, item));
  }
  return value;
}

// 仅保留 schema 中声明的字段，类型不符的值原样保留交给校验处理
export function pruneToSchema(
  properties: Record<string, JsonSchema>,
  value: unknown,
): Record<string, unknown> {
  if (!isPlainObject(value)) return {};
  const result: Record<string, unknown> = {};
  for (const [key, node] of Object.entries(properties)) {
    if (key in value) result[key] = pruneNode(node, value[key]);
  }
  return result;
}

// ==================== 运行时校验（zod） ====================

// 将 JsonSchema 节点转换为对应的 zod 校验器。
function nodeToZod(node: JsonSchema): z.ZodType {
  switch (node.type) {
    case 'string': {
      if (node.inputType === 'i18n') {
        // 兼容改为多语言之前保存的纯字符串
        return z.union([z.string(), z.record(z.string(), z.string())]);
      }
      if (node.enumType && node.enumType.length > 0) {
        return z.enum(node.enumType as readonly [string, ...string[]]);
      }
      return z.string();
    }
    case 'number': {
      let n: z.ZodNumber = z.number();
      if (typeof node.min === 'number') n = n.min(node.min);
      if (typeof node.max === 'number') n = n.max(node.max);
      return n;
    }
    case 'boolean':
      return z.boolean();
    case 'array':
      return z.array(nodeToZod(node.items));
    case 'object': {
      const shape: Record<string, z.ZodType> = {};
      for (const [k, v] of Object.entries(node.properties)) {
        shape[k] = nodeToZod(v).optional();
      }
      return z.object(shape).strict();
    }
  }
}

// 顶层校验器：每个 section 都是 strict object，未知 section / 字段会被 zod 拒绝。
export function buildSchemaZod<T>(schema: ConfigSchema): z.ZodType<Partial<T>> {
  const shape: Record<string, z.ZodType> = {};
  for (const [k, v] of Object.entries(schema)) {
    shape[k] = nodeToZod(v).optional();
  }
  return z.object(shape).strict() as z.ZodType<Partial<T>>;
}

// ==================== 多语言取值 ====================

/** 把类型里的多语言字段（Record<string, string>）换成取值后的字符串 */
export type Localized<T> =
  T extends Array<infer U>
    ? Array<Localized<U>>
    : T extends Record<string, unknown>
      ? string extends keyof T
        ? string
        : { [K in keyof T]: Localized<T[K]> }
      : T;

function localizeNode(
  node: JsonSchema,
  value: unknown,
  pick: (text: string | Record<string, string>) => string,
): unknown {
  if (node.type === 'object') {
    return isPlainObject(value)
      ? localizeValues(node.properties, value, pick)
      : value;
  }
  if (node.type === 'array' && Array.isArray(value)) {
    return value.map((item) => localizeNode(node.items, item, pick));
  }
  if (node.type === 'string' && node.inputType === 'i18n') {
    if (typeof value === 'string') return value;
    return isPlainObject(value) ? pick(value as Record<string, string>) : '';
  }
  return value;
}

/** 按 schema 遍历配置，把每个多语言字段替换成 pick 选出的文案 */
export function localizeValues(
  properties: Record<string, JsonSchema>,
  value: Record<string, unknown>,
  pick: (text: string | Record<string, string>) => string,
): Record<string, unknown> {
  const result: Record<string, unknown> = { ...value };
  for (const [key, node] of Object.entries(properties)) {
    if (key in value) result[key] = localizeNode(node, value[key], pick);
  }
  return result;
}
