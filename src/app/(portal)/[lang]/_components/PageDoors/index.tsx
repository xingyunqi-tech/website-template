'use client';

import { usePathname } from 'next/navigation';
import { Suspense, useState } from 'react';
import styles from './index.module.scss';

/**
 * 换页转场：新页面出现时，两扇箱门从合拢状态向两侧拉开。
 * 首次进入站点不播放，只在站内换页（路径变化）时播放。
 */
export function PageDoors() {
  // usePathname 在动态路由预渲染时需要 Suspense 边界
  return (
    <Suspense>
      <Doors />
    </Suspense>
  );
}

function Doors() {
  const pathname = usePathname();
  const [initial] = useState(pathname);
  const [navigated, setNavigated] = useState(false);
  if (!navigated && pathname !== initial) setNavigated(true);
  if (!navigated) return null;

  // key 随路径变化，每次换页重新挂载，从头播放动画
  return (
    <div aria-hidden className={styles.doors} key={pathname}>
      <span className={`${styles.door} ${styles.left}`} />
      <span className={`${styles.door} ${styles.right}`} />
    </div>
  );
}
