// 专注山谷：用五片略有错落的圆瓣画一朵花。每次填充给调色留出花心。
export function paintBlossom(context, x, y, radius, angle, petals, centre) {
  context.fillStyle = petals;
  context.beginPath();
  for (let i = 0; i < 5; i++) {
    const direction = angle + i * Math.PI * 2 / 5;
    const reach = radius * (i % 2 === 0 ? 0.51 : 0.45);
    const px = x + Math.cos(direction) * reach;
    const py = y + Math.sin(direction) * reach;
    context.moveTo(px + Math.cos(direction) * radius * 0.51, py + Math.sin(direction) * radius * 0.51);
    context.ellipse(px, py, radius * 0.51, radius * 0.34, direction, 0, Math.PI * 2);
  }
  context.fill();
  context.fillStyle = centre;
  context.beginPath();
  context.ellipse(x, y, radius * 0.17, radius * 0.15, angle, 0, Math.PI * 2);
  context.fill();
}
