import { drawShareQr } from './share-qr.js';
import { bindTemplate, isEnglish, t } from './locale.js';
import { qualityKey, qualityNames } from './quality.js';
import { createSeasonMusic } from './season-music.js';
import { count } from './count.js'; // 专注山谷：匿名计数
// 专注山谷：设置 → 专注漫游 → 完成，完成页可预览和保存分享卡。
// 计时用真实时间，不随帧；标签页隐藏时画面停了，计时照走。
import './focus.css';
import mitLicense from '../../LICENSE?raw';
import upstreamLicenses from '../../LICENCE-NOTES.md?raw';
import { createMinimap } from './minimap.js';
import { createRoam } from './roam.js';
import { mountSurfaceWater } from './surface-water.js';
import { mountGlassPreview, PALETTES } from './glass-preview.js';
import { DEFAULT_ROLE, ROLES } from '../valley/companions/index.js';
import { normalizeSeason, SEASONS } from '../valley/seasons.js';

const TIMES = [
  { hour: 7, name: '清晨', icon: '<path class="time-icon-body" d="M6 16a6 6 0 0 1 12 0"/><path d="M2 16h20M12 2v6m-3-3 3-3 3 3M3 9l2 2m14 0 2-2"/>' },
  { hour: 15.5, name: '午后', icon: '<circle class="time-icon-body" cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>' },
  { hour: 19.5, name: '黄昏', icon: '<path class="time-icon-body" d="M6 17a6 6 0 0 1 12 0"/><path d="M2 17h20M12 2v6m-3-3 3 3 3-3M6 21h12"/>' },
  { hour: 22, name: '夜晚', icon: '<path class="time-icon-body" d="M19.5 15.4A8 8 0 0 1 8.6 4.5a8.3 8.3 0 1 0 10.9 10.9Z"/><path d="M17 3v4m-2-2h4"/>' },
];
const MAX_MINUTES = 180;
const STATS_KEY = 'zsg-focus-stats';
const PACE = 0.52; // 漫步速度：原作走路 1.45 米/秒的约八成，约 1.1 米/秒
const HOLD_MS = 1200; // 长按结束
const SHARE_PALETTES = {
  春: { base: '#956F76', glassStart: '#805F69D0', glassEnd: '#624652EE', ink: '#6b4158', paper: '#fff1f4' },
  夏: { base: '#478774', glassStart: '#387461D0', glassEnd: '#255B50EE', ink: '#264b3a', paper: '#f1f6e7' },
  秋: { base: '#A17A4D', glassStart: '#875F3BD0', glassEnd: '#654931EE', ink: '#793f27', paper: '#fff3df' },
  冬: { base: '#7593A7', glassStart: '#57788CD0', glassEnd: '#3C576DEE', ink: '#304e6a', paper: '#edf5fd' },
};
const VALLEY_RIDGE_PATH = 'M2 20Q10 19 17 9T31 7L45 19 M3 25Q14 25 22 15T36 15L46 23 M10 29Q21 28 28 21T45 28';
const VALLEY_RIDGES = `<path d="${VALLEY_RIDGE_PATH}"/>`;
const BACK_LABEL = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="m7.5 2.5-3.5 3.5 3.5 3.5"/></svg><span>返回</span>';
const damp = (a, b, rate, dt) => b + (a - b) * Math.exp(-rate * dt);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const dampAngle = (a, b, rate, dt) => a + wrap(b - a) * (1 - Math.exp(-rate * dt));
const easeOut = (t) => 1 - (1 - t) ** 3;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

