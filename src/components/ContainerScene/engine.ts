import {
  ACESFilmicToneMapping,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  DirectionalLight,
  DoubleSide,
  EdgesGeometry,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Points,
  PointsMaterial,
  Scene,
  ShadowMaterial,
  Timer,
  Vector3,
  WebGLRenderer,
} from 'three';
import { BOX_H, BOX_L, BOX_W, createContainerKit } from './model';

export type Point3 = [number, number, number];

/** 一幕的镜头与箱体状态 */
export interface SceneKey {
  camera: Point3;
  target: Point3;
  /** 整组箱体绕 y 轴的转角 */
  rotation: number;
  /** 箱门开合 0–1 */
  door: number;
  /** 堆叠箱落位 0–1 */
  stack: number;
  /** 线框化 0–1，同时驱动图纸背景 */
  wire: number;
  /** 竖屏时视线上抬的高度：越大箱体在画面里越靠下，默认 1.2 */
  portraitDrop?: number;
}

export interface ContainerSceneOptions {
  canvas: HTMLCanvasElement;
  primaryColor: string;
  /** 印在箱体侧面的品牌字样 */
  brand: string;
  fontFamily: string;
  animate: boolean;
  keyframes: SceneKey[];
  /** 开场状态：加载后从这里过渡到当前幕 */
  intro: SceneKey;
  /** 每帧回报线框化程度，供外层切换图纸背景 */
  onWire?: (wire: number) => void;
}

export interface ContainerSceneHandle {
  /** 当前处于第 from 幕到第 to 幕之间，t 为已缓动的过渡进度 */
  setProgress: (from: number, to: number, t: number) => void;
  setPointer: (x: number, y: number) => void;
  /** 访客拖动产生的附加转角（弧度）；held 为拖动中，松手后传 0 让箱体转回原位 */
  setSpin: (angle: number, held: boolean) => void;
  resize: (width: number, height: number) => void;
  setRunning: (running: boolean) => void;
  dispose: () => void;
}

const STACK_COLORS = [
  '#1F6F78',
  '#D9CDB8',
  '#2B3A55',
  '#B8321E',
  '#E0641A',
  '#D9CDB8',
];
const INTRO_DELAY = 0.4;
const INTRO_DURATION = 2.6;

type State = [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

const PORTRAIT_DROP = 1.2;
/** 窄屏降低渲染分辨率 */
const NARROW_QUERY = '(max-width: 760px)';

const toState = (key: SceneKey): State => [
  ...key.camera,
  ...key.target,
  key.rotation,
  key.door,
  key.stack,
  key.wire,
  key.portraitDrop ?? PORTRAIT_DROP,
];

const mix = (a: State, b: State, t: number) =>
  a.map((v, i) => v + ((b[i] ?? v) - v) * t) as State;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smoothstep = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const easeOut = (x: number) => 1 - (1 - clamp01(x)) ** 3;

/** 接触阴影贴图：一块边缘虚化的黑色圆角矩形 */
function createContactTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  if (g) {
    // 把实心矩形画在画布外，只让它的模糊投影落进画布
    g.shadowColor = 'rgba(0,0,0,1)';
    g.shadowBlur = 38;
    g.shadowOffsetX = canvas.width;
    g.fillRect(-canvas.width + 96, 70, canvas.width - 192, canvas.height - 140);
  }
  return new CanvasTexture(canvas);
}

/** 用几块发光面板搭一个摄影棚，烘成反射贴图 */
function createStudio(renderer: WebGLRenderer) {
  const studio = new Scene();
  const panels: Mesh[] = [];
  const panel = (size: [number, number], rgb: Point3, position: Point3) => {
    const material = new MeshBasicMaterial({ side: DoubleSide });
    material.color.setRGB(...rgb);
    const mesh = new Mesh(new PlaneGeometry(...size), material);
    mesh.position.set(...position);
    mesh.lookAt(0, 0, 0);
    studio.add(mesh);
    panels.push(mesh);
  };
  panel([14, 8], [7, 5, 3.2], [8, 10, 6]);
  panel([10, 10], [1.2, 1.7, 2.4], [-12, 4, -4]);
  panel([16, 2], [9, 6, 3], [0, 3, -12]);
  panel([6, 6], [2.5, 1.2, 0.5], [0, -8, 4]);
  panel([3, 12], [5, 4.4, 4], [-6, 5, 10]);

  const generator = new PMREMGenerator(renderer);
  const target = generator.fromScene(studio, 0.03);
  generator.dispose();
  for (const mesh of panels) {
    mesh.geometry.dispose();
    (mesh.material as MeshBasicMaterial).dispose();
  }
  return target;
}

