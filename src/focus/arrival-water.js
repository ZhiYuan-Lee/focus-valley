// Keep the water simulation independent of the valley's main-thread scene preparation.
const canvas = document.querySelector('canvas.valley-wash');
const screen = canvas.parentElement;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
if (!reducedMotion.matches && canvas.transferControlToOffscreen) {
  const worker = new Worker(new URL('./arrival-water.worker.js', import.meta.url), { type: 'module' });
  const surface = canvas.transferControlToOffscreen();
  worker.postMessage({ canvas: surface, width: canvas.clientWidth, height: canvas.clientHeight }, [surface]);

  const listeners = new AbortController();
  const options = { passive: true, signal: listeners.signal };
  let pending = null;
  let tick = 0;
  function sendPointer() {
    tick = 0;
    if (pending) worker.postMessage(pending);
    pending = null;
  }
  let bounds = screen.getBoundingClientRect();
  let active = true;
  function track(host) {
    host.addEventListener('pointermove', event => {
      pending = { type: 'pointermove', clientX: event.clientX - bounds.left, clientY: event.clientY - bounds.top };
      if (!tick) tick = requestAnimationFrame(sendPointer);
    }, options);
    if (host !== screen) host.addEventListener('pointerdown', event => {
      worker.postMessage({ type: 'pointerdown', clientX: event.clientX - bounds.left, clientY: event.clientY - bounds.top });
    }, options);
    host.addEventListener('pointerleave', () => {
      pending = null;
      worker.postMessage({ type: 'pointerleave' });
    }, options);
  }
  track(screen);
  screen.addEventListener('arrival-docked', ({detail: panel}) => {
    bounds = canvas.getBoundingClientRect();
    worker.postMessage({ type: 'docked' });
    track(panel);
    panel.addEventListener('water-visibility', ({detail}) => {
      active = detail;
      worker.postMessage({type: 'visibility', visible: active && !document.hidden});
    }, options);
  }, options);
  const resize = new ResizeObserver(([entry]) => {
    bounds = canvas.getBoundingClientRect();
    worker.postMessage({ type: 'resize', width: entry.contentRect.width, height: entry.contentRect.height });
  });
  resize.observe(canvas);
  document.addEventListener('visibilitychange', () => {
    worker.postMessage({ type: 'visibility', visible: active && !document.hidden });
  }, options);
  function stop() {
    cancelAnimationFrame(tick);
    listeners.abort();
    resize.disconnect();
    worker.terminate();
  }
  screen.addEventListener('arrival-finished', stop, options);
  reducedMotion.addEventListener('change', stop, options);
}
