'use client';

import { usePathname } from 'next/navigation';
import { Suspense, useState } from 'react';
import styles from './index.module.scss';

/** 右门上的载重标记：20 尺标准箱的典型值，纯装饰 */
const MARKS: [string, string][] = [
  ['MAX. GROSS', '30,480 KG'],
  ['TARE', '2,200 KG'],
  ['NET', '28,280 KG'],
  ['CU. CAP.', '33.2 CU.M'],
];

/**
 * 换页转场：新页面出现时，一对集装箱门绕两侧的铰链朝外拉开。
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

function Door({ side }: { side: 'left' | 'right' }) {
  return (
    <div className={`${styles.door} ${styles[side]}`}>
      <span className={styles.ribs} />
      <span className={`${styles.rod} ${styles.rodOuter}`} />
      <span className={`${styles.rod} ${styles.rodInner}`} />
      <span className={`${styles.handle} ${styles.rodOuter}`} />
      <span className={`${styles.handle} ${styles.rodInner}`} />
      {side === 'right' ? (
        <div className={styles.marks}>
          <p className={styles.unit}>XYQU 202612 6</p>
          <p className={styles.unit}>22G1</p>
          <dl className={styles.spec}>
            {MARKS.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : (
        <span className={styles.plate} />
      )}
      <span className={styles.shade} />
    </div>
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
      <span className={styles.spill} />
      <Door side="left" />
      <Door side="right" />
    </div>
  );
}
