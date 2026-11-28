// 专注山谷：代码合成的环境声（零素材、零许可风险）。原作的 Sonniss 环境音不得使用，这里用滤波噪声和
// 短促的正弦音合成：草间风声、树下叶响、湖边水声、白天零星鸟鸣、黄昏虫鸣。全部压得很低，只做底色。

function noiseBuffer(ctx, seconds, color) {
  const n = Math.round(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let last = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      if (color === 'brown') {
        last = (last + 0.02 * w) / 1.02;
        d[i] = last * 3.5;
      } else {
        // 粉噪声（Paul Kellet 简化式）
        b0 = 0.99765 * b0 + w * 0.099046;
        b1 = 0.963 * b1 + w * 0.2965164;
        b2 = 0.57 * b2 + w * 1.0526913;
        d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.11;
      }
    }
    // 首尾交叉淡化，循环无缝
    const fade = Math.round(ctx.sampleRate * 0.5);
    for (let i = 0; i < fade; i++) {
      const t = i / fade;
      d[i] = d[i] * t + d[n - fade + i] * (1 - t);
    }
  }
  return buf;
}

export function createAmbience(ctx, out) {
  const bus = ctx.createGain();
  bus.gain.value = 0;
  bus.connect(out);
  bus.gain.setValueAtTime(0, ctx.currentTime);
  bus.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.65);

  const pink = noiseBuffer(ctx, 6, 'pink');
  const brown = noiseBuffer(ctx, 6, 'brown');
  const loop = (buf, rate = 1) => {
    const s = ctx.createBufferSource();
    s.buffer = buf;
    s.loop = true;
    s.playbackRate.value = rate;
    s.start(ctx.currentTime + Math.random());
    return s;
  };
  const filter = (type, freq, q = 0.7) => {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    return f;
  };
  const gain = (v = 0) => {
    const g = ctx.createGain();
    g.gain.value = v;
    return g;
  };

  // 风：低沉的底 + 草叶沙沙的高频
  const windLow = filter('lowpass', 420, 0.5);
  const windGain = gain();
  loop(brown).connect(windLow).connect(windGain).connect(bus);
  const grassBand = filter('bandpass', 2600, 0.6);
  const grassGain = gain();
  loop(pink, 0.93).connect(grassBand).connect(grassGain).connect(bus);
  // 叶：更高、更碎
  const leafBand = filter('bandpass', 4200, 0.9);
  const leafGain = gain();
  loop(pink, 1.07).connect(leafBand).connect(leafGain).connect(bus);
  // 水：低通噪声 + 慢拍岸
  const waterLow = filter('lowpass', 700, 0.8);
  const waterGain = gain();
  loop(brown, 1.3).connect(waterLow).connect(waterGain).connect(bus);

  // 虫鸣：高频正弦，被快慢两层开关调制成“唧唧”
  const cricket = ctx.createOscillator();
  cricket.frequency.value = 4650;
  const chirp = gain(0);
  const pulse = ctx.createOscillator();
  pulse.type = 'square';
  pulse.frequency.value = 28;
  const pulseDepth = gain(0.5);
  pulse.connect(pulseDepth).connect(chirp.gain);
  const cricketGain = gain();
  cricket.connect(chirp).connect(cricketGain).connect(bus);
  cricket.start();
  pulse.start();

  // 鸟：每隔几秒一组短音，频率滑动；两种叫法
  let nextBird = ctx.currentTime + 3;
  function bird(level) {
    const t0 = ctx.currentTime + 0.05;
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.random() * 1.4 - 0.7;
    const g = gain(0);
    g.connect(pan).connect(bus);
    const kind = Math.random() < 0.5 ? 0 : 1;
    const notes = kind === 0 ? 2 + Math.floor(Math.random() * 3) : 1;
    const base = 2600 + Math.random() * 1400;
    for (let i = 0; i < notes; i++) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      const at = t0 + i * (kind === 0 ? 0.13 : 0);
      const len = kind === 0 ? 0.07 : 0.32;
      if (kind === 0) {
        o.frequency.setValueAtTime(base * 1.15, at);
        o.frequency.exponentialRampToValueAtTime(base * 0.85, at + len);
      } else {
        o.frequency.setValueAtTime(base * 0.8, at);
        o.frequency.exponentialRampToValueAtTime(base * 1.25, at + len * 0.6);
        o.frequency.exponentialRampToValueAtTime(base * 1.05, at + len);
      }
      const e = gain(0);
      e.gain.setValueAtTime(0, at);
      e.gain.linearRampToValueAtTime(level, at + 0.012);
      e.gain.exponentialRampToValueAtTime(0.0001, at + len);
      o.connect(e).connect(g);
      o.start(at);
      o.stop(at + len + 0.05);
    }
    g.gain.value = 1;
  }

  let t = 0;
  return {
    /** 与原作 sounds.update 同样的“此处”参数。 */
    update(dt, here) {
      t += dt;
      const now = ctx.currentTime;
      const set = (param, v) => param.setTargetAtTime(v, now, 0.4);
      const gust = here.gust;
      const wind = Math.min(1, here.wind / 8);
      set(windGain.gain, 0.8 * (0.05 + 0.09 * wind) * (0.5 + 0.7 * gust));
      set(windLow.frequency, 300 + 380 * gust);
      set(grassGain.gain, (0.012 + 0.03 * wind) * (0.35 + 0.9 * gust));
      // 叶声快速起伏，像一阵阵翻动
      const flutter = 0.6 + 0.4 * Math.sin(t * 5.3) * Math.sin(t * 2.1 + 1);
      set(leafGain.gain, here.tree * (0.008 + 0.03 * gust) * flutter);
      set(waterGain.gain, here.tarn * (0.05 + 0.03 * Math.sin(t * 1.7)));
      set(waterLow.frequency, 500 + 250 * (0.5 + 0.5 * Math.sin(t * 0.9)));
      // 虫鸣：一阵一阵（每两秒左右一串）
      const burst = Math.sin(t * 3.1) > 0.2 ? 1 : 0;
      set(cricketGain.gain, here.dusk * 0.006 * burst);
      // 鸟：白天，越近黄昏越少
      if (now > nextBird) {
        const day = 1 - here.dusk;
        if (day > 0.2) bird(0.012 + 0.012 * Math.random() * day);
        nextBird = now + 3 + Math.random() * 9 / Math.max(0.3, day);
      }
    },
  };
}
