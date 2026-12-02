'use client';

import { useEffect, useRef } from 'react';
import { SHAPE_COUNT } from '@/components/ParticleScene/engine';
import { useParticleScene } from '@/components/ParticleScene/useParticleScene';
import styles from './index.module.scss';

const SECONDARY_COLOR = '#4f5bff';

const smoothstep = (t: number) => {
  const x = Math.min(Math.max(t, 0), 1);
  return x * x * (3 - 2 * x);
};

/**
 * 根据视口中线在各 [data-chapter] 区块之间的位置，算出每种形态的权重；
 * 区块居中时保持该形态，两区块之间平滑过渡。
 */
function computeWeights() {
  const weights = new Array<number>(SHAPE_COUNT).fill(0);
  const sections = Array.from(
    document.querySelectorAll<HTMLElement>('[data-chapter]'),
  );
  const first = sections[0];
  if (!first) {
    weights[0] = 1;
    return weights;
  }

  const mid = window.innerHeight / 2;
  const stops = sections.map((el) => {
    const rect = el.getBoundingClientRect();
    return {
      shape: Number(el.dataset.chapter) || 0,
      center: rect.top + Math.min(rect.height, window.innerHeight) / 2,
    };
  });

  let from = stops[0];
  let to = stops[0];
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
  const last = stops.at(-1);
  if (last && mid >= last.center) {
    from = last;
    to = last;
    t = 0;
  }
  if (!from || !to) return weights;

  const eased = smoothstep((t - 0.3) / 0.4);
  weights[from.shape] = (weights[from.shape] ?? 0) + (1 - eased);
  weights[to.shape] = (weights[to.shape] ?? 0) + eased;
  return weights;
}

export function HomeScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { handleRef, ready } = useParticleScene(canvasRef, (canvas) => ({
    primaryColor:
      getComputedStyle(canvas).getPropertyValue('--portal-primary').trim() ||
      '#ff6b3d',
    secondaryColor: SECONDARY_COLOR,
    centers: [
      [4.6, 2, -6],
      [0, -1, -8],
      [0, 2, -10],
      [0, 1.6, -7],
    ],
    keyframes: [
      {
        camera: [0, 5.5, 9],
        target: [0, 0.5, -14],
        core: [6, 3.6, -9],
        coreScale: 1.3,
      },
      {
        camera: [0, 2, 6],
        target: [0, 2, -6],
        core: [4.6, 2, -6],
        coreScale: 1.1,
      },
      {
        camera: [0, 5, 6],
        target: [0, -1, -8],
        core: [0, -1, -8],
        coreScale: 0.8,
      },
      {
        camera: [0, 2, 8],
        target: [0, 2, -10],
        core: [0, 2, -10],
        coreScale: 0,
      },
      {
        camera: [0, 1.6, 6],
        target: [0, 1.6, -7],
        core: [0, 1.6, -7],
        coreScale: 0,
      },
    ],
  }));

  useEffect(() => {
    if (!ready) return;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() =>
        handleRef.current?.setWeights(computeWeights()),
      );
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [ready, handleRef]);

  return (
    <canvas
      aria-hidden
      className={`${styles.canvas} ${ready ? styles.ready : ''}`}
      ref={canvasRef}
    />
  );
}
