// Reuse the arrival card's water simulation on the other glass surfaces.
export function mountSurfaceWater(root) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!HTMLCanvasElement.prototype.transferControlToOffscreen) return;
  for (const host of root.querySelectorAll('.dock, dialog.about, .glass-preview')) {
    const canvas = document.createElement('canvas');
    canvas.className = 'surface-water';
    canvas.setAttribute('aria-hidden', 'true');
    host.prepend(canvas);
    let worker;
    let inView = false;
    function update() {
      const visible = inView && !document.hidden && !motion.matches && getComputedStyle(host).visibility !== 'hidden';
      if (visible && !worker) {
        worker = new Worker(new URL('./arrival-water.worker.js', import.meta.url), { type: 'module' });
        const surface = canvas.transferControlToOffscreen();
        worker.postMessage({ canvas: surface, width: canvas.clientWidth, height: canvas.clientHeight }, [surface]);
        worker.postMessage({ type: 'docked' });
      }
      worker?.postMessage({ type: 'visibility', visible });
    }
    new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; update(); }).observe(host);
    new MutationObserver(update).observe(host, {attributes: true, attributeFilter: ['hidden', 'open', 'inert']});
    new ResizeObserver(([entry]) => {
      const {width, height} = entry.contentRect;
      if (width && height) worker?.postMessage({type: 'resize', width, height});
    }).observe(canvas);
    for (const type of ['pointermove', 'pointerdown', 'pointerleave']) {
      host.addEventListener(type, event => {
        if (!worker || motion.matches) return;
        const rect = canvas.getBoundingClientRect();
        worker.postMessage({type, clientX: event.clientX - rect.left, clientY: event.clientY - rect.top});
      }, {passive: true});
    }
    document.addEventListener('visibilitychange', update);
    motion.addEventListener('change', update);
  }
}
