import { describe, expect, it } from 'vitest';
import { htmlToText, postExcerpt } from '@/lib/post-excerpt';

describe('htmlToText', () => {
  it('去除标签、解码常见实体并合并空白', () => {
    expect(htmlToText('<p>A&nbsp;&amp;<b>B</b></p>\n<p>C</p>')).toBe('A & B C');
  });
});

describe('postExcerpt', () => {
  it('优先返回摘要', () => {
    expect(postExcerpt({ summary: ' 摘要 ', content: '<p>正文</p>' })).toBe(
      '摘要',
    );
  });

  it('摘要为空时从正文截取并追加省略号', () => {
    expect(postExcerpt({ summary: '', content: '<p>abcdef</p>' }, 3)).toBe(
      'abc…',
    );
  });

  it('正文不超长时原样返回', () => {
    expect(postExcerpt({ content: '<p>abc</p>' }, 3)).toBe('abc');
  });

  it('摘要与正文都为空时返回空串', () => {
    expect(postExcerpt({ summary: null, content: null })).toBe('');
  });
});
