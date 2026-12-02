'use client';

import type { PointerEvent, ReactNode } from 'react';

/** 指针位置写入每张卡片的 --mx / --my，供卡片绘制跟随光斑 */
export function Spotlight({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const onPointerMove = (e: PointerEvent<HTMLUListElement>) => {
    for (const card of e.currentTarget.children) {
      const rect = card.getBoundingClientRect();
      const el = card as HTMLElement;
      el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      el.style.setProperty('--my', `${e.clientY - rect.top}px`);
    }
  };

  return (
    <ul className={className} onPointerMove={onPointerMove}>
      {children}
    </ul>
  );
}
