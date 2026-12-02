export const TERRAIN_COLS = 200;
export const TERRAIN_ROWS = 110;
export const PARTICLE_COUNT = TERRAIN_COLS * TERRAIN_ROWS;

const TERRAIN_SPACING = 0.32;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

function gaussian() {
  const u = 1 - Math.random();
  const v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** 平铺地形网格，x ∈ [-32, 32]，z ∈ [-35, 0] */
export function terrain() {
  const out = new Float32Array(PARTICLE_COUNT * 3);
  let i = 0;
  for (let r = 0; r < TERRAIN_ROWS; r++) {
    for (let c = 0; c < TERRAIN_COLS; c++) {
      out[i++] = (c - TERRAIN_COLS / 2) * TERRAIN_SPACING;
      out[i++] = 0;
      out[i++] = (r - TERRAIN_ROWS) * TERRAIN_SPACING;
    }
  }
  return out;
}

export function sphere(radius = 3.6) {
  const out = new Float32Array(PARTICLE_COUNT * 3);
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const y = 1 - (i / (PARTICLE_COUNT - 1)) * 2;
    const ring = Math.sqrt(1 - y * y);
    const theta = GOLDEN_ANGLE * i;
    const r = radius * (1 + (Math.random() - 0.5) * 0.05);
    out[i * 3] = Math.cos(theta) * ring * r;
    out[i * 3 + 1] = y * r;
    out[i * 3 + 2] = Math.sin(theta) * ring * r;
  }
  return out;
}

export function galaxy(radius = 7.5, arms = 3) {
  const out = new Float32Array(PARTICLE_COUNT * 3);
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const r = Math.random() ** 0.7 * radius;
    const arm = ((i % arms) / arms) * Math.PI * 2;
    const spin = r * 0.75;
    const spread = (1 - r / radius) * 0.6 + 0.15;
    out[i * 3] = Math.cos(arm + spin) * r + gaussian() * spread;
    out[i * 3 + 1] = gaussian() * spread * 0.45;
    out[i * 3 + 2] = Math.sin(arm + spin) * r + gaussian() * spread;
  }
  return out;
}

export function starfield() {
  const out = new Float32Array(PARTICLE_COUNT * 3);
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    out[i * 3] = (Math.random() - 0.5) * 60;
    out[i * 3 + 1] = (Math.random() - 0.5) * 30;
    out[i * 3 + 2] = -Math.random() * 50 + 6;
  }
  return out;
}

/** xy 平面上的椭圆光环，正对镜头 */
export function portalRing(rx = 7.6, ry = 4.4, thickness = 0.55) {
  const out = new Float32Array(PARTICLE_COUNT * 3);
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const t = Math.random() * Math.PI * 2;
    const d = gaussian() * thickness * (i % 7 === 0 ? 3 : 1);
    out[i * 3] = Math.cos(t) * (rx + d);
    out[i * 3 + 1] = Math.sin(t) * (ry + d * 0.6);
    out[i * 3 + 2] = gaussian() * thickness * 0.8;
  }
  return out;
}

export function randoms() {
  const out = new Float32Array(PARTICLE_COUNT);
  for (let i = 0; i < PARTICLE_COUNT; i++) out[i] = Math.random();
  return out;
}
