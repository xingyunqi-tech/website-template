'use client';

import { type RefObject, useEffect, useRef, useState } from 'react';
import type { ParticleSceneHandle, ParticleSceneOptions } from './engine';

type SceneConfig = Omit<ParticleSceneOptions, 'canvas' | 'animate'>;

/**
 * 在 canvas 上挂载粒子场景：按需加载 three，跟随容器尺寸、指针位置，
 * 离开视口或标签页隐藏时暂停渲染。
 */
export function useParticleScene(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  getConfig: (canvas: HTMLCanvasElement) => SceneConfig,
) {
  const handleRef = useRef<ParticleSceneHandle | null>(null);
  const configRef = useRef(getConfig);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let cleanup = () => {};

    import('./engine').then(({ createParticleScene }) => {
      if (disposed) return;
      const reduceMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches;

      let scene: ParticleSceneHandle;
      try {
        scene = createParticleScene({
          ...configRef.current(canvas),
          canvas,
          animate: !reduceMotion,
        });
      } catch {
        return;
      }
      handleRef.current = scene;

      let inView = true;
      const syncRunning = () =>
        scene.setRunning(inView && document.visibilityState === 'visible');

      const resizeObserver = new ResizeObserver(([entry]) => {
        if (!entry) return;
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) scene.resize(width, height);
      });
      resizeObserver.observe(canvas);

      const intersectionObserver = new IntersectionObserver(([entry]) => {
        inView = entry?.isIntersecting ?? false;
        syncRunning();
      });
      intersectionObserver.observe(canvas);

      const onPointer = (e: PointerEvent) => {
        scene.setPointer(
          (e.clientX / window.innerWidth) * 2 - 1,
          (e.clientY / window.innerHeight) * 2 - 1,
        );
      };

      window.addEventListener('pointermove', onPointer, { passive: true });
      document.addEventListener('visibilitychange', syncRunning);
      syncRunning();
      setReady(true);

      cleanup = () => {
        resizeObserver.disconnect();
        intersectionObserver.disconnect();
        window.removeEventListener('pointermove', onPointer);
        document.removeEventListener('visibilitychange', syncRunning);
        handleRef.current = null;
        scene.dispose();
      };
    });

    return () => {
      disposed = true;
      cleanup();
    };
  }, [canvasRef]);

  return { handleRef, ready };
}
