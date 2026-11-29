// A looping buffer shares the valley audio clock. When the host suspends this
// clock the track freezes in place; resuming does not recreate the source.
export function createSeasonMusic(context) {
  const tracks = { 春: 'spring', 夏: 'summer', 秋: 'autumn', 冬: 'winter' };
  const envelope = context.createGain();
  const volumeGain = context.createGain();
  envelope.gain.value = 0;
  envelope.connect(volumeGain).connect(context.destination);
  let track, loading, source;
  let offset = 0, startedAt = 0;
  let wanted = false, muted = false;
  let ramp = { from: 0, to: 0, start: 0, duration: 0 };

  function fade(to, duration) {
    const now = context.currentTime;
    const progress = ramp.duration ? Math.min(1, (now - ramp.start) / ramp.duration) : 1;
    const from = ramp.from + (ramp.to - ramp.from) * progress;
    envelope.gain.cancelScheduledValues(now);
    envelope.gain.setValueAtTime(duration ? from : to, now);
    if (duration) envelope.gain.linearRampToValueAtTime(to, now + duration);
    ramp = { from, to, start: now, duration };
  }

  function resume() {
    if (wanted && !document.hidden && context.state !== 'running') {
      context.resume().catch(() => {});
    }
  }
  document.addEventListener('visibilitychange', resume);
  for (const event of ['pageshow', 'focus', 'click', 'keydown']) window.addEventListener(event, resume);

  function releaseSource(delay = 0) {
    if (!source) return;
    const previous = source;
    source = null;
    previous.onended = () => previous.disconnect();
    previous.stop(context.currentTime + delay);
    return previous;
  }

  let tail;
  function clearTail() {
    if (tail) {
      tail.disconnect();
      tail = null;
    }
  }

  return {
    setVolume(value) {
      volumeGain.gain.setTargetAtTime(value, context.currentTime, 0.015);
    },
    select(season) {
      wanted = false;
      clearTail();
      releaseSource();
      fade(0, 0);
      offset = 0;
      if (track !== tracks[season]) loading = null;
      track = tracks[season];
    },
    async play() {
      wanted = true;
      resume();
      clearTail();
      if (source || !track) return;
      const request = loading ??= fetch('./music/' + track + '.m4a')
        .then(response => {
          if (!response.ok) throw new Error('HTTP ' + response.status);
          return response.arrayBuffer();
        })
        .then(bytes => context.decodeAudioData(bytes));
      try {
        const buffer = await request;
        if (!wanted || loading !== request || source) return;
        source = context.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.connect(envelope);
        startedAt = context.currentTime;
        source.start(startedAt, offset);
        fade(muted ? 0 : 1, 1.5);
      } catch (error) {
        if (loading === request) {
          loading = null;
          console.warn('季节配乐播放失败', error.name);
        }
      }
    },
    stop() {
      if (!wanted) return;
      wanted = false;
      if (source) offset = (offset + context.currentTime - startedAt) % source.buffer.duration;
      const duration = muted ? 0 : 1.5;
      fade(0, duration);
      tail = releaseSource(duration);
    },
    mute(on) {
      muted = on;
      fade(on || !wanted ? 0 : 1, on || !wanted ? 0 : 1.5);
    },
  };
}
