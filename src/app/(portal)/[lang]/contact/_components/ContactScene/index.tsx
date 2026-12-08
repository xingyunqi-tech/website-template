'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import type { SceneKey } from '@/components/ContainerScene/engine';
import { useContainerScene } from '@/components/ContainerScene/useContainerScene';
import styles from './index.module.scss';

/** 表单提交成功 / 再次填写时，由表单在 window 上派发的事件 */
export const LEAD_SENT_EVENT = 'portal:lead-sent';
export const LEAD_RESET_EVENT = 'portal:lead-reset';

const WIDE_QUERY = '(min-width: 901px)';

/** 两幕：开着门等货，关门待发 */
const KEYFRAMES: SceneKey[] = [
  {
    camera: [12.5, 4.4, 11.5],
    target: [0.4, 1.3, 0],
    rotation: -0.2,
    door: 1,
    stack: 0,
    wire: 0,
  },
  {
    camera: [12.5, 4.4, 11.5],
    target: [0.4, 1.3, 0],
    rotation: -0.2,
    door: 0,
    stack: 0,
    wire: 0,
  },
];

/** 关门需要的时间，之后箱子才驶出画面 */
const CLOSE_MS = 900;

const subscribeWide = (onChange: () => void) => {
  const query = window.matchMedia(WIDE_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

/**
 * 联系页页头右侧的箱子：开着门等访客把需求「装进去」，
 * 表单提交成功后关门、驶出画面；再次填写时开回来。只在宽屏挂载。
 */
export function ContactScene({ brand }: { brand: string }) {
  const wide = useSyncExternalStore(
    subscribeWide,
    () => window.matchMedia(WIDE_QUERY).matches,
    () => false,
  );
  if (!wide) return null;
  return <Scene brand={brand} />;
}

function Scene({ brand }: { brand: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { handleRef, ready } = useContainerScene(canvasRef, (canvas) => {
    const style = getComputedStyle(canvas);
    return {
      primaryColor:
        style.getPropertyValue('--portal-primary').trim() || '#ff7a1a',
      brand,
      fontFamily: `${style.getPropertyValue('--font-display').trim() || 'Arial'}, Arial, sans-serif`,
      keyframes: KEYFRAMES,
      intro: KEYFRAMES[1] as SceneKey,
    };
  });

  useEffect(() => {
    if (!ready) return;
    const wrap = wrapRef.current;
    let timer = 0;
    const onSent = () => {
      handleRef.current?.setProgress(0, 1, 1);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (wrap) wrap.dataset.gone = 'true';
      }, CLOSE_MS);
    };
    const onReset = () => {
      window.clearTimeout(timer);
      if (wrap) wrap.dataset.gone = 'false';
      handleRef.current?.setProgress(0, 0, 0);
    };
    handleRef.current?.setProgress(0, 0, 0);
    window.addEventListener(LEAD_SENT_EVENT, onSent);
    window.addEventListener(LEAD_RESET_EVENT, onReset);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(LEAD_SENT_EVENT, onSent);
      window.removeEventListener(LEAD_RESET_EVENT, onReset);
    };
  }, [ready, handleRef]);

  return (
    <div aria-hidden className={styles.scene} data-gone="false" ref={wrapRef}>
      <canvas
        className={`${styles.canvas} ${ready ? styles.ready : ''}`}
        ref={canvasRef}
      />
    </div>
  );
}
