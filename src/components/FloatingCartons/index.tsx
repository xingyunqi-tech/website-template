'use client';

import { useEffect, useRef } from 'react';
import styles from './index.module.scss';

interface Carton {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** 漂移的基准速度，被推开后慢慢回到这里 */
  bx: number;
  by: number;
  size: number;
  tone: number;
}

/** 窄屏只画一半数量，并降低画布分辨率 */
const NARROW_QUERY = '(max-width: 760px)';

/** 指针多近开始推开纸箱（像素） */
const REACH = 150;

/** 画一只等轴测的小纸箱：顶面、左面、右面和一道封箱带 */
function drawCarton(
  g: CanvasRenderingContext2D,
  { x, y, size: s, tone }: Carton,
) {
  const h = s * 0.5;
  const top = `hsl(30 ${38 + tone * 8}% ${62 + tone * 6}%)`;
  const left = `hsl(28 ${36 + tone * 8}% ${48 + tone * 6}%)`;
  const right = `hsl(26 ${34 + tone * 8}% ${38 + tone * 6}%)`;
  const face = (points: [number, number][], fill: string) => {
    g.beginPath();
    points.forEach(([px, py], i) => {
      if (i === 0) g.moveTo(x + px, y + py);
      else g.lineTo(x + px, y + py);
    });
    g.closePath();
    g.fillStyle = fill;
    g.fill();
  };
  face(
    [
      [0, -h],
      [s, -h / 2],
      [0, 0],
      [-s, -h / 2],
    ],
    top,
  );
  face(
    [
      [-s, -h / 2],
      [0, 0],
      [0, s],
      [-s, s - h / 2],
    ],
    left,
  );
  face(
    [
      [0, 0],
      [s, -h / 2],
      [s, s - h / 2],
      [0, s],
    ],
    right,
  );
  // 封箱带：顶面中线
  g.strokeStyle = 'rgba(245, 236, 220, 0.75)';
  g.lineWidth = Math.max(1, s * 0.09);
  g.beginPath();
  g.moveTo(x - s / 2, y - h * 0.75);
  g.lineTo(x + s / 2, y - h * 0.25);
  g.stroke();
}

/**
 * 铺满父容器的一层漂浮小纸箱：缓慢漂移，指针靠近时被推开。
 * 纯装饰，不接收指针事件；滚出视口或开启「减少动态效果」时不做动画。
 */
export function FloatingCartons({
  count = 14,
  minSize = 9,
  maxSize = 20,
}: {
  count?: number;
  minSize?: number;
  maxSize?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const g = canvas?.getContext('2d');
    if (!canvas || !g) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const narrow = window.matchMedia(NARROW_QUERY).matches;
    const ratio = Math.min(window.devicePixelRatio, narrow ? 1.5 : 2);
    const total = narrow ? Math.ceil(count / 2) : count;
    const pointer = { x: -9999, y: -9999 };
    let width = 0;
    let height = 0;
    let cartons: Carton[] = [];
    let frame = 0;
    let visible = false;

    const seed = () => {
      cartons = Array.from({ length: total }, () => {
        const bx = (Math.random() - 0.5) * 0.24;
        const by = (Math.random() - 0.5) * 0.16;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          vx: bx,
          vy: by,
          bx,
          by,
          size: minSize + Math.random() * (maxSize - minSize),
          tone: Math.random(),
        };
      });
    };

    const paint = () => {
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      g.clearRect(0, 0, width, height);
      // 小的先画，近大远小
      for (const carton of [...cartons].sort((a, b) => a.size - b.size)) {
        drawCarton(g, carton);
      }
    };

    const tick = () => {
      for (const c of cartons) {
        const dx = c.x - pointer.x;
        const dy = c.y - pointer.y;
        const distance = Math.hypot(dx, dy);
        if (distance < REACH && distance > 0.01) {
          const push = ((REACH - distance) / REACH) * 0.5;
          c.vx += (dx / distance) * push;
          c.vy += (dy / distance) * push;
        }
        // 被推开后逐渐回到自己的漂移速度
        c.vx += (c.bx - c.vx) * 0.03;
        c.vy += (c.by - c.vy) * 0.03;
        c.x += c.vx;
        c.y += c.vy;
        const margin = c.size * 2;
        if (c.x < -margin) c.x = width + margin;
        if (c.x > width + margin) c.x = -margin;
        if (c.y < -margin) c.y = height + margin;
        if (c.y > height + margin) c.y = -margin;
      }
      paint();
      frame = requestAnimationFrame(tick);
    };

    const sync = () => {
      cancelAnimationFrame(frame);
      if (visible && !still && document.visibilityState === 'visible') {
        frame = requestAnimationFrame(tick);
      }
    };

    const resize = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const first = width === 0;
      width = entry.contentRect.width;
      height = entry.contentRect.height;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      if (first) seed();
      paint();
    });
    resize.observe(canvas);

    const watch = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting;
      sync();
    });
    watch.observe(canvas);

    const onPointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
    };
    window.addEventListener('pointermove', onPointer, { passive: true });
    document.addEventListener('visibilitychange', sync);

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      watch.disconnect();
      window.removeEventListener('pointermove', onPointer);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [count, minSize, maxSize]);

  return <canvas aria-hidden className={styles.cartons} ref={canvasRef} />;
}
