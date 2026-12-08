import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  type Material,
  Mesh,
  MeshStandardMaterial,
  PointLight,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
  Vector3,
} from 'three';

/** 20 尺标准箱外尺寸（米）：长 × 高 × 宽 */
export const BOX_L = 6.06;
export const BOX_H = 2.59;
export const BOX_W = 2.44;

const DOOR_SWING = 1.95;

export interface ContainerUnit {
  group: Group;
  /** 堆叠场景中的落位点；主箱为原点 */
  home: Vector3;
  setDoor: (open: number) => void;
  lamp: PointLight | null;
}

export interface ContainerKit {
  /** 所有需随透明度一起淡出的材质 */
  materials: MeshStandardMaterial[];
  build: (color: string, hero: boolean, home?: Vector3) => ContainerUnit;
  dispose: () => void;
}

/** 演示用的虚构箱号 */
const UNIT_NUMBER = 'XYQU 202612 6';

type Ctx = CanvasRenderingContext2D;
const rand = (min: number, max: number) => min + Math.random() * (max - min);

/** 锈迹从上沿往下淌，泥污在下沿堆积 */
function weather(g: Ctx, width: number, height: number) {
  for (let i = 0; i < 70; i++) {
    const x = rand(0, width);
    const length = rand(height * 0.15, height * 0.75);
    const streak = g.createLinearGradient(0, 0, 0, length);
    streak.addColorStop(0, `rgba(70,32,12,${rand(0.1, 0.32).toFixed(3)})`);
    streak.addColorStop(1, 'rgba(70,32,12,0)');
    g.fillStyle = streak;
    g.fillRect(x, 0, rand(2, 14), length);
  }
  const grime = g.createLinearGradient(0, height * 0.72, 0, height);
  grime.addColorStop(0, 'rgba(30,20,12,0)');
  grime.addColorStop(1, 'rgba(30,20,12,0.5)');
  g.fillStyle = grime;
  g.fillRect(0, height * 0.72, width, height * 0.28);
  // 掉漆的锈斑
  for (let i = 0; i < 46; i++) {
    const x = rand(0, width);
    const y = rand(0, height);
    const r = rand(4, 22);
    const spot = g.createRadialGradient(x, y, 0, x, y, r);
    spot.addColorStop(0, 'rgba(58,26,10,0.55)');
    spot.addColorStop(1, 'rgba(58,26,10,0)');
    g.fillStyle = spot;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  scuff(g, width, height, 60);
}

/** 装卸留下的横向刮痕 */
function scuff(g: Ctx, width: number, height: number, count: number) {
  for (let i = 0; i < count; i++) {
    const light = Math.random() < 0.6;
    g.strokeStyle = light
      ? `rgba(255,240,220,${rand(0.05, 0.2).toFixed(3)})`
      : `rgba(25,12,6,${rand(0.08, 0.25).toFixed(3)})`;
    g.lineWidth = rand(1, 3);
    const x = rand(0, width);
    const y = rand(0, height);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + rand(30, 260), y + rand(-8, 8));
    g.stroke();
  }
}

