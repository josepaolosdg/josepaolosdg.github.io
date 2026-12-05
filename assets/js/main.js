import { createSignalField } from './signal-field.js';
import { initNav } from './nav.js';
import { initGallery } from './gallery.js';
import { initMotion } from './motion.js';
import { initDecode } from './decode.js';
import { initEffects } from './effects.js';
import { initTicker } from './ticker.js';
import { initConstellation } from './constellation.js';
import { initRunner } from './runner.js';

initNav();
initGallery();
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
