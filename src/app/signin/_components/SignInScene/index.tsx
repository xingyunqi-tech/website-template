'use client';

import { useEffect, useRef } from 'react';
import type { SceneKey } from '@/components/ContainerScene/engine';
import { useContainerScene } from '@/components/ContainerScene/useContainerScene';
import styles from './index.module.scss';

/** 两幕：关着门的箱子；表单获得焦点时开门 */
const KEYFRAMES: SceneKey[] = [
  {
    camera: [13.5, 7.9, 14],
    target: [0.4, 4.3, 0],
    rotation: -0.25,
    door: 0,
    stack: 0,
    wire: 0,
  },
  {
    camera: [14.5, 7.1, 12],
    target: [0.6, 4.3, 0],
    rotation: -0.12,
    door: 1,
    stack: 0,
    wire: 0,
  },
];

/** 登录页背景：与门户同一只集装箱。空闲时关着门，表单获得焦点时把门打开 */
export function SignInScene({
  primaryColor,
  brand,
  active,
}: {
  primaryColor: string;
  /** 印在箱体侧面的字样 */
  brand: string;
  active: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { handleRef, ready } = useContainerScene(canvasRef, (canvas) => ({
    primaryColor,
    brand,
    fontFamily: `${getComputedStyle(canvas).getPropertyValue('--font-display').trim() || 'Arial'}, Arial, sans-serif`,
    keyframes: KEYFRAMES,
    intro: KEYFRAMES[0] as SceneKey,
  }));

  useEffect(() => {
    if (!ready) return;
    handleRef.current?.setProgress(0, 1, active ? 1 : 0);
  }, [ready, active, handleRef]);

  return (
    <canvas
      aria-hidden
      className={`${styles.canvas} ${ready ? styles.ready : ''}`}
      ref={canvasRef}
    />
  );
}
