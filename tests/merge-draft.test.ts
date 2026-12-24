import { describe, expect, it } from 'vitest';
import { isSameValue, mergeDraft } from '@/lib/merge-draft';

const base = {
  basic: { name: 'A', color: 'red' },
  nav: [{ label: '首页' }],
};

describe('mergeDraft', () => {
  it('草稿没有改动时取最新内容', () => {
    const latest = { ...base, basic: { name: 'B', color: 'red' } };
    expect(mergeDraft(base, structuredClone(base), latest)).toEqual({
      value: latest,
      conflicts: [],
    });
  });

  it('双方改了不同的项时两边的修改都保留', () => {
    const draft = { ...base, basic: { name: '我的', color: 'red' } };
    const latest = {
      basic: { name: 'A', color: 'blue' },
      nav: [{ label: 'Home' }],
    };
    expect(mergeDraft(base, draft, latest)).toEqual({
      value: {
        basic: { name: '我的', color: 'blue' },
        nav: [{ label: 'Home' }],
      },
      conflicts: [],
    });
  });

  it('双方改了同一项时保留草稿并列出路径', () => {
    const draft = { ...base, basic: { name: '我的', color: 'red' } };
    const latest = { ...base, basic: { name: '别人的', color: 'red' } };
    expect(mergeDraft(base, draft, latest)).toEqual({
      value: draft,
      conflicts: [['basic', 'name']],
    });
  });

  it('双方改成相同的值时不算冲突', () => {
    const next = { ...base, basic: { name: 'B', color: 'red' } };
    expect(mergeDraft(base, next, structuredClone(next)).conflicts).toEqual([]);
  });

  it('数组作为整体比较，不逐项合并', () => {
    const draft = { ...base, nav: [{ label: '首页' }, { label: '案例' }] };
    const latest = { ...base, nav: [] };
    expect(mergeDraft(base, draft, latest)).toEqual({
      value: draft,
      conflicts: [['nav']],
    });
  });
});

it('isSameValue 忽略对象键的顺序', () => {
  expect(isSameValue({ a: 1, b: 2 }, { b: 2, a: 1 })).toBe(true);
  expect(isSameValue({ a: 1 }, { a: 2 })).toBe(false);
});
