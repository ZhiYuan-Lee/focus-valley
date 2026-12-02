import { t } from '../focus/locale.js';
import { preferredQuality, qualityNames, createFrameMonitor } from '../focus/quality.js';
// A walk through one summer valley, in first person. There is nothing to do here but walk and look: this file is
// the walker, the camera and the page. The grass comes from src/lib; the land, the sky, the clouds and the far
// country from the files beside this one. On Patch the page is a block's demo, and talks to the block's page
// through lib/patch-block.js.
import { patchBlock } from 'patch-block';
import { Animator } from '../figure/animator.js';
import { Follow } from '../figure/camera.js';
import { Input } from '../figure/input.js';
import { Player as Walker } from '../figure/player.js';
import RAPIER from '../figure/rapier/rapier.mjs';
import * as THREE from 'three';
import { bakeGround, createField, createFrame, loadGroundTextures } from '../lib/index.js';
import { createFluff, createStones } from './dressing.js';
import { bakeBillows } from './clouds.js';
import { createFarWoods } from './farwoods.js';
import { createFloor, FLOOR, paintFloor } from './floor.js';
import { createHorizon } from './horizon.js';
import { createSky, createSkyParts, SUNSET } from './sky.js';
import { createSnowTracks } from './snow.js';
import { createSounds } from './sounds.js';
import { createStrokes } from './strokes.js';
import { createTrees } from './trees.js';
import { applySeason, DEFAULT_SEASON, normalizeSeason } from './seasons.js';
import { createWanderer } from './wanderer.js';
import { createCompanions } from './companions/index.js';
import { createFocus } from '../focus/focus.js';
import { createTarn } from './water.js';
import { fromValley, heightAt, HERO, paint, START, tarnDistance } from './world.js';

const params = new URLSearchParams(location.search);
// how long each part of getting ready took, ms: for tests
const timings = {};
let lap = performance.now();
const mark = (name) => {
  const now = performance.now();
  timings[name] = Math.round(now - lap);
  lap = now;
};
const stepped = params.has('step');
// 专注山谷：默认进入专注流程；?free 自由行走；开发预览可选开场起点。
const pickStart = import.meta.env.DEV && params.has('pick-start');
const focusMode = !pickStart && !params.has('free');
const hooks = { before: null, after: null }; // a test drives the clock: nothing moves until it says
const $ = (id) => document.getElementById(id);

let loaded = false;
let shown = true;
const block = patchBlock({
  onVisible(visible) {
    shown = visible;
    if (loaded) run();
  },
});
/** Says how far along the loading is, and gives the browser a turn so the word gets out and the page stays alive. */
const arrivalScreen = $('arrival-screen');
const progress = arrivalScreen.querySelector('progress');
function updateProgress(value) {
  progress.value = Math.round(value * 100);
}
const stage = async (value, label) => {
  updateProgress(value);
  block.progress(value, t(label));
  await new Promise((done) => setTimeout(done));
};
/**
 * One of the slow sums done on another thread (see bake.worker.js), so the page stays alive and the graphics card
 * can be given its own work meanwhile. Where a worker can't be had, `here` does it on this one.
 */
const yieldDuringSetup = () => globalThis.scheduler?.yield?.() ?? new Promise(resolve => setTimeout(resolve, 0));

const offThread = (message, here) =>
  new Promise((done) => {
    let worker = null;
    let settled = false;
    const fallback = () => {
      if (settled) return;
      settled = true;
      worker?.terminate();
      Promise.resolve(here()).then(done);
    };
    try {
      worker = new Worker(new URL('./bake.worker.js', import.meta.url), { type: 'module' });
      worker.onmessage = (e) => {
        if (settled) return;
        settled = true;
        worker.terminate();
        done(e.data);
      };
      worker.onerror = fallback;
      worker.postMessage(message);
    } catch {
      fallback();
    }
  });
const overrideQuality = params.get('quality');
let quality = qualityNames.has(overrideQuality) ? overrideQuality : preferredQuality();
const monitor = focusMode && !params.has('quality') && !params.has('fps') ? createFrameMonitor() : null;
const EXTENT = 1280;
const GROUND = { extent: EXTENT, extentRes: EXTENT, centre: [0, 0] };
function qualityOptions(level) {
  const low = level === 'low';
  const high = level === 'high';
  return {
    floor: low ? 1024 : 1536, samples: low ? 0 : 4,
    cloudSize: low ? 512 : high ? 2048 : 1024, cloudSteps: low ? 150 : 240,
    liveClouds: !low, backdropWidth: high ? 12288 : 4096,
    density: low ? 0.45 : high ? 1 : 0.7, cards: low ? 0.6 : high ? 1 : 0.8,
    paint: params.has('paint') ? Number(params.get('paint')) : low ? 0 : high ? 3 : 2,
    seeds: low || params.get('seeds') === '0' ? 0 : high ? 320 : 200,
  };
}
const initial = qualityOptions(quality);
const hour0 = params.has('hour') ? Number(params.get('hour')) : 15.5;
const billowJob = offThread({ job: 'billows' }, bakeBillows);
const groundJob = offThread({ job: 'ground', ...GROUND }, () => bakeGround({ heightAt, paint, ...GROUND }));
const floorJob = offThread({ job: 'floor', size: initial.floor }, () => ({ pixels: paintFloor(initial.floor) }));
await stage(0.04, '正在画天空');
// Sound is made ready now, while the land is being made: opening the PC's audio can hold a page's thread for a
// second or more, and here nothing is waiting on it. It only starts playing on the first click.
const sounds = createSounds();
const soundsReady = params.has('nosound') ? null : sounds.load();

