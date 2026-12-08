import type { SceneKey } from '@/components/ContainerScene/engine';
import { POSES } from '@/components/ContainerScene/poses';

/** 页头：俯视的线框箱 */
const LEAD: SceneKey = {
  camera: [0, 22, 4.6],
  target: [0, 1.2, 0],
  rotation: 0,
  door: 0,
  stack: 0,
  wire: 1,
};

/** 步骤依次：图纸（沟通）、开箱（寻源）、堆叠（运输）、整箱侧面（交付） */
const STEPS: SceneKey[] = [
  POSES.blueprint,
  POSES.open,
  POSES.stack,
  POSES.side,
];

/** 页头一幕加每个步骤一幕；步骤多于四个时循环使用 */
export function processKeyframes(stepCount: number): SceneKey[] {
  const steps = Array.from(
    { length: stepCount },
    (_, i) => STEPS[i % STEPS.length] ?? LEAD,
  );
  return [LEAD, ...steps];
}
