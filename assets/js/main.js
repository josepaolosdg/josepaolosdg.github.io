import { createSignalField } from './signal-field.js';
import { initNav } from './nav.js';
import { initGallery } from './gallery.js';
import { initMotion } from './motion.js';

initNav();
initGallery();
initMotion();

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
