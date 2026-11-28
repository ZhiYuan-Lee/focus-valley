// 专注山谷：角色曲面、关节和落脚点使用米为单位，面向本地 +Z。
import * as THREE from 'three';

export const damp = THREE.MathUtils.damp;
export const clamp = THREE.MathUtils.clamp;
export const lerp = THREE.MathUtils.lerp;
export const angle = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const sphere = new THREE.SphereGeometry(1, 24, 16);
const up = new THREE.Vector3(0, 1, 0);
const direction = new THREE.Vector3();

export function joint(parent, x = 0, y = 0, z = 0) {
  const node = new THREE.Group();
  node.position.set(x, y, z);
  parent.add(node);
  return node;
}

function mesh(parent, geometry, material) {
  const node = new THREE.Mesh(geometry, material);
  parent.add(node);
  return node;
}

export function oval(parent, material, center, radii, mark) {
  const node = mesh(parent, mark ? marked(sphere.clone(), mark) : sphere, material);
  node.position.fromArray(center);
  node.scale.fromArray(radii);
  return node;
}

/** Elliptical cross-sections [axis, x, other, halfWidth, halfDepth]. */
function loft(rings, axis = 'z', mark, sides = 20) {
  const position = [], indices = [];
  const profile = rings.flatMap((a, i) => {
    const b = rings[i + 1];
    if (!b) return [a];
    const before = rings[i - 1] ?? a;
    const after = rings[i + 2] ?? b;
    return [0, 1 / 3, 2 / 3].map(t => a.map((v, j) => {
      if (j === 0) return lerp(v, b[j], t);
      const m0 = (b[j] - before[j]) * (b[0] - a[0]) / (b[0] - before[0]);
      const m1 = (after[j] - v) * (b[0] - a[0]) / (after[0] - a[0]);
      return lerp(v, b[j], t * t * (3 - 2 * t)) + t * (1 - t) * ((1 - t) * m0 - t * m1);
    }));
  });
  for (const [along, cx, cy, rx, ry] of profile) {
    for (let k = 0; k < sides; k++) {
      const theta = k * Math.PI * 2 / sides;
      const x = cx + Math.max(0.00001, rx) * Math.cos(theta);
      const y = cy + Math.max(0.00001, ry) * Math.sin(theta);
      position.push(x, ...(axis === 'z' ? [y, along] : [along, y]));
    }
  }
  for (let row = 0; row < profile.length - 1; row++) {
    for (let k = 0; k < sides; k++) {
      const a = row * sides + k, b = row * sides + (k + 1) % sides;
      const c = a + sides, d = b + sides;
      if (axis === 'z') indices.push(a, b, c, b, d, c);
      else indices.push(a, c, b, b, c, d);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return mark ? marked(geometry, mark) : geometry;
}

function marked(geometry, mark) {
  const p = geometry.attributes.position;
  const a = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) a[i] = mark(p.getX(i), p.getY(i), p.getZ(i));
  geometry.setAttribute('aMark', new THREE.BufferAttribute(a, 1));
  return geometry;
}

export function sculpt(parent, material, rings, axis = 'z', mark, sides) {
  return mesh(parent, loft(rings, axis, mark, sides), material);
}

// A tapered tube along the YZ plane; the third control value is the radius.
export function curl(parent, material, controls) {
  const path = new THREE.CatmullRomCurve3(controls.map(([y, z, radius]) => new THREE.Vector3(radius, y, z)), false, 'catmullrom');
  const positions = [], indices = [];
  const rows = 32, sides = 16;
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    const p = path.getPoint(t), tangent = path.getTangent(t);
    const h = Math.hypot(tangent.y, tangent.z) || 1;
    const radius = Math.max(p.x, 0.00001);
    for (let k = 0; k < sides; k++) {
      const theta = k * 2 * Math.PI / sides;
      const radial = radius * Math.sin(theta) / h;
      positions.push(radius * Math.cos(theta), p.y + tangent.z * radial, p.z - tangent.y * radial);
      if (i === rows) continue;
      const a = i * sides + k, b = i * sides + (k + 1) % sides;
      indices.push(a, b, a + sides, b, b + sides, a + sides);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return mesh(parent, geometry, material);
}

/** Articulated tapered limb, with the round ends overlapping through the bend. */
export function limb(parent, material, widths) {
  const [start, middle, end] = widths;
  const shape = (a, b) => [
    [-0.14, 0, 0, 0, 0], [0, 0, 0, a, a], [0.28, 0, 0, a * 0.9, a],
    [0.76, 0, 0, b * 1.04, b * 1.07], [1, 0, 0, b, b], [1.14, 0, 0, 0, 0],
  ];
  const [above, below] = Array.isArray(material) ? material : [material, material];
  const upper = sculpt(parent, above, shape(start, middle), 'y', undefined, 12);
  const lower = sculpt(parent, below, shape(middle, end), 'y', undefined, 12);
  return (a, b, c) => {
    placeLink(upper, a, b);
    placeLink(lower, b, c);
  };
}

function placeLink(link, start, end) {
  const length = direction.subVectors(end, start).length();
  link.position.copy(start);
  link.quaternion.setFromUnitVectors(up, direction.divideScalar(Math.max(length, 0.0001)));
  link.scale.y = length;
}

export function bendJoint(hip, foot, a, b, pole, out) {
  const axis = direction.subVectors(foot, hip);
  const length = Math.max(0.001, axis.length());
  axis.divideScalar(length);
  const d = clamp(length, Math.abs(a - b) + 0.001, a + b - 0.001);
  const along = (d * d + a * a - b * b) / (2 * d);
  out.copy(pole).addScaledVector(axis, -pole.dot(axis)).normalize();
  return out.multiplyScalar(Math.sqrt(Math.max(0, a * a - along * along))).addScaledVector(axis, along).add(hip);
}

// The support interval travels back by exactly the distance the actor travels forward.
export function footCycle(phase, stride, support, height) {
  if (phase < support) return { z: stride * (support / 2 - phase), y: 0 };
  const t = (phase - support) / (1 - support);
  const swing = t * t * (3 - 2 * t);
  return { z: stride * support * (swing - 0.5), y: height * Math.sin(Math.PI * t) ** 1.35 };
}

export function groundRig(root, heightAt) {
  const sample = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const ground = (x, z) => {
    sample.set(x, 0, z).applyQuaternion(root.quaternion).add(root.position);
    return heightAt(sample.x, sample.z) - root.position.y;
  };
  return {
    ground,
    place(foot, x, z, lift, sole, grounded) {
      const y = grounded ? ground(x, z) : 0;
      const step = 0.055;
      const dx = grounded ? ground(x + step, z) - ground(x - step, z) : 0;
      const dz = grounded ? ground(x, z + step) - ground(x, z - step) : 0;
      normal.set(-dx, step * 2, -dz).normalize();
      foot.position.set(x, y + lift, z).addScaledVector(normal, sole);
      foot.quaternion.setFromUnitVectors(up, normal);
    },
  };
}
