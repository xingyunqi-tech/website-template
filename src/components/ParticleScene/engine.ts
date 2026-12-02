import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  EdgesGeometry,
  Group,
  IcosahedronGeometry,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  Sprite,
  SpriteMaterial,
  Timer,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import {
  coreFragment,
  coreVertex,
  particleFragment,
  particleVertex,
} from './shaders';
import {
  galaxy,
  portalRing,
  randoms,
  sphere,
  starfield,
  terrain,
} from './shapes';

export type Point3 = [number, number, number];

/** 形态顺序：0 地形 · 1 球体 · 2 星系 · 3 星空 · 4 光环 */
export const SHAPE_COUNT = 5;

export interface Keyframe {
  camera: Point3;
  target: Point3;
  core: Point3;
  coreScale: number;
}

export interface ParticleSceneOptions {
  canvas: HTMLCanvasElement;
  primaryColor: string;
  secondaryColor: string;
  animate: boolean;
  /** 球体、星系、星空、光环的中心点 */
  centers: [Point3, Point3, Point3, Point3];
  /** 每种形态对应的镜头与核心体位置，长度为 SHAPE_COUNT */
  keyframes: Keyframe[];
  initialShape?: number;
}

export interface ParticleSceneHandle {
  /** 各形态权重，长度为 SHAPE_COUNT，内部归一化并缓动过渡 */
  setWeights: (weights: number[]) => void;
  setPointer: (x: number, y: number) => void;
  resize: (width: number, height: number) => void;
  setRunning: (running: boolean) => void;
  dispose: () => void;
}

function createGlowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2,
    );
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  return new CanvasTexture(canvas);
}

function oneHot(index: number): number[] {
  return Array.from({ length: SHAPE_COUNT }, (_, i) => (i === index ? 1 : 0));
}