const canvas = $('view');
let focus;
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: stepped });
} catch {
  const error = $('scene-error');
  error.textContent = t('需要支持 WebGL 2 的浏览器');
  error.hidden = false;
  throw new Error('no WebGL 2');
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, params.has('dpr') ? Number(params.get('dpr')) : 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.12, 40000);
camera.rotation.order = 'YXZ';
// Listened for from the start, not once loaded: the page may go fullscreen while the valley is still being made.
// The frame's targets follow the renderer's size on their own, each time it draws.
function fitView() {
  monitor?.reset(performance.now());
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', fitView);

const groundTextures = loadGroundTextures(renderer, './textures/');
// The sky's clouds and mountains need nothing from the land and are the graphics card's work, most of the wait on
// a fast PC: begun now, they are painted while the land is still being worked out.
const skyParts = createSkyParts(renderer, {
  billows: await billowJob,
  ...initial,
});
const skyReady = (async () => {
  const from = performance.now();
  const lapse = (name) => {
    timings[name] = Math.round(performance.now() - from);
  };
  await skyParts.clouds.compile();
  await skyParts.backdrop.compile();
  lapse('skyShadersAt');
  skyParts.backdrop.paint();
  await gpuDone();
  lapse('mountainsAt');
  skyParts.light(hour0);
  await gpuDone();
  lapse('cloudsAt');
})();
mark('skyBegun');
await stage(0.12, '正在铺开山谷');
const baked = await groundJob;
mark('groundWait');
const field = createField({
  heightAt,
  paint,
  ...GROUND,
  // (the part that remembers your footsteps lies along the path down)
  size: 256,
  baked,
  textures: await groundTextures,
  density: initial.density,
  height: 0.5,
  seed: 3,
});
scene.add(field.group);
// (the wanderer is the biggest thing to fetch: asked for now, he arrives while the rest is made)
const wandererComing = createWanderer(field);
const physicsComing = RAPIER.init();
mark('field');
await yieldDuringSetup();
field.uniforms.tFloor.value = createFloor(renderer, initial.floor, (await floorJob).pixels);
mark('floorPaint');
field.uniforms.uFloor.value.set(HERO[0], HERO[1], FLOOR.u0, FLOOR.v0);
field.uniforms.uFloorInv.value = 1 / FLOOR.size;
field.uniforms.tStrokes.value = createStrokes(renderer);
mark('strokes');
await yieldDuringSetup();
{
  // the ground's slope, for the light on the meadow: taken over a few metres, so it is the lie of the land and
  // not every bump in it (a hummock lit on its own is a blotch)
  const RES = 512;
  const data = new Uint8Array(RES * RES * 2);
  const step = EXTENT / RES;
  const byte = (slope) => Math.round(255 * Math.min(1, Math.max(0, 0.5 + slope * 2)));
  for (let j = 0, k = 0; j < RES; j++) {
    if (j && j % 32 === 0) await yieldDuringSetup();
    const z = -EXTENT / 2 + (j + 0.5) * step;
    for (let i = 0; i < RES; i++) {
      const x = -EXTENT / 2 + (i + 0.5) * step;
      data[k++] = byte((field.heightAt(x + 24, z) - field.heightAt(x - 24, z)) / 48);
      data[k++] = byte((field.heightAt(x, z + 24) - field.heightAt(x, z - 24)) / 48);
    }
  }
  const slope = new THREE.DataTexture(data, RES, RES, THREE.RGFormat, THREE.UnsignedByteType);
  slope.minFilter = slope.magFilter = THREE.LinearFilter;
  slope.unpackAlignment = 1;
  slope.needsUpdate = true;
  field.uniforms.tSlope.value = slope;
  field.uniforms.uHeroEye.value.set(START[0], field.heightAt(START[0], START[1]) + 1.68, START[1]);
}
mark('floor');
await stage(0.3, '正在搭村庄');
const frame = createFrame(renderer, field, { samples: initial.samples, bloom: 0.1 });
mark('frame');
await yieldDuringSetup();
const sky = createSky(renderer, field, { parts: skyParts });
mark('sky');
await yieldDuringSetup();
const trees = createTrees(field, { cards: initial.cards, samples: initial.samples });
mark('trees');
await yieldDuringSetup();
const farWoods = createFarWoods(field, quality);
mark('farWoods');
await yieldDuringSetup();
scene.add(sky.mesh, createHorizon(field, EXTENT / 2), trees.group, farWoods.group, createTarn(field, sky));
// the finish: the frame laid in as brush marks. ?paint=0 for none; P turns it on and off.
frame.paint = initial.paint;
let paintWas = frame.paint || 3;
mark('build');
await stage(0.45, '正在种树');
const stones = createStones(field);
scene.add(stones.group);
let fluff = initial.seeds ? createFluff(field, trees.mapleTexture, initial.seeds) : null;
if (fluff) scene.add(fluff);
const snowTracks = createSnowTracks(field);
const snowFeet = { l: false, r: false };
const snowToe = new THREE.Vector3();
let snowDip = 0;
let season = DEFAULT_SEASON;
// 专注山谷：季节只更新植被材质，时刻照常控制太阳、天空与雾。
function setSeason(value) {
  const next = normalizeSeason(value);
  if (season === next) return;
  monitor?.reset(performance.now());
  snowTracks.clear();
  snowFeet.l = snowFeet.r = false;
  snowDip = 0;
  applySeason(field, fluff, next);
  season = next;
}
function changeQuality(level) {
  if (quality === level) return;
  quality = level;
  const options = qualityOptions(level);
  field.blades.setDensity(options.density);
  frame.setSamples(options.samples);
  farWoods.setQuality(level);
  frame.paint = options.paint;
  paintWas = frame.paint || 3;
  trees.setQuality(options.cards, options.samples);
  if (fluff) {
    scene.remove(fluff);
    fluff.geometry.dispose();
    fluff.material.dispose();
  }
  fluff = options.seeds ? createFluff(field, trees.mapleTexture, options.seeds) : null;
  if (fluff) scene.add(fluff);
  applySeason(field, fluff, season);
  skyParts.clouds.configure(options);
  skyParts.backdrop.setWidth(options.backdropWidth);
  const floor = field.uniforms.tFloor;
  if (floor.value.image.width !== options.floor) {
    offThread({ job: 'floor', size: options.floor }, () => ({ pixels: paintFloor(options.floor) })).then(({ pixels }) => {
      if (qualityOptions(quality).floor !== options.floor || floor.value.image.width === options.floor) return;
      const previous = floor.value;
      floor.value = createFloor(renderer, options.floor, pixels);
      previous.dispose();
    });
  }
  monitor?.reset(performance.now());
}
setSeason(document.documentElement.dataset.season);
// time passes: the afternoon you start in is sunset twenty minutes later. ?drift=0 holds the hour; T and 1 to 4
// pick a time of day and hold it there, 0 lets it pass again, and , and . nudge it.
let drift = focusMode || pickStart ? 0 : params.has('drift') ? Number(params.get('drift')) : 1;
const TIMES = [
  { hour: 12.5, name: '正午' },
  { hour: 15.5, name: '午后' },
  { hour: 19, name: '金色时刻' },
  { hour: 20.3, name: '日落' },
];
const DRIFT = (SUNSET - 15.5) / (20 * 60);
let castAt = 0;
let clock = 0;

// ---- the walker ----------------------------------------------------------------------------------------------
const EYE = 1.68;
const REACH = EXTENT / 2 - 110; // metres from the middle you can walk
const startParam = import.meta.env.DEV ? params.get('start')?.split(',') : null;
const candidate = startParam?.length === 2 && startParam.every((part) => part.trim()) ? startParam.map(Number) : START;
const [startX, startZ] = Math.hypot(...candidate) <= REACH && tarnDistance(...candidate) >= 1 ? candidate : START;
const WALK = 4.2;
const RUN = 6.3;
const player = {
  x: startX,
  z: startZ,
  y: 0,
  vy: 0,
  vx: 0,
  vz: 0,
  yaw: Math.atan2(-HERO[0], -HERO[1]),
  pitch: 0.04,
  onGround: true,
  walked: 0,
  stride: 0,
  foot: 1,
  bob: 0,
  dip: 0,
};
player.y = field.heightAt(player.x, player.z);
const keys = new Set();

function updatePlayer(dt) {
  const fx = -Math.sin(player.yaw);
  const fz = -Math.cos(player.yaw);
  const rx = -fz;
  const rz = fx;
  let mx = 0;
  let mz = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) mz += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) mz -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
  const len = Math.hypot(mx, mz) || 1;
  const speed = keys.has('ShiftLeft') || keys.has('ShiftRight') ? RUN : WALK;
  const wantX = ((fx * mz + rx * mx) / len) * speed;
  const wantZ = ((fz * mz + rz * mx) / len) * speed;
  const grip = player.onGround ? 9 : 2;
  player.vx += (wantX - player.vx) * Math.min(1, dt * grip);
  player.vz += (wantZ - player.vz) * Math.min(1, dt * grip);
  const fromX = player.x;
  const fromZ = player.z;
  player.x += player.vx * dt;
  player.z += player.vz * dt;
  // the tarn's edge is as far as you go: no wading
  if (tarnDistance(player.x, player.z) < 0.88 && tarnDistance(player.x, player.z) < tarnDistance(fromX, fromZ)) {
    player.x = fromX;
    player.z = fromZ;
    player.vx *= 0.5;
    player.vz *= 0.5;
  }
  // nor through a tree
  for (const [sx, sz, gap] of stones.solid) {
    const dx = player.x - sx;
    const dz = player.z - sz;
    const d = Math.hypot(dx, dz);
    if (d < gap && d > 1e-4) {
      player.x = sx + (dx / d) * gap;
      player.z = sz + (dz / d) * gap;
    }
  }
  for (const [tx, tz, kind, scale] of trees.trees) {
    if (kind > 3) break;
    const gap = (kind === 0 ? 1.25 : 0.6) * scale;
    const dx = player.x - tx;
    const dz = player.z - tz;
    const d = Math.hypot(dx, dz);
    if (d < gap && d > 1e-4) {
      player.x = tx + (dx / d) * gap;
      player.z = tz + (dz / d) * gap;
    }
  }
  // the valley goes on, but the walk doesn't: the ground turns you back gently at its edge
  const r = Math.hypot(player.x, player.z);
  if (r > REACH) {
    player.x *= REACH / r;
    player.z *= REACH / r;
  }
  const ground = field.heightAt(player.x, player.z);
  if (player.onGround) {
    player.y = ground;
    if (keys.has('Space')) {
      player.vy = 4.4;
      player.onGround = false;
    }
  } else {
    player.vy -= 12.5 * dt;
    player.y += player.vy * dt;
    if (player.y <= ground) {
      field.bend(player.x, player.z, 0.55, 0, 0, Math.min(1, -player.vy / 5));
      sounds.step(0.7);
      player.dip = Math.min(0.1, -player.vy * 0.016);
      player.y = ground;
      player.vy = 0;
      player.onGround = true;
    }
  }
  tread(dt, true);
}

