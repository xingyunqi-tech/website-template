'use client';

import { type CSSProperties, type ReactNode, useEffect, useRef } from 'react';
import styles from './index.module.scss';

/** 每块面板占用的竖向滚动距离（vh）；大于 100 时每块会多停留一会儿 */
const PANEL_SCROLL_VH = 120;
/** 面板里 [data-rail-title] 相对面板的额外位移比例，形成视差 */
const TITLE_PARALLAX = 0.32;
const PINNED_QUERY =
  '(min-width: 761px) and (prefers-reduced-motion: no-preference)';

interface RailProps {
  /** 每块面板一个稳定的标识，数量即面板数 */
  keys: string[];
  /** 第一块面板对应 3D 场景的第几幕 */
  firstChapter: number;
  /** 面板：每块带 data-rail-panel，内部的大标题带 data-rail-title */
  children: ReactNode;
}

/**
 * 横向长卷：区块本身很高，内容吸顶；竖向滚动的进度换算成面板的横向位移。
 * 窄屏或开启「减少动态效果」时退化为普通的竖向排列。
 */
export function Rail({ keys, firstChapter, children }: RailProps) {
  const railRef = useRef<HTMLElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const count = keys.length;
  const totalVh = count * PANEL_SCROLL_VH;

  useEffect(() => {
    const rail = railRef.current;
    const strip = stripRef.current;
    if (!rail || !strip) return;
    const pinned = window.matchMedia(PINNED_QUERY);
    const panels = Array.from(
      strip.querySelectorAll<HTMLElement>('[data-rail-panel]'),
    );
    const titles = Array.from(
      strip.querySelectorAll<HTMLElement>('[data-rail-title]'),
    );
    let frame = 0;

    const apply = () => {
      if (!pinned.matches) {
        strip.style.transform = '';
        for (const title of titles) title.style.transform = '';
        return;
      }
      const rect = rail.getBoundingClientRect();
      const span = rect.height - window.innerHeight;
      const progress =
        span > 0 ? Math.min(Math.max(-rect.top / span, 0), 1) : 0;
      // 终点是最后一块面板贴齐左缘；不用 scrollWidth，溢出的大标题会把它撑大
      const x = -progress * (panels.at(-1)?.offsetLeft ?? 0);
      strip.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
      for (const title of titles) {
        const panel = title.closest<HTMLElement>('[data-rail-panel]');
        if (!panel) continue;
        // 面板左缘离视口左缘越远，标题偏移越大：进场时追上来，离场时先走
        const offset = (panel.offsetLeft + x) * TITLE_PARALLAX;
        title.style.transform = `translate3d(${offset.toFixed(1)}px, 0, 0)`;
      }
    };
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    pinned.addEventListener('change', update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      pinned.removeEventListener('change', update);
    };
  }, []);

  return (
    <section
      className={styles.rail}
      ref={railRef}
      style={{ '--rail-height': `${totalVh}vh` } as CSSProperties}
    >
      {/* 不可见的定位块：第 i 块面板居中时，对应的块正好位于视口中央，供 3D 场景判断当前幕 */}
      {keys.map((key, i) => (
        <div
          aria-hidden
          className={styles.marker}
          data-chapter={firstChapter + i}
          key={`${key}-${i}`}
          style={{
            top: `${(i / Math.max(count - 1, 1)) * (totalVh - 100)}vh`,
          }}
        />
      ))}
      <div className={styles.pin}>
        <div className={styles.strip} ref={stripRef}>
          {children}
        </div>
      </div>
    </section>
  );
}
