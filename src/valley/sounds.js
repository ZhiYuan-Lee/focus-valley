// The valley's sound: recordings only, nothing synthesized. Footsteps are five recordings by Kenney (CC0), which are
// in this repo. The five ambiences (grass in the wind, leaves, a summer evening, water at a bank, crickets) are cut
// from the Sonniss GDC bundles, which may be used in a game but not passed on as files: they are in the released
// demo and not in this repo. MISSING_ASSETS.md says which recordings they are and how to put them back.
//
// The build writes ./audio/manifest.json listing the recordings that are there, so nothing is asked for that isn't.
// Sound starts on the first click, as browsers ask; everything is fetched and decoded before that, so the click
// itself costs nothing.

// Shared output level for ambience and footsteps, independent of the preference sliders.
const VALLEY_OUTPUT_GAIN = 0.8 * 0.85;
const LOOPS = ['grass', 'leaves', 'summer', 'lake', 'crickets'];
// 专注山谷：清单取不到时（开发模式）至少有仓库里的脚步声；环境声改为代码合成
const STEPS = [1, 2, 3, 4, 5].map((i) => `footstepOnGrass${i}Medium`);
import { createAmbience } from '../focus/ambience.js';

export function createSounds(base = './audio/') {
  let ctx = null;
  let master = null;
  const volumes = { environment: 1, steps: 1 };
  const channels = {};
  const steps = [];
  const buffers = {};
  const loops = {};
  let begun = false;
  let lastStep = -1;
  let ambience = null;
  let stepLoop, stepLevel, nextHeartbeat = 0;
  let strideBuffer, strideFrames;

  function stopStepLoop() {
    if (!stepLoop) return;
    stepLoop.stop();
    stepLoop.disconnect();
    stepLevel.disconnect();
    stepLoop = null;
  }

  return {
    get context() { return ctx; },
    /** Fetches and decodes the recordings. Call while loading; resolves whether or not there is any sound to have. */
    async load() {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      let names;
      try {
        const res = await fetch(`${base}manifest.json`);
        names = res.ok ? await res.json() : STEPS;
      } catch {
        names = STEPS;
      }
      try {
        ctx = new Ctx();
        master = ctx.createGain();
        master.gain.value = VALLEY_OUTPUT_GAIN;
        master.connect(ctx.destination);
        for (const key of Object.keys(volumes)) {
          channels[key] = ctx.createGain();
          channels[key].gain.value = volumes[key];
          channels[key].connect(master);
        }
        await Promise.all(
          names.map(async (name) => {
            try {
              const buffer = await ctx.decodeAudioData(await (await fetch(`${base}${name}.ogg`)).arrayBuffer());
              if (name.startsWith('footstep')) steps.push(buffer);
              else buffers[name] = buffer;
            } catch {
              // a missing recording is just a missing sound
            }
          }),
        );
      } catch {
        ctx = null;
      }
    },
    /** 专注山谷：静音开关。 */
    setVolume(key, value) {
      volumes[key] = value;
      if (channels[key]) channels[key].gain.setTargetAtTime(value, ctx.currentTime, 0.015);
    },
    mute(on) {
      if (master) master.gain.value = on ? 0 : VALLEY_OUTPUT_GAIN;
    },
    /** Call from a click. */
    start() {
      if (!ctx) return;
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      if (begun) return;
      begun = true;
      ambience = createAmbience(ctx, channels.environment);
      for (const name of LOOPS) {
        if (!buffers[name]) continue;
        const source = ctx.createBufferSource();
        source.buffer = buffers[name];
        source.loop = true;
        const gain = ctx.createGain();
        gain.gain.value = 0;
        source.connect(gain).connect(channels.environment);
        // (not all from their first second, or every visit begins the same)
        source.start(0, Math.random() * source.buffer.duration);
        loops[name] = gain;
      }
    },
    // Keep a silent fallback armed before the host can stop delivering frames.
    // Space the original samples at the walking cadence without changing their pitch.
    armStepLoop(interval, volume, remaining) {
      stopStepLoop();
      if (!steps.length || remaining <= 0) return;
      const spacing = Math.round(interval * ctx.sampleRate);
      if (!strideBuffer || strideFrames !== spacing) {
        strideFrames = spacing;
        strideBuffer = ctx.createBuffer(2, spacing * steps.length, ctx.sampleRate);
        steps.forEach((sample, i) => {
          for (let channel = 0; channel < 2; channel++) {
            const input = sample.getChannelData(Math.min(channel, sample.numberOfChannels - 1));
            const output = strideBuffer.getChannelData(channel);
            for (let j = 0; j < input.length; j++) output[(i * spacing + j) % output.length] += input[j];
          }
        });
      }
      stepLoop = ctx.createBufferSource();
      stepLoop.buffer = strideBuffer;
      stepLoop.loop = true;
      stepLevel = ctx.createGain();
      stepLevel.gain.value = 0;
      stepLoop.connect(stepLevel).connect(channels.steps);
      stepLoop.start();
      stepLoop.stop(ctx.currentTime + remaining);
      nextHeartbeat = 0;
      this.stepHeartbeat(0, volume);
    },
    stepHeartbeat(rest, volume) {
      if (!stepLoop || ctx.currentTime < nextHeartbeat) return;
      const now = ctx.currentTime;
      nextHeartbeat = now + 0.12;
      const gain = stepLevel.gain;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(0, now);
      gain.setValueAtTime(volume, now + Math.max(0.65, rest));
    },
    stopStepLoop,
    /** One footfall, 0 to 1 loud. Never the same recording twice running. */
    step(volume) {
      if (!ctx || ctx.state !== 'running' || !steps.length || (stepLoop && document.hidden)) return;
      let pick = Math.floor(Math.random() * steps.length);
      if (pick === lastStep) pick = (pick + 1) % steps.length;
      lastStep = pick;
      const source = ctx.createBufferSource();
      source.buffer = steps[pick];
      source.playbackRate.value = 0.92 + Math.random() * 0.16;
      const gain = ctx.createGain();
      gain.gain.value = volume;
      const pan = ctx.createStereoPanner();
      pan.pan.value = (Math.random() - 0.5) * 0.3;
      source.connect(gain).connect(pan).connect(channels.steps);
      source.start();
    },
    /**
     * @param here.wind m/s; here.gust 0 to 1, the gust passing now; here.tree 0 to 1, how far under a tree you
     *   are; here.tarn 0 to 1, how near the water; here.dusk 0 to 1
     */
    update(dt, here) {
      if (!begun) return;
      ambience?.update(dt, here);
      const ease = Math.min(1, dt * 1.6);
      const to = (name, value) => {
        if (loops[name]) loops[name].gain.value += (value - loops[name].gain.value) * ease;
      };
      to('grass', (0.1 + Math.min(0.5, here.wind * 0.055)) * (0.55 + 0.45 * here.gust));
      to('leaves', here.tree * (0.3 + 0.5 * here.gust));
      to('summer', 0.55 * (1 - 0.5 * here.dusk));
      to('lake', here.tarn * 0.5);
      to('crickets', here.dusk * 0.3);
    },
  };
}