/** What walking does to the meadow and, for a walker with no feet to be seen, what it sounds like. */
function tread(dt, heard) {
  const pace = Math.hypot(player.vx, player.vz);
  const moved = pace * dt;
  if (player.onGround && moved > 0) {
    player.walked += moved;
    player.stride += moved;
    // each foot presses the grass down the way it's going
    if (player.stride > 0.16 && pace > 0.05) {
      player.stride = 0;
      const side = player.foot * 0.12;
      field.bend(player.x - (player.vz / pace) * side, player.z + (player.vx / pace) * side, 0.27, player.vx, player.vz, 0.8);
    }
    // about a step a metre, soft
    if (player.walked > (pace > 5 ? 1.2 : 0.95)) {
      player.walked = 0;
      if (heard && season === '冬') {
        const side = player.foot * 0.14;
        const x = player.x - player.vz / pace * side;
        const z = player.z + player.vx / pace * side;
        if (snowTracks.press(x, z, player.vx, player.vz)) player.dip = Math.max(player.dip, 0.014);
      }
      player.foot = -player.foot;
      if (heard) sounds.step(pace > 5 ? 0.42 : 0.28);
    }
    player.bob += moved * (Math.PI / 0.95);
  }
  player.dip *= Math.exp(-dt * 9);
  field.setPusher(0, player.x, player.y + 0.2, player.z, 0.17);
}

