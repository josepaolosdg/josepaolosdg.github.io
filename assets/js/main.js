import { createSignalField } from './signal-field.js';
import { initNav } from './nav.js';
import { initMotion } from './motion.js';
import { initDecode } from './decode.js';
import { initEffects } from './effects.js';
import { initTicker } from './ticker.js';
import { initConstellation } from './constellation.js';
import { initRunner } from './runner.js';

// Footer copyright year (the static value is the no-JS fallback).
const year = document.querySelector('[data-year]');
if (year) year.textContent = String(new Date().getFullYear());

initNav();
// Loaded separately: it needs the import map (Safari 16.4+). If that fails,
// gallery links still open the full images and everything else still runs.
import('./gallery.js')
  .then(({ initGallery }) => initGallery())
  .catch((error) => console.warn('Gallery lightbox unavailable:', error));
initMotion();
initDecode();
initEffects();
initTicker();
initConstellation();
initRunner();

const hero = document.querySelector('.hero');
const field = hero?.querySelector('.hero__field');

if (hero && field) {
  try {
    createSignalField(field, { pointerTarget: hero });
  } catch (error) {
    // The field is decorative; the hero is complete without it.
    field.remove();
    console.warn('Signal field disabled:', error);
  }
}
