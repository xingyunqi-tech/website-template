'use client';

import { type ReactNode, useEffect, useRef, useSyncExternalStore } from 'react';
import type { SceneKey } from '@/components/ContainerScene/engine';
import { useContainerScene } from '@/components/ContainerScene/useContainerScene';
import styles from './index.module.scss';

/** 默认开场：俯视的线框箱 */
const DEFAULT_INTRO: SceneKey = {
  camera: [0, 13.5, 3],
  target: [0, 1.2, 0],
  rotation: 0,
  door: 0,
  stack: 0,
  wire: 1,
};

const WIDE_QUERY = '(min-width: 761px)';

const smoothstep = (t: number) => {
  const x = Math.min(Math.max(t, 0), 1);
  return x * x * (3 - 2 * x);
};

/**
 * 根据视口中线在各 [data-chapter] 区块之间的位置，算出当前处于哪两幕之间；
 * 区块居中时停在该幕，两区块之间平滑过渡。
 *
 * 只在画面所在的页面里找区块：换页后上一个页面仍以隐藏状态留在文档里，
 * 全文档查找会把它的区块也算进来。
 */
function computeProgress(page: ParentNode) {
  const sections = Array.from(
    page.querySelectorAll<HTMLElement>('[data-chapter]'),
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
    return { from: 0, to: 0, t: 0, past: false, exit: 0, total: 1, scroll: 0 };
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
    // 最后一幕的底边升到视口底边以上的距离：画面跟着它一起上移，
    // 像普通内容一样滚出视口，而不是停在原地被后面的区块或页脚盖住
    exit: Math.max(0, window.innerHeight - last.bottom),
    total: stops.length,
    scroll: Math.min(Math.max((mid - first.center) / span, 0), 1),
  };
}

export interface ScrollSceneProps {
  /** 印在箱体侧面的字样 */
  brand: string;
  /** 与页面上 [data-chapter] 的序号一一对应 */
  keyframes: SceneKey[];
  intro?: SceneKey;
  /** 画面整体右移，把左侧留给文字 */
  shift?: boolean;
  /** 只在宽屏挂载；窄屏不加载 3D，页面按普通排版显示 */
  desktopOnly?: boolean;
  /** 叠在画布上的装饰层（画框、标注等）。当前幕序号写在外层的 data-current 上 */
  children?: ReactNode;
}

const subscribeWide = (onChange: () => void) => {
  const query = window.matchMedia(WIDE_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

/**
 * 铺满视口的固定 3D 画面：页面滚动经过各 [data-chapter] 区块时，
 * 镜头与箱体状态在对应的幕之间过渡。
 */
export function ScrollScene({
  desktopOnly = false,
  ...props
}: ScrollSceneProps) {
  const wide = useSyncExternalStore(
    subscribeWide,
    () => window.matchMedia(WIDE_QUERY).matches,
    () => false,
  );
  if (desktopOnly && !wide) return null;
  return <Stage {...props} />;
}

function Stage({
  brand,
  keyframes,
  intro = DEFAULT_INTRO,
  shift = false,
  children,
}: Omit<ScrollSceneProps, 'desktopOnly'>) {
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
        keyframes,
        intro,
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
      const stage = stageRef.current;
      const progress = computeProgress(stage?.parentElement ?? document);
      handleRef.current?.setProgress(progress.from, progress.to, progress.t);
      setActive(!progress.past);
      if (stage) {
        stage.dataset.past = String(progress.past);
        stage.style.transform = progress.exit
          ? `translate3d(0, ${(-progress.exit).toFixed(1)}px, 0)`
          : '';
        stage.dataset.current = String(
          progress.t >= 0.5 ? progress.to : progress.from,
        );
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
    <div
      aria-hidden
      className={`${styles.stage} ${shift ? styles.shift : ''}`}
      data-current="0"
      ref={stageRef}
    >
      <div className={styles.blueprint} />
      <div className={styles.glow} />
      <canvas
        className={`${styles.canvas} ${ready ? styles.ready : ''}`}
        ref={canvasRef}
      />
      {children}
      <div className={styles.hud}>
        <span className={styles.spec}>20′ GP · 6.06 × 2.44 × 2.59 m</span>
        <span className={styles.spec}>Drag ⟷ rotate</span>
        <span className={styles.track}>
          <span className={styles.bar} ref={barRef} />
        </span>
        <span ref={counterRef}>
          01 / {String(keyframes.length).padStart(2, '0')}
        </span>
      </div>
    </div>
  );
}