// ---- the wanderer: the same walk, seen from behind him --------------------------------------------------------
await physicsComing;
const physics = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
{
  // the ground under him: the meadow's own heights a metre apart, as far as the walk goes, with the trees and the
  // big stones standing on it
  const half = REACH + 40;
  const cells = 2 * half;
  const heights = new Float32Array((cells + 1) * (cells + 1));
  for (let col = 0; col <= cells; col++) {
    for (let row = 0; row <= cells; row++) heights[row + col * (cells + 1)] = field.heightAt(-half + col, -half + row);
  }
  physics.createCollider(RAPIER.ColliderDesc.heightfield(cells, cells, heights, { x: 2 * half, y: 1, z: 2 * half }));
  for (const [sx, sz, gap] of stones.solid) physics.createCollider(RAPIER.ColliderDesc.cylinder(1, gap * 0.75).setTranslation(sx, field.heightAt(sx, sz), sz));
  for (const [tx, tz, kind, scale] of trees.trees) {
    if (kind > 3) break;
    physics.createCollider(RAPIER.ColliderDesc.cylinder(4, (kind === 0 ? 0.85 : 0.4) * scale).setTranslation(tx, field.heightAt(tx, tz) + 3, tz));
  }
}
const wanderer = await wandererComing;
scene.add(wanderer.group);
const companions = focusMode ? createCompanions({ scene, field, wanderer, sounds }) : null;
const animator = new Animator(wanderer.man);
const walker = new Walker({ RAPIER, world: physics, man: wanderer.man, animator, spawn: new THREE.Vector3(player.x, player.y, player.z), yaw: player.yaw + Math.PI });
const follow = new Follow(camera);
const input = new Input(canvas, { pads: !stepped && !params.has('nopad'), dragLook: pickStart });
physics.step();
// V goes between the two walks; ?view=first begins in your own eyes
let third = pickStart || params.get('view') !== 'first';
const UP = new THREE.Vector3(0, 1, 0);
const local = new THREE.Vector3();
const gaze = new THREE.Vector3();
const held = new THREE.Vector3();
const footUp = { l: false, r: false };
let sinceStep = 0;

