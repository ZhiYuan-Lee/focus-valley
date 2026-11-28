// 专注山谷：玻璃试色只保存界面偏好，场景光照继续由季节与时刻控制。
const KEY = 'zsg-glass-preview';
export const PALETTES = [
  { id: 'mist', name: '雾蓝', rgb: '87 113 132', card: 60, dock: 60 },
  { id: 'rose', name: '野蔷薇', rgb: '160 131 131', card: 59, dock: 65 },
  { id: 'moss', name: '浅苔', rgb: '96 122 112', card: 61, dock: 67 },
  { id: 'slate', name: '深蓝灰', rgb: '26 35 45', card: 63, dock: 68 },
];

const opacity = (value, fallback) => Number.isFinite(value) ? Math.round(Math.max(0, Math.min(100, value))) : fallback;

export function mountGlassPreview(root, store) {
  const saved = store.get(KEY, {});
  let palette = PALETTES.find(({ id }) => id === saved.palette) ?? PALETTES[0];
  const settings = Object.fromEntries(PALETTES.map(({ id, card, dock }) => {
    const prior = saved.settings?.[id];
    return [id, { card: opacity(prior?.card, card), dock: opacity(prior?.dock, dock) }];
  }));

  const start = root.querySelector('[data-l="start"]');
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'glass-preview-toggle hit';
  toggle.textContent = '玻璃试色';
  toggle.setAttribute('aria-controls', 'glass-preview');
  toggle.setAttribute('aria-expanded', 'false');
  start.append(toggle);

  const preview = document.createElement('div');
  preview.id = 'glass-preview';
  preview.className = 'glass-preview hit';
  preview.hidden = true;
  preview.innerHTML = `
    <section class="glass-tuner" aria-labelledby="glass-tuner-title">
      <header>
        <h2 id="glass-tuner-title">玻璃试色</h2>
        <button type="button" class="glass-tuner-close" aria-label="关闭玻璃试色">×</button>
      </header>
      <div class="glass-palettes" role="group" aria-label="底色方案">
        ${PALETTES.map(({ id, name, rgb }) =>
          `<button type="button" data-glass-palette="${id}" aria-pressed="false"><span class="glass-swatch" style="--swatch:${rgb}" aria-hidden="true"></span>${name}</button>`
        ).join('')}
      </div>
      ${[['card', '设置卡底色'], ['dock', '操作条底色']].map(([kind, name]) => `
        <div class="glass-opacity">
          <label for="glass-opacity-${kind}">${name}不透明度</label><output for="glass-opacity-${kind}"></output>
          <input id="glass-opacity-${kind}" type="range" min="0" max="100" step="1" data-glass-opacity="${kind}" />
        </div>`).join('')}
      <button type="button" class="glass-tuner-reset">恢复本方案默认值</button>
    </section>`;
  start.append(preview);

  const buttons = [...preview.querySelectorAll('[data-glass-palette]')];
  const sliders = [...preview.querySelectorAll('[data-glass-opacity]')];
  const close = preview.querySelector('.glass-tuner-close');
  const commit = () => store.set(KEY, { palette: palette.id, settings });
  function paint() {
    for (const slider of sliders) {
      const kind = slider.dataset.glassOpacity;
      const value = settings[palette.id][kind];
      root.style.setProperty(`--valley-${kind}-tint`, `rgb(${palette.rgb} / ${value}%)`);
      slider.value = value;
      slider.setAttribute('aria-valuetext', `${value}%`);
      slider.parentElement.querySelector('output').value = `${value}%`;
    }
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.glassPalette === palette.id));
  }
  function show(open) {
    preview.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    if (open) buttons.find(button => button.dataset.glassPalette === palette.id)?.focus({ preventScroll: true });
    else toggle.focus({ preventScroll: true });
  }
  toggle.addEventListener('click', () => show(preview.hidden));
  close.addEventListener('click', () => show(false));
  preview.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      show(false);
    }
  });
  for (const [i, button] of buttons.entries()) button.addEventListener('click', () => {
    palette = PALETTES[i];
    paint();
    commit();
  });
  for (const slider of sliders) {
    slider.addEventListener('input', () => {
      settings[palette.id][slider.dataset.glassOpacity] = slider.valueAsNumber;
      paint();
    });
    slider.addEventListener('change', commit);
  }
  preview.querySelector('.glass-tuner-reset').addEventListener('click', () => {
    settings[palette.id] = { card: palette.card, dock: palette.dock };
    paint();
    commit();
  });
  paint();
}
