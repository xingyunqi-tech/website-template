import { describe, expect, it } from 'vitest';
import { getPageSlots } from '@/components/Pagination';

describe('getPageSlots', () => {
  it('总页数不超过 7 时列出全部页码', () => {
    expect(getPageSlots(3, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  it('当前页在中间时两侧折叠', () => {
    expect(getPageSlots(10, 20)).toEqual([1, 'gap', 9, 10, 11, 'gap', 20]);
  });

  it('当前页在开头时只折叠右侧', () => {
    expect(getPageSlots(1, 20)).toEqual([1, 2, 'gap', 20]);
  });

  it('间隔只差一页时直接显示该页而不是省略号', () => {
    expect(getPageSlots(4, 20)).toEqual([1, 2, 3, 4, 5, 'gap', 20]);
  });
});
