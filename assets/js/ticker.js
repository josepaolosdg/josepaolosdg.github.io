/**
 * Tech ticker: bands of technologies that drift continuously and respond to
 * scroll velocity (faster, slightly skewed, and reversing when the visitor
 * scrolls up). Scrolling itself is never affected.
 *
 * Without JS or with reduced motion, the bands render as a static row.
 * The rAF loop runs only while the ticker is on screen.
 */

export function initTicker() {
  const root = document.querySelector('[data-ticker]');
  if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const rows = [...root.querySelectorAll('.ticker__row')].map((row) => {
    const track = row.querySelector('.ticker__track');
    // Duplicate the content once so the loop is seamless.
    track.append(...[...track.children].map((n) => n.cloneNode(true)));
    return {
      track,
      dir: Number(row.dataset.dir || -1), // -1 = leftward
      speed: Number(row.dataset.speed || 40), // px per second at rest
      x: 0,
      width: 0,
    };
  });

  const measure = () => rows.forEach((r) => { r.width = r.track.scrollWidth / 2; });
  measure();
  window.addEventListener('resize', measure, { passive: true });
  document.fonts?.ready.then(measure);

  root.classList.add('is-live');

  let running = false;
  let raf = 0;
  let last = 0;
  let lastY = window.scrollY;
  let velocity = 0; // smoothed px per second
  let heading = 1; // 1 = scrolling down, -1 = up

  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;

    const dy = window.scrollY - lastY;
    lastY = window.scrollY;
    if (dy) heading = Math.sign(dy);
    const instant = dt ? dy / dt : 0;
    velocity += (instant - velocity) * 0.12; // ease toward the current speed

    const boost = Math.min(Math.abs(velocity) / 6, 600); // extra px/s
    const skew = Math.max(-7, Math.min(7, -velocity / 260));

    for (const r of rows) {
      r.x += r.dir * heading * (r.speed + boost * (r.speed / 40)) * dt;
      if (r.width) {
        if (r.x <= -r.width) r.x += r.width;
        if (r.x > 0) r.x -= r.width;
      }
      r.track.style.transform = `translate3d(${r.x.toFixed(2)}px, 0, 0) skewX(${(skew * r.dir * -1).toFixed(2)}deg)`;
    }

    if (running) raf = requestAnimationFrame(frame);
  };

  new IntersectionObserver(([entry]) => {
    running = entry.isIntersecting;
    if (running && !raf) {
      last = performance.now();
      lastY = window.scrollY;
      raf = requestAnimationFrame(frame);
    } else if (!running) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }).observe(root);
}