/** Stands him at a place, facing a way (his yaw: 0 looks along +z), still. */
function standAt(x, z, yaw) {
  const y = field.heightAt(x, z);
  walker.body.setTranslation({ x, y: y + walker.t.radius + walker.halfHeight() + 0.05, z }, true);
  physics.propagateModifiedBodyPositionsToColliders();
  walker.feet.set(x, y, z);
  walker.prevFeet.copy(walker.feet);
  walker.visualY = y;
  walker.vel.set(0, 0, 0);
  walker.speed = 0;
  walker.mode = 'move';
  walker.grounded = true;
  walker.yaw = walker.lastYaw = yaw;
  animator.lock = null;
  animator.lockOff = null;
  animator.enter(animator.locoState({ strafe: false }), 0.05);
}

/** Third person or first. Either way you are where you were, looking where you looked. */
function setThird(on) {
  third = on;
  if (companions) companions.visible = on;
  else wanderer.group.visible = on;
  camera.fov = on ? 52 : 68;
  camera.updateProjectionMatrix();
  if (on) {
    standAt(player.x, player.z, player.yaw + Math.PI);
    follow.yaw = player.yaw + Math.PI;
    follow.pitch = Math.min(0.5, Math.max(-0.3, 0.02 - player.pitch));
    follow.pivot.set(0, 0, 0);
    follow.distance = follow.want;
  } else {
    player.vx = player.vz = 0;
    field.uniforms.uWalker.value.w = 0;
  }
}

/** The wind where the cloak is: the valley's, in gusts. */
function air(x, y, z, out) {
  const cx = Math.cos(wind.angle);
  const cz = Math.sin(wind.angle);
  const along = x * cx + z * cz;
  const gust = 0.5 + 0.5 * Math.sin((along - clock * 5) / 9) * Math.sin(clock * 0.37 + z / 23);
  const speed = wind.speed * (0.25 + 0.75 * gust * gust);
  return out.set(cx * speed, 0.2 * Math.sin(clock * 2.3 + x) * gust, cz * speed);
}

function updateWanderer(dt) {
  companions?.restoreOriginalPose();
  const inp = input.read(dt);
  held.copy(walker.feet);
  const bodyWas = walker.body.translation();
  walker.update(dt, inp, follow.yaw);
  // the tarn's edge and the end of the walk are as far as he goes
  const f = walker.feet;
  if ((tarnDistance(f.x, f.z) < 0.88 && tarnDistance(f.x, f.z) < tarnDistance(held.x, held.z)) || (Math.hypot(f.x, f.z) > REACH && Math.hypot(f.x, f.z) > Math.hypot(held.x, held.z))) {
    walker.body.setTranslation(bodyWas, true);
    physics.propagateModifiedBodyPositionsToColliders();
    walker.feet.copy(held);
    walker.speed *= 0.5;
  }
  const at = walker.visualRoot(dt);
  const man = wanderer.man.object;
  man.position.copy(at);
  man.rotation.set(0, walker.yaw, 0);
  man.updateMatrixWorld(true);
  const onGround = walker.grounded && walker.mode !== 'jump' && walker.mode !== 'air';
  local.copy(walker.vel).applyAxisAngle(UP, -walker.yaw);
  animator.update(dt, { speed: walker.mode === 'move' ? walker.speed : Math.hypot(local.x, local.z), moveAngle: walker.moveAngle, grounded: walker.grounded });
  animator.relaxHands(walker.speed);
  animator.uprightTrunk(dt, walker.speed, onGround ? 1 : 0.3);
  const looking = walker.mode === 'move' || walker.mode === 'idleExtra' ? Math.min(1, Math.max(0, 1 - (walker.speed - 1.5) / 2)) : 0;
  animator.lookToward(dt, camera.getWorldDirection(gaze), looking);
  animator.armClearance(dt);
  if (walker.mode === 'move' && !walker.strafe) animator.leanInto(dt, walker.turnRate, walker.speed, walker.accelF);
  else animator.leanInto(dt, 0, 0, 0);
  animator.placeFeet(dt, (x, z, from) => walker.ground(x, z, from, 1.4), at.y, onGround ? 1 : 0);
  man.updateMatrixWorld(true);
  const original = !companions?.actor || companions.actor.usesOriginalModel;
  // a step is heard when a foot of his comes down, and at no other time: louder the faster he goes
  // (a foot has landed when its ankle, having swung clear of the ground, is back down by it)
  sinceStep += dt;
  for (const side of ['l', 'r']) {
    const ankle = animator.bones[`foot_${side}`].getWorldPosition(gaze);
    const lift = ankle.y - at.y;
    if (original && season === '冬') {
      // 专注山谷：实际落脚处压出足印，角色的重心再短暂下沉一点。
      const planted = onGround && (animator.feetInfo?.[side]?.pinned || lift < 0.105);
      if (planted && !snowFeet[side] && walker.mode === 'move' && walker.speed > 0.22) {
        const toe = animator.bones[`ball_${side}`].getWorldPosition(snowToe);
        if (snowTracks.press((ankle.x + toe.x) / 2, (ankle.z + toe.z) / 2, toe.x - ankle.x, toe.z - ankle.z)) {
          snowDip = 0.012;
        }
      }
      snowFeet[side] = planted;
    } else {
      snowFeet[side] = false;
    }
    if (lift > 0.2) footUp[side] = true;
    else if (lift < 0.125 && footUp[side]) {
      footUp[side] = false;
      if (original && onGround && walker.speed > 0.5 && sinceStep > 0.15) {
        sounds.step(walker.speed > 6 ? 0.42 : walker.speed > 3 ? 0.32 : 0.22);
        sinceStep = 0;
      }
    }
  }
  companions?.update(dt, at, walker.yaw, onGround, season === '冬' ? snowTracks.press : null);
  if (snowDip > 0.002) {
    if (original) {
      man.position.y -= snowDip;
      man.updateMatrixWorld(true);
    }
    snowDip *= Math.exp(-dt * 10);
  }
  if (original) wanderer.update(dt, air, field.heightAt);

  // the valley knows the walker by where he stands: the grass under him, the sounds round him
  const landed = onGround && !player.onGround;
  Object.assign(player, { x: at.x, y: at.y, z: at.z, vx: walker.vel.x, vz: walker.vel.z, onGround });
  if (landed) {
    field.bend(player.x, player.z, 0.55, 0, 0, 0.7);
    sounds.step(0.7);
  }
  tread(dt, false);
  // his shadow: longer as the sun comes down
  const flat = Math.hypot(sky.sunDir.x, sky.sunDir.z);
  const back = companions?.shadowBack ?? 0;
  const shadowYaw = companions?.yaw ?? walker.yaw;
  field.uniforms.uWalker.value.set(at.x - Math.sin(shadowYaw) * back, at.z - Math.cos(shadowYaw) * back,
    0.72, Math.min(9, ((companions?.shadow ?? 1.75) * flat) / Math.max(0.05, sky.sunDir.y)));

  if (!window.__tg?.view) {
    follow.update(dt, at, inp.look, inp.zoom, () => null, (x, z) => field.heightAt(x, z) + 0.5);
    camera.updateMatrixWorld();
    // (should you step into your own eyes, you look the way the camera did)
    player.yaw = follow.yaw - Math.PI;
    player.pitch = -follow.pitch;
  }
}

