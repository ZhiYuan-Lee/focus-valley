export const qualityNames = new Map([['high', '高清'], ['medium', '均衡'], ['low', '流畅']]);
export const qualityKey = 'zsg-quality';

export function preferredQuality() {
  try {
    const saved = localStorage.getItem(qualityKey);
    if (qualityNames.has(saved)) return saved;
  } catch {}
  return window.valleyDesktop ? 'medium' : 'high';
}

// Count rendered frames, after the limiter and before simulation-time clamping.
export function createFrameMonitor() {
  let start, frames, slowWindows;
  function reset(now) {
    start = now + 5000;
    frames = slowWindows = 0;
  }
  function sample(now) {
    if (now < start) return false;
    frames++;
    const duration = now - start;
    if (duration < 5000) return false;
    slowWindows = frames * 1000 / duration < 24 ? slowWindows + 1 : 0;
    start = now;
    frames = 0;
    return slowWindows === 3;
  }
  reset(performance.now());
  return { reset, sample };
}
