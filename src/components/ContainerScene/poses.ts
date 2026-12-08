import type { SceneKey } from './engine';

/**
 * 箱体居中时的四种常用状态，供把画面右移的内页（方案、业务）共用。
 * 首页的箱体偏在画面一侧，镜头参数不同，不用这一组。
 */
export const POSES = {
  /** 线框图纸 */
  blueprint: {
    camera: [10.5, 5.6, 14.5],
    target: [0, 1.2, 0],
    rotation: -0.6,
    door: 0,
    stack: 0,
    wire: 1,
  },
  /** 开门见货 */
  open: {
    camera: [15, 2.6, 5.2],
    target: [0.6, 1.5, 0],
    rotation: 0,
    door: 1,
    stack: 0,
    wire: 0,
  },
  /** 堆叠成排 */
  stack: {
    camera: [15, 10.5, 21],
    target: [0, 3.2, 0],
    rotation: -0.55,
    door: 0,
    stack: 1,
    wire: 0,
  },
  /** 整箱侧面 */
  side: {
    camera: [0.6, 2.8, 19.5],
    target: [0, 1.5, 0],
    rotation: 0.9,
    door: 0,
    stack: 0,
    wire: 0,
  },
} satisfies Record<string, SceneKey>;
