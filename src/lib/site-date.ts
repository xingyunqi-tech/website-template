/** 站点时区（北京时间）。发布日期按它换算，与服务器、浏览器所在时区无关 */
const SITE_UTC_OFFSET_MS = 8 * 60 * 60 * 1000;

/** 时间点在站点时区的日期，格式 YYYY-MM-DD */
export function formatSiteDate(date: Date): string {
  return new Date(date.getTime() + SITE_UTC_OFFSET_MS)
    .toISOString()
    .slice(0, 10);
}

/** 把时间点改到站点时区的指定日期（零点）；日期没变则原样返回，保持同一天内的先后 */
export function withSiteDate(current: Date, day: string): Date {
  if (day === formatSiteDate(current)) return current;
  return new Date(Date.parse(`${day}T00:00:00Z`) - SITE_UTC_OFFSET_MS);
}
