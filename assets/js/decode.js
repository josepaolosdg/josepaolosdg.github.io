/**
 * Decode effect: monospaced labels scramble, then resolve left to right,
 * like a terminal readout. Used only on mono text, so widths never shift.
 *
 * Accessibility: while a label animates, the scrambled copy is aria-hidden
 * and the real text sits beside it in a visually hidden span. When the
 * animation ends, the original text node is restored untouched.
 */

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#/<>_+=*';
const DIGITS = '0123456789';
const SWAP_EVERY = 45; // ms between random-glyph changes (avoids flicker)

// Labels that decode once when they scroll into view.
const ON_REVEAL = [
  '.section-head__index',
  '.index__group-title',
  '.feature__kind',
  '.flow__platform',
  '.cap__label',
  '.pipeline__label',
  '.leadership__label',
];

export function initDecode() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Hero label decodes as the hero enters.
  const heroIndex = document.querySelector('.hero__index');
  if (heroIndex) setTimeout(() => decode(heroIndex, { duration: 900 }), 250);

  // The one metric on the page counts in.
  const stat = document.querySelector('.flow__stat strong');

  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      io.unobserve(entry.target);
      const isStat = entry.target === stat;
      // Start as the section-index rule finishes drawing.
      setTimeout(() => decode(entry.target, isStat ? { duration: 1100, glyphs: DIGITS } : {}), isStat ? 400 : 180);
    }
  }, { rootMargin: '0px 0px -10% 0px' });

  document.querySelectorAll(ON_REVEAL.join(',')).forEach((el) => {
    if (!el.closest('.hero')) io.observe(el);
  });
  if (stat) io.observe(stat);

  // Nav links re-decode on hover (pointer only; focus keeps text stable).
  document.querySelectorAll('.site-nav__link').forEach((link) => {
    link.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse') decode(link, { duration: 380 });
    });
  });
}

export function decode(el, { duration = 650, glyphs = GLYPHS } = {}) {
  if (el.dataset.decoding) return;
  el.dataset.decoding = 'true';

  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
  });
  const textNodes = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode);
  if (!textNodes.length) { delete el.dataset.decoding; return; }

  // Swap each text node for (scrambled, aria-hidden) + (real, visually hidden).
  let offset = 0;
  const parts = textNodes.map((node) => {
    const text = node.nodeValue;
    const shown = document.createElement('span');
    shown.setAttribute('aria-hidden', 'true');
    shown.textContent = text;
    const real = document.createElement('span');
    real.className = 'visually-hidden';
    real.textContent = text;
    node.replaceWith(shown, real);
    const part = { node, text, shown, real, start: offset };
    offset += text.length;
    return part;
  });
  const total = offset;

  const random = (ch) => {
    const g = glyphs[(Math.random() * glyphs.length) | 0];
    return ch === ch.toLowerCase() && ch !== ch.toUpperCase() ? g.toLowerCase() : g;
  };

  const t0 = performance.now();
  let lastSwap = -Infinity;

  const frame = (now) => {
    const p = Math.min(1, (now - t0) / duration);
    if (now - lastSwap >= SWAP_EVERY || p === 1) {
      lastSwap = now;
      // Resolve front sweeps left to right with an eased start.
      const front = (1 - (1 - p) ** 2) * total;
      for (const part of parts) {
        let out = '';
        for (let i = 0; i < part.text.length; i++) {
          const ch = part.text[i];
          out += part.start + i < front || /\s|[·/&]/.test(ch) ? ch : random(ch);
        }
        part.shown.textContent = out;
      }
    }
    if (p < 1) {
      requestAnimationFrame(frame);
    } else {
      for (const part of parts) {
        part.real.remove();
        part.shown.replaceWith(part.node);
      }
      delete el.dataset.decoding;
    }
  };
  requestAnimationFrame(frame);
}
