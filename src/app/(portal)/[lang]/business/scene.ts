import type { SceneKey } from '@/components/ContainerScene/engine';

/** 页头：整箱的四分之三视角 */
const LEAD: SceneKey = {
  camera: [10.5, 4.4, 12],
  target: [0, 1.4, 0],
  rotation: -0.38,
  door: 0,
  stack: 0,
  wire: 0,
};

/** 各项业务依次使用：整箱侧面、堆叠、图纸、开箱 */
const ITEMS: SceneKey[] = [
  {
    camera: [0.6, 2.8, 19.5],
    target: [0, 1.5, 0],
    rotation: 0.9,
    door: 0,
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
];

/** 镜头与注视点一起抬高，箱体在画面里下移，给上方的大标题让位 */
const LIFT = 1.3;
const lower = (key: SceneKey): SceneKey => ({
  ...key,
  camera: [key.camera[0], key.camera[1] + LIFT, key.camera[2]],
  target: [key.target[0], key.target[1] + LIFT, key.target[2]],
});

/** 页头一幕加每项业务一幕；业务多于四项时循环使用 */
export function businessKeyframes(itemCount: number): SceneKey[] {
  const items = Array.from(
    { length: itemCount },
    (_, i) => ITEMS[i % ITEMS.length] ?? LEAD,
  );
  return [LEAD, ...items].map(lower);
}
