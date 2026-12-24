import { like } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LEAD_EXPORT_BATCH } from '@/constants/leads';
import { db } from '@/server/db';
import { leads } from '@/server/db/schema';
import { ADMIN, callerFor, ensureAdminUser, hasDb } from './helpers';

const RUN = `export-${Date.now()}`;
const TOTAL = LEAD_EXPORT_BATCH + 5;

describe.skipIf(!hasDb)('导出咨询', () => {
  beforeAll(async () => {
    await ensureAdminUser();
    await db.insert(leads).values(
      Array.from({ length: TOTAL }, (_, i) => ({
        source: 'contact' as const,
        firstName: String(i),
        lastName: RUN,
        email: `${i}@${RUN}.local`,
        message: 'hi',
      })),
    );
  });
  afterAll(async () => {
    await db.delete(leads).where(like(leads.email, `%@${RUN}.local`));
  });

  it('超过单批条数时，按 nextCursor 可以取到全部且不重复', async () => {
    const { leads: api } = callerFor(ADMIN);
    const first = await api.adminExportAll({ search: RUN });
    expect(first.items).toHaveLength(LEAD_EXPORT_BATCH);

    const second = await api.adminExportAll({
      search: RUN,
      cursor: first.nextCursor,
    });
    expect(second.items).toHaveLength(TOTAL - LEAD_EXPORT_BATCH);
    expect(second.nextCursor).toBeUndefined();

    const ids = [...first.items, ...second.items].map((row) => row.id);
    expect(new Set(ids).size).toBe(TOTAL);
    expect(ids).toEqual([...ids].sort((a, b) => b - a));
  });
});