const store = {
  get(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  },
};
const today = () => new Date().toLocaleDateString('sv');
function updateFocusStats(minutes) {
  const update = () => {
    const date = today();
    const previous = store.get(STATS_KEY, null) ?? store.get('zsg-today', null);
    const savedMinutes = Number.isFinite(previous?.minutes) ? Math.max(0, previous.minutes) : 0;
    const savedTotal = Number.isFinite(previous?.totalMinutes) ? Math.max(savedMinutes, previous.totalMinutes) : savedMinutes;
    const sameDay = previous?.date === date;
    const stats = { date, minutes: (sameDay ? savedMinutes : 0) + minutes, totalMinutes: savedTotal + minutes };
    if (minutes > 0) store.set(STATS_KEY, stats);
    return stats;
  };
  return navigator.locks?.request(STATS_KEY, update).catch(update) ?? Promise.resolve(update());
}
const fmt = (ms, round = Math.ceil) => {
  const s = Math.max(0, round(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

export function createFocus({ sounds, canvas, params, quality, changeQuality }) {
  let walker, follow, companions, sky, trees, setHour, setSeason, roam, minimap;

  // ---- 界面 ----------------------------------------------------------------------------------------------------
  const prefs = store.get('zsg-prefs', {});
  const lists = {hour: TIMES.map(t => t.name), role: ROLES, season: SEASONS};
  const choices = {role: lists.role.includes(prefs.role) ? prefs.role : DEFAULT_ROLE, season: normalizeSeason(prefs.season)};
  function picker(key, title) {
    const arc = key === 'hour' ? '<svg class="hour-arc" viewBox="0 0 300 32" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30 Q150 -18 300 30"/></svg>' : '';
    const items = lists[key].map((name, i) => {
      const content = key === 'hour' ? `<svg class="time-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">${TIMES[i].icon}</svg><span class="time-label">${name}</span>` : name;
      return `<span aria-hidden="true">${content}</span>`;
    }).join('');
    return `<section class="picker"><div class="label">${title}</div><div class="track">${arc}<div class="choice-wheel" data-key="${key}" role="slider" tabindex="0" aria-label="${title}" aria-valuemin="1" aria-valuemax="${lists[key].length}">${items}</div></div></section>`;
  }
  function preferenceSlider(key, label, min, max, step) {
    return `<div class="preference-slider"><label for="slider-${key}">${label}</label><output for="slider-${key}"></output>
      <input id="slider-${key}" data-preference="${key}" type="range" min="${min}" max="${max}" step="${step}"></div>`;
  }
  const rise = (i) => `class="rise" style="--i:${i}"`;
  const root = document.createElement('div');
  root.id = 'focus';
  root.innerHTML = `
    <div class="layer" data-l="start">
      <section class="start-panel hit" aria-label="专注山谷">
        <div class="start-brand"><svg aria-hidden="true" class="mark" viewBox="0 0 48 32" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.15">${VALLEY_RIDGES}</svg><span>专注山谷</span></div>
        <div class="welcome-face">
          <p class="valley-verse"><span class="verse-text"></span><cite class="verse-source"></cite></p>
          <button class="breathing-start" data-act="configure">开始专注</button>
        </div>
        <div class="settings-face" hidden>
          <button class="settings-back" data-act="welcome" aria-label="返回开场">${BACK_LABEL}</button>
          <div class="settings-options">
            <label class="goal-wrap"><span class="label">现在想要专注什么事呢？</span><input class="goal" maxlength="30" placeholder="例如：读一本书" /></label>
            <div class="start-duration">
              <div class="label" id="duration-question">想专注多久？（分钟）</div>
              <div class="minute-wheel" role="slider" tabindex="0" aria-labelledby="duration-question" aria-valuemin="1" aria-valuemax="${MAX_MINUTES}" aria-valuenow="25" aria-valuetext="25 分钟">${Array.from({length:MAX_MINUTES}, (_,i) => `<span aria-hidden="true" data-minute="${i+1}">${i+1}</span>`).join('')}</div>
            </div>
            ${picker('hour','山谷时刻')}
            ${picker('role','同行角色')}
            ${picker('season','季节')}
          </div>
          <button class="breathing-start" data-act="go" disabled>开始专注</button>
        </div>
        <div class="done-face" hidden>
          <h2 class="done-status">
            <svg data-f="done-check" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.5 10.3 3.6 3.5 7.4-7.5"/></svg>
            <span data-f="done-eyebrow" role="status"></span>
          </h2>
          <div class="done-summary">
            <div class="done-title"><span data-f="done-num">0</span><small>分钟</small></div>
            <p class="goal-done" data-f="done-goal"></p>
          </div>
          <figure class="map-card">
            <figcaption><span data-f="map-title"></span><span data-f="map-len"></span></figcaption>
            <canvas width="648" height="228" role="img" aria-label="本轮山谷漫游路线"></canvas>
          </figure>
          <dl class="done-totals">
            <div><dt>今日已专注</dt><dd data-f="done-today"></dd></div>
            <div><dt>累计专注</dt><dd data-f="done-total"></dd></div>
          </dl>
          <p class="done-note" data-f="done-note"></p>
          <div class="done-actions">
            <button class="breathing-start" data-act="again">再来一次</button>
            <button class="share-link" data-act="card"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.2" y="5.5" width="15.6" height="13" rx="2"/><circle cx="9" cy="9.6" r="1.25"/><path d="m5 16 4.5-3.8 2.5 2 3.5-3.2 4.2 4"/></svg>生成分享卡</button>
          </div>
        </div>
        <section class="share-face" aria-labelledby="share-heading" hidden>
          <button class="settings-back" data-act="close-card" aria-label="返回完成页">${BACK_LABEL}</button>
          <h2 id="share-heading">分享卡预览</h2>
          <img class="share-image" alt="本轮专注分享卡" width="1080" height="1440" />
          <a class="breathing-start share-save" data-f="save" download="专注山谷.png">保存图片</a>
        </section>
      </section>
    </div>

    <div class="layer" data-l="focus">
      <div class="focus-time fade">
        <svg class="clock-ridges" aria-hidden="true" viewBox="0 0 48 32" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.3">${VALLEY_RIDGES}</svg>
        <div class="clock" role="timer"></div>
        <div class="arrival" role="status"></div>
      </div>
      <div class="progress fade"><i></i></div>
    </div>

    <div class="layer" data-l="paused">
      <div class="shade veil"></div>
      <div class="center">
        <div ${rise(0)}><div class="pause-clock"><span class="num" data-f="paused-num"></span></div></div>
        <div ${rise(1)}><div class="big" role="status">暂停中</div></div>
      </div>
    </div>

    <div class="layer" data-l="done"></div>

    <p class="hint" id="hold-hint">按住按钮或回车键，结束本次专注</p>
    <div class="dock focus-dock at-card hit" role="group" aria-label="山谷操作" hidden inert>
      <button class="session-control" data-act="pause" aria-keyshortcuts="Space" disabled inert><span data-dock-clock>暂停</span><span class="shortcut" aria-hidden="true">（空格）</span></button>
      <button class="hold session-control" data-act="end" aria-describedby="hold-hint" disabled inert><span>长按结束</span></button>
      <button data-act="mute" aria-keyshortcuts="M" aria-pressed="true" title="声音已开启"><span class="sound-wave" aria-hidden="true"><i></i><i></i><i></i><i></i></span>声音<span class="shortcut" aria-hidden="true">（M）</span></button>
      <button data-act="full" aria-keyshortcuts="F">全屏<span class="shortcut" aria-hidden="true">（F）</span></button>
      <button data-act="preferences" aria-keyshortcuts="S" aria-haspopup="dialog" aria-controls="valley-preferences">设置<span class="shortcut" aria-hidden="true">（S）</span></button>
      <button data-act="about" aria-keyshortcuts="I" aria-haspopup="dialog" aria-controls="valley-about">关于<span class="shortcut" aria-hidden="true">（I）</span></button>
    </div>
    <aside class="quality-notice hit" hidden aria-labelledby="quality-title" aria-live="polite">
      <h2 id="quality-title">温馨提示</h2>
      <p>识别到当前画质不稳定，是否切换为流畅画质？</p>
      <div><button class="settings-back" data-quality-accept><span>切换画质</span></button><button class="settings-back" data-quality-dismiss><span>暂不调整</span></button></div>
    </aside>
    <dialog class="about preferences hit" id="valley-preferences" aria-labelledby="preferences-title">
      <header><h2 id="preferences-title">设置</h2><button class="settings-back" data-act="close-preferences" autofocus>${BACK_LABEL}</button></header>
      <div class="preferences-body">
        <section class="pace-section"><div class="pace-heading"><h3><label for="slider-pace">步行速度</label></h3><output for="slider-pace"></output></div><div class="pace-presets">
          ${[50,75,100,125,150].map((value) => `<button data-pace="${value}"><b>×${value / 100}</b></button>`).join('')}
        </div><div class="preference-slider"><input id="slider-pace" data-preference="pace" type="range" min="50" max="150" step="1"></div></section>
        <section><h3>声音</h3>
          <fieldset class="music-options"><legend>配乐模式</legend>
            <div>${[['season','跟随季节'],['custom','自定义']].map(([id,name]) => `<label><input type="radio" name="music-mode" value="${id}"><span>${name}</span></label>`).join('')}</div>
          </fieldset>
          <fieldset class="music-options" data-track-options hidden><legend>曲目</legend>
            <div>${SEASONS.map(name => `<label><input type="radio" name="music-track" value="${name}"><span>${name}</span></label>`).join('')}</div>
          </fieldset>
          ${[['music','背景音乐'],['environment','环境声'],['steps','脚步声']].map(([key,label]) => preferenceSlider(key,label,0,100,1)).join('')}
        </section>
        <section><h3>显示</h3>
          <label class="timer-option">显示计时器<input type="checkbox" role="switch" data-show-timer></label>
          ${preferenceSlider('clockSize','计时器大小',0,100,5)}
          ${preferenceSlider('opacity','界面不透明度',0,100,1)}
          <div role="group" aria-label="界面颜色"><span>界面颜色</span><div class="display-palettes">
            ${PALETTES.map(({id,name,rgb}) => `<button type="button" data-color="${id}"><i style="background:rgb(${rgb})" aria-hidden="true"></i>${name}</button>`).join('')}
          </div></div>
          <fieldset class="music-options" data-quality><legend>画质</legend>
            <div>${Array.from(qualityNames, ([id,name]) => `<label><input type="radio" name="quality" value="${id}"><span>${name}</span></label>`).join('')}</div>
          </fieldset>
          <fieldset class="music-options" data-language-options><legend>界面语言 <small data-auto-language></small></legend>
            <div>${[['auto',window.valleyDesktop ? '跟随系统' : '自适应'],['zh','中文'],['en','English']].map(([id,name]) => `<label><input type="radio" name="language" value="${id}"><span>${name}</span></label>`).join('')}</div>
          </fieldset>
        </section>
      </div>
    </dialog>
    <dialog class="about hit" id="valley-about" aria-labelledby="about-title">
      <header>
        <h2 id="about-title">关于专注山谷</h2>
        <button class="settings-back" data-act="close-about" autofocus>${BACK_LABEL}</button>
      </header>
      <div class="about-columns"><div class="about-content">
        <section>
          <h3>本地数据</h3>
          <p>${window.valleyDesktop ? '专注记录和设置保存在这台电脑上，桌面版不上传使用统计。' : '专注统计保存在当前浏览器。目标用于本轮专注与分享卡，本页不上传个人信息。网站只匿名统计打开、开始和完成专注的次数，以及访问者所在国家和浏览器语言，不保存 IP 地址，不使用 Cookie。'}</p>
        </section>
        <section>
          <h3>山谷的来源</h3>
          <p>山谷、原版旅人和基础动作源自 Blendi（@BlendiByl）在 Patch 上开源的 <a href="https://patch.gg/blendi/painted-valley" target="_blank" rel="noopener noreferrer">painted-valley</a>。原作代码采用 MIT 许可，美术素材采用 CC0 1.0。</p>
        </section>
        <section>
          <h3>我们做了什么</h3>
          <p>我们加入了专注计时、自动漫游、路线与分享卡，也为山谷新增了四季、夜空、同行动物和合成环境声。</p>
        </section>
        <section class="about-links">
          <button type="button" data-reading="range" aria-controls="about-range" aria-expanded="false">漫游范围<span aria-hidden="true"> ›</span></button>
          <button type="button" data-reading="licenses" aria-controls="about-licenses" aria-expanded="false">开源许可<span aria-hidden="true"> ›</span></button>
          <button type="button" data-reading="music" aria-controls="about-music" aria-expanded="false">四季配乐<span aria-hidden="true"> ›</span></button>
        </section>
      </div>
      <div class="about-reader" inert>
        <section id="about-range" hidden><h3 tabindex="-1">漫游范围</h3>
          <p>山谷里约有 0.82 平方公里可供漫游，从起点一路延伸到湖岸、草坡和林间。漫游时，角色会沿可通行的地面行走，绕开水面、陡坡和低矮的灌木。</p>
          <figure class="range-map"><figcaption>虚线内为可漫游的区域。</figcaption><img src="./roaming-valley${isEnglish() ? '-en' : ''}.webp" loading="lazy" width="900" height="900" alt="山谷俯视图：起点位于中央，湖岸在右下方。"></figure>
        </section>
        <section id="about-licenses" hidden><h3 tabindex="-1">开源许可</h3>
            <p>专注山谷新增的网页代码采用 MIT 许可。本项目新增的四季、夜空与同行动物美术采用 CC BY 4.0。感谢 Kenney 的脚步声和 Quaternius 的基础动作（CC0 1.0）、three.js（MIT）和 Rapier（Apache-2.0）。</p>
            <h4>MIT 许可原文</h4><pre data-mit></pre>
            <h4>原作许可明细</h4><pre data-upstream></pre>
        </section>
        <section id="about-music" hidden><h3 tabindex="-1">四季配乐</h3>
            <p>四首配乐由 ZhiYuan Lee 使用 Suno 生成，保留所有权利。你可以在专注山谷网站收听，也可以在通过官方 GitHub Releases 和飞书下载页分发的三个现有 0.1.2 完整安装包内收听。单独分发音轨或用于其他项目须另行许可。</p>
            <ul>
              <li>春 · Cherry Bloss over the Valley</li>
              <li>夏 · Hand-Painted Valley</li>
              <li>秋 · Amber Maple Walk</li>
              <li>冬 · Fresh Snow Absorption</li>
            </ul>
        </section>
      </div></div>
    </dialog>
  `;
  const renderTemplate = bindTemplate(root);
  renderTemplate();
  document.body.append(root);
  const $ = (sel) => root.querySelector(sel);
  const $$ = (sel) => [...root.querySelectorAll(sel)];
  const f = (name) => $(`[data-f="${name}"]`);
  const goalInput = $('.goal');
  const dock = $('.focus-dock');
  const clockAction = $('[data-dock-clock]');
  const clockControl = clockAction.parentElement;
  const endControl = $('[data-act="end"]');
  const soundControl = $('[data-act="mute"]');
  const aboutControl = $('[data-act="about"]');
  $('[data-f="save"]').addEventListener('click', () => count('save-card')); // 专注山谷：匿名计数
  count('open');
  const about = $('#valley-about');
  const preferences = $('#valley-preferences');
  // 专注山谷：LICENSE 按固定列宽手动换行，显示时把段落内的换行合并，版权行仍各占一行
  about.querySelector('[data-mit]').textContent = mitLicense.trim().split(/\n\s*\n/)
    .map((para) => (/^Copyright /m.test(para) ? para : para.replace(/\s*\n\s*/g, ' ')))
    .join('\n\n');
  about.querySelector('[data-upstream]').textContent = upstreamLicenses.trim();
  const wheel = $('.minute-wheel');
  const options = [...wheel.children];
  const minuteWidth = () => options[0].offsetWidth;
  const mapCanvas = $('.map-card canvas');

  // 正计时：数字各占一列，计满 100 分钟时显示第三位分钟数。
  const clockEl = $('.clock');
  clockEl.innerHTML = [0, 1, 2, ':', 3, 4]
    .map((k) => (k === ':' ? '<span class="colon" aria-hidden="true">:</span>' : '<span class="d" aria-hidden="true"><span class="clock-digit-old"></span><span></span></span>'))
    .join('');
  const digits = $$('.clock .d');
  const reduceClockMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const clockRoll = { duration: 420, easing: 'ease-in-out' };
  let clockSecond;
  let clockText;
  function setClockLabel() {
    clockEl.setAttribute('aria-label', isEnglish() ? `Time focused: ${clockText}` : `已专注 ${clockText}`);
  }
  function setClock(ms, animate = false) {
    const second = Math.max(0, Math.floor(ms / 1000));
    if (second === clockSecond) return clockText;
    const roll = animate && second === clockSecond + 1 && !reduceClockMotion.matches;
    clockSecond = second;
    clockText = fmt(ms, Math.floor);
    const value = clockText.replace(':', '');
    const showHundreds = digits[0].hidden && value.length === digits.length;
    digits[0].hidden = value.length < digits.length;
    const padded = value.padStart(digits.length, '0');
    digits.forEach((column, i) => {
      const [outgoing, current] = column.children;
      const previous = current.textContent;
      if (previous === padded[i]) return;
      column.getAnimations({ subtree: true }).forEach((animation) => animation.cancel());
      current.textContent = padded[i];
      if (!roll || !previous || (showHundreds && i === 0)) return;
      outgoing.textContent = previous;
      outgoing.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-0.28em)', opacity: 0 }], clockRoll);
      current.animate([{ transform: 'translateY(0.28em)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], clockRoll);
    });
    setClockLabel();
    return clockText;
  }

  // ---- 状态 ----------------------------------------------------------------------------------------------------
  let state = '';
  let minutes = 25;
  let hour = 15.5; // 页面每次载入时从午后开始。
  const demoSpeed = Number(params.get('speed'));
  const speed = Number.isFinite(demoSpeed) && demoSpeed > 1 ? demoSpeed : 1; // 演示加速只由链接开启
  let muted = false;
  const music = sounds.context ? createSeasonMusic(sounds.context) : null;
  const levels = {};
  const savedLevels = store.get('zsg-controls', {});
  levels.color = PALETTES.find(palette => palette.id === (['sand', 'lilac', 'pebble'].includes(savedLevels.color) ? 'rose' : savedLevels.color))?.id ?? PALETTES[0].id;
  levels.musicMode = savedLevels.musicMode === 'custom' ? 'custom' : 'season';
  levels.musicTrack = SEASONS.includes(savedLevels.musicTrack) ? savedLevels.musicTrack : null;
  const trackOptions = preferences.querySelector('[data-track-options]');
  const selectedMusic = () => levels.musicMode === 'custom' && levels.musicTrack ? levels.musicTrack : choices.season;
  function renderMusicOptions() {
    trackOptions.hidden = levels.musicMode !== 'custom';
    preferences.querySelector(`[name="music-mode"][value="${levels.musicMode}"]`).checked = true;
    trackOptions.querySelector(`[value="${selectedMusic()}"]`).checked = true;
  }
  renderMusicOptions();
  preferences.addEventListener('change', ({target}) => {
    if (!target.matches('[name="music-mode"], [name="music-track"]')) return;
    const previous = selectedMusic();
    if (target.name === 'music-mode') {
      levels.musicMode = target.value;
      if (levels.musicMode === 'custom') levels.musicTrack ??= choices.season;
    } else levels.musicTrack = target.value;
    renderMusicOptions();
    store.set('zsg-controls', levels);
    if (previous !== selectedMusic() && (state === 'focus' || state === 'paused')) {
      music?.select(selectedMusic());
      if (state === 'focus') music?.play();
    }
  });
  const qualityOptions = $('[data-quality]');
  const notice = $('.quality-notice');
  let alreadySuggested = false;
  let pendingNotice = false;
  const cooldownKey = 'zsg-quality-dismissed-at';
  function applyQuality(value) {
    changeQuality(value);
    quality = value;
    qualityOptions.querySelector(`[value="${value}"]`).checked = true;
    try { localStorage.setItem(qualityKey, value); } catch {}
    pendingNotice = false;
    renderNotice();
  }
  qualityOptions.querySelector(`[value="${quality}"]`).checked = true;
  qualityOptions.addEventListener('change', e => applyQuality(e.target.value));
  function renderNotice() {
    notice.hidden = !pendingNotice || !['start','done'].includes(state);
    if (!notice.hidden) alreadySuggested = true;
  }
  function suggestQuality() {
    if (quality === 'low' || alreadySuggested || pendingNotice ||
        Date.now() - store.get(cooldownKey, 0) < 7 * 86400000) return;
    pendingNotice = true;
    renderNotice();
  }
  $('[data-quality-accept]').onclick = () => applyQuality('low');
  $('[data-quality-dismiss]').onclick = () => {
    store.set(cooldownKey, Date.now());
    pendingNotice = false;
    renderNotice();
  };
  const languageOptions = preferences.querySelector('[data-language-options]');
  levels.language = ['zh', 'en'].includes(savedLevels.language) ? savedLevels.language : 'auto';
  languageOptions.querySelector(`[value="${levels.language}"]`).checked = true;
  function refreshLanguage() {
    window.applyValleyLanguage(levels.language);
    languageOptions.querySelector('[data-auto-language]').textContent =
      levels.language === 'auto' ? (isEnglish() ? '(English)' : '（中文）') : '';
    renderTemplate();
    const rangeMap = root.querySelector('.range-map img');
    const mapSource = isEnglish() ? './roaming-valley-en.webp' : './roaming-valley.webp';
    if (rangeMap.getAttribute('src') !== mapSource) rangeMap.setAttribute('src', mapSource);
    paintVerse();
    clockAction.textContent = t(state === 'paused' ? '继续' : '暂停');
    soundControl.title = t(muted ? '声音已关闭' : '声音已开启');
    wheel.setAttribute('aria-valuetext', minutes + ' ' + t('分钟'));
    if (clockText) setClockLabel();
    for (const el of choiceWheels) {
      const value = lists[el.dataset.key][Number(el.getAttribute('aria-valuenow')) - 1];
      if (value) el.setAttribute('aria-valuetext', t(value));
    }
    const arrival = $('.arrival');
    if (arrival.dataset.sight) arrival.textContent = t(arrival.dataset.sight);
    if (state === 'done' || state === 'card') {
      paintSummary(session);
      paintTrack(session);
      if (state === 'card' && sharePhoto) drawShareCard(session, sharePhoto);
    }
    tickClock();
    requestAnimationFrame(placeBars);
  }
  window.addEventListener('languagechange', () => {
    if (levels.language === 'auto') refreshLanguage();
  });
  languageOptions.addEventListener('change', ({target}) => {
    levels.language = target.value;
    store.set('zsg-controls', levels);
    refreshLanguage();
  });
  const timerSwitch = preferences.querySelector('[data-show-timer]');
  timerSwitch.checked = savedLevels.showTimer !== false;
  function applyTimer() {
    levels.showTimer = timerSwitch.checked;
    root.classList.toggle('hide-session-clock', !levels.showTimer);
    // 专注山谷：计时器关掉时，大小滑轨跟着停用。
    const size = preferences.querySelector('[data-preference="clockSize"]');
    size.disabled = !levels.showTimer;
    size.closest('.preference-slider').classList.toggle('is-disabled', !levels.showTimer);
  }
  applyTimer();
  timerSwitch.addEventListener('change', () => {
    applyTimer();
    store.set('zsg-controls', levels);
  });
  const colors = preferences.querySelectorAll('[data-color]');
  function applyGlass() {
    const palette = PALETTES.find(item => item.id === levels.color);
    const tint = `rgb(${palette.rgb} / ${levels.opacity}%)`;
    root.style.setProperty('--valley-card-tint', tint);
    root.style.setProperty('--valley-dock-tint', tint);
    for (const button of colors) button.setAttribute('aria-pressed', button.dataset.color === levels.color);
  }
  for (const button of colors) button.addEventListener('click', () => {
    levels.color = button.dataset.color;
    document.documentElement.dataset.interfaceColor = levels.color;
    applyGlass();
    store.set('zsg-controls', levels);
  });
  const sliders = preferences.querySelectorAll('[data-preference]');
  function applySlider(slider) {
    const key = slider.dataset.preference;
    const value = slider.valueAsNumber;
    levels[key] = value;
    const display = key === 'pace' ? (value / 100).toFixed(2) + '×' : value + '%';
    slider.style.setProperty('--fill', ((value - Number(slider.min)) / (Number(slider.max) - Number(slider.min)) * 100) + '%');
    preferences.querySelector(`output[for="${slider.id}"]`).value = display;
    slider.setAttribute('aria-valuetext', display);
    if (key === 'opacity') applyGlass();
    // 专注山谷：计时器大小 0–100% 线性对应原尺寸的 0.6–1.8 倍，默认 50% 即原尺寸的 1.2 倍。
    else if (key === 'clockSize') root.style.setProperty('--timer-scale', 0.6 + value * 0.012);
    else if (key === 'music') music?.setVolume(value / 100);
    else if (key === 'pace') {
      if (state === 'focus') armWalkingSound();
      for (const preset of preferences.querySelectorAll('[data-pace]')) preset.setAttribute('aria-pressed', Number(preset.dataset.pace) === value);
    } else sounds.setVolume(key, value / 100);
  }
  for (const slider of sliders) {
    const saved = savedLevels[slider.dataset.preference];
    slider.value = Number.isFinite(saved) ? saved : ({ opacity: 60, clockSize: 50 }[slider.dataset.preference] ?? 100);
    applySlider(slider);
    slider.addEventListener('input', () => applySlider(slider));
    slider.addEventListener('change', () => store.set('zsg-controls', levels));
  }
  preferences.addEventListener('close', () => {
    wakeUp();
    (dock.hidden ? $('[data-act="again"]') : $('[data-act="preferences"]')).focus({ preventScroll: true });
  });

  let goal = '';
  let session = null;
  let wakeLock = null;

  // 漫游
  let plan = null;
  let route = null;
  let along = 0;
  let target = null;
  let linger = 0;
  let stuck = { t: 0, x: 0, z: 0, tries: 0 };

  // 天色过渡
  let hourAnim = null;
  let castAt = hour;

  const panel = $('.start-panel');
  const startLayer = $('[data-l="start"]');
  const doneLayer = $('[data-l="done"]');
  const doneFace = $('.done-face');
  const shareFace = $('.share-face');
  let doneScrollTop = 0;
  let startScrollTop = 0;
  const welcome = $('.welcome-face');
  const settings = $('.settings-face');
  const settingsOptions = $('.settings-options');
  const verse = $('.valley-verse');
  const lines = [
    ['一场细雨，就能让草色深上好几分。', '梭罗《瓦尔登湖》'],
    ['我不怕风暴，因为我正在学着驾好自己的船。', '路易莎·梅·奥尔科特《小妇人》'],
    ['其实地上本没有路；走的人多了，也便成了路。', '鲁迅《故乡》'],
    ['想想看，明天是全新的一天，里面还一个错都没犯呢。', '露西·莫德·蒙哥马利《绿山墙的安妮》'],
    ['我们得动手照料自己的园子。', '伏尔泰《老实人》'],
    ['从开头讲起，一直讲到结尾，然后停下来。', '刘易斯·卡罗尔《爱丽丝漫游奇境》'],
    ['走得慢，走得稳，也能赢得比赛。', '伊索寓言《龟兔赛跑》'],
    ['只要花籽发了芽，花园就会活过来。', '弗朗西丝·霍奇森·伯内特《秘密花园》'],
    ['花开了，就像花睡醒了似的。', '萧红《呼兰河传》'],
    ['远处传来收割的声音，那边，一缕青烟从林前的农舍升起。', '肯尼斯·格雷厄姆《柳林风声》'],
    ['“春天快来了，”他说，“你闻到了吗？”', '弗朗西丝·霍奇森·伯内特《秘密花园》'],
    ['远望去，像一朵朵小小的白梅，微雨似的纷纷落着。', '朱自清《绿》'],
    ['海蒂坐在草地上，看着蓝铃花和野蔷薇在最后一抹阳光里发亮。', '约翰娜·施皮里《海蒂》'],
    ['六月的阳光，从朝西的那扇窗里柔柔地涌了进来。', '露西·莫德·蒙哥马利《绿山墙的安妮》'],
    ['山尖全白了，给蓝天镶上一道银边。', '老舍《济南的冬天》'],
    ['她发现了更多刚冒头的浅绿嫩芽，比她原先盼着能找到的还要多。', '弗朗西丝·霍奇森·伯内特《秘密花园》'],
  ];
  let verseIndex = Math.floor(Math.random() * lines.length);
  function paintVerse() {
    const [text, source] = lines[verseIndex];
    verse.querySelector('.verse-text').textContent = t(text);
    verse.querySelector('.verse-source').textContent = '—— ' + t(source);
  }
  paintVerse();
  let verseTimer;
  let verseFade;
  function advanceVerse() {
    verseIndex = (verseIndex + 1) % lines.length;
    paintVerse();
  }
  function rotateVerse() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      advanceVerse();
      return;
    }
    verseFade = verse.animate([{opacity: 1}, {opacity: 0}], {duration: 650, easing: 'ease-in-out', fill: 'forwards'});
    verseFade.onfinish = () => {
      verseFade.cancel();
      advanceVerse();
      verseFade = verse.animate([{opacity: 0}, {opacity: 1}], {duration: 950, easing: 'ease-in-out'});
    };
  }
  function syncWelcome() {
    clearInterval(verseTimer);
    if (verseFade) {
      verseFade.onfinish = null;
      verseFade.cancel();
    }
    if (state === 'start' && !welcome.hidden && !document.hidden) {
      verseTimer = setInterval(rotateVerse, 20000);
    }
    panel.dispatchEvent(new CustomEvent('water-visibility', {detail: state === 'start' || state === 'done' || state === 'card'}));
  }
  let changingFace = false;
  async function configure(open) {
    if (changingFace || open === !settings.hidden) return;
    changingFace = true;
    const outgoing = open ? welcome : settings;
    const incoming = open ? settings : welcome;
    const animate = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const from = panel.getBoundingClientRect().height;
    panel.inert = true;
    try {
      if (animate) {
        await outgoing.animate([{opacity:1}, {opacity:0}], {duration:160, easing:'ease-in'}).finished;
      }
      // Measure within the card: its own height animation already moves the top edge.
      const brandParts = [...panel.querySelector('.start-brand').children];
      const localRect = el => {
        const rect = el.getBoundingClientRect();
        const card = panel.getBoundingClientRect();
        return {x:rect.left-card.left, y:rect.top-card.top, width:rect.width};
      };
      const origins = animate ? brandParts.map(localRect) : [];
      outgoing.hidden = true;
      incoming.hidden = false;
      panel.classList.toggle('configuring', open);
      panel.scrollTop = 0;
      syncWelcome();
      if (open) {
        settingsOptions.scrollTop = 0;
        selectMinute(minutes);
        alignChoices();
      }
      placeBars();
      if (animate) {
        const to = panel.getBoundingClientRect().height;
        const motion = {duration:560, easing:'cubic-bezier(.4,0,.18,1)'};
        const brandMotion = brandParts.map((el, i) => {
          const dest = localRect(el);
          const origin = origins[i];
          const transform = `translate(${origin.x-dest.x}px,${origin.y-dest.y}px) scale(${origin.width/dest.width})`;
          return el.animate([{transform}, {transform:'none'}], motion).finished;
        });
        panel.classList.add('changing-face');
        await Promise.all([
          ...brandMotion,
          panel.animate([{height:from+'px'}, {height:to+'px'}], motion).finished,
          incoming.animate([{opacity:0}, {opacity:0,offset:.2}, {opacity:1}], {duration:560, easing:'ease-out'}).finished,
        ]);
      }
    } finally {
      panel.classList.remove('changing-face');
      panel.inert = false;
      changingFace = false;
    }
    (open ? $('.settings-back') : $('[data-act="configure"]')).focus({preventScroll:true});
  }
  document.addEventListener('visibilitychange', syncWelcome);

  function show(name) {
    const returningFromShare = state === 'card' && name === 'done';
    if (name === 'card') doneScrollTop = panel.scrollTop;
    if (state === 'card' && name !== 'card') sharePhoto = null;
    state = name;
    renderNotice();
    if (name === 'focus') armWalkingSound();
    else sounds.stopStepLoop();
    if (name === 'focus') music?.play();
    else music?.stop();
    const managingSession = name === 'focus' || name === 'paused';
    const atCard = name === 'start' || name === 'done' || name === 'card';
    dock.hidden = dock.inert = !(atCard || managingSession);
    dock.classList.toggle('at-card', atCard);
    clockControl.disabled = endControl.disabled = !managingSession;
    clockControl.inert = endControl.inert = !managingSession;
    clockAction.textContent = t(name === 'paused' ? '继续' : '暂停');
    if (name === 'done' && panel.parentElement !== doneLayer) {
      startScrollTop = settingsOptions.scrollTop;
      doneLayer.append(panel);
      panel.classList.add('completing');
      panel.scrollTop = 0;
    } else if (name === 'start' && panel.parentElement !== startLayer) {
      startLayer.prepend(panel);
      panel.classList.remove('completing');
      if (!settings.hidden) {
        selectMinute(minutes);
        alignChoices();
      }
      settingsOptions.scrollTop = startScrollTop;
    }
    doneFace.hidden = name !== 'done';
    shareFace.hidden = name !== 'card';
    syncWelcome();
    for (const el of $$('.layer')) el.classList.toggle('on', el.dataset.l === (name === 'card' ? 'done' : name));
    if (name === 'card') {
      panel.scrollTop = 0;
      $('[data-act="close-card"]').focus({preventScroll:true});
    } else if (returningFromShare) {
      f('done-num').textContent = String(session.mins);
      paintTrack(session);
      panel.scrollTop = doneScrollTop;
      $('[data-act="card"]').focus({preventScroll:true});
    }
    wakeUp();
    requestAnimationFrame(placeBars);
  }

  /** 分段选择的滑动指示线放到选中项下面。 */
  function placeBars() {
    for (const seg of $$('.seg')) {
      const bar = seg.querySelector('.bar');
      if (!bar) continue;
      const sel = seg.querySelector('.opt.sel');
      if (!sel) {
        bar.style.width = '0px';
        continue;
      }
      const inset = seg.classList.contains('mins') ? 0.18 : 0.1;
      bar.style.left = `${sel.offsetLeft + sel.offsetWidth * inset}px`;
      bar.style.width = `${sel.offsetWidth * (1 - 2 * inset)}px`;
    }
  }

  function paintStart() {
    for (const b of $$('[data-hour]')) b.classList.toggle('sel', Number(b.dataset.hour) === hour);
    placeBars();
  }

  // ---- 计时 ----------------------------------------------------------------------------------------------------
  const elapsed = () => {
    if (!session) return 0;
    const now = session.pausedAt ?? Date.now();
    return (now - session.startAt - session.pausedMs) * speed;
  };

  const desktop = window.valleyDesktop;
  const checkpointKey = 'zsg-desktop-session-v1';
  function checkpoint() {
    if (!desktop || !session || !['focus', 'paused'].includes(state)) return;
    const savedAt = Date.now();
    store.set(checkpointKey, {
      goal, savedAt, session: { ...session, visited: [...session.visited] },
    });
  }
  function scheduleDesktop() {
    desktop?.schedule(session.pausedAt === null
      ? Math.ceil(session.startAt + session.pausedMs + session.total / speed) : null);
    checkpoint();
  }
  function showStart() {
    const saved = desktop && store.get(checkpointKey, null);
    if (!saved?.session) { show('start'); return; }
    const old = saved.session;
    goal = saved.goal;
    session = { ...old, visited: new Set(old.visited), pausedAt: old.pausedAt ?? saved.savedAt };
    plan = roam.planner(session.seed, nearestSight());
    route = null;
    linger = 0;
    music?.select(selectedMusic());
    show('paused');
    f('paused-num').textContent = setClock(Math.min(session.total, elapsed()));
  }
  if (desktop) {
    window.addEventListener('beforeunload', checkpoint);
    setInterval(checkpoint, 15000);
    desktop.onEvent((type, at) => {
      if (type === 'due') tickClock();
      if (type === 'suspend' && state === 'focus') pause(at);
    });
  }

  function begin() {
    if (state !== 'start' || changingFace || settings.hidden || !roam) return;
    readWheel();
    goal = goalInput.value.trim();
    goalInput.blur();
    wheel.blur();
    store.set('zsg-prefs', { minutes, ...choices });
    count('start');
    music?.select(selectedMusic());
    sounds.start();
    chime(0.0001);
    const seed = (Date.now() / 1000) >>> 0;
    session = { seed, season: choices.season, startAt: Date.now(), pausedMs: 0, pausedAt: null, total: minutes * 60000, early: false, track: [], visited: new Set() };
    plan = roam.planner(seed, nearestSight());
    route = null;
    linger = 0;
    record(true);
    setClock(0);
    $('.progress i').style.width = '0%';
    $('.arrival').classList.remove('on');
    show('focus');
    scheduleDesktop();
    keepAwake(true);
  }

  function pause(at = Date.now()) {
    if (state !== 'focus') return;
    holdEnd();
    session.pausedAt = Number.isFinite(at) ? at : Date.now();
    f('paused-num').textContent = setClock(Math.min(session.total, elapsed()));
    show('paused');
    scheduleDesktop();
  }
  function resume() {
    if (state !== 'paused') return;
    holdEnd();
    if (session.pausedAt) session.pausedMs += Date.now() - session.pausedAt;
    session.pausedAt = null;
    sounds.start();
    show('focus');
    scheduleDesktop();
    keepAwake(true);
  }
  function finish(early) {
    if (!session || (state !== 'focus' && state !== 'paused')) return;
    holdEnd();
    if (!session.pausedAt) session.pausedAt = Date.now();
    session.early = early;
    if (desktop) { store.set(checkpointKey, null); desktop.schedule(early ? null : 'completed'); }
    count(early ? 'end-early' : 'complete');
    const done = Math.min(session.total, Math.max(0, elapsed()));
    const mins = Math.round(done / 60000);
    const completed = session;
    const demo = speed > 1;
    const credit = early || demo ? 0 : mins;
    record(true);
    session.mins = mins;
    session.metres = Math.round(trackLength() / 10) * 10;
    session.date = today();
    paintSummary(session);
    show('done');
    updateFocusStats(credit).then(stats => {
      if (session !== completed) return;
      completed.stats = stats;
      paintSummary(completed);
    });
    countUp(f('done-num'), mins, 1400, 380);
    drawTrack(3200, 1200);
    if (!early) chime(0.16);
    keepAwake(false);
  }
  function distanceText(metres) {
    return isEnglish() ? `About ${metres} m` : `约 ${metres} 米`;
  }
  function paintSummary(completed) {
    const { early, metres, stats } = completed;
    f('done-eyebrow').textContent = t(early ? '提前结束' : '专注完成');
    f('done-check').classList.toggle('hidden-mark', early);
    f('done-goal').textContent = early && goal
      ? (isEnglish() ? `“${goal}” — pick it up next time` : `「${goal}」，下次接着来`) : goal;
    f('map-title').textContent = roamTitle(completed);
    f('map-len').textContent = distanceText(metres);
    f('done-note').textContent = !early && speed > 1 ? t('演示计时未计入统计') : '';
    const hours = Math.floor((stats?.totalMinutes ?? 0) / 60);
    f('done-today').innerHTML = stats ? `<strong>${stats.minutes}</strong> ${t('分钟')}` : '';
    f('done-total').innerHTML = stats ? `${hours ? `<strong>${hours}</strong> ${t('小时')} ` : ''}<strong>${stats.totalMinutes % 60}</strong> ${t('分钟')}` : '';
  }
  function countUp(el, to, ms, delay) {
    const completed = session;
    const t0 = performance.now() + delay;
    const step = (now) => {
      if (state !== 'done' || session !== completed) return;
      const t = Math.min(1, Math.max(0, (now - t0) / ms));
      el.textContent = String(Math.round(easeOut(t) * to));
      if (t < 1) requestAnimationFrame(step);
    };
    el.textContent = '0';
    requestAnimationFrame(step);
  }
  /** 轨迹在小地图上一笔笔画出来。 */
  function roamTitle({ season }) {
    return `${t('山谷漫游')} · ${t(season)}`;
  }

  function paintTrack({ track, visited, season }, upto = Infinity) {
    minimap.draw(mapCanvas, track, roam.sights, visited, { landscape: true, upto, season });
  }
  function drawTrack(ms, delay) {
    const completed = session;
    const t0 = performance.now() + delay;
    const n = completed.track.length;
    paintTrack(completed, 1);
    const step = (now) => {
      if (session !== completed || state !== 'done') return;
      const t = Math.min(1, Math.max(0, (now - t0) / ms));
      paintTrack(completed, 1 + easeInOut(t) * (n - 1));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function backToStart() {
    session = null;
    goal = '';
    goalInput.value = '';
    $('.share-image').removeAttribute('src');
    f('save').removeAttribute('href');
    paintStart();
    show('start');
  }

  // ---- 漫游 ----------------------------------------------------------------------------------------------------
  function nearestSight() {
    let best = roam.sights[0];
    for (const s of roam.sights) if (Math.hypot(s.x - walker.feet.x, s.z - walker.feet.z) < Math.hypot(best.x - walker.feet.x, best.z - walker.feet.z)) best = s;
    return best;
  }

  function nextLeg() {
    target = plan();
    route = roam.route(walker.feet.x, walker.feet.z, target);
    along = 0;
    stuck = { t: 0, x: walker.feet.x, z: walker.feet.z, tries: 0 };
    if (!route) linger = 1;
  }

  const still = { move: { x: 0, y: 0 }, walk: true, sprint: false, strafe: false, jump: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard' };
  /** 每帧：给人物的“摇杆”。 */
  function steer(dt) {
    if (state !== 'focus' || !companions.canWalk) return still;
    if (linger > 0) {
      linger -= dt;
      return still;
    }
    if (!route) {
      nextLeg();
      if (!route) return still;
    }
    const fx = walker.feet.x;
    const fz = walker.feet.z;
    // 找沿线最近点（只往前找），再沿可通行的路线前瞻
    let best = along;
    let bd = Infinity;
    for (let i = along; i < Math.min(route.length, along + 20); i++) {
      const d = Math.hypot(route[i][0] - fx, route[i][1] - fz);
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    along = best;
    const end = route[route.length - 1];
    if (Math.hypot(end[0] - fx, end[1] - fz) < 2.2) {
      arrive();
      return still;
    }
    const feet = [fx, fz];
    let aim = along;
    let ahead = 0;
    const walkMultiplier = 0.8 * levels.pace / 100; // 显示 1× 对应原来的 0.8×。
    const lookDistance = 2.5 + 2 * walkMultiplier;
    while (aim + 1 < route.length && ahead < lookDistance) {
      const next = route[aim + 1];
      if (!roam.clearSegment(feet, next)) break;
      ahead += Math.hypot(next[0] - route[aim][0], next[1] - route[aim][1]);
      aim++;
    }
    const [tx, tz] = route[aim];
    const beyond = route[Math.min(aim + 4, route.length - 1)];
    const ax = tx - fx, az = tz - fz, bx = beyond[0] - tx, bz = beyond[1] - tz;
    const norm = Math.hypot(ax, az) * Math.hypot(bx, bz);
    const bend = norm > 0.01 ? 1 - Math.max(0, Math.min(1, (ax * bx + az * bz) / norm)) : 0;
    let dx = tx - fx;
    let dz = tz - fz;
    const len = Math.hypot(dx, dz) || 1;
    dx /= len;
    dz /= len;
    // 卡住了：4 秒挪不到 0.5 米就从当前位置重新寻路，两次不行换下一个景点
    stuck.t += dt;
    if (stuck.t > 4) {
      if (Math.hypot(fx - stuck.x, fz - stuck.z) < 0.5) {
        stuck.tries++;
        if (stuck.tries > 2) nextLeg();
        else {
          route = roam.route(fx, fz, target);
          along = 0;
        }
      }
      stuck.t = 0;
      stuck.x = fx;
      stuck.z = fz;
    }
    const cy = follow.yaw;
    const sx = Math.sin(cy);
    const cz = Math.cos(cy);
    const pace = PACE * (1 - 0.3 * bend);
    return { ...still, walkMultiplier, move: { x: (dx * -cz + dz * sx) * pace, y: (dx * sx + dz * cz) * pace } };
  }

  function arrive() {
    session.visited.add(target.id);
    route = null;
    linger = 6; // 到了景点停一停
    announce(target.name);
  }

  function trackLength() {
    let d = 0;
    const t = session.track;
    for (let i = 1; i < t.length; i++) d += Math.hypot(t[i][0] - t[i - 1][0], t[i][1] - t[i - 1][1]);
    return d;
  }
  function record(force) {
    if (!session) return;
    const t = session.track;
    const p = [walker.feet.x, walker.feet.z];
    const last = t[t.length - 1];
    if (force || !last || Math.hypot(p[0] - last[0], p[1] - last[1]) > 2) t.push(p);
  }

  // ---- 每帧 ----------------------------------------------------------------------------------------------------

  // 开场、完成和分享预览时，镜头随鼠标轻轻偏转。
  const mouse = { x: 0, y: 0 };
  const par = { yaw: 0, pitch: 0 };
  addEventListener('mousemove', (e) => {
    mouse.x = (e.clientX / innerWidth) * 2 - 1;
    mouse.y = (e.clientY / innerHeight) * 2 - 1;
  });
  function parallax(dt) {
    const on = state === 'start' || state === 'done' || state === 'card';
    const yaw = on ? -mouse.x * 0.09 : 0;
    const pitch = on ? mouse.y * 0.035 : 0;
    const ny = damp(par.yaw, yaw, 2.2, dt);
    const np = damp(par.pitch, pitch, 2.2, dt);
    follow.yaw += ny - par.yaw;
    follow.pitch += np - par.pitch;
    par.yaw = ny;
    par.pitch = np;
  }
  function armWalkingSound() {
    const interval = companions.stepLength / (1.1 * levels.pace / 100);
    sounds.armStepLoop(interval, companions.stepVolume, (session.total - elapsed()) / (1000 * speed));
  }
  function before(dt) {
    if (state === 'focus' && !document.hidden) sounds.stepHeartbeat(linger, companions.stepVolume);
    if (state === 'focus') record(false);
    // 天色平滑过渡（约 2 秒），树影隔一小段重画一次
    if (hourAnim) {
      hourAnim.t = Math.min(1, hourAnim.t + dt / hourAnim.ms);
      const h = hourAnim.from + (hourAnim.to - hourAnim.from) * easeInOut(hourAnim.t);
      sky.setHour(h, true);
      if (Math.abs(h - castAt) > 0.12 || hourAnim.t === 1) {
        trees.cast(sky.sunDir);
        castAt = h;
      }
      if (hourAnim.t === 1) {
        setHour(hourAnim.to);
        hourAnim = null;
      }
    }
    const seated = state === 'paused' || state === 'done' || state === 'card';
    companions.setResting(seated, Math.atan2(sky.sunDir.x, sky.sunDir.z));
    // 镜头
    const lingering = state === 'focus' && linger > 0;
    if (state === 'start') {
      follow.yaw -= (dt * Math.PI * 2) / 120; // 俯视时顺时针绕人物，约 2 分钟一圈
    } else if (state === 'paused' || state === 'done' || state === 'card') {
      follow.yaw = dampAngle(follow.yaw, (companions.yaw ?? walker.yaw) + Math.PI - 0.85, 0.45, dt); // 转到侧前方看他
    } else if (lingering) {
      follow.yaw = dampAngle(follow.yaw, walker.yaw + 0.5, 0.25, dt); // 到站：镜头稍稍偏开，看看风景
    } else {
      follow.yaw = dampAngle(follow.yaw, walker.yaw, 0.6, dt);
    }
    parallax(dt);
    // 选角时把窄屏预览移到卡片下方。其他页面沿用主线构图。
    const rolePreview = innerWidth <= 500 && state === 'start' && !settings.hidden;
    const want = rolePreview ? 10.6 : state === 'focus' ? 6.6 : state === 'start' ? 6.2 : 5;
    const framing = want * companions.distance;
    follow.want = damp(follow.want, framing, rolePreview ? 2.2 : 0.6, dt);
    follow.lift = damp(follow.lift, rolePreview ? (framing + 6) * 0.315 : 0.85, 2.6, dt);
    follow.targetHeight = damp(follow.targetHeight, companions.target, 2.4, dt);
    // 开场与完成页都为左侧卡片留出空间。
    const leftPanel = state === 'start' || state === 'done' || state === 'card';
    const side = leftPanel ? -2.2 : state === 'paused' ? 2.8 : 0.95;
    follow.side = damp(follow.side, rolePreview ? 0.50 : side, rolePreview ? 2.5 : 0.8, dt);
  }
  function tickClock() {
    if (state === 'focus' || state === 'paused') {
      const spent = Math.min(session.total, Math.max(0, elapsed()));
      const time = setClock(spent, state === 'focus');
      $('.progress i').style.width = `${(spent / session.total) * 100}%`;
      document.title = `${time} · ${t('专注山谷')}`;
      if (state === 'focus' && spent >= session.total) finish(false);
    } else document.title = t('专注山谷');
  }
  setInterval(tickClock, 250);

  // ---- 分享卡 --------------------------------------------------------------------------------------------------
  let wantShot = null;
  function after() {
    if (!wantShot) return;
    const cb = wantShot;
    wantShot = null;
    cb(canvas);
  }
  let sharePhoto = null;
  function makeCard() {
    if (state !== 'done' || !session || wantShot) return;
    const completed = session;
    wantShot = (src) => {
      if (state !== 'done' || session !== completed) return;
      const photo = document.createElement('canvas');
      photo.width = 1080;
      photo.height = 750;
      const scale = Math.max(photo.width / src.width, photo.height / src.height);
      const sw = photo.width / scale;
      const sh = photo.height / scale;
      photo.getContext('2d').drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2,
        sw, sh, 0, 0, photo.width, photo.height);
      sharePhoto = photo;
      drawShareCard(completed, photo);
      count('share-card');
      show('card');
    };
  }
  function drawShareCard(completed, photo) {
    const W = photo.width;
    const H = 1440;
    const photoHeight = photo.height;
    const palette = SHARE_PALETTES[normalizeSeason(completed.season)];
    const card = document.createElement('canvas');
    card.width = W;
    card.height = H;
    const g = card.getContext('2d');
    g.fillStyle = palette.base;
    g.fillRect(0, 0, W, H);
    g.drawImage(photo, 0, 0);
    const fade = g.createLinearGradient(0, photoHeight - 90, 0, photoHeight);
    fade.addColorStop(0, palette.base + '00');
    fade.addColorStop(1, palette.base);
    g.fillStyle = fade;
    g.fillRect(0, photoHeight - 90, W, 90);

    const inset = 82;
    const right = W - inset;
    const panelTop = 621;
    const panelBottom = H - 40;
    const glass = g.createLinearGradient(40, panelTop, W - 40, panelBottom);
    glass.addColorStop(0, palette.glassStart);
    glass.addColorStop(1, palette.glassEnd);
    g.beginPath();
    g.roundRect(40, panelTop, W - 80, panelBottom - panelTop, 40);
    g.fillStyle = glass;
    g.fill();
    g.strokeStyle = 'rgba(248, 255, 248, 0.55)';
    g.lineWidth = 2;
    g.stroke();

    const font = '"Songti SC","STSong",serif';
    g.fillStyle = '#fbfff9';
    g.font = `400 37px ${font}`;
    g.fillText(t('专注山谷'), inset + 88, 703);
    g.save();
    g.translate(inset, 660);
    g.scale(1.45, 1.45);
    g.strokeStyle = g.fillStyle;
    g.lineWidth = 1.15;
    g.lineCap = 'round';
    g.stroke(new Path2D(VALLEY_RIDGE_PATH));
    g.restore();
    g.textAlign = 'right';
    g.font = `400 32px ${font}`;
    g.fillText(completed.date.replace(/-/g, '.'), right, 703);
    const qrSize = drawShareQr(g, right, 738, palette);
    const qrLeft = right - qrSize;
    g.fillStyle = '#fbfff9';
    g.textAlign = 'center';
    g.font = '21px sans-serif';
    g.fillText(isEnglish() ? 'Take a walk' : '来山谷走走', qrLeft + qrSize / 2, 897);
    g.textAlign = 'left';
    g.font = `400 144px ${font}`;
    const duration = String(completed.mins);
    g.fillText(duration, inset, 840);
    const durationWidth = g.measureText(duration).width;
    g.font = `400 38px ${font}`;
    const unitX = inset + durationWidth + 17;
    const unit = t('分钟');
    g.fillText(unit, unitX, 840);
    const statusX = unitX + g.measureText(unit).width + 32;
    g.font = `400 30px ${font}`;
    g.fillText(t(completed.early ? '提前结束' : '专注完成'), statusX, 840);
    g.font = `400 38px ${font}`;
    for (const [i, line] of wrapText(g, goal, qrLeft - inset - 20).slice(0, 2).entries()) {
      g.fillText(line, inset, 897 + 44 * i);
    }

    const map = document.createElement('canvas');
    map.width = right - inset;
    map.height = Math.round(map.width * mapCanvas.height / mapCanvas.width);
    minimap.draw(map, completed.track, roam.sights, completed.visited, { landscape: true, season: completed.season });
    const mapTop = 965;
    g.save();
    g.beginPath();
    g.roundRect(inset, mapTop, map.width, map.height, 20);
    g.clip();
    g.drawImage(map, inset, mapTop);
    g.restore();
    g.font = `400 34px ${font}`;
    g.fillText(roamTitle(completed), inset, 1348);
    g.textAlign = 'right';
    g.fillText(distanceText(completed.metres), right, 1348);

    const url = card.toDataURL('image/png');
    $('.share-image').src = url;
    f('save').href = url;
  }
  function wrapText(g, text, width) {
    const out = [];
    let line = '';
    for (const ch of text) {
      if (g.measureText(line + ch).width > width) {
        out.push(line);
        line = ch;
      } else line += ch;
    }
    if (line) out.push(line);
    return out;
  }

  // 卡片随鼠标轻轻转动
  function tilt(el, max) {
    el.addEventListener('mousemove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty('--ry', `${x * max}deg`);
      el.style.setProperty('--rx', `${-y * max}deg`);
    });
    el.addEventListener('mouseleave', () => {
      el.style.setProperty('--ry', '0deg');
      el.style.setProperty('--rx', '0deg');
    });
  }
  tilt($('.map-card'), 8);

  // ---- 声音、常亮、全屏 ----------------------------------------------------------------------------------------
  let actx = null;
  function chime(volume) {
    if (muted) return;
    try {
      actx ??= new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      const t = actx.currentTime;
      for (const [freq, at] of [[659.25, 0], [987.77, 0.18], [1318.5, 0.36]]) {
        const o = actx.createOscillator();
        const gn = actx.createGain();
        o.type = 'sine';
        o.frequency.value = freq;
        gn.gain.setValueAtTime(0, t + at);
        gn.gain.linearRampToValueAtTime(volume * (at ? 0.7 : 1), t + at + 0.02);
        gn.gain.exponentialRampToValueAtTime(0.0001, t + at + 2.6);
        o.connect(gn).connect(actx.destination);
        o.start(t + at);
        o.stop(t + at + 2.7);
      }
    } catch {}
  }
  async function keepAwake(on) {
    try {
      if (on && !wakeLock && navigator.wakeLock) wakeLock = await navigator.wakeLock.request('screen');
      if (!on && wakeLock) {
        await wakeLock.release();
        wakeLock = null;
      }
    } catch {}
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && session && !session.pausedAt) {
      wakeLock = null;
      keepAwake(true);
    }
  });
  const fullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch?.(() => {});
  const toggleMute = () => {
    muted = !muted;
    sounds.mute(muted);
    music?.mute(muted);
    soundControl.setAttribute('aria-pressed', String(!muted));
    soundControl.title = t(muted ? '声音已关闭' : '声音已开启');
  };

  let arrivalTimer = 0;
  function announce(text) {
    const el = $('.arrival');
    el.dataset.sight = text;
    el.textContent = t(text);
    el.classList.add('on');
    clearTimeout(arrivalTimer);
    arrivalTimer = setTimeout(() => el.classList.remove('on'), 4200);
  }

  // 鼠标静止 3 秒，专注中只剩时间和进度线
  let idleTimer = 0;
  const mouseIdle = matchMedia('(hover: hover) and (pointer: fine)');
  function wakeUp() {
    root.classList.remove('idle');
    clearTimeout(idleTimer);
    if (state === 'focus' && mouseIdle.matches)
      idleTimer = setTimeout(() => {
        if (holding) return;
        root.classList.add('idle');
      }, 3000);
  }
  addEventListener('mousemove', wakeUp);

  // 长按结束
  let holding = null;
  const holdHint = $('#hold-hint');
  function holdStart() {
    if (holding || endControl.disabled || preferences.open || about.open) return;
    wakeUp();
    endControl.classList.add('holding');
    holdHint.classList.add('on');
    holding = setTimeout(() => {
      finish(true);
    }, HOLD_MS);
  }
  function holdEnd() {
    if (!holding) return;
    clearTimeout(holding);
    holding = null;
    endControl.classList.remove('holding');
    holdHint.classList.remove('on');
    wakeUp();
  }
  endControl.addEventListener('pointerdown', (e) => { if (e.isPrimary && e.button === 0) holdStart(); });
  for (const event of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) endControl.addEventListener(event, holdEnd);
  endControl.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (!e.repeat) holdStart();
  });
  endControl.addEventListener('keyup', (e) => { if (e.key === 'Enter') holdEnd(); });
  addEventListener('blur', holdEnd);

  const readingButtons = [...about.querySelectorAll('[data-reading]')];
  const reader = about.querySelector('.about-reader');
  function selectReading(key) {
    const previous = readingButtons.find(b => b.getAttribute('aria-expanded') === 'true');
    for (const button of readingButtons) {
      const selected = button.dataset.reading === key;
      button.setAttribute('aria-expanded', String(selected));
      about.querySelector('#' + button.getAttribute('aria-controls')).hidden = !selected;
    }
    reader.inert = !key;
    about.classList.toggle('reading', Boolean(key));
    reader.scrollTop = 0;
    if (key) reader.querySelector('section:not([hidden]) h3').focus({ preventScroll: true });
    else if (about.open) previous?.focus({ preventScroll: true });
  }
  for (const button of readingButtons) {
    button.addEventListener('click', () => selectReading(button.getAttribute('aria-expanded') === 'true' ? null : button.dataset.reading));
  }

  function openAbout() {
    if (about.open || dock.hidden) return;
    holdEnd();
    about.querySelector('.about-content').scrollTop = 0;
    selectReading(null);
    about.showModal();
  }
  about.addEventListener('close', () => {
    wakeUp();
    (dock.hidden ? $('[data-act="again"]') : aboutControl).focus({ preventScroll: true });
  });

  // ---- 操作 ----------------------------------------------------------------------------------------------------
  function pickHour(h) {
    if (h === hour && !hourAnim) return;
    if (sky) hourAnim = { from: sky.hour, to: h, t: 0, ms: 2.2 };
    hour = h;
    paintStart();
  }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.hour) pickHour(Number(b.dataset.hour));
    const act = b.dataset.act;
    if (act === 'configure') configure(true);
    if (act === 'welcome') configure(false);
    if (act === 'go') begin();
    if (act === 'pause') (state === 'paused' ? resume : pause)();
    if (act === 'again') backToStart();
    if (act === 'card') makeCard();
    if (act === 'close-card') show('done');
    if (act === 'preferences') {
      holdEnd();
      preferences.showModal();
    }
    if (act === 'close-preferences') preferences.close();
    if (b.dataset.pace) {
      const slider = $('#slider-pace');
      slider.value = b.dataset.pace;
      applySlider(slider);
      store.set('zsg-controls', levels);
    }
    if (act === 'about') openAbout();
    if (act === 'close-about') {
      if (about.classList.contains('reading')) selectReading(null);
      else about.close();
    }
    if (act === 'mute') toggleMute();
    if (act === 'full') fullscreen();
  });
  function readWheel() {
    const width = minuteWidth();
    if (!width) return;
    const position = wheel.scrollLeft / width;
    minutes = Math.min(MAX_MINUTES, Math.max(1, Math.round(position) + 1));
    // Only the numbers in view need a new scale as the centre passes between them.
    for (let i = Math.max(0, minutes-5); i < Math.min(options.length, minutes+4); i++) {
      const weight = Math.max(0, 1-Math.abs(i-position));
      options[i].style.transform = `scale(${1 + weight * 1.6})`;
    }
    wheel.setAttribute('aria-valuenow', minutes);
    wheel.setAttribute('aria-valuetext', minutes + ' ' + t('分钟'));
  }
  function selectMinute(value) {
    wheel.scrollLeft = (Math.max(1, Math.min(MAX_MINUTES, value))-1) * minuteWidth();
    readWheel();
  }
  wheel.addEventListener('scroll', readWheel, {passive:true});
  wheel.addEventListener('click', event => {
    if (event.target.dataset.minute) selectMinute(Number(event.target.dataset.minute));
  });
  let wheelDelta = 0;
  let lastWheelAt = 0;
  wheel.addEventListener('wheel', event => {
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    event.preventDefault();
    if (event.timeStamp-lastWheelAt > 180 || Math.sign(event.deltaY)!==Math.sign(wheelDelta)) wheelDelta = 0;
    lastWheelAt = event.timeStamp;
    wheelDelta += event.deltaY * (event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? wheel.clientWidth : 1);
    if (Math.abs(wheelDelta) >= 30) {
      selectMinute(minutes + Math.sign(wheelDelta));
      wheelDelta = 0;
    }
  }, {passive:false});
  wheel.addEventListener('keydown', event => {
    const targets = {ArrowLeft:minutes-1, ArrowDown:minutes-1, ArrowRight:minutes+1, ArrowUp:minutes+1, Home:1, End:MAX_MINUTES};
    if (event.key in targets) {
      event.preventDefault();
      selectMinute(targets[event.key]);
    }
  });
  const choiceWheels = $$('.choice-wheel');
  function paintChoice(el) {
    if (!el.clientWidth) return;
    const pos = el.scrollLeft * 3 / el.clientWidth;
    const key = el.dataset.key;
    const index = Math.max(0, Math.min(el.children.length-1, Math.round(pos)));
    [...el.children].forEach((item,i) => {
      const distance = Math.abs(i - pos);
      const weight = Math.max(0, 1 - distance);
      item.style.setProperty('--size', 1 + .2 * weight);
      if (key === 'hour') {
        // Match the SVG arc: 24px below its crest at either edge, 1.5 steps from center.
        const offset = Math.min(distance / 1.5, 1);
        item.style.setProperty('--arc-offset', `${24 * offset ** 2}px`);
      }
      item.classList.toggle('current', i === index);
    });
    el.setAttribute('aria-valuenow', index+1);
    el.setAttribute('aria-valuetext', t(lists[key][index]));
    if (key === 'hour') {
      if (TIMES[index].hour !== hour) pickHour(TIMES[index].hour);
    } else {
      const choice = lists[key][index];
      if (choices[key] === choice) return;
      choices[key] = choice;
      if (key === 'role') companions?.select(choice);
      if (key === 'season') {
        setSeason?.(choice);
        store.set('zsg-prefs', { minutes, ...choices });
      }
    }
  }
  function alignChoices() {
    for (const el of choiceWheels) {
      const key = el.dataset.key;
      const index = key === 'hour' ? TIMES.findIndex(t => t.hour === hour) : lists[key].indexOf(choices[key]);
      el.scrollLeft = Math.max(0,index)*el.clientWidth/3;
      paintChoice(el);
    }
  }
  for (const el of choiceWheels) {
    const jump = i => el.scrollTo({left:i*el.clientWidth/3,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    el.addEventListener('scroll', () => paintChoice(el), {passive:true});
    el.addEventListener('click', e => {
      const item = e.target.closest('.choice-wheel > span');
      if (item) jump([...el.children].indexOf(item));
    });
    let lastStep = -Infinity;
    el.addEventListener('wheel', e => {
      if (Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
      e.preventDefault();
      if (e.timeStamp-lastStep < 180) return;
      lastStep = e.timeStamp;
      jump(Math.round(el.scrollLeft*3/el.clientWidth)+Math.sign(e.deltaY));
    }, {passive:false});
    el.addEventListener('keydown', e => {
      const i = Number(el.getAttribute('aria-valuenow'))-1;
      const keys = {ArrowLeft:i-1, ArrowRight:i+1, Home:0, End:el.children.length-1};
      if (e.key in keys) { e.preventDefault(); jump(keys[e.key]); }
    });
  }
  for (const el of [wheel, ...choiceWheels]) {
    let origin, suppress;
    el.addEventListener('pointerdown', e => {
      suppress = false;
      if (e.pointerType === 'mouse' && e.button === 0) origin = {x:e.clientX,left:el.scrollLeft};
    });
    el.addEventListener('pointermove', e => {
      if (!origin || !e.buttons) { origin = null; return; }
      const dx = e.clientX-origin.x;
      if (!suppress && Math.abs(dx)<4) return;
      el.setPointerCapture(e.pointerId);
      suppress = true;
      el.classList.add('dragging');
      el.scrollLeft = origin.left-dx;
    });
    const finish = () => { origin = null; el.classList.remove('dragging'); };
    el.addEventListener('pointerup',finish);
    el.addEventListener('pointercancel',finish);
    el.addEventListener('click',e => { if (suppress) { e.stopImmediatePropagation(); suppress=false; } },true);
  }
  addEventListener('resize', () => {
    placeBars();
    if (wheel.clientWidth) { selectMinute(minutes); alignChoices(); }
  });
  // Keep actual focus for dialog return and Tab order. Only shortcut-driven
  // transitions skip the ring; explicit keyboard navigation restores it.
  const shortcutKeys = new Set(['KeyS', 'KeyI', 'KeyM', 'KeyF', 'Space', 'Escape']);
  addEventListener('pointerdown', () => root.classList.remove('shortcut-focus'), true);
  addEventListener('keydown', (e) => {
    if (e.key === 'Tab' || e.key === 'Enter' || e.key.startsWith('Arrow')) {
      root.classList.remove('shortcut-focus');
    }
  }, true);
  addEventListener('keydown', (e) => {
    if (e.target.closest?.('.glass-preview, .glass-preview-toggle')) return;
    const dialogShortcut = (preferences.open && e.code === 'KeyS') || (about.open && e.code === 'KeyI');
    const inDialog = preferences.open || about.open;
    if (shortcutKeys.has(e.code) && !e.defaultPrevented && !e.ctrlKey && !e.metaKey && !e.altKey && !e.isComposing &&
        (inDialog ? dialogShortcut || e.code === 'Escape' : document.activeElement?.tagName !== 'INPUT')) {
      root.classList.add('shortcut-focus');
    }
    if (preferences.open) {
      if (e.code === 'KeyS' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) preferences.close();
      return;
    }
    if (about.open) {
      if (e.code === 'KeyI' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) about.close();
      return;
    }
    if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (document.activeElement?.tagName === 'INPUT') {
      if (e.code === 'Enter' && state === 'start') begin();
      if (e.code === 'Escape') document.activeElement.blur();
      return;
    }
    if (e.code === 'Space' && (state === 'start' || state === 'focus' || state === 'paused')) {
      e.preventDefault();
      if (e.repeat) return;
      if (state === 'start') {
        if (settings.hidden) configure(true);
        else begin();
      }
      else if (state === 'focus') pause();
      else if (state === 'paused') resume();
    }
    if (e.code === 'Escape' && state === 'start' && !settings.hidden) configure(false);
    if (e.code === 'KeyF' && !e.repeat) fullscreen();
    if (e.code === 'KeyM' && !e.repeat) toggleMute();
    if (e.code === 'KeyS' && !e.repeat && !dock.hidden) $('[data-act="preferences"]').click();
    if (e.code === 'KeyI' && !e.repeat) openAbout();
    if (e.code === 'Escape' && state === 'card') show('done');
  });

  if (params.has('glass-preview')) mountGlassPreview(root, store);
  mountSurfaceWater(root);
  paintStart();
  async function attachScene(scene) {
    ({ walker, follow, companions, sky, trees, setHour, setSeason } = scene);
    companions.select(choices.role);
    setSeason(choices.season);
    const terrain = { heightAt: scene.field.heightAt, trees: trees.trees, reach: scene.reach };
    roam = createRoam({ ...terrain, stones: scene.stones.solid, lowVegetation: trees.lowVegetation, start: [walker.feet.x, walker.feet.z] });
    minimap = await createMinimap(terrain);
    scene.input.override = steer;
    setHour(hour);
    castAt = hour;
    $('[data-act="go"]').disabled = false;
  }
  const debug = { get roam() { return roam; }, get minimap() { return minimap; }, get state() { return state; }, get session() { return session; }, get route() { return route; }, get target() { return target; }, begin, finish, pause, resume };
  refreshLanguage();
  return { suggestQuality, attachScene, panel, showStart, before, after, debug };
}
