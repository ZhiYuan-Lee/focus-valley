// What a painter puts in a hillside so it is a place: grey stones lying in the grass in loose groups, and the
// wind made visible, as seed fluff and petals carried past on the gusts.
import * as THREE from 'three';
import { COMMON } from '../lib/index.js';
import { fromValley, heightAt, pathDistance, tarnDistance } from './world.js';

const TAU = Math.PI * 2;

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth noise over space, 0 to 1. */
function noise3(x, y, z, seed) {
  const h = (i, j, k) => {
    let n = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 2147483647) ^ Math.imul(seed, 1274126177);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const s = (t) => t * t * (3 - 2 * t);
  const fx = s(x - ix);
  const fy = s(y - iy);
  const fz = s(z - iz);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(h(ix, iy, iz), h(ix + 1, iy, iz), fx), l(h(ix, iy + 1, iz), h(ix + 1, iy + 1, iz), fx), fy),
    l(l(h(ix, iy, iz + 1), h(ix + 1, iy, iz + 1), fx), l(h(ix, iy + 1, iz + 1), h(ix + 1, iy + 1, iz + 1), fx), fy),
    fz,
  );
}

/** A stone about a metre across: a lumpy ball with a few flat faces broken off it, lying on its widest side. */
function stoneGeometry(seed) {
  const random = mulberry(seed);
  const cuts = [];
  for (let i = 0; i < 3; i++) {
    const a = random() * TAU;
    const up = -0.2 + 1.1 * random();
    const ring = Math.sqrt(Math.max(0, 1 - up * up));
    cuts.push([Math.cos(a) * ring, up, Math.sin(a) * ring, 0.62 + 0.25 * random()]);
  }
  const shape = (x, y, z) => {
    const r = 0.78 + 0.34 * noise3(x * 1.4 + 9, y * 1.4, z * 1.4, seed) + 0.1 * noise3(x * 4.1, y * 4.1 + 3, z * 4.1, seed + 7);
    let px = x * r;
    let py = y * r * 0.72;
    let pz = z * r;
    for (const [nx, ny, nz, d] of cuts) {
      const over = px * nx + py * ny + pz * nz - d;
      if (over > 0) {
        px -= nx * over;
        py -= ny * over;
        pz -= nz * over;
      }
    }
    return [px, Math.max(py, -0.3), pz];
  };
  const base = new THREE.IcosahedronGeometry(1, 3).attributes.position;
  const position = new Float32Array(base.count * 3);
  const normal = new Float32Array(base.count * 3);
  const v = new THREE.Vector3();
  const t1 = new THREE.Vector3();
  const t2 = new THREE.Vector3();
  for (let i = 0; i < base.count; i++) {
    v.fromBufferAttribute(base, i).normalize();
    const p = shape(v.x, v.y, v.z);
    position.set(p, i * 3);
    // its slope there, from two points close by on the ball
    t1.set(v.y, -v.x, 0);
    if (t1.lengthSq() < 1e-4) t1.set(1, 0, 0);
    t1.normalize();
    t2.crossVectors(v, t1);
    const e = 0.045;
    const a = shape(...v.clone().addScaledVector(t1, e).normalize().toArray());
    const b = shape(...v.clone().addScaledVector(t2, e).normalize().toArray());
    t1.set(a[0] - p[0], a[1] - p[1], a[2] - p[2]);
    t2.set(b[0] - p[0], b[1] - p[1], b[2] - p[2]);
    t1.cross(t2).normalize();
    if (t1.dot(v) < 0) t1.negate();
    normal.set([t1.x, t1.y, t1.z], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  return geometry;
}

const stoneVertex = /* glsl */ `
${COMMON}
out vec3 vWorld;
out vec3 vNormal;
out vec3 vObj;
void main() {
  mat4 m = modelMatrix * instanceMatrix;
  vec4 w = m * vec4(position, 1.0);
  vWorld = w.xyz;
  vNormal = normalize(mat3(m) * normal);
  vObj = position * length(m[0].xyz) + m[3].xyz * 0.37;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const stoneFragment = /* glsl */ `
${COMMON}
layout(location = 0) out vec4 outC;
in vec3 vWorld;
in vec3 vNormal;
in vec3 vObj;
void main() {
  vec3 N = normalize(vNormal);
  float n1 = texture(tNoise, vObj.xy * 0.31 + vObj.z * 0.17).r;
  float n2 = texture(tNoise, vObj.zx * 1.1 + vObj.y * 0.4).g;
  // light and shade as two paints with a narrow turn; under a tree or a cloud it is all in shade
  float open = cloudAt(vWorld.xz);
  float lit = smoothstep(0.02, 0.2, dot(N, uSunDir) + (n1 - 0.5) * 0.28) * smoothstep(0.42, 0.78, open);
  vec3 light = mix(vec3(0.36, 0.35, 0.33), vec3(0.54, 0.51, 0.45), n2 * 0.6 + n1 * 0.4);
  vec3 shade = mix(vec3(0.27, 0.3, 0.3), vec3(0.36, 0.38, 0.37), n2);
  // lichen where it looks at the sky, moss low down
  float lichen = smoothstep(0.52, 0.66, N.y * 0.45 + n1 * 0.7);
  light = mix(light, vec3(0.42, 0.47, 0.2), lichen * 0.75);
  shade = mix(shade, vec3(0.09, 0.19, 0.12), lichen * 0.75);
  if (uPlantSeason == 3) {
    float dust = smoothstep(0.27, 0.58, N.y + (n1 - 0.5) * 0.43);
    light = mix(light, vec3(0.9, 0.93, 0.95), dust);
    shade = mix(shade, vec3(0.52, 0.63, 0.72), dust);
  }
  vec3 col = mix(shade * (uSkyColor * 1.25 + dot(uSkyColor, vec3(0.08))), light * (uSunColor * 0.36 + uSkyColor * 0.4), lit);
  // it stands in grass: green comes up it, and its foot is dark
  float foot = 1.0 - smoothstep(0.0, 0.45, vWorld.y - groundAt(vWorld.xz));
  col = mix(col, vec3(0.03, 0.1, 0.035) * (uSkyColor + uSunColor * 0.25 * open), foot * 0.7);
  outC = vec4(applyFog(col, vWorld), 1.0);
}
`;

/** Stones about the walk, in loose groups. Returns the mesh group and the ones too big to walk through. */
export function createStones(field) {
  const random = mulberry(424);
  const groups = [
    [16, 12], [46, -24], [92, 34], [128, -78], [172, -38], [214, 38], [262, -92], [300, 22], [352, 74], [392, -16],
    [-28, -42], [62, 62], [458, 64], [122, 148], [204, -168], [36, -70], [330, -40], [246, 120],
    [8, -22], [74, -8], [108, -34], [146, 22], [190, -60], [236, 6], [282, 50], [372, 20], [420, 96], [30, 40],
  ];
  const stones = [];
  for (const [u, v] of groups) {
    const n = 3 + Math.floor(random() * 7);
    const spread = 4 + random() * 7;
    for (let i = 0; i < n; i++) {
      const a = random() * TAU;
      const d = spread * Math.sqrt(random());
      const [x, z] = fromValley(u + Math.cos(a) * d, v + Math.sin(a) * d);
      if (pathDistance(x, z) < 1.7 || tarnDistance(x, z) < 1.12) continue;
      // one or two big ones to a group, the rest small
      const size = i < 2 ? 0.7 + 0.9 * random() : 0.2 + 0.45 * random();
      stones.push([x, z, size, random() * TAU, Math.floor(random() * 3), 0.7 + 0.5 * random(), (random() - 0.5) * 0.3]);
    }
  }
  const group = new THREE.Group();
  const material = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: stoneVertex, fragmentShader: stoneFragment, uniforms: field.uniforms });
  const matrix = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const tilt = new THREE.Quaternion();
  for (let kind = 0; kind < 3; kind++) {
    const mine = stones.filter((s) => s[4] === kind);
    if (!mine.length) continue;
    const mesh = new THREE.InstancedMesh(stoneGeometry(11 + kind * 17), material, mine.length);
    mine.forEach(([x, z, size, turn, , tall, lean], i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn);
      tilt.setFromAxisAngle(new THREE.Vector3(1, 0, 0), lean);
      q.multiply(tilt);
      // sunk a little, as a stone that has lain there is
      matrix.compose(new THREE.Vector3(x, heightAt(x, z) + size * 0.08, z), q, new THREE.Vector3(size, size * tall, size));
      mesh.setMatrixAt(i, matrix);
    });
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  return { group, solid: stones.filter((s) => s[2] > 0.6).map(([x, z, size]) => [x, z, size * 0.82]) };
}

const fluffVertex = /* glsl */ `
${COMMON}
in vec4 aSeed;
uniform vec3 uBox;
out vec2 vQ;
out vec3 vWorld;
out vec3 vLook;  // opacity, petal or fluff, color variation
void main() {
  float petal = step(0.72, aSeed.w);
  if (uPlantSeason == 1 || uPlantSeason == 2) petal = 1.0;
  // carried on the wind, each at its own pace, in a box that goes with you
  float carry = uPlantSeason == 0 ? 1.0 : uPlantSeason == 3 ? 0.65 : 0.84;
  vec2 gone = uWind.xy * uWind.z * uTime * (0.4 + 0.5 * fract(aSeed.w * 7.0)) * carry;
  vec2 xz = aSeed.xz * uBox.xz + gone;
  xz = mod(xz - uCamPos.xz + uBox.xz * 0.5, uBox.xz) - uBox.xz * 0.5 + uCamPos.xz;
  float gust = gustAt(xz);
  xz += vec2(sin(uTime * 0.9 + aSeed.z * 30.0), cos(uTime * 0.7 + aSeed.x * 30.0)) * 0.45;
  // Fade at either end of the fall, so motes don't blink when they wrap.
  float speed = uPlantSeason == 0 ? 0.033 : uPlantSeason == 2 ? 0.077 : 0.055;
  float fall = fract(aSeed.y - uTime * (speed + aSeed.w * 0.059));
  float y = groundAt(xz) + fall * uBox.y;
  if (uPlantSeason == 0) y += 0.16 * sin(uTime * (0.6 + aSeed.w) + aSeed.x * 40.0);
  float opacity = smoothstep(0.005, 0.09, fall) * (1.0 - smoothstep(0.82, 1.0, fall));
  if (uPlantSeason == 3) petal = 0.0;
  vec3 at = vec3(xz.x, y, xz.y);
  float dist = distance(at, uCamPos);
  // never smaller than a pixel or so, or it flickers
  float sizeSeed = fract(aSeed.w * 13.0);
  float size = max(mix(0.016, 0.030, sizeSeed), dist * 0.00125);
  if (uPlantSeason == 1) size = max(mix(0.020, 0.037, sizeSeed), dist * 0.00145);
  if (uPlantSeason == 2) size = max(mix(0.024, 0.052, sizeSeed), dist * 0.0016);
  if (uPlantSeason == 3) size = max(mix(0.014, 0.029, sizeSeed), dist * 0.0013);
  vec3 cr = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 cu = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  // a petal turns over as it falls
  float turn = uTime * (2.0 + 3.0 * aSeed.x) + aSeed.z * 20.0;
  vec2 q = position.xy;
  if (petal > 0.5) q = vec2(q.x * cos(turn) - q.y * sin(turn), (q.x * sin(turn) + q.y * cos(turn)) * (0.35 + 0.65 * abs(sin(turn * 0.7))));
  vec3 world = at + (cr * q.x + cu * q.y) * size;
  vQ = position.xy;
  vWorld = world;
  // 专注山谷：四季沿用同一可见范围，弱风时减弱，近处不遮住镜头。
  float visible = (1.0 - smoothstep(14.0, 19.3, dist)) * smoothstep(0.85, 2.8, dist)
    * mix(0.46, 1.0, smoothstep(0.25, 0.78, gust));
  vLook = vec3(opacity * visible, petal, aSeed.w);
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
}
`;

const fluffFragment = /* glsl */ `
${COMMON}
layout(location = 0) out vec4 outC;
uniform sampler2D tMaple;
in vec2 vQ;
in vec3 vWorld;
in vec3 vLook;
void main() {
  float r = length(vQ);
  float shape = vLook.y > 0.5 ? 1.0 - smoothstep(0.75, 1.0, r) : (1.0 - smoothstep(0.15, 1.0, r)) * 0.85;
  vec3 col = mix(vec3(0.95, 0.94, 0.86), vec3(0.98, 0.90, 0.75), vLook.y);
  // 专注山谷：花瓣有双肩和窄根，落叶有尖端和叶脉，雪保留小而实的白点。
  if (uPlantSeason == 1) {
    float lobe = length((vec2(abs(vQ.x), vQ.y) - vec2(0.23, 0.22)) * vec2(1.55, 1.24));
    float tip = abs(vQ.x) * 1.65 + abs(vQ.y + 0.23) * 1.36;
    shape = 1.0 - smoothstep(0.73, 0.98, min(lobe, tip));
    col = mix(vec3(0.89, 0.37, 0.54), vec3(0.99, 0.79, 0.82), smoothstep(-0.5, 0.65, vQ.y));
  } else if (uPlantSeason == 2) {
    col = mix(vec3(0.63, 0.16, 0.045), vec3(0.96, 0.55, 0.12), vLook.z);
    // 同一片枫叶和普通落叶混着飘落，轮廓随原有旋转翻滚。
    vec3 maple = texture(tMaple, vec2(0.75 + vQ.x * 0.247, 0.5 + vQ.y * 0.495)).rgb;
    if (vLook.z > 0.65) {
      shape = maple.g;
      col *= mix(0.73, 1.0, maple.r);
    } else {
      float edge = abs(vQ.x + vQ.y * 0.09) * 1.36 + pow(abs(vQ.y), 1.55);
      shape = 1.0 - smoothstep(0.78, 1.0, edge);
      col *= mix(0.73, 1.0, smoothstep(0.0, 0.14, abs(vQ.x)));
    }
  } else if (uPlantSeason == 3) {
    shape = 1.0 - smoothstep(0.42, 0.97, r);
    col = vec3(0.82, 0.9, 0.96);
  }
  float a = shape * vLook.x;
  if (a < 0.01) discard;
  col *= uSunColor * 0.33 * cloudAt(vWorld.xz) + uSkyColor * 0.55;
  outC = vec4(applyFog(col, vWorld), a);
}
`;

/** Seed fluff and petals in the air round the camera. @param count how many */
export function createFluff(field, mapleTexture, count = 320) {
  const random = mulberry(99);
  // Reserve room for denser spring, autumn and winter weather in the same instanced draw.
  const seeds = new Float32Array(count * 2 * 4);
  for (let i = 0; i < seeds.length; i++) seeds[i] = random();
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4));
  geometry.instanceCount = count;
  const material = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: fluffVertex,
    fragmentShader: fluffFragment,
    uniforms: { ...field.uniforms, uBox: { value: new THREE.Vector3(40, 6, 40) }, tMaple: { value: mapleTexture } },
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  return mesh;
}
