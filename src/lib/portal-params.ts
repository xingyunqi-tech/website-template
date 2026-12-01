const MAX_POST_ID = 2_147_483_647;

export function parsePageParam(
  raw: string | string[] | null | undefined,
): number | null {
  if (raw === undefined || raw === null) return 1;
  if (typeof raw !== 'string' || !/^[1-9]\d{0,3}$/.test(raw)) return null;
  return Number(raw);
}

export function parsePostId(raw: string): number | null {
  if (!/^[1-9]\d{0,9}$/.test(raw)) return null;
  const id = Number(raw);
  return id <= MAX_POST_ID ? id : null;
}

export function isMalformedPortalUrl(url: URL): boolean {
  if (url.pathname === '/posts') {
    const pages = url.searchParams.getAll('page');
    return pages.length > 1 || parsePageParam(pages[0]) === null;
  }
  const detail = /^\/posts\/([^/]+)\/?$/.exec(url.pathname);
  return detail?.[1] !== undefined && parsePostId(detail[1]) === null;
}
