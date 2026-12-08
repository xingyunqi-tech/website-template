'use client';

import { useEffect, useRef } from 'react';
import styles from './index.module.scss';

/** 页面至少有这么多屏高，才值得提示「继续滚动」 */
const HINT_MIN_SCREENS = 1.6;
/** 滚过这个距离后收起提示 */
const HINT_HIDE_AFTER = 80;

/** 全站常驻的滚动部件：右侧的阅读进度条，以及页面顶部的「继续滚动」提示（仅带 3D 画面的页面） */
export function ScrollChrome({ hint }: { hint: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const bar = barRef.current;
    if (!root || !bar) return;
    let frame = 0;
    const apply = () => {
      const viewport = window.innerHeight;
      const max = document.documentElement.scrollHeight - viewport;
      const progress = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
      bar.style.transform = `scaleY(${progress.toFixed(4)})`;
      root.dataset.scrollable = String(max > viewport * (HINT_MIN_SCREENS - 1));
      root.dataset.top = String(window.scrollY < HINT_HIDE_AFTER);
      // 提示只用在带 3D 画面的页面；换页后上一页仍隐藏在文档里，所以要看区块是否真的可见
      root.dataset.scene = String(
        Array.from(document.querySelectorAll('[data-chapter]')).some(
          (el) => el.getClientRects().length > 0,
        ),
      );
    };
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    // 换页、图片加载等会改变页面高度
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      observer.disconnect();
    };
  }, []);

  return (
    <div aria-hidden className={styles.chrome} ref={rootRef}>
      <span className={styles.track}>
        <span className={styles.bar} ref={barRef} />
      </span>
      <span className={styles.hint}>
        <span className={styles.mouse} />
        {hint}
      </span>
    </div>
  );
}
