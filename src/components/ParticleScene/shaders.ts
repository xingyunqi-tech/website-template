// cspell:words glsl vec snoise xyxy xxzz fract

const noise = /* glsl */ `
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

  float snoise(vec2 v) {
    const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
    vec2 i = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod289(i);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
    m = m * m;
    m = m * m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
  mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
`;

export const particleVertex = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform vec2 uMouse;
  uniform float uW0;
  uniform vec4 uW;
  uniform vec3 uCenters[4];

  attribute vec3 aSphere;
  attribute vec3 aGalaxy;
  attribute vec3 aStars;
  attribute vec3 aRing;
  attribute float aRand;

  varying float vTone;
  varying float vDepth;
  varying float vBoost;

  ${noise}

  void main() {
    float t = uTime;

    vec3 pT = position;
    float h = snoise(pT.xz * 0.06 + vec2(t * 0.12, t * 0.07)) * 2.2;
    h += snoise(pT.xz * 0.15 - vec2(t * 0.17, 0.0)) * 0.6;
    float md = distance(pT.xz, uMouse);
    h += exp(-md * md * 0.04) * 2.4 * (0.6 + 0.4 * sin(md * 1.2 - t * 3.0));
    pT.y += h;
    float toneT = smoothstep(-1.8, 2.8, h);

    vec3 dir = normalize(aSphere);
    float breathe = snoise(dir.xy * 1.6 + vec2(t * 0.3, dir.z)) * 0.35;
    vec3 pS = rotY(t * 0.12) * (aSphere + dir * breathe) + uCenters[0];
    float toneS = smoothstep(-0.3, 0.35, breathe);

    vec3 pG = rotX(0.55) * rotY(t * 0.06) * aGalaxy + uCenters[1];
    float toneG = 1.0 - smoothstep(0.0, 7.5, length(aGalaxy.xz));

    vec3 pF = vec3(
      aStars.x + sin(t * 0.2 + aRand * 30.0) * 0.4,
      mod(aStars.y + 15.0 + t * (0.2 + aRand * 0.4), 30.0) - 15.0,
      aStars.z
    ) + uCenters[2];
    float toneF = aRand;

    float spin = t * 0.15 + aRand * 0.04;
    vec3 ring = vec3(
      aRing.x * cos(spin) - aRing.y * sin(spin) * 1.727,
      aRing.x * sin(spin) / 1.727 + aRing.y * cos(spin),
      aRing.z
    );
    vec3 pK = rotX(sin(t * 0.3) * 0.12) * ring + uCenters[3];
    float toneK = 0.5 + 0.5 * sin(atan(aRing.y, aRing.x) * 3.0 - t * 1.2);

    vec3 pos = pT * uW0 + pS * uW.x + pG * uW.y + pF * uW.z + pK * uW.w;
    float peak = max(uW0, max(max(uW.x, uW.y), max(uW.z, uW.w)));
    float transition = 1.0 - peak;
    pos += dir * transition * (2.0 + aRand * 4.0);

    vTone = toneT * uW0 + toneS * uW.x + toneG * uW.y + toneF * uW.z + toneK * uW.w;
    vBoost = max(h, 0.0) * uW0 * 0.9 + transition * 1.5;

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (1.3 + aRand * 1.1 + vBoost) * uPixelRatio * (28.0 / max(vDepth, 0.5));
  }
`;

export const particleFragment = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying float vTone;
  varying float vDepth;
  varying float vBoost;

  void main() {
    float r = length(gl_PointCoord - 0.5);
    if (r > 0.5) discard;
    float soft = smoothstep(0.5, 0.0, r);
    vec3 color = mix(uColorB, uColorA, vTone) + pow(vTone, 4.0) * 0.6;
    float fog = smoothstep(52.0, 8.0, vDepth) * smoothstep(0.6, 3.0, vDepth);
    gl_FragColor = vec4(color, soft * fog * (0.3 + vTone * 0.75));
  }
`;

export const coreVertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

export const coreFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec3 vNormal;
  varying vec3 vView;

  void main() {
    float f = pow(1.0 - abs(dot(vNormal, vView)), 2.2);
    vec3 color = mix(uColor * 0.6, vec3(1.0), f * 0.8);
    gl_FragColor = vec4(color, (0.12 + f) * uOpacity);
  }
`;