/** 门板贴图：底色与做旧；marked 的一扇印箱号与载重标记，另一扇贴铭牌 */
function createDoorTexture(color: string, fontFamily: string, marked: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const g = canvas.getContext('2d');
  if (g) {
    const { width, height } = canvas;
    g.fillStyle = color;
    g.fillRect(0, 0, width, height);
    const shade = g.createLinearGradient(0, 0, 0, height);
    shade.addColorStop(0, 'rgba(255,255,255,0.08)');
    shade.addColorStop(1, 'rgba(0,0,0,0.3)');
    g.fillStyle = shade;
    g.fillRect(0, 0, width, height);
    weather(g, width, height);
    g.fillStyle = '#F2E9DA';
    g.textBaseline = 'middle';
    if (marked) {
      g.font = `700 46px ${fontFamily}`;
      g.fillText(UNIT_NUMBER, 44, 150);
      g.fillText('22G1', 44, 206);
      // 20 尺标准箱的典型标记值
      const rows: [string, string][] = [
        ['MAX. GROSS', '30,480 KG'],
        ['', '67,200 LB'],
        ['TARE', '2,200 KG'],
        ['', '4,850 LB'],
        ['NET', '28,280 KG'],
        ['', '62,350 LB'],
        ['CU. CAP.', '33.2 CU.M'],
        ['', '1,172 CU.FT'],
      ];
      g.font = `700 25px ${fontFamily}`;
      rows.forEach(([label, value], i) => {
        const y = 330 + i * 38;
        g.textAlign = 'left';
        g.fillText(label, 44, y);
        g.textAlign = 'right';
        g.fillText(value, width - 44, y);
      });
    } else {
      // 铭牌
      g.fillStyle = 'rgba(206,200,188,0.92)';
      g.fillRect(70, 560, 190, 130);
      g.fillStyle = 'rgba(40,36,32,0.7)';
      for (let i = 0; i < 6; i++)
        g.fillRect(84, 578 + i * 18, 110 + (i % 3) * 22, 5);
    }
    scuff(g, width, height, 30);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** 灰度的磨损图：同时用作粗糙度与凹凸，让漆面不是一整块均匀的反光 */
function createWearTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = 'rgb(150,150,150)';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) {
      const x = rand(0, 512);
      const y = rand(0, 512);
      const r = rand(8, 60);
      const tone = Math.random() < 0.5 ? 255 : 70;
      const blot = g.createRadialGradient(x, y, 0, x, y, r);
      blot.addColorStop(
        0,
        `rgba(${tone},${tone},${tone},${rand(0.05, 0.22).toFixed(3)})`,
      );
      blot.addColorStop(1, `rgba(${tone},${tone},${tone},0)`);
      g.fillStyle = blot;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 2600; i++) {
      const tone = Math.random() < 0.5 ? 230 : 60;
      g.fillStyle = `rgba(${tone},${tone},${tone},${rand(0.05, 0.3).toFixed(3)})`;
      g.fillRect(rand(0, 512), rand(0, 512), rand(1, 3), rand(1, 3));
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(3, 1.5);
  return texture;
}

/** 侧板贴图：底色、做旧条纹与品牌字样 */
function createSideTexture(color: string, brand: string, fontFamily: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 876;
  const g = canvas.getContext('2d');
  if (g) {
    const { width, height } = canvas;
    g.fillStyle = color;
    g.fillRect(0, 0, width, height);
    const shade = g.createLinearGradient(0, 0, 0, height);
    shade.addColorStop(0, 'rgba(255,255,255,0.10)');
    shade.addColorStop(0.5, 'rgba(0,0,0,0)');
    shade.addColorStop(1, 'rgba(0,0,0,0.38)');
    g.fillStyle = shade;
    g.fillRect(0, 0, width, height);
    for (let i = 0; i < 260; i++) {
      const h = 30 + Math.random() * 320;
      const tone = Math.random() < 0.5 ? '40,20,8' : '255,235,210';
      g.fillStyle = `rgba(${tone},${(Math.random() * 0.07).toFixed(3)})`;
      g.fillRect(
        Math.random() * width,
        Math.random() < 0.5 ? 0 : height - h,
        1 + Math.random() * 5,
        h,
      );
    }
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = `rgba(30,14,6,${(Math.random() * 0.12).toFixed(3)})`;
      g.fillRect(
        Math.random() * width,
        Math.random() * height,
        1 + Math.random() * 3,
        1 + Math.random() * 3,
      );
    }
    weather(g, width, height);
    g.fillStyle = '#F2E9DA';
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    // 品牌字过长时缩小字号，保证落在侧板内
    let size = 220;
    g.font = `700 ${size}px ${fontFamily}`;
    const maxWidth = width - 520;
    const measured = g.measureText(brand).width;
    if (measured > maxWidth) {
      size = Math.floor((size * maxWidth) / measured);
      g.font = `700 ${size}px ${fontFamily}`;
    }
    g.fillText(brand, 150, 420);
    g.font = `700 64px ${fontFamily}`;
    g.textAlign = 'right';
    g.fillText('22G1', width - 150, 190);
    g.font = `700 52px ${fontFamily}`;
    g.fillText(UNIT_NUMBER, width - 150, 110);
    // 喷漆字不是全新的：再盖一层磨损
    scuff(g, width, height, 90);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** 梯形波纹板：沿 x 方向起伏，法线朝 +z */
function createCorrugated(
  width: number,
  height: number,
  period: number,
  depth: number,
) {
  const count = Math.max(2, Math.round(width / period));
  const step = width / count;
  const xs: number[] = [];
  const zs: number[] = [];
  for (let k = 0; k < count; k++) {
    const x0 = -width / 2 + k * step;
    xs.push(x0, x0 + step * 0.3, x0 + step * 0.5, x0 + step * 0.8);
    zs.push(0, 0, depth, depth);
  }
  xs.push(width / 2);
  zs.push(0);

  const positions: number[] = [];
  const texCoords: number[] = [];
  const indices: number[] = [];
  xs.forEach((x, k) => {
    const z = zs[k] ?? 0;
    const u = (x + width / 2) / width;
    positions.push(x, -height / 2, z, x, height / 2, z);
    texCoords.push(u, 0, u, 1);
  });
  for (let k = 0; k < xs.length - 1; k++) {
    const a = 2 * k;
    indices.push(a, a + 2, a + 3, a, a + 3, a + 1);
  }
  const indexed = new BufferGeometry();
  indexed.setAttribute('position', new Float32BufferAttribute(positions, 3));
  indexed.setAttribute('uv', new Float32BufferAttribute(texCoords, 2));
  indexed.setIndex(indices);
  // 拆成独立面，折线处才有硬朗的明暗交界
  const geometry = indexed.toNonIndexed();
  indexed.dispose();
  geometry.computeVertexNormals();
  return geometry;
}

const CARGO: [number, number, number, number][] = [
  [1.9, 0.14, -0.55, 1.0],
  [1.9, 0.14, 0.6, 0.9],
  [1.9, 1.16, -0.5, 0.8],
  [0.75, 0.14, -0.5, 1.1],
  [0.75, 0.14, 0.62, 0.95],
  [0.8, 1.12, 0.55, 0.75],
  [-0.5, 0.14, 0, 1.3],
];

const CORNERS: [number, number][] = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

export function createContainerKit(
  brand: string,
  fontFamily: string,
): ContainerKit {
  const geometries: BufferGeometry[] = [];
  const textures: Texture[] = [];
  const materials: MeshStandardMaterial[] = [];

  const track = <T extends BufferGeometry>(geometry: T) => {
    geometries.push(geometry);
    return geometry;
  };
  const standard = (
    params: ConstructorParameters<typeof MeshStandardMaterial>[0],
  ) => {
    const material = new MeshStandardMaterial(params);
    materials.push(material);
    return material;
  };

  const sideGeometry = track(
    createCorrugated(BOX_L - 0.2, BOX_H - 0.24, 0.24, 0.036),
  );
  const roofGeometry = track(
    createCorrugated(BOX_L - 0.2, BOX_W - 0.1, 0.3, 0.03),
  );
  const backGeometry = track(
    createCorrugated(BOX_W - 0.24, BOX_H - 0.24, 0.22, 0.04),
  );
  const doorTextureCache = new Map<string, CanvasTexture[]>();
  const wear = createWearTexture();
  textures.push(wear);
  const steel = standard({
    color: 0x2a2622,
    metalness: 0.8,
    roughness: 0.42,
    roughnessMap: wear,
  });
  // 孔洞、叉槽与门封条：几乎不反光的黑
  const dark = standard({ color: 0x0c0b0a, metalness: 0, roughness: 0.95 });
  const wood = standard({ color: 0x4a3524, roughness: 0.85 });
  const cardboard = standard({ color: 0xb98a56, roughness: 0.9 });
  const tape = standard({ color: 0xe9dcc4, roughness: 0.8 });

  const box = (
    size: [number, number, number],
    material: Material,
    position: [number, number, number],
    parent: Group | Mesh,
  ) => {
    const mesh = new Mesh(track(new BoxGeometry(...size)), material);
    mesh.position.set(...position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const build = (color: string, hero: boolean, home = new Vector3()) => {
    const group = new Group();
    const base = new Color(color);
    const texture = createSideTexture(color, brand, fontFamily);
    textures.push(texture);
    // 漆面钢板：金属感很低，反光被磨损图打散
    const paint = {
      metalness: 0.12,
      roughness: 0.62,
      roughnessMap: wear,
      bumpMap: wear,
      bumpScale: 0.6,
    };
    const side = standard({ ...paint, map: texture });
    // 侧板内壁：不带外侧的字样
    const liner = standard({
      ...paint,
      color: base.clone().multiplyScalar(0.82),
    });
    const plain = standard({ ...paint, color: base, side: DoubleSide });
    // 同色的箱子共用门板贴图：贴图绘制较重，逐箱重画会拖慢场景创建
    let doorTextures = doorTextureCache.get(color);
    if (!doorTextures) {
      doorTextures = [true, false].map((marked) =>
        createDoorTexture(color, fontFamily, marked),
      );
      doorTextureCache.set(color, doorTextures);
      textures.push(...doorTextures);
    }
    const doorPaints = doorTextures.map((map) => standard({ ...paint, map }));
    const frame = standard({
      ...paint,
      color: base.clone().multiplyScalar(0.62),
      metalness: 0.2,
    });

    const near = new Mesh(sideGeometry, side);
    near.position.set(0, BOX_H / 2, BOX_W / 2 - 0.06);
    const far = new Mesh(sideGeometry, side);
    far.position.set(0, BOX_H / 2, -BOX_W / 2 + 0.06);
    far.rotation.y = Math.PI;
    const roof = new Mesh(roofGeometry, plain);
    roof.rotation.x = -Math.PI / 2;
    roof.position.set(0, BOX_H - 0.07, 0);
    const back = new Mesh(backGeometry, plain);
    back.rotation.y = -Math.PI / 2;
    back.position.set(-BOX_L / 2 + 0.06, BOX_H / 2, 0);
    const nearLiner = new Mesh(sideGeometry, liner);
    nearLiner.position.set(0, BOX_H / 2, BOX_W / 2 - 0.064);
    nearLiner.rotation.y = Math.PI;
    const farLiner = new Mesh(sideGeometry, liner);
    farLiner.position.set(0, BOX_H / 2, -BOX_W / 2 + 0.064);
    for (const mesh of [near, far, nearLiner, farLiner, roof, back]) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }

    // 地板比外框略小一圈：侧面若与底梁外表面共面，两种材质会互相穿插闪烁
    box([BOX_L - 0.04, 0.14, BOX_W - 0.04], wood, [0, 0.07, 0], group);
    for (const [sx, sz] of CORNERS) {
      const x = sx * (BOX_L / 2 - 0.07);
      const z = sz * (BOX_W / 2 - 0.07);
      box([0.14, BOX_H, 0.14], frame, [x, BOX_H / 2, z], group);
      for (const y of [0.08, BOX_H - 0.08]) {
        // 角件：侧面与端面各有一个吊装孔
        const casting = box([0.2, 0.16, 0.2], steel, [x, y, z], group);
        box([0.1, 0.07, 0.006], dark, [0, 0, sz * 0.1], casting);
        box([0.006, 0.07, 0.1], dark, [sx * 0.1, 0, 0], casting);
      }
    }
    for (const s of [1, -1]) {
      const z = s * (BOX_W / 2 - 0.06);
      const x = s * (BOX_L / 2 - 0.07);
      box([BOX_L, 0.12, 0.12], frame, [0, BOX_H - 0.06, z], group);
      const sill = box([BOX_L, 0.16, 0.12], frame, [0, 0.08, z], group);
      // 叉槽
      for (const px of [-1.03, 1.03]) {
        box([0.36, 0.1, 0.008], dark, [px, -0.01, s * 0.06], sill);
      }
      box([0.14, 0.12, BOX_W], frame, [x, BOX_H - 0.06, 0], group);
      box([0.14, 0.16, BOX_W], frame, [x, 0.08, 0], group);
    }

    // 箱门：两扇，各绕外侧立柱转动
    const doorWidth = BOX_W / 2 - 0.12;
    const doorHeight = BOX_H - 0.3;
    const pivots = [1, -1].map((s) => {
      const pivot = new Group();
      // 门板外表面比角柱缩进 1.5cm，避免与角柱、门楣共面
      pivot.position.set(BOX_L / 2 - 0.045, 0, s * (BOX_W / 2 - 0.1));
      group.add(pivot);
      // 只有朝外的一面带标记，其余各面是素色漆面
      const doorPaint = (s === 1 ? doorPaints[0] : doorPaints[1]) ?? plain;
      const door = new Mesh(
        track(new BoxGeometry(0.06, doorHeight, doorWidth)),
        [doorPaint, plain, plain, plain, plain, plain],
      );
      door.position.set(0, BOX_H / 2, (-s * doorWidth) / 2);
      door.castShadow = true;
      door.receiveShadow = true;
      pivot.add(door);
      for (let r = 0; r < 5; r++) {
        box(
          [0.03, 0.07, doorWidth - 0.04],
          frame,
          [0.04, -doorHeight / 2 + 0.25 + (r * (BOX_H - 0.8)) / 4, 0],
          door,
        );
      }
      for (const offset of [-0.22, 0.2]) {
        const z = offset * doorWidth * 1.6;
        const rod = new Mesh(
          track(new CylinderGeometry(0.022, 0.022, BOX_H - 0.36, 10)),
          steel,
        );
        rod.position.set(0.075, 0, z);
        rod.castShadow = true;
        door.add(rod);
        // 把手与锁座
        box([0.05, 0.06, 0.2], steel, [0.09, -0.25, z - 0.06], door);
        box([0.03, 0.12, 0.09], steel, [0.05, -0.25, z - 0.17], door);
        // 锁杆上下两端的凸轮座，中段两个导向座
        for (const y of [-doorHeight / 2 + 0.07, doorHeight / 2 - 0.07]) {
          box([0.07, 0.1, 0.12], steel, [0.065, y, z], door);
        }
        for (const y of [-0.7, 0.6]) {
          box([0.05, 0.06, 0.08], steel, [0.06, y, z], door);
        }
      }
      // 外侧的四个铰链
      for (let h = 0; h < 4; h++) {
        const y = -doorHeight / 2 + 0.28 + (h * (doorHeight - 0.56)) / 3;
        box(
          [0.05, 0.12, 0.1],
          steel,
          [0.045, y, (s * doorWidth) / 2 - 0.03],
          door,
        );
      }
      // 门板四周的橡胶封条
      // 封条比门板各边多出 4mm、且略长一截：
      // 侧面若与门板的边缘共面，黑色与漆面会互相穿插闪烁
      for (const y of [-doorHeight / 2 + 0.008, doorHeight / 2 - 0.008]) {
        box([0.068, 0.024, doorWidth + 0.008], dark, [0, y, 0], door);
      }
      for (const z of [-doorWidth / 2 + 0.008, doorWidth / 2 - 0.008]) {
        box([0.07, doorHeight + 0.004, 0.024], dark, [0, 0, z], door);
      }
      return { pivot, sign: s };
    });

    let lamp: PointLight | null = null;
    if (hero) {
      for (const [x, y, z, size] of CARGO) {
        const carton = box(
          [size, size * 0.95, size],
          cardboard,
          [x, y + size * 0.475, z],
          group,
        );
        box([size + 0.01, 0.02, 0.12], tape, [0, size * 0.475, 0], carton);
        // 侧面的标签
        box(
          [size * 0.3, size * 0.2, 0.006],
          tape,
          [size * 0.2, 0.1, size / 2],
          carton,
        );
        box(
          [0.006, size * 0.2, size * 0.3],
          tape,
          [size / 2, 0.1, -size * 0.2],
          carton,
        );
      }
      lamp = new PointLight(0xffb066, 0, 9, 1.6);
      lamp.position.set(1.6, BOX_H - 0.5, 0);
      group.add(lamp);
    }

    return {
      group,
      home,
      lamp,
      setDoor(open: number) {
        // 右门先开、左门稍后跟上，各自缓入缓出：比两扇门匀速同开更像真的
        pivots.forEach(({ pivot, sign }, i) => {
          const t = Math.min(Math.max(open * 1.22 - i * 0.22, 0), 1);
          const eased = t * t * t * (t * (t * 6 - 15) + 10);
          pivot.rotation.y = -sign * eased * DOOR_SWING;
        });
      },
    };
  };

  return {
    materials,
    build,
    dispose() {
      for (const geometry of geometries) geometry.dispose();
      for (const texture of textures) texture.dispose();
      for (const material of materials) material.dispose();
    },
  };
}