export function createContainerScene({
  canvas,
  primaryColor,
  brand,
  fontFamily,
  animate,
  keyframes,
  intro,
  onWire,
}: ContainerSceneOptions): ContainerSceneHandle {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(
    Math.min(
      window.devicePixelRatio,
      window.matchMedia(NARROW_QUERY).matches ? 1.5 : 2,
    ),
  );
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;

  const scene = new Scene();
  // 近裁剪面不能太近：深度精度不够时，贴得很近的面会在边缘闪烁
  const camera = new PerspectiveCamera(32, 1, 1, 160);
  const studio = createStudio(renderer);
  scene.environment = studio.texture;

  const key = new DirectionalLight(0xffe2c4, 3.2);
  key.position.set(7, 12, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -14;
  key.shadow.camera.right = 14;
  key.shadow.camera.top = 14;
  key.shadow.camera.bottom = -14;
  key.shadow.camera.far = 50;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.04;
  key.shadow.radius = 4;
  const rim = new DirectionalLight(primaryColor, 1.6);
  rim.position.set(-9, 4, -7);
  scene.add(key, rim, new HemisphereLight(0x443322, 0x050403, 0.6));

  const kit = createContainerKit(brand, fontFamily);
  const world = new Group();
  scene.add(world);
  const hero = kit.build('#E0641A', true);
  world.add(hero.group);

  const gap = BOX_W + 0.18;
  const slots: Point3[] = [
    [0, 0, gap],
    [0, 0, -gap],
    [0, BOX_H, 0],
    [0, BOX_H, gap],
    [0, BOX_H, -gap],
    [0, 2 * BOX_H, 0],
  ];
  const stack = slots.map((slot, i) => {
    const unit = kit.build(
      STACK_COLORS[i] ?? '#E0641A',
      false,
      new Vector3(...slot),
    );
    unit.group.visible = false;
    world.add(unit.group);
    return unit;
  });

  // 线框孪生体：棱线、立筋与角点
  const wire = new Group();
  world.add(wire);
  const edgeSource = new BoxGeometry(BOX_L, BOX_H, BOX_W);
  const edgeGeometry = new EdgesGeometry(edgeSource);
  edgeSource.dispose();
  const edgeMaterial = new LineBasicMaterial({
    color: primaryColor,
    transparent: true,
    opacity: 0,
  });
  const edges = new LineSegments(edgeGeometry, edgeMaterial);
  edges.position.y = BOX_H / 2;

  const ribs: number[] = [];
  for (let x = -BOX_L / 2 + 0.6; x < BOX_L / 2 - 0.1; x += 0.6) {
    for (const s of [1, -1]) {
      ribs.push(x, 0, (s * BOX_W) / 2, x, BOX_H, (s * BOX_W) / 2);
    }
  }
  ribs.push(BOX_L / 2, 0, 0, BOX_L / 2, BOX_H, 0);
  const ribGeometry = new BufferGeometry();
  ribGeometry.setAttribute('position', new Float32BufferAttribute(ribs, 3));
  const ribMaterial = new LineBasicMaterial({
    color: 0xf2e9da,
    transparent: true,
    opacity: 0,
  });

  const corners: number[] = [];
  for (const x of [1, -1]) {
    for (const y of [0, BOX_H]) {
      for (const z of [1, -1]) {
        corners.push((x * BOX_L) / 2, y, (z * BOX_W) / 2);
      }
    }
  }
  const cornerGeometry = new BufferGeometry();
  cornerGeometry.setAttribute(
    'position',
    new Float32BufferAttribute(corners, 3),
  );
  const cornerMaterial = new PointsMaterial({
    color: primaryColor,
    size: 9,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0,
  });
  wire.add(
    edges,
    new LineSegments(ribGeometry, ribMaterial),
    new Points(cornerGeometry, cornerMaterial),
  );

  const floorGeometry = new PlaneGeometry(120, 120);
  const floorMaterial = new ShadowMaterial({ opacity: 0.55 });
  const floor = new Mesh(floorGeometry, floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // 贴地的接触阴影：箱底一圈柔和的暗影，让箱体落在地上而不是浮着
  const contactTexture = createContactTexture();
  const contactGeometry = new PlaneGeometry(BOX_L + 3.4, BOX_W + 3.4);
  const contactMaterial = new MeshBasicMaterial({
    map: contactTexture,
    transparent: true,
    depthWrite: false,
  });
  const contact = new Mesh(contactGeometry, contactMaterial);
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.006;
  world.add(contact);

  const states = keyframes.map(toState);
  const introState = toState(intro);
  const fallback = states[0] ?? introState;
  let goal: State = fallback;
  let current: State = animate ? [...introState] : [...fallback];
  const pointer = { x: 0, y: 0, ex: 0, ey: 0 };
  const spin = { goal: 0, value: 0, held: false };
  const timer = new Timer();
  const look = new Vector3();
  let elapsed = 0;
  let running = false;
  let frame = 0;
  let transparent = false;

  const render = (dt: number) => {
    // 开场：从俯视线框过渡到当前幕
    const introT = animate
      ? smoothstep((elapsed - INTRO_DELAY) / INTRO_DURATION)
      : 1;
    const want = mix(introState, goal, introT);
    const portrait = camera.aspect < 1;
    if (portrait) {
      want[3] = 0;
      want[4] = Math.max(want[4], 1.6) + want[10];
    }
    const k = animate ? 1 - Math.exp(-dt * 4.5) : 1;
    current = mix(current, want, k);
    const pk = animate ? 1 - Math.exp(-dt * 3) : 1;
    pointer.ex += (pointer.x - pointer.ex) * pk;
    pointer.ey += (pointer.y - pointer.ey) * pk;

    const [cx, cy, cz, tx, ty, tz, rotation, door, stacked, wireRaw] = current;
    const wireAmount = clamp01(wireRaw);
    // 竖屏时把镜头沿视线拉远，保证箱体完整入画
    const zoom = portrait ? Math.min(2.6, 1.15 / camera.aspect) : 1;
    look.set(tx, ty, tz);
    camera.position.set(
      tx + (cx - tx) * zoom + pointer.ex * 0.6,
      ty + (cy - ty) * zoom - pointer.ey * 0.4,
      tz + (cz - tz) * zoom,
    );
    camera.lookAt(look);

    // 拖动时紧跟手，松手后慢慢转回
    const sk = animate ? 1 - Math.exp(-dt * (spin.held ? 14 : 2.6)) : 1;
    spin.value += (spin.goal - spin.value) * sk;
    world.rotation.y =
      rotation + spin.value + (animate ? Math.sin(elapsed * 0.35) * 0.07 : 0);
    hero.setDoor(door);
    if (hero.lamp) hero.lamp.intensity = door * 60 * (1 - wireAmount);

    stack.forEach((unit, i) => {
      const landed = easeOut(stacked * 1.7 - i * 0.11);
      unit.group.visible = stacked > 0.01 && wireAmount < 0.6;
      unit.group.position.copy(unit.home);
      unit.group.position.y += (1 - landed) * 16;
    });

    // 线框化时实体保留一层半透明，呈现透视图效果
    const solid = 1 - wireAmount * 0.82;
    const nextTransparent = wireAmount > 0.02;
    for (const material of kit.materials) {
      if (transparent !== nextTransparent) {
        material.transparent = nextTransparent;
        material.needsUpdate = true;
      }
      material.opacity = solid;
      material.depthWrite = solid > 0.5;
    }
    transparent = nextTransparent;
    edgeMaterial.opacity = wireAmount;
    ribMaterial.opacity = wireAmount * 0.3;
    cornerMaterial.opacity = wireAmount;
    wire.visible = wireAmount > 0.01;
    floorMaterial.opacity = 0.55 * solid;
    contactMaterial.opacity = 0.85 * solid;

    onWire?.(wireAmount);
    renderer.render(scene, camera);
  };

  const loop = (now: number) => {
    timer.update(now);
    const dt = Math.min(timer.getDelta(), 0.1);
    elapsed += dt;
    render(dt);
    frame = requestAnimationFrame(loop);
  };

  const renderStatic = () => {
    if (!running) render(0);
  };

  return {
    setProgress(from, to, t) {
      const a = states[from] ?? fallback;
      const b = states[to] ?? a;
      goal = mix(a, b, t);
      renderStatic();
    },
    setPointer(x, y) {
      pointer.x = x;
      pointer.y = y;
      renderStatic();
    },
    setSpin(angle, held) {
      spin.goal = angle;
      spin.held = held;
      renderStatic();
    },
    resize(width, height) {
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      // 改尺寸会清空画布，当帧补画
      render(0);
    },
    setRunning(next) {
      if (!animate || next === running) return;
      running = next;
      if (running) {
        timer.reset();
        frame = requestAnimationFrame(loop);
      } else {
        cancelAnimationFrame(frame);
      }
    },
    dispose() {
      cancelAnimationFrame(frame);
      timer.dispose();
      kit.dispose();
      edgeGeometry.dispose();
      edgeMaterial.dispose();
      ribGeometry.dispose();
      ribMaterial.dispose();
      cornerGeometry.dispose();
      cornerMaterial.dispose();
      floorGeometry.dispose();
      floorMaterial.dispose();
      contactTexture.dispose();
      contactGeometry.dispose();
      contactMaterial.dispose();
      studio.dispose();
      renderer.dispose();
    },
  };
}
