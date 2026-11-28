// 专注山谷：在本地开发预览中自由行走，选一个候选开场起点。
import { createRoam } from '../focus/roam.js';
import './start-picker.css';

export function createStartPicker({ canvas, walker, terrain }) {
  const { canStartAt } = createRoam(terrain);
  const panel = document.createElement('aside');
  panel.className = 'start-picker';
  panel.setAttribute('aria-label', '选择开场起点');
  panel.innerHTML = `
    <h1>选择开场起点</h1>
    <p>方向键或 WASD 移动，按住画面拖动转视角。按 Shift 加速。</p>
    <p class="start-picker-message" role="status"></p>
    <div class="start-picker-actions">
      <button type="button">选这里</button>
      <a target="_blank" rel="noopener" hidden>预览这个起点 ↗</a>
    </div>`;
  const button = panel.querySelector('button');
  const preview = panel.querySelector('a');
  const message = panel.querySelector('[role=status]');

  button.addEventListener('click', () => {
    if (!walker.grounded) {
      message.textContent = '等人物落地后再选。';
      return;
    }
    const x = Number(walker.feet.x.toFixed(2));
    const z = Number(walker.feet.z.toFixed(2));
    if (!canStartAt(x, z)) {
      message.textContent = '这里不适合自动漫游，试试附近的平地或小路。';
      return;
    }
    const url = new URL(location.pathname, location.origin);
    url.searchParams.set('start', `${x},${z}`);
    preview.href = url.href;
    preview.hidden = false;
    message.textContent = `已选起点（${x}，${z}）`;
  });

  canvas.classList.add('start-picking');
  document.body.append(panel);
}
