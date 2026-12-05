'use client';

import { usePathname } from 'next/navigation';
import { Suspense, useEffect, useRef } from 'react';

// 本次页面会话内是否发生过站内路由跳转；为 true 时 router.back() 必然回到本站页面
let hasInAppHistory = false;

export function canGoBackInApp(): boolean {
  return hasInAppHistory;
}

export function InAppHistoryTracker() {
  return (
    <Suspense fallback={null}>
      <PathnameWatcher />
    </Suspense>
  );
}

function PathnameWatcher() {
  const pathname = usePathname();
  const initialPathname = useRef(pathname);
  useEffect(() => {
    if (pathname !== initialPathname.current) hasInAppHistory = true;
  }, [pathname]);
  return null;
}
