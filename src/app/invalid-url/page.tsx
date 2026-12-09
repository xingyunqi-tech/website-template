import { notFound } from 'next/navigation';

/** 代理把格式非法的门户地址改写到这里；不带路由参数，构建时预渲染为 404 */
export default function InvalidUrlPage() {
  notFound();
}
