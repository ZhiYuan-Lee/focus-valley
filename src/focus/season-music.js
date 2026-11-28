// 专注山谷：在音频时钟上调节音量，切到后台时仍能完成淡出。
export function createSeasonMusic() {
  const tracks = { 春: 'spring', 夏: 'summer', 秋: 'autumn', 冬: 'winter' };
  const audio = new Audio();
  audio.loop = true;
  audio.preload = 'none';
  let context, gain, stopTimer;
  let volume = 1, volumeGain;
  let generation = 0;
  let wanted = false;
  let muted = false;
  let ramp = { from: 0, to: 0, start: 0, duration: 0 };

  function fade(to, duration) {
    const now = context.currentTime;
    const progress = ramp.duration ? Math.min(1, (now - ramp.start) / ramp.duration) : 1;
    const from = ramp.from + (ramp.to - ramp.from) * progress;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(duration ? from : to, now);
    if (duration) gain.gain.linearRampToValueAtTime(to, now + duration);
    ramp = { from, to, start: now, duration };
  }

  return {
    setVolume(value) {
      volume = value;
      if (volumeGain) volumeGain.gain.setTargetAtTime(value, context.currentTime, 0.015);
    },
    select(season) {
      clearTimeout(stopTimer);
      ++generation;
      audio.pause();
      if (gain) fade(0, 0);
      audio.src = './music/' + tracks[season] + '.m4a';
    },
    async play() {
      clearTimeout(stopTimer);
      const current = ++generation;
      wanted = true;
      try {
        if (!context) {
          context = new AudioContext();
          gain = context.createGain();
          gain.gain.value = 0;
          volumeGain = context.createGain();
          volumeGain.gain.value = volume;
          context.createMediaElementSource(audio).connect(gain).connect(volumeGain).connect(context.destination);
        }
        await Promise.all([context.resume(), audio.play()]);
        if (current === generation && !muted) fade(1, 1.5);
      } catch (error) {
        if (current === generation) console.warn('季节配乐播放失败', error.name);
      }
    },
    stop() {
      if (!wanted) return;
      wanted = false;
      ++generation;
      if (!gain || muted || audio.paused) {
        audio.pause();
        if (gain) fade(0, 0);
        return;
      }
      fade(0, 1.5);
      stopTimer = setTimeout(() => audio.pause(), 1500);
    },
    mute(on) {
      muted = on;
      audio.muted = on;
      if (gain) fade(on || !wanted ? 0 : 1, on || !wanted ? 0 : 1.5);
    },
  };
}
