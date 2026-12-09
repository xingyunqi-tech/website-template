'use client';

import { type ReactNode, useEffect, useRef } from 'react';
import styles from './index.module.scss';

const smoothstep = (from: number, to: number, x: number) => {
  const t = Math.min(Math.max((x - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

/** 与样式里缩短区块的断点一致 */
const SHORT_QUERY = '(max-width: 760px)';

interface ChapterProps {
  /** 对应 3D 场景的第几幕 */
  index: number;
  /** 首幕无需淡入，末幕无需淡出 */
  fadeIn?: boolean;
  fadeOut?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * 首页的一幕：区块本身高于一屏，内容吸顶停留，
 * 随视口中线穿过区块的进度模糊淡入、淡出。
 * 窄屏的区块只比一屏略高，改按吸顶前后的距离淡入、淡出。
 */
export function Chapter({
  index,
  fadeIn = true,
  fadeOut = true,
  className = '',
  children,
}: ChapterProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const content = contentRef.current;
    const pin = content?.parentElement;
    if (!section || !content || !pin) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const short = window.matchMedia(SHORT_QUERY);
    let frame = 0;
    const apply = () => {
      const rect = section.getBoundingClientRect();
      const progress = (window.innerHeight / 2 - rect.top) / rect.height;
      let opacity = 1;
      if (short.matches) {
        const pinned = pin.clientHeight;
        const before = rect.top / pinned;
        const after = (pinned - rect.bottom) / pinned;
        if (fadeIn) opacity *= 1 - smoothstep(0.02, 0.33, before);
        if (fadeOut) opacity *= 1 - smoothstep(0.03, 0.33, after);
      } else {
        if (fadeIn) opacity *= smoothstep(0.1, 0.3, progress);
        if (fadeOut) opacity *= 1 - smoothstep(0.72, 0.9, progress);
      }
      const shift = (1 - opacity) * (progress < 0.5 ? 40 : -40);
      content.style.opacity = opacity.toFixed(3);
      content.style.filter =
        opacity > 0.98 ? 'none' : `blur(${((1 - opacity) * 14).toFixed(1)}px)`;
      content.style.transform = `translateY(${shift.toFixed(1)}px)`;
      content.style.pointerEvents = opacity > 0.5 ? 'auto' : 'none';
    };
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [fadeIn, fadeOut]);

  return (
    <section className={styles.chapter} data-chapter={index} ref={sectionRef}>
      <div className={styles.pin}>
        <div className={`${styles.content} ${className}`} ref={contentRef}>
          {children}
        </div>
      </div>
    </section>
  );
}
