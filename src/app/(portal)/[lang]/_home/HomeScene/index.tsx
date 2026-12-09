import type { SceneKey } from '@/components/ContainerScene/engine';
import { ScrollScene } from '@/components/ContainerScene/ScrollScene';

/** 与 [data-chapter] 0–4 一一对应：首屏、侧面、开箱、堆叠、图纸 */
const KEYFRAMES: SceneKey[] = [
  {
    camera: [8.2, 3.4, 9.2],
    target: [-2.6, 1.9, 0],
    rotation: -0.38,
    door: 0,
    stack: 0,
    wire: 0,
    portraitDrop: -1,
  },
  {
    camera: [0.4, 2.3, 13.5],
    target: [-0.4, 2, 0],
    rotation: 0.95,
    door: 0,
    stack: 0,
    wire: 0,
  },
  {
    camera: [13, 2.2, 4],
    target: [1.6, 2, 0],
    rotation: 0,
    door: 1,
    stack: 0,
    wire: 0,
  },
  {
    camera: [13, 9.5, 18],
    target: [-4.6, 3.4, 0],
    rotation: -0.55,
    door: 0,
    stack: 1,
    wire: 0,
  },
  {
    camera: [9.5, 5.2, 14],
    target: [-3.8, -0.1, 0],
    rotation: -0.7,
    door: 0,
    stack: 0,
    wire: 1,
    portraitDrop: -0.4,
  },
];

/** 首页的五幕 3D 场景 */
export function HomeScene({ brand }: { brand: string }) {
  return <ScrollScene brand={brand} keyframes={KEYFRAMES} />;
}
