import { describe, expect, it } from 'vitest';
import { pruneToSchema } from '@/lib/config-schema';
import { frontendConfigZod, mergeConfig } from '@/lib/frontend-config';
import { trpcErrorMessage } from '@/lib/trpc/error-message';

describe('pruneToSchema', () => {
  const schema = {
    title: { type: 'string', title: '标题' },
    nav: {
      type: 'object',
      title: '导航',
      properties: {
        links: {
          type: 'array',
          title: '链接',
          items: {
            type: 'object',
            title: '链接',
            properties: { href: { type: 'string', title: '地址' } },
          },
        },
      },
    },
  } as const;

  it('丢弃 schema 未声明的字段，包括嵌套对象与数组元素中的字段', () => {
    expect(
      pruneToSchema(schema, {
        title: 'a',
        legacy: 1,
        nav: { links: [{ href: '/', legacy: true }], legacy: 'x' },
      }),
    ).toEqual({ title: 'a', nav: { links: [{ href: '/' }] } });
  });

  it('类型不符的值原样保留', () => {
    expect(pruneToSchema(schema, { title: 1, nav: 'x' })).toEqual({
      title: 1,
      nav: 'x',
    });
  });

  it('非对象输入返回空对象', () => {
    expect(pruneToSchema(schema, null)).toEqual({});
    expect(pruneToSchema(schema, [])).toEqual({});
  });
});

describe('mergeConfig', () => {
  it('合并结果不含 schema 外的字段，可通过保存校验', () => {
    const merged = mergeConfig({
      basic: { legacyField: 'x', primaryColor: '#000000' },
      legacySection: {},
    } as never);
    expect(merged.basic.primaryColor).toBe('#000000');
    expect(merged.basic).not.toHaveProperty('legacyField');
    expect(merged).not.toHaveProperty('legacySection');
    expect(frontendConfigZod.safeParse(merged).success).toBe(true);
  });
});

describe('trpcErrorMessage', () => {
  it('入参校验失败时以字段名和原因展示第一条字段错误', () => {
    expect(
      trpcErrorMessage(
        {
          message: '[{"code":"too_big"}]',
          data: {
            zodError: {
              formErrors: [],
              fieldErrors: { content: ['数值过大'], title: ['必填'] },
            },
          },
        },
        '操作失败',
        { content: '正文' },
      ),
    ).toBe('正文：数值过大');
  });

  it('无对应字段名时使用原字段 key', () => {
    expect(
      trpcErrorMessage(
        {
          message: 'x',
          data: {
            zodError: { formErrors: [], fieldErrors: { slug: ['无效'] } },
          },
        },
        '操作失败',
      ),
    ).toBe('slug：无效');
  });

  it('业务错误使用服务端 message，为空时使用兜底文案', () => {
    expect(
      trpcErrorMessage(
        { message: '该 URL 别名已被使用', data: { httpStatus: 409 } },
        '操作失败',
      ),
    ).toBe('该 URL 别名已被使用');
    expect(
      trpcErrorMessage({ message: '', data: { httpStatus: 400 } }, '操作失败'),
    ).toBe('操作失败');
  });

  it('服务端异常与网络错误使用兜底文案', () => {
    expect(
      trpcErrorMessage(
        { message: 'Internal server error', data: { httpStatus: 500 } },
        '操作失败',
      ),
    ).toBe('操作失败');
    expect(trpcErrorMessage({ message: 'Failed to fetch' }, '操作失败')).toBe(
      '操作失败',
    );
  });
});