function placeCamera() {
  // a test or a film can take the camera off the walker: __tg.view = { x, y, z, yaw, pitch }, y above the ground
  const view = window.__tg?.view;
  if (view) {
    camera.position.set(view.x, field.heightAt(view.x, view.z) + (view.y ?? EYE), view.z);
    camera.rotation.set(view.pitch ?? 0, view.yaw ?? 0, 0);
    if (view.fov && view.fov !== camera.fov) {
      camera.fov = view.fov;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
    return;
  }
  if (third) return;
  const pace = Math.min(1, Math.hypot(player.vx, player.vz) / RUN);
  const bob = player.onGround ? Math.sin(player.bob) * 0.022 * pace : 0;
  camera.position.set(player.x, player.y + EYE + bob - player.dip, player.z);
  camera.rotation.set(player.pitch, player.yaw, 0);
  camera.updateMatrixWorld();
}

// ---- the page ------------------------------------------------------------------------------------------------
const wind = { angle: Math.atan2(HERO[1], HERO[0]) + 0.9, speed: 4.5 };

function setHour(hour) {
  sky.setHour(focusMode ? THREE.MathUtils.clamp(hour, 7, 22) : THREE.MathUtils.clamp(hour, 12, SUNSET));
  trees.cast(sky.sunDir);
  castAt = sky.hour;
}
let noteTimer = 0;
/** A word or two at the top of the screen, gone in a moment. */
function note(text) {
  const el = $('note');
  el.textContent = t(text);
  el.classList.add('on');
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => el.classList.remove('on'), 1400);
}
/** Goes to one of the times of day and holds it there. */
function pickTime(index) {
  const time = TIMES[(index + TIMES.length) % TIMES.length];
  drift = 0;
  setHour(time.hour);
  note(time.name);
}
function setWind(speed) {
  wind.speed = Math.min(12, Math.max(0, speed));
  field.setWind(wind.angle, wind.speed);
}

canvas.addEventListener('click', () => {
  if (focusMode || pickStart) return;
  sounds.start();
  if (document.pointerLockElement !== canvas) canvas.requestPointerLock()?.catch?.(() => {});
});
document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === canvas;
  document.body.classList.toggle('playing', locked);
  if (locked) sounds.start();
  else keys.clear();
});
document.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement !== canvas) return;
  player.yaw -= e.movementX * 0.0021;
  player.pitch = Math.min(1.45, Math.max(-1.45, player.pitch - e.movementY * 0.0021));
});
document.addEventListener('keydown', (e) => {
  if (focusMode || pickStart) return;
  keys.add(e.code);
  // (after the last of them, round to the first again)
  if (e.code === 'KeyT') pickTime(Math.max(0, TIMES.findIndex((time) => time.hour > sky.hour + 0.05)));
  for (let i = 0; i < TIMES.length; i++) if (e.code === `Digit${i + 1}`) pickTime(i);
  if (e.code === 'Digit0') {
    drift = 1;
    note('时间流动');
  }
  if (e.code === 'Comma') setHour(sky.hour - 0.25);
  if (e.code === 'Period') setHour(sky.hour + 0.25);
  if (e.code === 'KeyP') frame.paint = frame.paint ? 0 : paintWas;
  if (e.code === 'KeyV') {
    setThird(!third);
    note(third ? '第三人称' : '第一人称');
  }
  if (e.code === 'Space') e.preventDefault();
});
document.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());

