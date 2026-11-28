import * as THREE from 'three';

const RESOLUTION = 512;
const EXTENT = 20;
const TILE = 5;
const CELL = EXTENT / RESOLUTION;
const LIMIT = 96;

// 专注山谷：脚印用一张随镜头分块移动的压雪图，沿途的压痕不会跟着镜头滑走。
export function createSnowTracks(field) {
  const data = new Uint8Array(RESOLUTION * RESOLUTION);
  const texture = new THREE.DataTexture(data, RESOLUTION, RESOLUTION, THREE.RedFormat);
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  field.uniforms.tSnowTracks.value = texture;
  const area = field.uniforms.uSnowTrackArea.value;
  const marks = [];
  let dirty = false;

  function draw({ x, z, dx, dz, scale }) {
    const radius = 0.27 * scale;
    const i0 = Math.max(0, Math.floor((x - radius - area.x) / CELL));
    const i1 = Math.min(RESOLUTION - 1, Math.floor((x + radius - area.x) / CELL));
    const j0 = Math.max(0, Math.floor((z - radius - area.y) / CELL));
    const j1 = Math.min(RESOLUTION - 1, Math.floor((z + radius - area.y) / CELL));
    for (let j = j0; j <= j1; j++) {
      const oz = area.y + (j + 0.5) * CELL - z;
      for (let i = i0; i <= i1; i++) {
        const ox = area.x + (i + 0.5) * CELL - x;
        const along = (ox * dx + oz * dz) / scale;
        const across = (ox * dz - oz * dx) / scale;
        const toe = Math.hypot(across / 0.105, (along - 0.058) / 0.125);
        const heel = Math.hypot(across / 0.078, (along + 0.091) / 0.105);
        const pressure = 1 - THREE.MathUtils.smoothstep(Math.min(toe, heel), 0.46, 1);
        const pixel = j * RESOLUTION + i;
        data[pixel] = Math.max(data[pixel], Math.round(255 * pressure));
      }
    }
  }

  return {
    press(x, z, dx, dz, scale = 1) {
      const speed = Math.hypot(dx, dz);
      if (speed < 0.001 || field.growthAt(x, z) < 0.48) return false;
      const last = marks.at(-1);
      if (last && Math.hypot(last.x - x, last.z - z) < 0.08) return false;
      marks.push({ x, z, dx: dx / speed, dz: dz / speed, scale });
      if (marks.length > LIMIT) marks.shift();
      dirty = true;
      return true;
    },
    update(x, z) {
      if (!marks.length) return;
      const minX = Math.floor(x / TILE) * TILE - (EXTENT - TILE) / 2;
      const minZ = Math.floor(z / TILE) * TILE - (EXTENT - TILE) / 2;
      if (!dirty && area.x === minX && area.y === minZ) return;
      area.set(minX, minZ, 1 / EXTENT);
      data.fill(0);
      for (const mark of marks) draw(mark);
      texture.needsUpdate = true;
      dirty = false;
    },
    clear() {
      marks.length = 0;
      area.set(0, 0, 0);
      dirty = false;
    },
  };
}
