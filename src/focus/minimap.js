import { t } from './locale.js';
// 专注山谷：俯视小地图。加载时按地形画一次底图（三档平涂明暗 + 湖 + 土路 + 树），
// 完成时在上面画本次轨迹与经过的景点。上方是山谷下游（湖、村庄方向）。
import { fromValley, pathDistance, tarnDistance } from '../valley/world.js';

const DX = 0.6;
const DZ = 0.8;
const toValley = (x, z) => [x * DX + z * DZ, -x * DZ + z * DX];

// 依次为草坡暗、中、亮面，土路，湖水，岸线。
const palettes = {
  春: { terrain: [[155,202,115],[192,224,143],[226,242,180],[255,237,216],[157,216,226],[120,184,177]], paper: [249,248,225], trees: ['#84ae68','#f4c8d8'], ink: '#385835' },
  夏: { terrain: [[108,182,144],[150,211,168],[197,233,194],[248,238,206],[125,201,224],[94,169,180]], paper: [232,246,230], trees: ['#4e9876','#8cc890'], ink: '#24594e' },
  秋: { terrain: [[188,157,112],[213,185,139],[236,214,174],[246,231,204],[169,198,199],[150,168,156]], paper: [244,236,220], trees: ['#ad795a','#d5a16b'], ink: '#694831' },
  冬: { terrain: [[168,190,205],[202,216,226],[233,240,243],[205,203,198],[158,190,211],[145,172,189]], paper: [240,244,247], trees: ['#839aaa','#cddbe1'], ink: '#385668' },
};