/** Resolves once the GPU has done everything asked of it so far, without holding the page up while it does. */
function gpuDone() {
  const gl = renderer.getContext();
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  return new Promise((done) => {
    const check = () => {
      const state = gl.clientWaitSync(sync, 0, 0);
      if (state === gl.TIMEOUT_EXPIRED) return void setTimeout(check, 2);
      gl.deleteSync(sync);
      done();
    };
    check();
  });
}

// ---- the loop ------------------------------------------------------------------------------------------------
function tick(dt) {
  hooks.before?.(dt);
  if (third) updateWanderer(dt);
  else {
    input.read(dt);
    updatePlayer(dt);
  }
  placeCamera();
  if (season === '冬') snowTracks.update(camera.position.x, camera.position.z);
  field.update(dt, camera);
  farWoods.update(dt, wind.speed);
  frame.update(dt, camera);
  clock += dt;
  if (drift > 0 && sky.hour < SUNSET && !window.__tg?.view) {
    sky.setHour(Math.min(SUNSET, sky.hour + dt * drift * DRIFT), true);
    if (Math.abs(sky.hour - castAt) > 0.04) {
      trees.cast(sky.sunDir);
      castAt = sky.hour;
    }
  }
  // what you hear depends on where you stand: leaves under a tree, water by the tarn, crickets as the light goes
  let tree = 0;
  for (const [tx, tz, kind, scale] of trees.trees) {
    if (kind > 3) break;
    const reach = (kind === 0 ? 11.5 : 5.6) * scale;
    const d = Math.hypot(player.x - tx, player.z - tz);
    tree = Math.max(tree, 1 - Math.min(1, Math.max(0, (d - reach * 0.8) / (reach * 2.2))));
  }
  const tarn = 1 - Math.min(1, Math.max(0, (tarnDistance(player.x, player.z) - 1) / 1.6));
  const gust = 0.5 + 0.5 * Math.sin(clock * 0.23) * Math.sin(clock * 0.37 + 1);
  sounds.update(dt, { wind: wind.speed, gust, tree, tarn, dusk: Math.min(1, Math.max(0, (sky.hour - 18.8) / 1.4)) });
  sky.update(dt, camera);
  frame.exposure = sky.exposure;
  frame.render(scene, camera);
  hooks.after?.();
}

mark('land');
await stage(0.5, '正在画远山');
await skyReady;
mark('skyWait');
await stage(0.64, '正在画云');
setHour(hour0);
setWind(params.has('wind') ? Number(params.get('wind')) : 4.5);
setThird(third);
if (third) updateWanderer(1 / 60);
placeCamera();
field.update(0, camera);
sky.update(0, camera);
await gpuDone();
mark('clouds');
await stage(0.78, '正在调颜料');
await Promise.all([frame.compile(scene, camera), soundsReady]);
mark('sceneShaders');
await stage(0.9, '快好了');
// real frames, each waited for, so the first the walker sees isn't the one that compiles: a full turn of the
// clouds' strips, a few steps taken and the grass trodden
{
  const [x0, z0] = [player.x, player.z];
  keys.add('KeyW');
  input.keys.add('KeyW');
  for (let i = 0; i < 44; i++) {
    tick(1 / 30);
    await gpuDone();
    if (i % 11 === 10) await stage(0.9 + 0.08 * (i / 44), '快好了');
  }
  keys.clear();
  input.keys.clear();
  Object.assign(player, { x: x0, z: z0, vx: 0, vz: 0, walked: 0, stride: 0, bob: 0, yaw: Math.atan2(-HERO[0], -HERO[1]), pitch: 0.04 });
  if (third) setThird(true);
  field.reset();
  snowTracks.clear();
  snowFeet.l = snowFeet.r = false;
  snowDip = 0;
  clock = 0;
  setHour(params.has('hour') ? Number(params.get('hour')) : 15.5);
  tick(1 / 60);
  await gpuDone();
}
mark('warm');

// for tests and filming: everything the page is made of, and a clock to drive by hand
window.__tg = { sounds, walker, follow, input, wanderer, animator, setThird, standAt, pickTime, timings, view: null, wind, THREE, renderer, scene, camera, field, frame, sky, trees, farWoods, stones, player, keys, tick, setHour, setSeason, setWind, fromValley, ready: true };

// ---- the loop's switch ----------------------------------------------------------------------------------------
let last = 0;
let running = false;
let desktopHidden = false;
window.valleyDesktop?.onEvent(type => {
  if (type !== 'hidden' && type !== 'visible') return;
  desktopHidden = type === 'hidden';
  run();
});
window.__tg.drawnFrames = 0;
const FPS = params.has('fps') ? Number(params.get('fps')) : 30;
document.addEventListener('visibilitychange', () => run());
/** Draws while the page says the demo can be seen, and not at all while it can't. */
function run() {
  const want = shown && !desktopHidden && !document.hidden && !stepped;
  if (want === running) return;
  running = want;
  last = performance.now();
  monitor?.reset(last);
  renderer.setAnimationLoop(
    want
      ? (now) => {
          // 专注山谷：默认限 30 帧（?fps= 可改）
          if (now - last < 1000 / FPS - 2) return;
          const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
          last = now;
          window.__tg.drawnFrames++;
          if (monitor?.sample(now)) focus?.suggestQuality();
          tick(dt);
        }
      : null,
  );
}

