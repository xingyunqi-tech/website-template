/** 文章分类。seed 与 init-content 共用；顺序即后台的排序 */
export const CATEGORIES = [
  { slug: 'news', name: '公司动态', nameEn: 'News' },
  { slug: 'insights', name: '行业观察', nameEn: 'Insights' },
  { slug: 'cases', name: '案例', nameEn: 'Cases' },
] as const;

export type CategorySlug = (typeof CATEGORIES)[number]['slug'];

/** 转成 post_categories 表的插入值 */
export const categoryRows = () =>
  CATEGORIES.map(({ slug, name, nameEn }, sortOrder) => ({
    slug,
    name,
    sortOrder,
    translations: { 'en-US': { name: nameEn } },
  }));
