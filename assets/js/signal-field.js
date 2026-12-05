/**
 * Signal field: the hero's animated background.
 *
 * Horizontal "data streams" flow across the canvas, calm on the text side and
 * more active on the right. A few cyan packets travel along them (the live-data
 * motif used across the site). On mouse or pen input the streams bend away
 * from the pointer like a lens.
 *
 * Canvas 2D, no dependencies. The loop pauses when the canvas is off-screen or
 * the tab is hidden, and draws one static frame for reduced-motion visitors.
 */

const COLORS = {
  stream: [47, 107, 255],   // --electric
  packet: [56, 214, 245],   // --cyan
};

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

function isLowPower() {
  const nav = navigator;
  return Boolean(
    nav.connection?.saveData ||
    (nav.hardwareConcurrency && nav.hardwareConcurrency <= 4) ||
    (nav.deviceMemory && nav.deviceMemory <= 4)
  );
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ pointerTarget?: HTMLElement }} [options]
 * @returns {{ destroy(): void } | null}
 */
export function createSignalField(canvas, { pointerTarget = canvas.parentElement } = {}) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const lowPower = isLowPower();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  let width = 0;
  let height = 0;
  let streams = [];
  let packets = [];
  let fade = null;          // horizontal gradient, rebuilt on resize
  let rafId = 0;
  let lastTime = 0;
  let time = 0;
  let onScreen = true;
  let frameSkip = false;

  const pointer = { x: 0, y: 0, target: 0, strength: 0 };

  // ---- setup -------------------------------------------------------------

  function build() {
    const mobile = width < 768;
    const spacing = mobile ? 30 : 24;
    let count = clamp(Math.round(height / spacing), 12, 36);
    if (lowPower) count = Math.round(count * 0.6);

    streams = Array.from({ length: count }, (_, i) => ({
      baseY: ((i + 0.5) / count) * height,
      phase: Math.random() * Math.PI * 2,
      amp: 10 + Math.random() * 22,
      f1: 0.0016 + Math.random() * 0.0012,
      f2: 0.0042 + Math.random() * 0.0024,
      s1: 0.18 + Math.random() * 0.22,
      s2: 0.08 + Math.random() * 0.14,
      alpha: i % 5 === 2 ? 0.42 : 0.1 + Math.random() * 0.14,
      width: i % 5 === 2 ? 1.25 : 1,
    }));

    const packetCount = lowPower || mobile ? 3 : 7;
    packets = Array.from({ length: packetCount }, () => spawnPacket(true));

    fade = ctx.createLinearGradient(0, 0, width, 0);
    fade.addColorStop(0, rgba(COLORS.stream, 0));
    fade.addColorStop(mobile ? 0.15 : 0.3, rgba(COLORS.stream, 0.55));
    fade.addColorStop(1, rgba(COLORS.stream, 1));
  }

  function spawnPacket(randomX = false) {
    return {
      stream: Math.floor(Math.random() * streams.length),
      x: randomX ? Math.random() * width : -40,
      speed: 70 + Math.random() * 110,
    };
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dprCap = lowPower ? 1.5 : 2;
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
    draw();
  }

  // ---- geometry ----------------------------------------------------------

  // y position of a stream at x: two layered sine waves whose amplitude grows
  // toward the right, plus a gaussian push away from the pointer.
  function streamY(s, x) {
    const envelope = 0.2 + 0.8 * smoothstep(width * 0.1, width * 0.85, x);
    let y =
      s.baseY +
      s.amp * envelope * (
        0.6 * Math.sin(x * s.f1 + time * s.s1 + s.phase) +
        0.4 * Math.sin(x * s.f2 - time * s.s2 + s.phase * 1.7)
      );

    if (pointer.strength > 0.001) {
      const dx = x - pointer.x;
      const dy = y - pointer.y;
      // Derivative-of-gaussian push: smooth through dy = 0 (no kink where a
      // stream crosses the pointer), strongest one sigma away.
      const sigma = 110;
      const falloff = Math.exp(-(dx * dx + dy * dy) / (2 * sigma * sigma));
      y += 1.65 * 60 * pointer.strength * (dy / sigma) * falloff;
    }
    return y;
  }

  // ---- drawing -----------------------------------------------------------

  function draw() {
    ctx.clearRect(0, 0, width, height);
    if (!streams.length) return;

    const step = width < 768 ? 18 : 14;

    ctx.strokeStyle = fade;
    for (const s of streams) {
      // Streams near the pointer glow slightly brighter.
      const near = pointer.strength *
        Math.exp(-((s.baseY - pointer.y) ** 2) / (2 * 90 * 90));
      ctx.globalAlpha = clamp(s.alpha + near * 0.4, 0, 1);
      ctx.lineWidth = s.width;
      ctx.beginPath();
      for (let x = 0; x <= width + step; x += step) {
        const y = streamY(s, x);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Packets: a bright head with a short tail that follows the stream.
    ctx.lineCap = 'round';
    for (const p of packets) {
      const s = streams[p.stream];
      if (!s) continue;
      const visibility = smoothstep(width * 0.18, width * 0.4, p.x) *
        (1 - smoothstep(width * 0.92, width, p.x));
      if (visibility <= 0) continue;

      const tail = 56;
      const grad = ctx.createLinearGradient(p.x - tail, 0, p.x, 0);
      grad.addColorStop(0, rgba(COLORS.packet, 0));
      grad.addColorStop(1, rgba(COLORS.packet, 0.9));

      ctx.globalAlpha = visibility;
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = p.x - tail; x <= p.x; x += 8) {
        const y = streamY(s, x);
        if (x === p.x - tail) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.fillStyle = rgba(COLORS.packet, 1);
      ctx.beginPath();
      ctx.arc(p.x, streamY(s, p.x), 2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
  }

  // ---- loop --------------------------------------------------------------

  function tick(now) {
    rafId = requestAnimationFrame(tick);

    // Low-power devices render at ~30fps.
    if (lowPower) {
      frameSkip = !frameSkip;
      if (frameSkip) return;
    }

    const dt = Math.min((now - (lastTime || now)) / 1000, 0.05);
    lastTime = now;
    time += dt;

    pointer.strength += (pointer.target - pointer.strength) * Math.min(dt * 6, 1);

    for (const p of packets) {
      p.x += p.speed * dt;
      if (p.x > width + 40) Object.assign(p, spawnPacket());
    }

    draw();
  }

  function start() {
    if (rafId || reducedMotion.matches || !onScreen || document.hidden) return;
    lastTime = 0;
    rafId = requestAnimationFrame(tick);
  }

  function stop() {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }

  // ---- events ------------------------------------------------------------

  function onPointerMove(e) {
    if (e.pointerType === 'touch' || !finePointer.matches) return;
    const rect = canvas.getBoundingClientRect();
    pointer.x = e.clientX - rect.left;
    pointer.y = e.clientY - rect.top;
    pointer.target = 1;
  }

  function onPointerLeave() {
    pointer.target = 0;
  }

  function onVisibility() {
    document.hidden ? stop() : start();
  }

  function onMotionPreference() {
    if (reducedMotion.matches) {
      stop();
      pointer.strength = pointer.target = 0;
      draw();
    } else {
      start();
    }
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);

  const visibilityObserver = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    onScreen ? start() : stop();
  });
  visibilityObserver.observe(canvas);

  pointerTarget.addEventListener('pointermove', onPointerMove, { passive: true });
  pointerTarget.addEventListener('pointerleave', onPointerLeave, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  reducedMotion.addEventListener('change', onMotionPreference);

  resize();
  start();

  return {
    destroy() {
      stop();
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      pointerTarget.removeEventListener('pointermove', onPointerMove);
      pointerTarget.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      reducedMotion.removeEventListener('change', onMotionPreference);
    },
  };
}

function rgba([r, g, b], a) {
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}
