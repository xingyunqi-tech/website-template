'use client';

import {
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import type { ContainerSceneHandle, ContainerSceneOptions } from './engine';

type SceneConfig = Omit<ContainerSceneOptions, 'canvas' | 'animate'>;

/**
 * 在 canvas 上挂载集装箱场景：按需加载 three，等字体就绪后再绘制箱体贴图，
 * 跟随容器尺寸与指针位置；标签页隐藏或外层声明不可见时暂停渲染。
 */
export function useContainerScene(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  getConfig: (canvas: HTMLCanvasElement) => SceneConfig,
) {
  const handleRef = useRef<ContainerSceneHandle | null>(null);
  const configRef = useRef(getConfig);
  const activeRef = useRef(true);
  const syncRef = useRef(() => {});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let cleanup = () => {};

    Promise.all([import('./engine'), document.fonts.ready]).then(
      ([{ createContainerScene }]) => {
        if (disposed) return;
        const reduceMotion = window.matchMedia(
          '(prefers-reduced-motion: reduce)',
        ).matches;

        let scene: ContainerSceneHandle;
        try {
          scene = createContainerScene({
            ...configRef.current(canvas),
            canvas,
            animate: !reduceMotion,
          });
        } catch {
          return;
        }
        handleRef.current = scene;

        const syncRunning = () =>
          scene.setRunning(
            activeRef.current && document.visibilityState === 'visible',
          );
        syncRef.current = syncRunning;

        const resizeObserver = new ResizeObserver(([entry]) => {
          if (!entry) return;
          const { width, height } = entry.contentRect;
          if (width > 0 && height > 0) scene.resize(width, height);
        });
        resizeObserver.observe(canvas);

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
          window.removeEventListener('pointermove', onPointer);
          document.removeEventListener('visibilitychange', syncRunning);
          syncRef.current = () => {};
          handleRef.current = null;
          scene.dispose();
        };
      },
    );

    return () => {
      disposed = true;
      cleanup();
    };
  }, [canvasRef]);

  /** 场景被后续区块遮住时由外层关掉渲染 */
  const setActive = useCallback((active: boolean) => {
    if (activeRef.current === active) return;
    activeRef.current = active;
    syncRef.current();
  }, []);

  return { handleRef, ready, setActive };
}
