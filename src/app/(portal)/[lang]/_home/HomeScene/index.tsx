'use client';

import { useEffect, useRef } from 'react';
import type { SceneKey } from '@/components/ContainerScene/engine';
import { useContainerScene } from '@/components/ContainerScene/useContainerScene';
import styles from './index.module.scss';

/** 开场：俯视的线框箱 */
const INTRO: SceneKey = {
  camera: [0, 13.5, 3],
  target: [0, 1.2, 0],
  rotation: 0,
  door: 0,
  stack: 0,
  wire: 1,
};

/** 与 [data-chapter] 0–4 一一对应：首屏、侧面、开箱、堆叠、图纸 */
const KEYFRAMES: SceneKey[] = [
  {
    camera: [8.2, 3.4, 9.2],
    target: [-2.6, 1.9, 0],
    rotation: -0.38,
    door: 0,
    stack: 0,
    wire: 0,
  },
  {
    camera: [0.4, 2.3, 13.5],
    target: [-0.4, 2, 0],
    rotation: 0.95,
    door: 0,
    stack: 0,
    wire: 0,
  },
  {
    camera: [13, 2.2, 4],
    target: [1.6, 2, 0],
    rotation: 0,
    door: 1,
    stack: 0,
    wire: 0,
  },
  {
    camera: [13, 9.5, 18],
    target: [-4.6, 3.4, 0],
    rotation: -0.55,
    door: 0,
    stack: 1,
    wire: 0,
  },
  {
    camera: [9.5, 5.2, 14],
    target: [-3.8, -0.1, 0],
    rotation: -0.7,
    door: 0,
    stack: 0,
    wire: 1,
  },
];

const smoothstep = (t: number) => {
  const x = Math.min(Math.max(t, 0), 1);
  return x * x * (3 - 2 * x);
};

/**
 * 根据视口中线在各 [data-chapter] 区块之间的位置，算出当前处于哪两幕之间；
 * 区块居中时停在该幕，两区块之间平滑过渡。
 */
function computeProgress() {
  const sections = Array.from(
    document.querySelectorAll<HTMLElement>('[data-chapter]'),
  );
  const mid = window.innerHeight / 2;
  const stops = sections.map((el) => {
    const rect = el.getBoundingClientRect();
    return {
      chapter: Number(el.dataset.chapter) || 0,
      center: rect.top + rect.height / 2,
      bottom: rect.bottom,
    };
  });
  const first = stops[0];
  const last = stops.at(-1);
  if (!first || !last) {
    return { from: 0, to: 0, t: 0, past: false, total: 1, scroll: 0 };
  }

  let from = first;
  let to = first;
  let t = 0;
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (a && b && mid >= a.center) {
      from = a;
      to = b;
      t = (mid - a.center) / (b.center - a.center || 1);
    }
  }
  if (mid >= last.center) {
    from = last;
    to = last;
    t = 0;
  }

  const span = last.center - first.center || 1;
  return {
    from: from.chapter,
    to: to.chapter,
    t: smoothstep((t - 0.2) / 0.6),
    // 最后一幕已完全滚出视口，画布被后续区块遮住
    past: last.bottom <= 0,
    total: stops.length,
    scroll: Math.min(Math.max((mid - first.center) / span, 0), 1),
  };
}

export function HomeScene({ brand }: { brand: string }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);

  const { handleRef, ready, setActive } = useContainerScene(
    canvasRef,
    (canvas) => {
      const style = getComputedStyle(canvas);
      return {
        primaryColor:
          style.getPropertyValue('--portal-primary').trim() || '#ff7a1a',
        brand,
        fontFamily: `${style.getPropertyValue('--font-display').trim() || 'Arial'}, Arial, sans-serif`,
        keyframes: KEYFRAMES,
        intro: INTRO,
        onWire: (wire) =>
          stageRef.current?.style.setProperty('--wire', wire.toFixed(3)),
      };
    },
  );

  useEffect(() => {
    // 场景创建完成后再开始同步滚动位置
    if (!ready) return;
    let frame = 0;
    const apply = () => {
      const progress = computeProgress();
      handleRef.current?.setProgress(progress.from, progress.to, progress.t);
      setActive(!progress.past);
      if (styles.past) {
        stageRef.current?.classList.toggle(styles.past, progress.past);
      }
      if (counterRef.current) {
        const pad = (n: number) => String(n).padStart(2, '0');
        counterRef.current.textContent = `${pad(progress.from + 1)} / ${pad(progress.total)}`;
      }
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${progress.scroll.toFixed(3)})`;
      }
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
  }, [ready, handleRef, setActive]);

  return (
    <div aria-hidden className={styles.stage} ref={stageRef}>
      <div className={styles.blueprint} />
      <div className={styles.glow} />
      <canvas
        className={`${styles.canvas} ${ready ? styles.ready : ''}`}
        ref={canvasRef}
      />
      <div className={styles.hud}>
        <span className={styles.spec}>20′ GP · 6.06 × 2.44 × 2.59 m</span>
        <span className={styles.track}>
          <span className={styles.bar} ref={barRef} />
        </span>
        <span ref={counterRef}>01 / 05</span>
      </div>
    </div>
  );
}
