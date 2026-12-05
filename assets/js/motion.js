/**
 * Motion system: scroll-triggered reveals and the live pipeline.
 *
 * Content is fully visible without this module. It runs only when the visitor
 * has not asked for reduced motion: it adds `html.motion`, tags elements with
 * data-reveal="<variant>", and adds `.is-in` once each element enters the
 * viewport. All choreography (distances, durations, staggers) lives in
 * motion.css. Reveals run once; scrolling is never intercepted.
 */

// What animates, and how. Order within a group defines the stagger.
const REVEALS = [
  // Section headings: index rule draws, title wipes up, intro follows.
  { select: '.section-head__index, .contact .section-head__index', variant: 'index' },
  { select: '.section-head__title, .now__title, .contact__title, .index__title', variant: 'title' },
  { select: '.section-head__intro, .now__text', variant: 'fade', delay: 120 },

  // Now building: the diagram assembles left to right, then data flows.
  { select: '.pipeline', variant: 'pipeline' },

  // Capabilities: each row's rule draws, then its columns follow.
  { select: '.cap', variant: 'row' },
  { select: '.leadership', variant: 'panel' },
  { select: '.leadership__points li', variant: 'fade', stagger: 90, group: '.leadership__points' },

  // Work: cover wipes open from the side nearest the text, then the copy.
  { select: '.feature__media', variant: 'wipe' },
  { select: '.feature__body > *', variant: 'fade', stagger: 70, group: '.feature__body', max: 6 },
  // Filmstrips reveal as one group: thumbnails scrolled out of a strip's
  // overflow are clipped and would never intersect on their own.
  { select: '.filmstrip', variant: 'strip' },
  { select: '.index__group-title', variant: 'index' },
  { select: '.index__list > li', variant: 'fade', stagger: 60, group: '.index__list', max: 6 },

  // Automation Lab: each workflow traces its steps from trigger to result.
  { select: '.flow', variant: 'flow' },

  // Contact.
  { select: '.contact__grid > *', variant: 'fade', stagger: 90, group: '.contact__grid' },
];

const STEP_STAGGER = 110; // ms between workflow steps

export function initMotion() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce.matches || !('IntersectionObserver' in window)) return;

  const targets = tagElements();
  document.documentElement.classList.add('motion');

  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-in');
      io.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -10% 0px' });

  targets.forEach((el) => io.observe(el));

  // If the visitor turns on reduced motion mid-visit, show everything at once.
  reduce.addEventListener('change', (e) => {
    if (!e.matches) return;
    targets.forEach((el) => el.classList.add('is-in'));
    document.documentElement.classList.remove('motion');
    io.disconnect();
  });

  initLivePipeline();
}

function tagElements() {
  const tagged = new Set();

  for (const { select, variant, delay = 0, stagger = 0, group, max = 8 } of REVEALS) {
    for (const el of document.querySelectorAll(select)) {
      if (tagged.has(el) || el.closest('.hero')) continue;
      el.dataset.reveal = variant;

      let d = delay;
      if (stagger && group) {
        const siblings = [...el.closest(group).querySelectorAll(select)];
        d += Math.min(siblings.indexOf(el), max) * stagger;
      }
      if (d) el.style.setProperty('--reveal-delay', `${d}ms`);
      tagged.add(el);
    }
  }

  // Workflow steps get their position so the CSS can sequence them.
  for (const flow of document.querySelectorAll('.flow')) {
    flow.querySelectorAll('.flow__step').forEach((step, i) => {
      step.style.setProperty('--step-delay', `${300 + i * STEP_STAGGER}ms`);
    });
  }

  document.querySelectorAll('.filmstrip').forEach((strip) => {
    strip.querySelectorAll('li').forEach((li, i) => li.style.setProperty('--i', Math.min(i, 8)));
  });

  // Sides alternate on desktop, so each cover opens toward its text.
  document.querySelectorAll('.feature:nth-child(even) .feature__media')
    .forEach((el) => el.classList.add('from-left'));

  return [...tagged];
}

/** Data packets travel the pipeline only while it is on screen. */
function initLivePipeline() {
  const pipeline = document.querySelector('.pipeline');
  if (!pipeline) return;

  const io = new IntersectionObserver(([entry]) => {
    pipeline.classList.toggle('is-live', entry.isIntersecting);
  });
  io.observe(pipeline);
}
