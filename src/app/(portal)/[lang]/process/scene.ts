import type { SceneKey } from '@/components/ContainerScene/engine';

/** 页头：俯视的线框箱 */
const LEAD: SceneKey = {
  camera: [0, 22, 4.6],
  target: [0, 1.2, 0],
  rotation: 0,
  door: 0,
  stack: 0,
  wire: 1,
};

/** 步骤依次使用：图纸（沟通）、开箱（寻源）、堆叠（运输）、整箱侧面（交付） */
const STEPS: SceneKey[] = [
  {
    camera: [10.5, 5.6, 14.5],
    target: [0, 1.2, 0],
    rotation: -0.6,
    door: 0,
    stack: 0,
    wire: 1,
  },
  {
    camera: [15, 2.6, 5.2],
    target: [0.6, 1.5, 0],
    rotation: 0,
    door: 1,
    stack: 0,
    wire: 0,
  },
  {
    camera: [15, 10.5, 21],
    target: [0, 3.2, 0],
    rotation: -0.55,
    door: 0,
    stack: 1,
    wire: 0,
  },
  {
    camera: [0.6, 2.8, 19.5],
    target: [0, 1.5, 0],
    rotation: 0.9,
    door: 0,
    stack: 0,
    wire: 0,
  },
];

/** 页头一幕加每个步骤一幕；步骤多于四个时循环使用 */
export function processKeyframes(stepCount: number): SceneKey[] {
  const steps = Array.from(
    { length: stepCount },
    (_, i) => STEPS[i % STEPS.length] ?? LEAD,
  );
  return [LEAD, ...steps];
}
