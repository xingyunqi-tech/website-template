'use client';

import { type ReactNode, useEffect, useRef } from 'react';
import styles from './index.module.scss';

const smoothstep = (from: number, to: number, x: number) => {
  const t = Math.min(Math.max((x - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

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
    if (!section || !content) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let frame = 0;
    const apply = () => {
      const rect = section.getBoundingClientRect();
      const progress = (window.innerHeight / 2 - rect.top) / rect.height;
      let opacity = 1;
      if (fadeIn) opacity *= smoothstep(0.1, 0.3, progress);
      if (fadeOut) opacity *= 1 - smoothstep(0.72, 0.9, progress);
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
