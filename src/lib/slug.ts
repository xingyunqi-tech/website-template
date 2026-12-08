import { customAlphabet } from 'nanoid';
import { z } from 'zod';

export const SLUG_MAX_LENGTH = 200;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// 与 app 下的一级路由及静态资源目录同名的 slug 会被路由遮蔽
export const RESERVED_PAGE_SLUGS = new Set([
  'admin',
  'api',
  'assets',
  'business',
  'cases',
  'contact',
  'posts',
  'process',
  'signin',
  'uploads',
]);

export function isValidSlug(raw: string): boolean {
  return raw.length <= SLUG_MAX_LENGTH && SLUG_RE.test(raw);
}

export function slugify(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, SLUG_MAX_LENGTH)
    .replace(/-+$/, '');
}

const randomSuffix = customAlphabet('0123456789abcdefghijklmnopqrstuvwxyz', 6);

export function generateSlug(title: string): string {
  return slugify(title) || `p-${randomSuffix()}`;
}

export const slugSchema = z
  .string()
  .max(SLUG_MAX_LENGTH)
  .regex(SLUG_RE, '仅支持小写字母、数字和连字符');

export function validateSlugField(_rule: unknown, value?: string) {
  return !value || slugSchema.safeParse(value.trim()).success
    ? Promise.resolve()
    : Promise.reject(new Error('仅支持小写字母、数字和连字符'));
}
