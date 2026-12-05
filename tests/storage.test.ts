import { access, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/env', () => ({ env: { STORAGE_PROVIDER: 'local' } }));

const { deleteFile } = await import('@/server/services/storage');

describe('deleteFile（local）', () => {
  let root: string;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'storage-test-'));
    await mkdir(join(root, 'public', 'uploads', 'portal'), { recursive: true });
    vi.spyOn(process, 'cwd').mockReturnValue(root);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(root, { recursive: true, force: true });
  });

  const exists = (path: string) =>
    access(path).then(
      () => true,
      () => false,
    );

  it('删除 uploads 目录内的文件', async () => {
    const file = join(root, 'public', 'uploads', 'portal', 'a.png');
    await writeFile(file, 'x');
    await deleteFile('/uploads/portal/a.png');
    expect(await exists(file)).toBe(false);
  });

  it('不删除 uploads 目录外的文件', async () => {
    const file = join(root, 'package.json');
    await writeFile(file, '{}');
    await deleteFile('/uploads/../../package.json');
    expect(await exists(file)).toBe(true);
  });
});