if (focusMode) {
  input.lockable = false;
  focus = createFocus({ sounds, canvas, params, quality, changeQuality });
  await focus.attachScene({ walker, follow, companions, input, setHour, setSeason, sky, field, trees, stones, reach: REACH });
  hooks.before = focus.before;
  hooks.after = focus.after;
  window.__tg.focus = focus.debug;
  window.__tg.companions = companions;
}
fitView();
tick(1 / 60);
await gpuDone();
updateProgress(1);
loaded = true;
run();
document.body.classList.add('ready');
const arrivalFrame = $('arrival-frame');
const frameFade = arrivalFrame.animate([{opacity:1}, {opacity:0}], {
  duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 440,
  easing: 'ease-in-out', fill: 'forwards',
});
frameFade.finished.then(() => arrivalFrame.remove());
if (focusMode) {
  if (!params.has('nosound')) {
    sounds.start();
    const unlock = new AbortController();
    const retry = () => {
      sounds.start();
      unlock.abort();
    };
    for (const event of ['click', 'keydown']) {
      document.addEventListener(event, retry, { capture: true, signal: unlock.signal });
    }
  }
  const panel = focus.panel;
  const bounds = panel.getBoundingClientRect();
  const wash = arrivalScreen.querySelector('.valley-wash');
  const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1150;
  const motion = { duration, easing: 'cubic-bezier(.42,0,.18,1)', fill: 'forwards' };
  // Only the loading surface is visible while it moves. Its own glass reveals the valley.
  const caption = arrivalScreen.querySelector('.arrival-caption');
  const captionBounds = caption.getBoundingClientRect();
  Object.assign(caption.style, {position:'absolute', left:captionBounds.left+'px', top:captionBounds.top+'px', width:captionBounds.width+'px'});
  const glass = getComputedStyle(panel);
  arrivalScreen.style.backgroundColor = glass.backgroundColor;
  arrivalScreen.style.setProperty('--arrival-overlay', 'transparent');
  arrivalScreen.style.backdropFilter = glass.backdropFilter;
  const width = arrivalScreen.clientWidth, height = arrivalScreen.clientHeight;
  // Keep the worker's backing surface stable throughout the geometry animation.
  Object.assign(wash.style, {width:width+'px', height:height+'px'});
  const transitions = [
    arrivalScreen.animate([
      {inset:'0px', borderRadius:'0px', boxShadow:'inset 0 0 0 0 transparent'},
      {inset:[bounds.top, width-bounds.right, height-bounds.bottom, bounds.left].map(n=>n+'px').join(' '),
       borderRadius:glass.borderRadius, boxShadow:'inset 0 0 0 1px '+glass.borderTopColor}
    ], motion),
    wash.animate([{transform:'none'}, {transform:'scale('+bounds.width/width+','+bounds.height/height+')'}],motion),
    progress.animate([{opacity:1}, {opacity:0}], {...motion, duration:duration*.3}),
  ];
  const brand = caption.querySelector('.arrival-brand');
  const origin = brand.getBoundingClientRect();
  const dest = panel.querySelector('.start-brand').getBoundingClientRect();
  const dx = dest.left + dest.width / 2 - origin.left - origin.width / 2 - bounds.left;
  const dy = dest.top - origin.top - bounds.top;
  transitions.push(brand.animate([{transform:'none', color:getComputedStyle(brand).color}, {transform:`translate(${dx}px, ${dy}px)`, color:glass.color}], motion));
  await Promise.allSettled(transitions.map(animation => animation.finished));
  transitions.forEach(animation => animation.cancel());
  wash.style.width = wash.style.height = '';
  panel.prepend(wash);
  arrivalScreen.dispatchEvent(new CustomEvent('arrival-docked', {detail: panel}));
  arrivalScreen.remove();
  focus.showStart();
  const welcome = panel.querySelector('.welcome-face');
  if (duration) welcome.animate([{opacity:0}, {opacity:1}], {duration:320, easing:'ease-out'});
} else {
  arrivalScreen.classList.add('leaving');
  await Promise.allSettled(arrivalScreen.getAnimations().map(animation => animation.finished));
  arrivalScreen.dispatchEvent(new Event('arrival-finished'));
  arrivalScreen.remove();
  if (pickStart) {
    const { createStartPicker } = await import('./start-picker.js');
    createStartPicker({ canvas, walker, terrain: { heightAt: field.heightAt, trees: trees.trees, stones: stones.solid, lowVegetation: trees.lowVegetation, reach: REACH } });
  } else document.body.classList.add('free');
}
block.ready();
// for the measuring tools
window.__block = { ready: true, block, timings };
