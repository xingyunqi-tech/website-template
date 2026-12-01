import { describe, expect, it } from 'vitest';
import {
  isMalformedPortalUrl,
  parsePageParam,
  parsePostId,
} from '@/lib/portal-params';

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

describe('parsePostId', () => {
  it('接受 int4 范围内的正整数', () => {
    expect(parsePostId('1')).toBe(1);
    expect(parsePostId('2147483647')).toBe(2_147_483_647);
  });

  it('拒绝非数字与超出 int4 范围的 id', () => {
    for (const raw of ['abc', '0', '-1', '2147483648', '99999999999']) {
      expect(parsePostId(raw)).toBeNull();
    }
  });
});

describe('isMalformedPortalUrl', () => {
  it('合法的列表页与详情页地址不拦截', () => {
    expect(isMalformedPortalUrl(url('/posts'))).toBe(false);
    expect(isMalformedPortalUrl(url('/posts?page=2'))).toBe(false);
    expect(isMalformedPortalUrl(url('/posts/12'))).toBe(false);
    expect(isMalformedPortalUrl(url('/contact?page=abc'))).toBe(false);
  });

  it('非法页码与非法文章 id 判定为格式错误', () => {
    expect(isMalformedPortalUrl(url('/posts?page=abc'))).toBe(true);
    expect(isMalformedPortalUrl(url('/posts?page=1&page=2'))).toBe(true);
    expect(isMalformedPortalUrl(url('/posts/abc'))).toBe(true);
  });
});
