// 专注山谷：自主漫游。约十个景点随机串联，景点之间在可行走网格上寻路（优先走土路），
// 路线拉直、平滑后交给人物沿“牵引点”行走。同一个种子得到同一条路线（为同步房间预留）。
import { fromValley, pathDistance, START, tarnDistance } from '../valley/world.js';

const DX = 0.6;
const DZ = 0.8;
const toValley = (x, z) => [x * DX + z * DZ, -x * DZ + z * DX];

/** 景点：名字、山谷坐标 (u 沿山谷向下, v 向右)。坐标是初排，开发时按画面调。 */
export const SIGHTS = [
  { id: 'tree', name: '大树', at: [6, -4] },
  { id: 'flowers', name: '花坡', at: [150, -70] },
  { id: 'cross', name: '岔路口', at: [236, 36] },
  { id: 'shoreN', name: '湖边', at: [372, 40] },
  { id: 'shoreS', name: '湖对岸', at: [470, 30] },
  { id: 'village', name: '望村庄的坡', at: [478, -112] },
  { id: 'groveL', name: '左边林子', at: [222, -226] },
  { id: 'groveR', name: '右边林子', at: [214, 252] },
  { id: 'meadow', name: '湖畔草甸', at: [330, -120] },
  { id: 'westRidge', name: '回望谷口', at: [-330, -115] },
  { id: 'upperSlope', name: '上谷草坡', at: [-180, 365] },
  { id: 'outerWood', name: '林外望山坡', at: [86, -395] },
  { id: 'ridge', name: '身后的山肩', at: [-46, 70] },
];

