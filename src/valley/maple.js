import * as THREE from 'three';

// 专注山谷：枫叶的五个尖裂片和短柄。树上的叶簇与空中单叶共用这笔轮廓。
const OUTLINE = [
  [0, -1], [0.15, -0.69], [0.24, -0.74], [0.20, -0.34],
  [0.59, -0.64], [0.57, -0.42], [0.85, -0.48], [0.72, -0.14],
  [0.94, -0.16], [0.75, 0.07], [0.80, 0.15], [0.47, 0.27],
  [0.56, 0.39], [0.32, 0.48], [0.08, 0.37], [0.05, 0.79],
  [-0.04, 0.82], [-0.08, 0.37], [-0.34, 0.47], [-0.54, 0.36],
  [-0.45, 0.26], [-0.8, 0.13], [-0.71, 0.03], [-0.96, -0.18],
  [-0.71, -0.16], [-0.84, -0.50], [-0.56, -0.41], [-0.58, -0.63],
  [-0.21, -0.34], [-0.27, -0.72], [-0.14, -0.66],
];

function paintLeaf(g, x, y, size, angle, tone) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(size, size);
  g.fillStyle = `rgb(${tone},255,0)`;
  g.beginPath();
  g.moveTo(...OUTLINE[0]);
  for (const point of OUTLINE.slice(1)) g.lineTo(...point);
  g.closePath();
  g.fill();
  g.strokeStyle = `rgb(${Math.max(0, tone - 25)},255,152)`;
  g.lineWidth = 0.045;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(0, 0.40);
  g.lineTo(0, -0.77);
  for (const [tipX, tipY] of [[0.62, -0.37], [-0.60, -0.37], [0.59, 0.10], [-0.57, 0.08]]) {
    g.moveTo(0, 0.24);
    g.quadraticCurveTo(tipX * 0.42, tipY * 0.32, tipX, tipY);
  }
  g.stroke();
  g.restore();
}

export function createMapleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < 22; i++) {
    const angle = i * 2.399963;
    const reach = 93 * Math.sqrt((i + 0.5) / 22);
    paintLeaf(g, 128 + Math.cos(angle) * reach, 128 + Math.sin(angle) * reach,
      16 + (i * 17 % 13), angle + i * 0.17, 144 + (i * 29 % 111));
  }
  paintLeaf(g, 384, 128, 111, 0, 224);
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.anisotropy = 4;
  return texture;
}
