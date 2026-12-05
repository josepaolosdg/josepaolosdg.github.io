/**
 * Pointer effects (mouse and trackpad only):
 *  - spotlight: panels glow where the pointer is, with an electric border ring
 *  - tilt: project covers tilt in 3D toward the pointer, with a light glare
 *  - magnetic: primary actions pull slightly toward the pointer
 *  - blueprint: a faint dot grid is revealed around the pointer
 *
 * Off for touch, reduced motion, and (for the costlier ones) low-power devices.
 * One delegated pointermove listener; all writes are batched per frame.
 */

const SPOT = '.flow, .cap, .pipeline__node, .pipeline__sources li, .leadership, .feature__media';
const MAGNETIC = '.hero__actions .btn, .header-cv, .contact__email';

export function initEffects() {
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!fine.matches || reduce.matches) return;

  document.documentElement.classList.add('fx');
  document.querySelectorAll(SPOT).forEach((el) => { el.dataset.spot = ''; });
  document.querySelectorAll(MAGNETIC).forEach((el) => { el.dataset.magnetic = ''; });

  const lowPower = isLowPower();
  const blueprint = lowPower ? null : createBlueprint();

  let pending = null;
  let raf = 0;
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    pending = e;
    if (!raf) raf = requestAnimationFrame(flush);
  }, { passive: true });

  let lastSpot = null;
  let lastTilt = null;
  let lastMagnet = null;

  function flush() {
    raf = 0;
    const e = pending;
    if (!e) return;
    const target = e.target instanceof Element ? e.target : null;

    // Spotlight
    const spot = target?.closest('[data-spot]');
    if (spot) {
      const r = spot.getBoundingClientRect();
      spot.style.setProperty('--sx', `${e.clientX - r.left}px`);
      spot.style.setProperty('--sy', `${e.clientY - r.top}px`);
    }
    lastSpot = spot;

    // Tilt (project covers, once revealed)
    const tilt = lowPower ? null : target?.closest('.feature__media');
    if (lastTilt && lastTilt !== tilt) resetTilt(lastTilt);
    if (tilt && (tilt.classList.contains('is-in') || !tilt.dataset.reveal)) {
      const r = tilt.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      tilt.style.transition = 'transform 140ms ease-out, border-color 300ms ease-out';
      tilt.style.transform = `perspective(1100px) rotateX(${(-py * 6).toFixed(2)}deg) rotateY(${(px * 8).toFixed(2)}deg) translateZ(0)`;
      lastTilt = tilt;
    } else {
      lastTilt = null;
    }

    // Magnetic
    const magnet = target?.closest('[data-magnetic]');
    if (lastMagnet && lastMagnet !== magnet) release(lastMagnet);
    if (magnet) {
      const r = magnet.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const max = 6;
      magnet.style.translate = `${clamp(dx * 0.18, -max, max).toFixed(1)}px ${clamp(dy * 0.3, -max, max).toFixed(1)}px`;
    }
    lastMagnet = magnet;

    // Blueprint grid follows the pointer, except over the hero's own field.
    blueprint?.move(e.clientX, e.clientY, !target?.closest('.hero, dialog, .mobile-menu'));
  }

  document.addEventListener('pointerleave', () => {
    blueprint?.hide();
    if (lastTilt) resetTilt(lastTilt);
    if (lastMagnet) release(lastMagnet);
    lastTilt = lastMagnet = null;
  });
}

function resetTilt(el) {
  el.style.transition = 'transform 700ms cubic-bezier(0.16, 1, 0.3, 1), border-color 300ms ease-out';
  el.style.transform = '';
}

function release(el) {
  const from = el.style.translate;
  el.style.translate = '';
  if (from) {
    el.animate([{ translate: from }, { translate: '0px 0px' }], {
      duration: 500,
      easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
    });
  }
}

/** A small layer that reveals a viewport-fixed dot grid around the pointer. */
function createBlueprint() {
  const el = document.createElement('div');
  el.className = 'blueprint';
  el.setAttribute('aria-hidden', 'true');
  document.body.append(el);
  const R = 260; // half the layer size, matches CSS

  return {
    move(x, y, visible) {
      // Move the layer with a transform; shift its pattern the opposite way so
      // the dots stay fixed to the viewport while the "lens" travels.
      el.style.transform = `translate3d(${x - R}px, ${y - R}px, 0)`;
      el.style.backgroundPosition = `${-(x - R)}px ${-(y - R)}px`;
      el.classList.toggle('is-on', visible);
    },
    hide() { el.classList.remove('is-on'); },
  };
}

function isLowPower() {
  const c = navigator.connection;
  return Boolean(c?.saveData)
    || (navigator.hardwareConcurrency || 8) <= 4
    || (navigator.deviceMemory || 8) <= 4;
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
