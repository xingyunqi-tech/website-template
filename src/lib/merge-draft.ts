import { hashKey } from '@tanstack/react-query';

type PlainObject = Record<string, unknown>;

const isPlainObject = (v: unknown): v is PlainObject =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** 内容是否相同，忽略对象键的顺序 */
export const isSameValue = (a: unknown, b: unknown) =>
  hashKey([a]) === hashKey([b]);

/**
 * 三方合并：draft 相对 base 改过的项保留 draft，其余取 latest。
 * 对象逐键合并，数组作为整体。双方把同一项改成不同的值时保留 draft，
 * 并把该项的路径记入 conflicts。
 */
export function mergeDraft<T>(
  base: T,
  draft: T,
  latest: T,
): { value: T; conflicts: string[][] } {
  const conflicts: string[][] = [];

  const merge = (
    b: unknown,
    d: unknown,
    l: unknown,
    path: string[],
  ): unknown => {
    if (isSameValue(d, b)) return l;
    if (isSameValue(l, b) || isSameValue(d, l)) return d;
    if (isPlainObject(d) && isPlainObject(l)) {
      const from = isPlainObject(b) ? b : {};
      const merged: PlainObject = {};
      for (const key of new Set([...Object.keys(l), ...Object.keys(d)])) {
        const value = merge(from[key], d[key], l[key], [...path, key]);
        if (value !== undefined) merged[key] = value;
      }
      return merged;
    }
    conflicts.push(path);
    return d;
  };

  return { value: merge(base, draft, latest, []) as T, conflicts };
}
