'use client';

import {
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import type { ContainerSceneHandle, ContainerSceneOptions } from './engine';

/** 这些元素上按下鼠标不算拖动箱体 */
const INTERACTIVE =
  'a, button, input, textarea, select, label, summary, [contenteditable]';
/** 横向移动超过这个距离才算拖动，避免把点击当成拖动 */
const DRAG_THRESHOLD = 6;
/** 每拖动一像素转过的弧度 */
const DRAG_SPEED = 0.006;
/** 拖动期间加在 <html> 上：禁止选中文字，光标变为抓取 */
const DRAGGING_CLASS = 'scene-dragging';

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

        // 在空白处按住鼠标左右拖动可以转动箱体；链接、按钮、输入框上不触发
        const drag = { active: false, moved: false, startX: 0 };
        const onDown = (e: PointerEvent) => {
          if (e.pointerType !== 'mouse' || e.button !== 0) return;
          if (!activeRef.current) return;
          const target = e.target instanceof Element ? e.target : null;
          if (target?.closest(INTERACTIVE)) return;
          drag.active = true;
          drag.moved = false;
          drag.startX = e.clientX;
        };
        const onDrag = (e: PointerEvent) => {
          if (!drag.active) return;
          const dx = e.clientX - drag.startX;
          if (!drag.moved && Math.abs(dx) < DRAG_THRESHOLD) return;
          if (!drag.moved) {
            drag.moved = true;
            document.documentElement.classList.add(DRAGGING_CLASS);
            window.getSelection()?.removeAllRanges();
          }
          scene.setSpin(dx * DRAG_SPEED, true);
        };
        const onUp = () => {
          if (!drag.active) return;
          drag.active = false;
          if (drag.moved) {
            document.documentElement.classList.remove(DRAGGING_CLASS);
            scene.setSpin(0, false);
          }
        };

        window.addEventListener('pointerdown', onDown);
        window.addEventListener('pointermove', onDrag, { passive: true });
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
        window.addEventListener('pointermove', onPointer, { passive: true });
        document.addEventListener('visibilitychange', syncRunning);
        syncRunning();
        setReady(true);

        cleanup = () => {
          resizeObserver.disconnect();
          window.removeEventListener('pointermove', onPointer);
          window.removeEventListener('pointerdown', onDown);
          window.removeEventListener('pointermove', onDrag);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onUp);
          document.documentElement.classList.remove(DRAGGING_CLASS);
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
