/**
 * Screenshot gallery in a native <dialog>.
 *
 * Any element with data-gallery="<folder>" data-count="<n>" data-title="<name>"
 * opens img/<folder>/1.webp … <n>.webp. The dialog gives focus trapping and
 * Escape-to-close for free; arrow keys step through the screenshots.
 */

export function initGallery() {
  const dialog = document.querySelector('[data-gallery-dialog]');
  if (!dialog || typeof dialog.showModal !== 'function') return;

  const img = dialog.querySelector('[data-gallery-img]');
  const titleEl = dialog.querySelector('[data-gallery-title]');
  const countEl = dialog.querySelector('[data-gallery-count]');
  const prevBtn = dialog.querySelector('[data-gallery-prev]');
  const nextBtn = dialog.querySelector('[data-gallery-next]');
  const closeBtn = dialog.querySelector('[data-gallery-close]');

  const state = { folder: '', count: 0, title: '', index: 0, returnFocus: null };

  function render() {
    const n = state.index + 1;
    img.src = `img/${state.folder}/${n}.webp`;
    img.alt = `${state.title}: screenshot ${n} of ${state.count}`;
    countEl.textContent = state.count > 1 ? `${n} / ${state.count}` : '';
  }

  function open(trigger) {
    state.folder = trigger.dataset.gallery;
    state.count = Math.max(1, Number(trigger.dataset.count) || 1);
    state.title = trigger.dataset.title || '';
    state.index = 0;

    // Decorative image buttons aren't focusable: return focus to the
    // visible "View screenshots" button of the same project instead.
    state.returnFocus = trigger.getAttribute('aria-hidden') === 'true'
      ? trigger.closest('article')?.querySelector('.shots-btn') ?? trigger
      : trigger;

    titleEl.textContent = state.title;
    prevBtn.hidden = nextBtn.hidden = state.count < 2;
    render();
    dialog.showModal();
    closeBtn.focus();
  }

  function step(delta) {
    if (state.count < 2) return;
    state.index = (state.index + delta + state.count) % state.count;
    render();
  }

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-gallery]');
    if (trigger) open(trigger);
  });

  prevBtn.addEventListener('click', () => step(-1));
  nextBtn.addEventListener('click', () => step(1));
  closeBtn.addEventListener('click', () => dialog.close());

  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });

  // Clicking the backdrop (outside the dialog box) closes it.
  dialog.addEventListener('click', (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!inside) dialog.close();
  });

  dialog.addEventListener('close', () => {
    img.removeAttribute('src'); // release large images
    state.returnFocus?.focus();
  });
}
