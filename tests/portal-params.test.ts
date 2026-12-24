import { describe, expect, it } from 'vitest';
import {
  isMalformedPortalUrl,
  parseCategoryParam,
  parsePageParam,
} from '@/lib/portal-params';
import { isValidSlug, slugify } from '@/lib/slug';

const url = (path: string) => new URL(path, 'http://localhost');

describe('parsePageParam', () => {
  it('缺省时为第 1 页', () => {
    expect(parsePageParam(undefined)).toBe(1);
    expect(parsePageParam(null)).toBe(1);
  });

  it('接受 1 到 9999 的正整数', () => {
    expect(parsePageParam('3')).toBe(3);
    expect(parsePageParam('9999')).toBe(9999);
  });

  it('拒绝非数字、0、前导零、超长与重复参数', () => {
    for (const raw of ['abc', '0', '01', '10000', '1.5', '']) {
      expect(parsePageParam(raw)).toBeNull();
    }
    expect(parsePageParam(['1', '2'])).toBeNull();
  });
});

describe('parseCategoryParam', () => {
  it('缺省时为 undefined，合法别名原样返回', () => {
    expect(parseCategoryParam(undefined)).toBeUndefined();
    expect(parseCategoryParam('news')).toBe('news');
  });

  it('非法别名与重复参数返回 null', () => {
    expect(parseCategoryParam('News')).toBeNull();
    expect(parseCategoryParam(['a', 'b'])).toBeNull();
  });
});

describe('slug', () => {
  it('合法别名为小写字母、数字与单个连字符', () => {
    for (const raw of ['a', 'about-us', 'post-12', '2026-news']) {
      expect(isValidSlug(raw)).toBe(true);
    }
    for (const raw of [
      '',
      'A',
      'a_b',
      'a--b',
      '-a',
      'a-',
      'a b',
      'a'.repeat(201),
    ]) {
      expect(isValidSlug(raw)).toBe(false);
    }
  });

  it('slugify 把标题转换为合法别名', () => {
    expect(slugify('Hello, World! 2026')).toBe('hello-world-2026');
    expect(slugify('  Café Déjà vu ')).toBe('cafe-deja-vu');
    expect(slugify('中文标题')).toBe('');
  });
});

describe('isMalformedPortalUrl', () => {
  it('合法的列表页、详情页与单页地址不拦截', () => {
    expect(isMalformedPortalUrl(url('/posts'))).toBe(false);
    expect(isMalformedPortalUrl(url('/posts?page=2'))).toBe(false);
    expect(isMalformedPortalUrl(url('/posts?category=news&page=2'))).toBe(
      false,
    );
    expect(isMalformedPortalUrl(url('/posts/hello-world'))).toBe(false);
    expect(isMalformedPortalUrl(url('/cases?page=2'))).toBe(false);
    expect(isMalformedPortalUrl(url('/about-us'))).toBe(false);
    expect(isMalformedPortalUrl(url('/contact?page=abc'))).toBe(false);
    expect(isMalformedPortalUrl(url('/_not-found'))).toBe(false);
  });

  it('非法页码、分类与别名判定为格式错误', () => {
    expect(isMalformedPortalUrl(url('/posts?page=abc'))).toBe(true);
    expect(isMalformedPortalUrl(url('/posts?page=1&page=2'))).toBe(true);
    expect(isMalformedPortalUrl(url('/cases?page=abc'))).toBe(true);
    expect(isMalformedPortalUrl(url('/cases?page=1&page=2'))).toBe(true);
    expect(isMalformedPortalUrl(url('/posts?category=News'))).toBe(true);
    expect(isMalformedPortalUrl(url('/posts/Hello_World'))).toBe(true);
    expect(isMalformedPortalUrl(url('/About'))).toBe(true);
  });
});
