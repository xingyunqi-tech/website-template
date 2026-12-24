import { like } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { db } from '@/server/db';
import { leads } from '@/server/db/schema';
import { ADMIN, callerFor, ensureAdminUser, hasDb } from './helpers';

const RUN = `trend-${Date.now()}`;

describe.skipIf(!hasDb)('概览页咨询趋势', () => {
  beforeAll(async () => {
    await ensureAdminUser();
    await db.insert(leads).values(
      [
        '2020-04-27T15:59:59Z', // 北京时间 04-27，在统计范围之外
        '2020-04-27T16:00:00Z', // 北京时间 04-28 零点
        '2020-05-10T15:59:59Z', // 北京时间 05-10
        '2020-05-10T16:00:00Z', // 北京时间 05-11 零点
        '2020-05-10T16:30:00Z', // 北京时间 05-11
      ].map((createdAt, i) => ({
        source: 'contact' as const,
        firstName: String(i),
        lastName: RUN,
        email: `${i}@${RUN}.local`,
        message: 'hi',
        createdAt: new Date(createdAt),
      })),
    );
  });
  afterAll(async () => {
    vi.useRealTimers();
    await db.delete(leads).where(like(leads.email, `%@${RUN}.local`));
  });

  it('按北京时间分日，最后一天是北京时间的今天', async () => {
    vi.useFakeTimers({
      toFake: ['Date'],
      now: new Date('2020-05-10T17:00:00Z'),
    });
    const { trend } = await callerFor(ADMIN).overview.get();
    expect(trend).toHaveLength(14);
    expect(trend[0]).toEqual({ date: '2020-04-28', total: 1 });
    expect(trend.at(-2)).toEqual({ date: '2020-05-10', total: 1 });
    expect(trend.at(-1)).toEqual({ date: '2020-05-11', total: 2 });
    expect(trend.reduce((sum, day) => sum + day.total, 0)).toBe(4);
  });
});
