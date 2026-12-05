/**
 * Site navigation: header background on scroll, active-section highlight,
 * and the mobile menu (a modal panel with focus trapping).
 */

export function initNav() {
  initHeaderState();
  initScrollSpy();
  initMobileMenu();
}

function initHeaderState() {
  const header = document.querySelector('[data-header]');
  if (!header) return;

  let ticking = false;
  const root = document.documentElement;
  const update = () => {
    const max = root.scrollHeight - window.innerHeight;
    header.classList.toggle('is-scrolled', window.scrollY > 8);
    header.style.setProperty('--progress', max > 0 ? (window.scrollY / max).toFixed(4) : '0');
    ticking = false;
  };

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  update();
}

function initScrollSpy() {
  const links = [...document.querySelectorAll('[data-nav-link]')];
  const sections = links
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);
  if (!sections.length) return;

  const setCurrent = (id) => {
    for (const link of links) {
      if (link.getAttribute('href') === `#${id}`) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  };

  // A section counts as current while it crosses the middle band of the viewport.
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) setCurrent(entry.target.id);
    }
  }, { rootMargin: '-45% 0px -50% 0px' });

  sections.forEach((section) => observer.observe(section));

  // Above the first tracked section (hero, Now building), nothing is current.
  const first = sections[0];
  window.addEventListener('scroll', () => {
    if (first.getBoundingClientRect().top > window.innerHeight * 0.5) setCurrent(null);
  }, { passive: true });
}

function initMobileMenu() {
  const menu = document.querySelector('[data-menu]');
  const openBtn = document.querySelector('[data-menu-open]');
  const closeBtn = menu?.querySelector('[data-menu-close]');
  if (!menu || !openBtn || !closeBtn) return;

  const focusable = () => [...menu.querySelectorAll('a[href], button')];

  function open() {
    menu.hidden = false;
    openBtn.setAttribute('aria-expanded', 'true');
    document.body.classList.add('menu-open');
    focusable()[1]?.focus(); // first menu link after the brand mark
    document.addEventListener('keydown', onKeydown);
  }

  function close({ restoreFocus = true } = {}) {
    if (menu.hidden) return;
    menu.hidden = true;
    openBtn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('menu-open');
    document.removeEventListener('keydown', onKeydown);
    if (restoreFocus) openBtn.focus();
  }

  function onKeydown(e) {
    if (e.key === 'Escape') {
      close();
      return;
    }
    if (e.key !== 'Tab') return;
    const items = focusable();
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  openBtn.addEventListener('click', open);
  closeBtn.addEventListener('click', () => close());

  // Following a link closes the menu; the browser then scrolls to the target.
  menu.addEventListener('click', (e) => {
    if (e.target.closest('[data-menu-link]')) close({ restoreFocus: false });
  });

  // The menu is mobile-only: close it if the viewport grows past the breakpoint.
  window.matchMedia('(min-width: 960px)').addEventListener('change', (e) => {
    if (e.matches) close({ restoreFocus: false });
  });
}
