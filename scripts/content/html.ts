/** 用几种块拼出富文本 HTML，让内容文件保持可读 */
const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const p = (text: string) => `<p>${escapeHtml(text)}</p>`;
export const h2 = (text: string) => `<h2>${escapeHtml(text)}</h2>`;
export const ul = (items: string[]) =>
  `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`;
export const ol = (items: string[]) =>
  `<ol>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ol>`;
export const html = (...blocks: string[]) => blocks.join('');
