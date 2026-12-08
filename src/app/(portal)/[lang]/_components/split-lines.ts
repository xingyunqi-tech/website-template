/** 把后台按行填写的多行文本拆成列表项，忽略空行 */
export const splitLines = (text: string | undefined): string[] =>
  (text ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
