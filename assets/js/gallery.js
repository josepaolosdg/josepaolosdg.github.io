/**
 * Screenshot galleries (PhotoSwipe 5, vendored and mapped in the import map).
 *
 * Markup is plain links, so everything works without JS:
 *   [data-pswp-gallery data-title]   one gallery (a project or a workflow)
 *     a[data-pswp-width]             each screenshot, in order (some may be hidden)
 *     a.feature__media[data-cover]   optional cover; opens at the previewed image
 *     .filmstrip                     optional thumbnails; hover/focus previews in the cover
 *
 * The PhotoSwipe core (54 KB) loads only when a gallery first opens.
 */
import PhotoSwipeLightbox from 'photoswipe/lightbox';

// Line icons drawn in the PhotoSwipe icon colour (its `color` is the secondary).
const ICON = (d) => ({
  isCustomSVG: true,
  inner: `<path d="${d}" fill="none" style="stroke: var(--pswp-icon-color)" stroke-width="1.6" stroke-linecap="square"/>`,
  size: 24,
});

export function initGallery() {
  const galleries = document.querySelectorAll('[data-pswp-gallery]');
  if (!galleries.length) return;

  let coverOpen = null; // { gallery, index } when opened from a cover

  const lightbox = new PhotoSwipeLightbox({
    gallery: '[data-pswp-gallery]',
    children: 'a[data-pswp-width]',
    pswpModule: () => import('photoswipe'),
    bgOpacity: 0.94,
    padding: { top: 64, bottom: 64, left: 16, right: 16 },
    wheelToZoom: true,
    imageClickAction: 'zoom',
    tapAction: 'toggle-controls',
    preload: [1, 2],
    closeTitle: 'Close (Esc)',
    zoomTitle: 'Zoom',
    arrowPrevTitle: 'Previous screenshot',
    arrowNextTitle: 'Next screenshot',
    arrowPrevSVG: ICON('M15 5 8 12l7 7'),
    arrowNextSVG: ICON('m9 5 7 7-7 7'),
    closeSVG: ICON('m6 6 12 12M18 6 6 18'),
  });

  // Alt text for the full-size image, from the gallery title.
  lightbox.addFilter('itemData', (itemData) => {
    const el = itemData.element;
    const gallery = el?.closest('[data-pswp-gallery]');
    if (gallery) {
      const items = [...gallery.querySelectorAll('a[data-pswp-width]')];
      const n = items.indexOf(el) + 1;
      itemData.alt = `${gallery.dataset.title}: screenshot ${n} of ${items.length}`;
      itemData.title = gallery.dataset.title;
    }
    return itemData;
  });

  // Opened from a cover: zoom out of (and back into) the cover image.
  lightbox.addFilter('thumbEl', (thumbEl, data, index) => {
    if (coverOpen && index === coverOpen.index) {
      return coverOpen.gallery.querySelector('[data-cover] img') || thumbEl;
    }
    return thumbEl;
  });
  lightbox.addFilter('placeholderSrc', (src, slide) => {
    if (coverOpen && slide.index === coverOpen.index) {
      return coverOpen.gallery.querySelector('[data-cover] img')?.currentSrc || src;
    }
    return src;
  });

  // Caption: project title in the bottom bar.
  lightbox.on('uiRegister', () => {
    lightbox.pswp.ui.registerElement({
      name: 'caption',
      order: 9,
      isButton: false,
      appendTo: 'root',
      onInit: (el, pswp) => {
        const update = () => { el.textContent = pswp.currSlide?.data?.title || ''; };
        pswp.on('change', update);
        update();
      },
    });
  });

  // Keep the cover and filmstrip in step with the lightbox, so closing
  // returns to the screenshot the visitor was last looking at.
  lightbox.on('change', () => {
    const el = lightbox.pswp.currSlide?.data?.element;
    const gallery = el?.closest('[data-pswp-gallery]');
    const thumb = el?.closest('.filmstrip') ? el : null;
    if (gallery && thumb) setActive(gallery, thumb, { preview: false });
  });
  lightbox.on('close', () => {
    const el = lightbox.pswp.currSlide?.data?.element;
    const gallery = el?.closest('[data-pswp-gallery]');
    if (gallery && el?.closest('.filmstrip')) setActive(gallery, el, { preview: true });
  });
  lightbox.on('destroy', () => { coverOpen = null; });

  lightbox.init();

  for (const gallery of galleries) {
    const cover = gallery.querySelector('[data-cover]');
    const thumbs = [...gallery.querySelectorAll('.filmstrip a')];
    if (!cover || !thumbs.length) continue;

    cover.addEventListener('click', (e) => {
      e.preventDefault();
      const active = gallery.querySelector('.filmstrip a[aria-current="true"]') || thumbs[0];
      const index = thumbs.indexOf(active);
      coverOpen = { gallery, index };
      lightbox.loadAndOpen(index, { gallery });
    });

    for (const thumb of thumbs) {
      thumb.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'mouse') setActive(gallery, thumb, { preview: true });
      });
      thumb.addEventListener('focus', () => setActive(gallery, thumb, { preview: true }));
    }
  }
}

/** Mark a thumbnail current and, optionally, show it in the cover. */
function setActive(gallery, thumb, { preview }) {
  const thumbs = [...gallery.querySelectorAll('.filmstrip a')];
  if (thumb.getAttribute('aria-current') === 'true' && !preview) return;
  thumbs.forEach((t) => {
    if (t === thumb) t.setAttribute('aria-current', 'true');
    else t.removeAttribute('aria-current');
  });

  const cover = gallery.querySelector('[data-cover]');
  if (!cover || !preview) return;
  const n = thumbs.indexOf(thumb) + 1;
  cover.href = thumb.href;
  cover.setAttribute('aria-label', `Open ${gallery.dataset.title} screenshots, image ${n} of ${thumbs.length}`);
  swapCover(cover.querySelector('img'), thumb);
}

/** Crossfade the cover to another screenshot once it has decoded. */
function swapCover(img, thumb) {
  const full = thumb.getAttribute('href');
  const w = Number(thumb.dataset.pswpWidth);
  const h = Number(thumb.dataset.pswpHeight);
  if (img.dataset.full === full || (!img.dataset.full && img.src.endsWith(full))) return;

  // Medium size exists only for images wider than 960px.
  const md = full.replace(/\/(\d+)\.webp$/, '/md/$1.webp');
  const srcset = w > 960 ? `${md} 960w, ${full} ${w}w` : '';
  img.dataset.full = full;

  const next = new Image();
  next.sizes = img.sizes || '(min-width: 1024px) 55vw, 92vw';
  if (srcset) next.srcset = srcset;
  next.src = w > 960 ? md : full;

  img.classList.add('is-swapping');
  next.decode().catch(() => {}).then(() => {
    if (img.dataset.full !== full) return; // a newer hover won
    if (srcset) img.srcset = srcset; else img.removeAttribute('srcset');
    img.src = next.src;
    img.width = w;
    img.height = h;
    img.classList.remove('is-swapping');
  });
}