export async function createMinimap({ heightAt, trees, reach, scale = 0.75 }) {
  const U0 = -reach, V0 = -reach, U1 = reach, V1 = reach;
  const W = Math.round((V1 - V0) * scale);
  const H = Math.round((U1 - U0) * scale);
  const layers = new Uint8Array(W * H);
  const edges = new Uint8Array(W * H);
  const at = (px, py) => [U1 - (py + 0.5) / scale, V0 + (px + 0.5) / scale];
  let sliceStart = performance.now();
  for (let py = 0; py < H; py++) {
    if (performance.now() - sliceStart > 8) {
      await (globalThis.scheduler?.yield?.() ?? new Promise(resolve => setTimeout(resolve, 0)));
      sliceStart = performance.now();
    }
    for (let px = 0; px < W; px++) {
      const [u, v] = at(px, py);
      const [x, z] = fromValley(u, v);
      const r = Math.hypot(x, z);
      let layer;
      const t = tarnDistance(x, z);
      if (t < 0.86) layer = t > 0.78 ? 5 : 4;
      else if (pathDistance(x, z) < 1.3) layer = 3;
      else {
        // 光从左上来：按坡向分三档
        const e = 3;
        const gx = heightAt(...fromValley(u, v + e)) - heightAt(...fromValley(u, v - e));
        const gy = heightAt(...fromValley(u + e, v)) - heightAt(...fromValley(u - e, v));
        const lit = (-gx * 0.7 + gy * 0.7) / (2 * e);
        layer = lit > 0.06 ? 2 : lit > -0.06 ? 1 : 0;
      }
      // 能走的范围之外，淡进纸色
      const fade = Math.min(1, Math.max(0, (r - (reach - 30)) / 40));
      const pixel = py * W + px;
      layers[pixel] = layer;
      edges[pixel] = Math.round(fade * 255);
    }
  }

  const bases = new Map();
  function baseFor(palette) {
    if (bases.has(palette)) return bases.get(palette);
    const base = document.createElement('canvas');
    base.width = W;
    base.height = H;
    const ctx = base.getContext('2d');
    const img = ctx.createImageData(W, H);
    for (let i = 0; i < layers.length; i++) {
      const color = palette.terrain[layers[i]];
      const fade = edges[i] / 255;
      for (let c = 0; c < 3; c++) img.data[i * 4 + c] = color[c] + (palette.paper[c] - color[c]) * fade;
      img.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    // 树：一团深色加一块受光
    for (const [tx, tz, kind, s] of trees) {
      if (kind > 3) continue;
      if (Math.hypot(tx, tz) > reach + 10) continue;
      const [px, py] = toPixel(tx, tz);
      const rad = (kind === 0 ? 7 : 3.2) * s * scale;
      ctx.fillStyle = palette.trees[0];
      ctx.beginPath();
      ctx.arc(px + rad * 0.15, py + rad * 0.15, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = palette.trees[1];
      ctx.beginPath();
      ctx.arc(px - rad * 0.2, py - rad * 0.2, rad * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }
    bases.set(palette, base);
    return base;
  }

  function toPixel(x, z) {
    const [u, v] = toValley(x, z);
    return [(v - V0) * scale, (U1 - u) * scale];
  }

  /**
   * 画到 out 上：底图 + 轨迹 + 景点。track 为 [x, z] 世界坐标序列。
   * 视野按轨迹自动框住。完成页的横图把山谷下游放在右侧，给路线留出长度。
   */
  function draw(out, track, sights, visited, { pad = 40, crop = true, upto = Infinity, landscape = false, season = '夏' } = {}) {
    const palette = palettes[season] ?? palettes.夏;
    const base = baseFor(palette);
    const o = out.getContext('2d');
    const project = landscape ? (x, z) => {
      const [px, py] = toPixel(x, z);
      return [H - py, px];
    } : toPixel;
    let x0 = 0;
    let y0 = 0;
    let x1 = landscape ? H : W;
    let y1 = landscape ? W : H;
    if (crop && (track.length > 1 || (landscape && track.length))) {
      const ps = track.map(([x, z]) => project(x, z));
      x0 = Math.min(...ps.map((p) => p[0])) - pad;
      x1 = Math.max(...ps.map((p) => p[0])) + pad;
      y0 = Math.min(...ps.map((p) => p[1])) - pad;
      y1 = Math.max(...ps.map((p) => p[1])) + pad;
      // 与输出画布同比例
      const want = out.width / out.height;
      let w = Math.max(x1 - x0, 260 * scale);
      let h = Math.max(y1 - y0, (landscape ? 94 : 260) * scale);
      if (w / h > want) h = w / want;
      else w = h * want;
      const cx = (x0 + x1) / 2;
      const cy = (y0 + y1) / 2;
      const fitX = landscape && w <= H && x0 >= -pad && x1 <= H + pad;
      const fitY = landscape && h <= W && y0 >= -pad && y1 <= W + pad;
      x0 = cx - w / 2;
      y0 = cy - h / 2;
      if (fitX) x0 = Math.min(Math.max(0, x0), H - w);
      if (fitY) y0 = Math.min(Math.max(0, y0), W - h);
      x1 = x0 + w;
      y1 = y0 + h;
    }
    const k = out.width / (x1 - x0);
    o.save();
    o.fillStyle = `rgb(${palette.paper})`;
    o.fillRect(0, 0, out.width, out.height);
    if (landscape) {
      o.save();
      o.translate((H - x0) * k, -y0 * k);
      o.rotate(Math.PI / 2);
      o.drawImage(base, 0, 0, W * k, H * k);
      o.restore();
    } else o.drawImage(base, x0, y0, x1 - x0, y1 - y0, 0, 0, out.width, out.height);
    const map = (x, z) => {
      const [px, py] = project(x, z);
      return [(px - x0) * k, (py - y0) * k];
    };
    // 轨迹：白边 + 深色细线，起点空心圈、终点实心点。upto 只画到第几个点（用于逐笔画出）
    const full = track;
    track = track.slice(0, Math.max(1, Math.min(track.length, Math.ceil(upto))));
    if (track.length > 1) {
      o.lineJoin = o.lineCap = 'round';
      for (const [w, c] of [[Math.max(4, 5 * k), '#f8fbf9'], [Math.max(2, 2.2 * k), palette.ink]]) {
        o.lineWidth = w;
        o.strokeStyle = c;
        o.beginPath();
        track.forEach(([x, z], i) => {
          const [px, py] = map(x, z);
          if (i) o.lineTo(px, py);
          else o.moveTo(px, py);
        });
        o.stroke();
      }
      const [sx, sy] = map(...track[0]);
      const [ex, ey] = map(...track[track.length - 1]);
      o.fillStyle = '#f8fbf9';
      o.strokeStyle = palette.ink;
      o.lineWidth = 2;
      o.beginPath();
      o.arc(sx, sy, 5, 0, Math.PI * 2);
      o.fill();
      o.stroke();
      o.fillStyle = palette.ink;
      o.beginPath();
      o.arc(ex, ey, track.length === full.length ? 5.5 : 3.5, 0, Math.PI * 2);
      o.fill();
    }
    // 景点名：去过的深色，没去过的淡
    const fs = Math.round(landscape ? out.width / 30 : Math.max(11, Math.min(15, out.width / 34)));
    o.font = `${fs}px "PingFang SC","Microsoft YaHei",sans-serif`;
    o.textAlign = 'center';
    for (const s of sights) {
      const [px, py] = map(s.x, s.z);
      if (px < -20 || py < -20 || px > out.width + 20 || py > out.height + 20) continue;
      // 去过、且轨迹已经画到它附近，才算去过
      const near = (landscape || visited.has(s.id)) && track.some(([x, z]) => Math.hypot(x - s.x, z - s.z) < 8);
      if (landscape && !near) continue;
      const been = near;
      const label = t(s.name);
      const margin = Math.ceil(o.measureText(label).width / 2) + 2;
      const labelX = landscape ? Math.max(margin, Math.min(out.width - margin, px)) : px;
      const labelY = landscape ? Math.max(fs + 2, Math.min(out.height - 3, py - 12)) : py - 8;
      o.fillStyle = been ? palette.ink : 'rgba(36,78,67,0.35)';
      o.beginPath();
      o.arc(px, py, been ? 3 : 2, 0, Math.PI * 2);
      o.fill();
      o.lineWidth = 3;
      o.strokeStyle = 'rgba(248,251,249,0.75)';
      o.strokeText(label, labelX, labelY);
      o.fillText(label, labelX, labelY);
    }
    o.restore();
  }

  return { get base() { return baseFor(palettes.夏); }, draw, toPixel };
}
