import { describe, expect, it } from 'vitest';
import { formatSiteDate, withSiteDate } from '@/lib/site-date';

describe('formatSiteDate', () => {
  it('按北京时间换算日期', () => {
    expect(formatSiteDate(new Date('2026-12-14T15:59:59.999Z'))).toBe(
      '2026-12-14',
    );
    expect(formatSiteDate(new Date('2026-12-14T16:00:00.000Z'))).toBe(
      '2026-12-15',
    );
  });
});

describe('withSiteDate', () => {
  const current = new Date('2026-12-15T01:30:00.000Z');

  it('日期没变时返回原时间点', () => {
    expect(withSiteDate(current, '2026-12-15')).toBe(current);
  });

  it('换成别的日期时取该日北京时间零点', () => {
    expect(withSiteDate(current, '2026-12-14').toISOString()).toBe(
      '2026-12-13T16:00:00.000Z',
    );
  });

  it('跨月、跨年的日期原样保留', () => {
    for (const day of ['2026-01-01', '2024-02-29', '2026-12-31']) {
      expect(formatSiteDate(withSiteDate(current, day))).toBe(day);
    }
  });
});
