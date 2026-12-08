import { notFound } from 'next/navigation';
import { isLang, type Lang } from './config';

export type LangParams = Promise<{ lang: string }>;

/** 从路由参数取语言；不是受支持的语言段时返回 404 */
export async function resolveLang(params: LangParams): Promise<Lang> {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return lang;
}
