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
    createCorrugated(BOX_L - 0.2, BOX_H - 0.24, 0.24, 0.03),
  );
  const roofGeometry = track(
    createCorrugated(BOX_L - 0.2, BOX_W - 0.1, 0.3, 0.03),
  );
  const backGeometry = track(
    createCorrugated(BOX_W - 0.24, BOX_H - 0.24, 0.22, 0.04),
  );
  const steel = standard({ color: 0x2a2622, metalness: 0.8, roughness: 0.38 });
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
    const side = standard({
      map: texture,
      metalness: 0.35,
      roughness: 0.5,
      side: DoubleSide,
    });
    const plain = standard({
      color: base,
      metalness: 0.35,
      roughness: 0.52,
      side: DoubleSide,
    });
    const frame = standard({
      color: base.clone().multiplyScalar(0.62),
      metalness: 0.45,
      roughness: 0.45,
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
    for (const mesh of [near, far, roof, back]) {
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
      box([0.2, 0.16, 0.2], steel, [x, 0.08, z], group);
      box([0.2, 0.16, 0.2], steel, [x, BOX_H - 0.08, z], group);
    }
    for (const s of [1, -1]) {
      const z = s * (BOX_W / 2 - 0.06);
      const x = s * (BOX_L / 2 - 0.07);
      box([BOX_L, 0.12, 0.12], frame, [0, BOX_H - 0.06, z], group);
      box([BOX_L, 0.16, 0.12], frame, [0, 0.08, z], group);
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
      const door = box(
        [0.06, doorHeight, doorWidth],
        plain,
        [0, BOX_H / 2, (-s * doorWidth) / 2],
        pivot,
      );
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
        box([0.05, 0.06, 0.2], steel, [0.09, -0.25, z - 0.06], door);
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
        for (const { pivot, sign } of pivots) {
          pivot.rotation.y = -sign * open * DOOR_SWING;
        }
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
