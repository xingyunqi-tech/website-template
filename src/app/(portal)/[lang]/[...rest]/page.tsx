import { notFound } from 'next/navigation';

// 这个路由只负责返回 404，不参与即时导航校验
export const instant = false;

export default function UnmatchedPortalRoute() {
  notFound();
}
