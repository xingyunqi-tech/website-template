import { isValidSlug } from '@/lib/slug';

export function parsePageParam(
  raw: string | string[] | null | undefined,
): number | null {
  if (raw === undefined || raw === null) return 1;
  if (typeof raw !== 'string' || !/^[1-9]\d{0,3}$/.test(raw)) return null;
  return Number(raw);
}

export function parseCategoryParam(
  raw: string | string[] | null | undefined,
): string | null | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw !== 'string' || !isValidSlug(raw)) return null;
  return raw;
}

export function isMalformedPortalUrl(url: URL): boolean {
  if (url.pathname === '/posts') {
    const pages = url.searchParams.getAll('page');
    const categories = url.searchParams.getAll('category');
    return (
      pages.length > 1 ||
      parsePageParam(pages[0]) === null ||
      categories.length > 1 ||
      parseCategoryParam(categories[0]) === null
    );
  }
  if (url.pathname === '/cases') {
    const pages = url.searchParams.getAll('page');
    return pages.length > 1 || parsePageParam(pages[0]) === null;
  }
  const detail = /^\/posts\/([^/]+)\/?$/.exec(url.pathname);
  if (detail?.[1] !== undefined) return !isValidSlug(detail[1]);
  const single = /^\/([^/_][^/]*)\/?$/.exec(url.pathname);
  return single?.[1] !== undefined && !isValidSlug(single[1]);
}
