'use client';

import { useEffect, useRef } from 'react';
import type { Keyframe } from '@/components/ParticleScene/engine';
import { useParticleScene } from '@/components/ParticleScene/useParticleScene';
import styles from './index.module.scss';

const SECONDARY_COLOR = '#4f5bff';
const IDLE_SHAPE = 2;
const ACTIVE_SHAPE = 1;

const idle: Keyframe = {
  camera: [0, 4.5, 7],
  target: [0, 0, -8],
  core: [5.5, 0, -8],
  coreScale: 0.7,
};
const active: Keyframe = {
  camera: [0, 1.5, 6],
  target: [0, 1, -6],
  core: [4.6, 1, -6],
  coreScale: 1.1,
};

/** 登录页背景：空闲时为旋转星系，表单获得焦点时聚合成球体 */
export function SignInScene({
  primaryColor,
  active: isActive,
}: {
  primaryColor: string;
  active: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { handleRef, ready } = useParticleScene(canvasRef, () => ({
    primaryColor,
    secondaryColor: SECONDARY_COLOR,
    initialShape: IDLE_SHAPE,
    centers: [
      [4.6, 1, -6],
      [5.5, 0, -8],
      [0, 0, -10],
      [4.6, 1, -7],
    ],
    keyframes: [idle, active, idle, idle, idle],
  }));

  useEffect(() => {
    if (!ready) return;
    const weights = [0, 0, 0, 0, 0];
    weights[isActive ? ACTIVE_SHAPE : IDLE_SHAPE] = 1;
    handleRef.current?.setWeights(weights);
  }, [ready, isActive, handleRef]);

  return (
    <canvas
      aria-hidden
      className={`${styles.canvas} ${ready ? styles.ready : ''}`}
      ref={canvasRef}
    />
  );
}
