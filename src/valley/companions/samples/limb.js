// 专注山谷：随关节变形的连续截面，让袖口、膝盖和飞节能保留完整的外轮廓。
import * as THREE from 'three';

/** Profile rows are [joint coordinate, half width, half depth, optional color mask]. */
export function paintShadows(geometry, shade) {
  const points = geometry.attributes.position;
  const values = new Float32Array(points.count);
  for (let i = 0; i < values.length; i++) values[i] = shade(points.getX(i), points.getY(i), points.getZ(i));
  geometry.setAttribute('aPaintShade', new THREE.BufferAttribute(values, 1));
}

export function articulatedMesh(parent, material, profile, joints, sides = 14, shade) {
  const path = new THREE.CatmullRomCurve3(joints, false, 'catmullrom', 0.28);
  const rows = profile.flatMap((row, i) => {
    const next = profile[i + 1];
    if (!next) return [row];
    return [0, 1 / 3, 2 / 3].map(t => row.map((v, col) => THREE.MathUtils.lerp(v, next[col], t)));
  });
  const angles = Array.from({ length: sides }, (_, i) => {
    const angle = i * Math.PI * 2 / sides;
    return [Math.cos(angle), Math.sin(angle)];
  });
  const positions = new THREE.BufferAttribute(new Float32Array(rows.length * sides * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const normals = new THREE.BufferAttribute(new Float32Array(positions.array.length), 3).setUsage(THREE.DynamicDrawUsage);
  const indices = [];
  for (let row = 0; row + 1 < rows.length; row++) {
    for (let k = 0; k < sides; k++) {
      const a = row * sides + k;
      const b = row * sides + (k + 1) % sides;
      indices.push(a, b, a + sides, b, b + sides, a + sides);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', positions);
  geometry.setAttribute('normal', normals);
  geometry.setAttribute('aMark', new THREE.Float32BufferAttribute(rows.flatMap(row => Array(sides).fill(row[3] ?? -1)), 1));
  if (shade) {
    const values = rows.flatMap(([at]) => angles.map(([cos, sin]) => shade(at, cos, sin)));
    geometry.setAttribute('aPaintShade', new THREE.Float32BufferAttribute(values, 1));
  }
  geometry.setIndex(indices);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  parent.add(mesh);

  const center = new THREE.Vector3(), right = new THREE.Vector3(), depth = new THREE.Vector3();
  const tangent = new THREE.Vector3(), vertex = new THREE.Vector3();
  return () => {
    for (const [i, [at, width, thickness]] of rows.entries()) {
      const t = at / (joints.length - 1);
      path.getPoint(t, center);
      path.getTangent(t, tangent);
      right.set(1, 0, 0).addScaledVector(tangent, -tangent.x).normalize();
      depth.crossVectors(tangent, right);
      for (const [k, [cos, sin]] of angles.entries()) {
        vertex.copy(center).addScaledVector(right, width * cos).addScaledVector(depth, thickness * sin);
        positions.setXYZ(i * sides + k, vertex.x, vertex.y, vertex.z);
      }
    }
    positions.needsUpdate = true;
    geometry.computeVertexNormals();
  };
}
