import { describe, expect, it } from 'vitest';
import { isMediaUrl } from '@/lib/media-url';

describe('isMediaUrl', () => {
  it.each([
    '/uploads/portal/1-abc.png',
    'https://cdn.example.com/uploads/portal/a.jpg',
    'http://localhost:9000/bucket/uploads/a.webp',
  ])('接受合法地址：%s', (url) => {
    expect(isMediaUrl(url)).toBe(true);
  });

  it.each([
    '/uploads/../../package.json',
    '/uploads/portal/../../../.env',
    '/uploads/..\\..\\.env',
    '/etc/passwd',
    'uploads/a.png',
    'javascript:alert(1)',
    'data:image/png;base64,AAAA',
    '',
  ])('拒绝非法地址：%s', (url) => {
    expect(isMediaUrl(url)).toBe(false);
  });
});
