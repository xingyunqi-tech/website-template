const ENTITIES: Record<string, string> = {
  '&nbsp;': ' ',
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
};

export function htmlToText(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(nbsp|amp|lt|gt|quot|#39);/g, (m) => ENTITIES[m] ?? m)
    .replace(/\s+/g, ' ')
    .trim();
}

export function postExcerpt(
  post: { summary?: string | null; content?: string | null },
  max = 160,
): string {
  const summary = post.summary?.trim();
  if (summary) return summary;
  if (!post.content) return '';
  const text = htmlToText(post.content);
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}
