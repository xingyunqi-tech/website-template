'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { MouseEvent, ReactNode } from 'react';
import { canGoBackInApp } from '@/lib/in-app-history';

interface Props {
  className?: string;
  /** 列表页地址，已带语言前缀 */
  href: string;
  children: ReactNode;
}

// 有站内历史时用 router.back() 恢复列表滚动位置，否则跳转列表页
export function BackLink({ className, href, children }: Props) {
  const router = useRouter();

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    // 有上一条站内历史时阻止默认跳转，改用 back() 以恢复滚动位置
    if (canGoBackInApp()) {
      e.preventDefault();
      router.back();
    }
  };

  return (
    <Link className={className} href={href} onClick={handleClick}>
      {children}
    </Link>
  );
}