/** 可复现的随机数（mulberry32）。 */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 网格：在山谷坐标里，2 米一格。 */
const CELL = 2;
export function createRoam({ heightAt, trees, stones, lowVegetation = [], reach, start = START }) {
  const extent = Math.ceil(reach / CELL) * CELL;
  const U0 = -extent, V0 = -extent;
  const NU = 2 * extent / CELL, NV = NU;
  const blocked = new Uint8Array(NU * NV);
  const cost = new Float32Array(NU * NV);
  const H = new Float32Array((NU + 1) * (NV + 1));
  for (let i = 0; i <= NU; i++) {
    for (let j = 0; j <= NV; j++) {
      const [x, z] = fromValley(U0 + i * CELL, V0 + j * CELL);
      H[i * (NV + 1) + j] = heightAt(x, z);
    }
  }
  for (let i = 0; i < NU; i++) {
    for (let j = 0; j < NV; j++) {
      const u = U0 + (i + 0.5) * CELL;
      const v = V0 + (j + 0.5) * CELL;
      const [x, z] = fromValley(u, v);
      const k = i * NV + j;
      const h00 = H[i * (NV + 1) + j];
      const h10 = H[(i + 1) * (NV + 1) + j];
      const h01 = H[i * (NV + 1) + j + 1];
      const h11 = H[(i + 1) * (NV + 1) + j + 1];
      const slope = Math.max(Math.abs(h10 - h00), Math.abs(h01 - h00), Math.abs(h11 - h10), Math.abs(h11 - h01)) / CELL;
      if (Math.hypot(x, z) > reach - 6 || tarnDistance(x, z) < 1.18 || slope > 0.55) {
        blocked[k] = 1;
        continue;
      }
      const p = pathDistance(x, z);
      // 土路上最便宜，离路越远越贵；陡一点也贵一点
      cost[k] = (p < 1.4 ? 1 : 1.9) + slope * 2.5;
    }
  }
  const proximity = new Float32Array(NU * NV);
  const block = (x, z, r) => {
    const [u, v] = toValley(x, z);
    const n = Math.ceil((r + 5) / CELL);
    const ci = Math.floor((u - U0) / CELL);
    const cj = Math.floor((v - V0) / CELL);
    for (let i = ci - n; i <= ci + n; i++) {
      for (let j = cj - n; j <= cj + n; j++) {
        if (i < 0 || j < 0 || i >= NU || j >= NV) continue;
        const cu = U0 + (i + 0.5) * CELL;
        const cv = V0 + (j + 0.5) * CELL;
        const gap = Math.hypot(cu - u, cv - v) - r;
        const k = i * NV + j;
        if (gap < 0) blocked[k] = 1;
        else if (gap < 5) proximity[k] = Math.max(proximity[k], (1 - gap / 5) ** 2);
      }
    }
  };
  for (const [tx, tz, kind, scale] of trees) if (kind <= 3) block(tx, tz, (kind === 0 ? 1.6 : 0.9) * scale + 1.2);
  // Account for the walker and the distance from a grid centre to its corner.
  for (const [x, z, radius] of lowVegetation) block(x, z, radius + 0.85 + CELL * Math.SQRT1_2);
  for (const [sx, sz, gap] of stones) block(sx, sz, gap + 1.2);

  const cellOf = (x, z) => {
    const [u, v] = toValley(x, z);
    return [Math.floor((u - U0) / CELL), Math.floor((v - V0) / CELL)];
  };
  const centre = (i, j) => fromValley(U0 + (i + 0.5) * CELL, V0 + (j + 0.5) * CELL);
  const free = (i, j) => i >= 0 && j >= 0 && i < NU && j < NV && !blocked[i * NV + j];
  const canStartAt = (x, z) => free(...cellOf(x, z));

  /** 离 (x, z) 最近的可走格。 */
  function nearestFree(x, z) {
    const [ci, cj] = cellOf(x, z);
    for (let r = 0; r < 40; r++) {
      let best = null;
      let bd = 1e9;
      for (let i = ci - r; i <= ci + r; i++) {
        for (let j = cj - r; j <= cj + r; j++) {
          if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r || !free(i, j)) continue;
          const d = (i - ci) ** 2 + (j - cj) ** 2;
          if (d < bd) {
            bd = d;
            best = [i, j];
          }
        }
      }
      if (best) return best;
    }
    return [ci, cj];
  }

  // Four-way connectivity also covers all legal diagonals: A* forbids cutting blocked corners.
  const [si, sj] = nearestFree(...start);
  const reachable = new Uint8Array(blocked.length);
  const queue = new Int32Array(blocked.length);
  let head = 0, tail = 0;
  function enqueue(i, j) {
    const k = i * NV + j;
    if (free(i, j) && !reachable[k]) {
      reachable[k] = 1;
      queue[tail++] = k;
    }
  }
  enqueue(si, sj);
  while (head < tail) {
    const k = queue[head++], i = Math.floor(k / NV), j = k % NV;
    enqueue(i - 1, j); enqueue(i + 1, j);
    enqueue(i, j - 1); enqueue(i, j + 1);
  }
  for (let k = 0; k < blocked.length; k++) blocked[k] = 1 - reachable[k];

  // 景点落到最近的可走格上
  const sights = SIGHTS.map((s) => {
    const [x, z] = fromValley(s.at[0], s.at[1]);
    const [i, j] = nearestFree(x, z);
    const [cx, cz] = centre(i, j);
    return { ...s, x: cx, z: cz };
  });

  /** A*，八邻域。返回格子中心点序列。 */
  function search(fromX, fromZ, toX, toZ) {
    const [si, sj] = nearestFree(fromX, fromZ);
    const [ti, tj] = nearestFree(toX, toZ);
    const N = NU * NV;
    const g = new Float32Array(N).fill(Infinity);
    const came = new Int32Array(N).fill(-1);
    const closed = new Uint8Array(N);
    const heap = [];
    const push = (k, f) => {
      heap.push([f, k]);
      let n = heap.length - 1;
      while (n > 0) {
        const p = (n - 1) >> 1;
        if (heap[p][0] <= heap[n][0]) break;
        [heap[p], heap[n]] = [heap[n], heap[p]];
        n = p;
      }
    };
    const pop = () => {
      const top = heap[0];
      const last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let n = 0;
        for (;;) {
          const l = 2 * n + 1;
          const r = l + 1;
          let m = n;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === n) break;
          [heap[m], heap[n]] = [heap[n], heap[m]];
          n = m;
        }
      }
      return top[1];
    };
    const hcost = (i, j) => Math.hypot(i - ti, j - tj) * 0.95;
    const s = si * NV + sj;
    const t = ti * NV + tj;
    g[s] = 0;
    push(s, hcost(si, sj));
    const steps = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
    while (heap.length) {
      const k = pop();
      if (closed[k]) continue;
      if (k === t) break;
      closed[k] = 1;
      const i = Math.floor(k / NV);
      const j = k % NV;
      for (const [di, dj, len] of steps) {
        const ni = i + di;
        const nj = j + dj;
        if (!free(ni, nj)) continue;
        if (di && dj && (!free(i + di, j) || !free(i, j + dj))) continue;
        const n = ni * NV + nj;
        const ng = g[k] + len * (cost[n] + 6 * proximity[n]);
        if (ng < g[n]) {
          g[n] = ng;
          came[n] = k;
          push(n, ng + hcost(ni, nj));
        }
      }
    }
    if (came[t] < 0 && t !== s) return null;
    const cells = [];
    for (let k = t; k >= 0; k = came[k]) {
      cells.push(k);
      if (k === s) break;
    }
    cells.reverse();
    return cells.map((k) => centre(Math.floor(k / NV), k % NV));
  }

  // Traverse every grid cell crossed by the segment, including both sides of an exact diagonal corner.
  function clearSegment(a, b, maxProximity = 1) {
    const [u, v] = toValley(...a);
    const [endU, endV] = toValley(...b);
    let [i, j] = cellOf(...a);
    const [ei, ej] = cellOf(...b);
    const du = endU - u, dv = endV - v;
    const si = Math.sign(du), sj = Math.sign(dv);
    const allowed = (i, j) => free(i, j) && proximity[i * NV + j] <= maxProximity;
    while (allowed(i, j)) {
      if (i === ei && j === ej) return true;
      const tu = i === ei ? Infinity : (U0 + (i + Number(si > 0)) * CELL - u) / du;
      const tv = j === ej ? Infinity : (V0 + (j + Number(sj > 0)) * CELL - v) / dv;
      if (Math.abs(tu - tv) < 1e-10 && (!allowed(i + si, j) || !allowed(i, j + sj))) return false;
      if (tu <= tv) i += si;
      if (tv <= tu) j += sj;
    }
    return false;
  }

  /** 两点之间整段可走、且沿途代价不比走路贵太多，才能拉直。 */
  function clearLine(a, b) {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!clearSegment(a, b, 0.18)) return false;
    const n = Math.max(1, Math.ceil(d / (CELL * 0.5)));
    let offPath = 0;
    for (let s = 0; s <= n; s++) {
      const x = a[0] + ((b[0] - a[0]) * s) / n;
      const z = a[1] + ((b[1] - a[1]) * s) / n;
      const [i, j] = cellOf(x, z);
      if (!free(i, j)) return false;
      if (cost[i * NV + j] > 1.8) offPath++;
    }
    // 两端都在土路上时，拉直不能把人拉离土路
    const onRoad = pathDistance(a[0], a[1]) < 1.4 && pathDistance(b[0], b[1]) < 1.4;
    return d < 24 || !onRoad || offPath / (n + 1) < 0.25;
  }

  function pull(points) {
    if (points.length < 3) return points;
    const out = [points[0]];
    let i = 0;
    while (i < points.length - 1) {
      let j = Math.min(points.length - 1, i + 60);
      while (j > i + 1 && !clearLine(points[i], points[j])) j--;
      out.push(points[j]);
      i = j;
    }
    return out;
  }

  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

  function rounded(points) {
    const out = [points[0]];
    for (let i = 1; i + 1 < points.length; i++) {
      const a = points[i - 1], b = points[i], c = points[i + 1];
      const incoming = distance(a, b), outgoing = distance(b, c);
      let corner = [b];
      for (let trim = Math.min(12, incoming * 0.45, outgoing * 0.45); trim >= 0.4; trim /= 2) {
        const start = mix(b, a, trim / incoming), end = mix(b, c, trim / outgoing);
        const curve = [start];
        const steps = Math.ceil(trim * 2);
        for (let j = 1; j <= steps; j++) {
          const t = j / steps;
          curve.push(mix(mix(start, b, t), mix(b, end, t), t));
        }
        if (curve.slice(1).every((p, j) => clearSegment(curve[j], p, 0.35))) {
          corner = curve;
          break;
        }
      }
      out.push(...corner);
    }
    out.push(points[points.length - 1]);
    return out;
  }

  // Keep corner vertices when subdividing so sampling cannot shortcut across a blocked cell.
  function subdivide(points) {
    const out = [points[0]];
    for (let i = 1; i < points.length; i++) {
      const count = Math.ceil(distance(points[i - 1], points[i]));
      for (let j = 1; j <= count; j++) out.push(mix(points[i - 1], points[i], j / count));
    }
    return out;
  }

  /** 从 (x, z) 走到某景点的平滑路线，1 米一点。 */
  function route(x, z, sight) {
    const raw = search(x, z, sight.x, sight.z);
    if (!raw) return null;
    raw[0] = [x, z];
    const points = subdivide(rounded(pull(raw)));
    return points.every((p, i) => !i || clearSegment(points[i - 1], p)) ? points : null;
  }

  /**
   * 景点顺序：由种子决定。每一站从没去过的景点里挑，偏向 60–260 米外、
   * 且和来时方向夹角不太大的那个；全去过一遍后重新开始。
   */
  function planner(seed, from) {
    const random = rng(seed);
    let visited = new Set(['tree']);
    let last = from;
    let heading = null;
    return () => {
      let pool = sights.filter((s) => !visited.has(s.id));
      if (!pool.length) {
        visited = new Set();
        pool = sights.filter((s) => Math.hypot(s.x - last.x, s.z - last.z) > 30);
      }
      const scored = pool.map((s) => {
        const d = Math.hypot(s.x - last.x, s.z - last.z);
        let score = 1 / (1 + Math.abs(d - 160) / 80);
        if (heading) {
          const turn = Math.abs(Math.atan2(Math.sin(Math.atan2(s.x - last.x, s.z - last.z) - heading), Math.cos(Math.atan2(s.x - last.x, s.z - last.z) - heading)));
          score *= 1.2 - turn / Math.PI;
        }
        return [score * (0.6 + 0.8 * random()), s];
      });
      scored.sort((a, b) => b[0] - a[0]);
      const next = scored[0][1];
      visited.add(next.id);
      heading = Math.atan2(next.x - last.x, next.z - last.z);
      last = next;
      return next;
    };
  }

  return { sights, route, planner, canStartAt, clearSegment, blocked, NU, NV, U0, V0, CELL };
}