export function createParticleScene({
  canvas,
  primaryColor,
  secondaryColor,
  animate,
  centers,
  keyframes,
  initialShape = 0,
}: ParticleSceneOptions): ParticleSceneHandle {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  const pixelRatio = Math.min(window.devicePixelRatio, 2);
  renderer.setPixelRatio(pixelRatio);

  const scene = new Scene();
  const camera = new PerspectiveCamera(55, 1, 0.1, 120);
  const primary = new Color(primaryColor);

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(terrain(), 3));
  geometry.setAttribute('aSphere', new BufferAttribute(sphere(), 3));
  geometry.setAttribute('aGalaxy', new BufferAttribute(galaxy(), 3));
  geometry.setAttribute('aStars', new BufferAttribute(starfield(), 3));
  geometry.setAttribute('aRing', new BufferAttribute(portalRing(), 3));
  geometry.setAttribute('aRand', new BufferAttribute(randoms(), 1));

  const uniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: pixelRatio },
    uMouse: { value: new Vector2(999, 999) },
    uW0: { value: 1 },
    uW: { value: [0, 0, 0, 0] },
    uCenters: { value: centers.map((c) => new Vector3(...c)) },
    uColorA: { value: primary },
    uColorB: { value: new Color(secondaryColor) },
  };
  const particleMaterial = new ShaderMaterial({
    vertexShader: particleVertex,
    fragmentShader: particleFragment,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const points = new Points(geometry, particleMaterial);
  points.frustumCulled = false;
  scene.add(points);

  const core = new Group();
  const coreGeometry = new IcosahedronGeometry(1, 0);
  const coreMaterial = new ShaderMaterial({
    vertexShader: coreVertex,
    fragmentShader: coreFragment,
    uniforms: { uColor: { value: primary }, uOpacity: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const coreMesh = new Mesh(coreGeometry, coreMaterial);
  const edgesGeometry = new EdgesGeometry(coreGeometry);
  const edgesMaterial = new LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.55,
    blending: AdditiveBlending,
  });
  const edges = new LineSegments(edgesGeometry, edgesMaterial);
  edges.scale.setScalar(1.01);
  const glowTexture = createGlowTexture();
  const glowMaterial = new SpriteMaterial({
    map: glowTexture,
    color: primary,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const glow = new Sprite(glowMaterial);
  glow.scale.setScalar(7);
  core.add(coreMesh, edges, glow);
  scene.add(core);

  const current = oneHot(initialShape);
  let target = [...current];
  const pointer = { x: 0, y: 0, ex: 0, ey: 0 };
  const mouse = { x: 999, z: 999, tx: 999, tz: 999, active: false };
  const timer = new Timer();
  let elapsed = 0;
  let running = false;
  let frame = 0;
  const cam = new Vector3();
  const look = new Vector3();
  const corePos = new Vector3();

  const blend = () => {
    const sum = current.reduce((a, b) => a + b, 0) || 1;
    cam.set(0, 0, 0);
    look.set(0, 0, 0);
    corePos.set(0, 0, 0);
    let coreScale = 0;
    keyframes.forEach((kf, i) => {
      const w = (current[i] ?? 0) / sum;
      cam.x += kf.camera[0] * w;
      cam.y += kf.camera[1] * w;
      cam.z += kf.camera[2] * w;
      look.x += kf.target[0] * w;
      look.y += kf.target[1] * w;
      look.z += kf.target[2] * w;
      corePos.x += kf.core[0] * w;
      corePos.y += kf.core[1] * w;
      corePos.z += kf.core[2] * w;
      coreScale += kf.coreScale * w;
    });
    uniforms.uW0.value = (current[0] ?? 0) / sum;
    uniforms.uW.value = [1, 2, 3, 4].map((i) => (current[i] ?? 0) / sum);
    return coreScale;
  };

  const render = (dt: number) => {
    const k = animate ? 1 - Math.exp(-dt * 3.2) : 1;
    for (let i = 0; i < SHAPE_COUNT; i++) {
      const c = current[i] ?? 0;
      current[i] = c + ((target[i] ?? 0) - c) * k;
    }
    const pk = animate ? 1 - Math.exp(-dt * 3) : 1;
    pointer.ex += (pointer.x - pointer.ex) * pk;
    pointer.ey += (pointer.y - pointer.ey) * pk;
    mouse.x += (mouse.tx - mouse.x) * (animate ? 1 - Math.exp(-dt * 5) : 1);
    mouse.z += (mouse.tz - mouse.z) * (animate ? 1 - Math.exp(-dt * 5) : 1);

    const coreScale = blend();
    camera.position.set(
      cam.x + pointer.ex * 1.6,
      cam.y - pointer.ey * 0.8,
      cam.z,
    );
    camera.lookAt(look);

    core.position.copy(corePos);
    core.position.y += Math.sin(elapsed * 0.8) * 0.15;
    core.scale.setScalar(Math.max(coreScale, 0.0001));
    core.visible = coreScale > 0.02;
    coreMesh.rotation.set(elapsed * 0.3, elapsed * 0.45, 0);
    edges.rotation.copy(coreMesh.rotation);

    uniforms.uTime.value = elapsed;
    uniforms.uMouse.value.set(mouse.x, mouse.z);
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
    setWeights(weights) {
      target = weights;
      renderStatic();
    },
    setPointer(x, y) {
      pointer.x = x;
      pointer.y = y;
      mouse.tx = x * 14;
      mouse.tz = -6 + y * 6;
      if (!mouse.active) {
        mouse.active = true;
        mouse.x = mouse.tx;
        mouse.z = mouse.tz;
      }
      renderStatic();
    },
    resize(width, height) {
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderStatic();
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
      geometry.dispose();
      particleMaterial.dispose();
      coreGeometry.dispose();
      coreMaterial.dispose();
      edgesGeometry.dispose();
      edgesMaterial.dispose();
      glowTexture.dispose();
      glowMaterial.dispose();
      renderer.dispose();
    },
  };
}
