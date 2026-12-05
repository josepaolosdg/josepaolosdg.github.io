/**
 * Capabilities constellation: an interactive map linking each capability to
 * the technologies it uses. Built entirely from the .cap rows in the page,
 * which remain the full, accessible version of the same content.
 *
 * - Layout: capabilities sit on an ellipse; technologies settle between the
 *   capabilities that use them via a small, deterministic force relaxation
 *   (no library: ~44 nodes settle in well under a millisecond per pass).
 * - Interaction: capability buttons (keyboard and screen readers) or hub
 *   nodes select a capability; hovering a technology shows who shares it.
 * - Motion: nodes bloom and edges draw on first view; a pointer "lens" parts
 *   nearby nodes. Both are skipped under reduced motion.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';
const MONO_CHAR = 6.7; // px per character at the 11px mono label size

export function initConstellation() {
  const mount = document.querySelector('[data-constellation]');
  const rows = [...document.querySelectorAll('.cap')];
  if (!mount || !rows.length) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const data = readData(rows);
  const ui = buildShell(mount, data);

  let state = { selected: null, hover: null };
  let graph = null;

  const render = () => {
    const w = ui.stage.clientWidth;
    if (!w) return;
    const h = Math.round(w >= 640 ? Math.min(w * 0.66, 620) : w * 1.15);
    graph = buildGraph(ui.stage, data, w, h, (hub) => select(hub === state.selected ? null : hub), setHover);
    apply();
  };

  function select(hubId) {
    state.selected = hubId;
    apply();
    renderPanel(ui.panel, data, state.selected);
  }

  function setHover(target) {
    state.hover = target;
    apply();
  }

  /** Light the focused hub (or hovered tech) and its connections; dim the rest. */
  function apply() {
    const focus = state.hover || (state.selected ? { hub: state.selected } : null);
    const lit = new Set();
    if (focus?.hub) {
      lit.add(focus.hub);
      data.links.filter((l) => l.hub === focus.hub).forEach((l) => lit.add(l.tech));
    } else if (focus?.tech) {
      lit.add(focus.tech);
      data.links.filter((l) => l.tech === focus.tech).forEach((l) => lit.add(l.hub));
    }
    graph?.svg.classList.toggle('has-focus', Boolean(focus));
    graph?.nodes.forEach((n, id) => n.el.classList.toggle('is-lit', lit.has(id)));
    graph?.edges.forEach((e) => e.el.classList.toggle('is-lit', lit.has(e.hub) && lit.has(e.tech)));
    ui.buttons.forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.hub === state.selected));
      b.classList.toggle('is-lit', lit.has(b.dataset.hub));
    });
  }

  ui.buttons.forEach((b) => {
    b.addEventListener('click', () => select(b.dataset.hub === state.selected ? null : b.dataset.hub));
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') setHover({ hub: b.dataset.hub }); });
    b.addEventListener('pointerleave', () => setHover(null));
  });
  mount.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.selected) select(null);
  });

  renderPanel(ui.panel, data, null);
  render();

  // Rebuild when the width changes meaningfully (not on mobile URL-bar resizes).
  let lastW = ui.stage.clientWidth;
  new ResizeObserver(() => {
    const w = ui.stage.clientWidth;
    if (Math.abs(w - lastW) < 24) return;
    lastW = w;
    render();
    graph?.svg.classList.add('is-in');
  }).observe(ui.stage);

  // Entrance on first view.
  if (reduce) {
    mount.classList.add('is-static');
    graph?.svg.classList.add('is-in');
  } else {
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      graph?.svg.classList.add('is-in');
    }, { rootMargin: '0px 0px -15% 0px' });
    io.observe(ui.stage);
    initLens(ui.stage, () => graph);
  }
}

/* -------------------------------------------------------------------------- */

function readData(rows) {
  const hubs = rows.map((row, i) => ({
    id: `hub-${i}`,
    num: row.querySelector('.cap__num')?.textContent.trim() ?? String(i + 1).padStart(2, '0'),
    title: row.querySelector('.cap__title')?.textContent.trim() ?? '',
    short: row.dataset.short || row.querySelector('.cap__title')?.textContent.trim(),
    desc: row.querySelector('.cap__desc')?.textContent.trim() ?? '',
    techs: [...row.querySelectorAll('.tags li')].map((li) => li.textContent.trim()),
    projects: [...row.querySelectorAll('.cap__projects a')].map((a) => ({ text: a.textContent.trim(), href: a.getAttribute('href') })),
  }));

  const techs = new Map();
  const links = [];
  for (const hub of hubs) {
    for (const name of hub.techs) {
      const id = `tech-${name}`;
      if (!techs.has(id)) techs.set(id, { id, name, hubs: [] });
      techs.get(id).hubs.push(hub.id);
      links.push({ hub: hub.id, tech: id });
    }
  }
  return { hubs, techs: [...techs.values()], links };
}

function buildShell(mount, data) {
  const techCount = data.techs.length;
  mount.innerHTML = `
    <div class="constellation__side">
      <p class="constellation__label"><span class="pulse" aria-hidden="true"></span>Capability map</p>
      <div class="constellation__controls" role="group" aria-label="Show a capability on the map">
        ${data.hubs.map((h) => `
          <button type="button" class="constellation__btn" data-hub="${h.id}" aria-pressed="false">
            <span class="constellation__btn-num">${h.num}</span>${escapeHtml(h.short)}
          </button>`).join('')}
      </div>
      <div class="constellation__panel" aria-live="polite"></div>
    </div>
    <div class="constellation__stage">
      <p class="visually-hidden" id="constellation-desc">A map linking ${data.hubs.length} capabilities to the ${techCount} technologies used across them. The same information is listed in full below.</p>
    </div>`;
  return {
    stage: mount.querySelector('.constellation__stage'),
    panel: mount.querySelector('.constellation__panel'),
    buttons: [...mount.querySelectorAll('.constellation__btn')],
  };
}

function renderPanel(panel, data, hubId) {
  if (!hubId) {
    const shared = data.techs.filter((t) => t.hubs.length > 1).map((t) => t.name);
    panel.innerHTML = `
      <p class="constellation__stat"><strong>${data.hubs.length}</strong> capabilities <span aria-hidden="true">·</span> <strong>${data.techs.length}</strong> technologies</p>
      <p class="constellation__text">Select a capability to trace its technologies and the projects behind it. Larger nodes are shared across capabilities: ${escapeHtml(shared.join(', '))}.</p>`;
    return;
  }
  const hub = data.hubs.find((h) => h.id === hubId);
  panel.innerHTML = `
    <p class="constellation__kicker">${hub.num} / Capability</p>
    <h3 class="constellation__title">${escapeHtml(hub.title)}</h3>
    <p class="constellation__text">${escapeHtml(hub.desc)}</p>
    <ul class="constellation__projects" aria-label="Projects">
      ${hub.projects.map((p) => `<li><a class="link" href="${escapeHtml(p.href)}">${escapeHtml(p.text)}</a></li>`).join('')}
    </ul>`;
}

/* -------------------------------------------------------------------------- */

function layout(data, W, H) {
  const rand = mulberry32(11);
  const cx = W / 2;
  const cy = H / 2;
  const wide = W >= 640;
  const rx = W * (wide ? 0.34 : 0.3);
  const ry = H * (wide ? 0.3 : 0.32);
  const hubR = wide ? 30 : 24;
  const pos = new Map();

  data.hubs.forEach((h, i) => {
    const a = -Math.PI / 2 + (i / data.hubs.length) * Math.PI * 2;
    pos.set(h.id, { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry, r: hubR, fixed: true });
  });

  const nodes = data.techs.map((t) => {
    const hp = t.hubs.map((id) => pos.get(id));
    const ax = hp.reduce((s, p) => s + p.x, 0) / hp.length;
    const ay = hp.reduce((s, p) => s + p.y, 0) / hp.length;
    // Shared techs start pulled toward the centre; single-hub techs fan out around their hub.
    const pull = t.hubs.length > 1 ? 0.35 : -0.15;
    const n = {
      id: t.id,
      x: ax + (cx - ax) * pull + (rand() - 0.5) * 60,
      y: ay + (cy - ay) * pull + (rand() - 0.5) * 60,
      r: Math.max(t.name.length * MONO_CHAR * 0.5, 14) + 6,
      hubs: t.hubs,
    };
    pos.set(t.id, n);
    return n;
  });

  const L = wide ? Math.min(W, H) * 0.2 : W * 0.24;
  const pad = 12;
  for (let iter = 0; iter < 360; iter++) {
    const alpha = 1 - iter / 360;
    // Springs toward each hub that uses the tech
    for (const n of nodes) {
      for (const hid of n.hubs) {
        const h = pos.get(hid);
        const dx = n.x - h.x;
        const dy = n.y - h.y;
        const d = Math.hypot(dx, dy) || 1;
        const f = ((d - L) / d) * 0.05 * alpha;
        n.x -= dx * f;
        n.y -= dy * f;
      }
    }
    // Collision between techs (label-sized) and against hubs
    const all = [...nodes, ...data.hubs.map((h) => pos.get(h.id))];
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = 0; j < all.length; j++) {
        const b = all[j];
        if (a === b) continue;
        const dx = a.x - b.x;
        const dy = (a.y - b.y) * 1.8; // labels are wide: separate vertically sooner
        const d = Math.hypot(dx, dy) || 0.01;
        const min = a.r + b.r * (b.fixed ? 1.4 : 1);
        if (d < min) {
          const push = ((min - d) / d) * (b.fixed ? 0.5 : 0.25);
          a.x += dx * push;
          a.y += (dy / 1.8) * push;
          if (!b.fixed) { b.x -= dx * push; b.y -= (dy / 1.8) * push; }
        }
      }
    }
    // Keep inside the stage
    for (const n of nodes) {
      n.x = Math.min(W - n.r - pad + 6, Math.max(n.r + pad - 6, n.x));
      n.y = Math.min(H - 24, Math.max(18, n.y));
    }
  }
  return { pos, hubR };
}

function buildGraph(stage, data, W, H, onHubClick, onHover) {
  stage.querySelector('svg')?.remove();
  const { pos, hubR } = layout(data, W, H);
  const cx = W / 2;
  const cy = H / 2;

  const svg = el('svg', {
    class: 'constellation__graph',
    viewBox: `0 0 ${W} ${H}`,
    width: W,
    height: H,
    role: 'img',
    'aria-labelledby': 'constellation-desc',
  });
  const gEdges = el('g', { class: 'c-edges' });
  const gNodes = el('g', { class: 'c-nodes' });
  svg.append(gEdges, gNodes);

  const nodes = new Map();
  const edges = [];

  data.links.forEach((l, i) => {
    const a = pos.get(l.hub);
    const b = pos.get(l.tech);
    const line = el('line', { class: 'c-edge', x1: a.x, y1: a.y, x2: b.x, y2: b.y, pathLength: 1 });
    line.style.setProperty('--delay', `${300 + i * 12}ms`);
    gEdges.append(line);
    edges.push({ el: line, hub: l.hub, tech: l.tech });
  });

  // Technologies
  data.techs.forEach((t) => {
    const p = pos.get(t.id);
    const shared = t.hubs.length > 1;
    const g = el('g', { class: `c-node c-tech${shared ? ' is-shared' : ''}` });
    const body = el('g', { class: 'c-node__body' });
    body.append(
      el('circle', { r: shared ? 5 : 3.5 }),
      Object.assign(el('text', { y: 17, 'text-anchor': 'middle' }), { textContent: t.name }),
    );
    g.append(body);
    const dist = Math.hypot(p.x - cx, p.y - cy);
    body.style.setProperty('--delay', `${200 + dist * 1.1}ms`);
    g.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') onHover({ tech: t.id }); });
    g.addEventListener('pointerleave', () => onHover(null));
    gNodes.append(g);
    nodes.set(t.id, { el: g, x: p.x, y: p.y });
  });

  // Capabilities (on top)
  data.hubs.forEach((h) => {
    const p = pos.get(h.id);
    const below = p.y >= cy;
    const g = el('g', { class: 'c-node c-hub' });
    const body = el('g', { class: 'c-node__body' });
    body.append(
      el('circle', { class: 'c-hub__halo', r: hubR + 10 }),
      el('circle', { class: 'c-hub__ring', r: hubR }),
      Object.assign(el('text', { class: 'c-hub__num', y: 4, 'text-anchor': 'middle' }), { textContent: h.num }),
      Object.assign(el('text', { class: 'c-hub__label', y: below ? hubR + 22 : -hubR - 12, 'text-anchor': 'middle' }), { textContent: h.short }),
    );
    g.append(body);
    body.style.setProperty('--delay', '0ms');
    g.addEventListener('click', () => onHubClick(h.id));
    g.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') onHover({ hub: h.id }); });
    g.addEventListener('pointerleave', () => onHover(null));
    gNodes.append(g);
    nodes.set(h.id, { el: g, x: p.x, y: p.y });
  });

  nodes.forEach((n) => setPos(n, 0, 0));
  stage.append(svg);
  return { svg, nodes, edges, W, H };
}

/** Pointer lens: nodes near the cursor ease outward, edges follow. */
function initLens(stage, getGraph) {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const RADIUS = 150;
  const PUSH = 16;
  let pointer = null;
  let raf = 0;
  const off = new Map(); // id -> {x, y} current offset

  const tick = () => {
    raf = 0;
    const g = getGraph();
    if (!g) return;
    let moving = false;
    g.nodes.forEach((n, id) => {
      let tx = 0;
      let ty = 0;
      if (pointer) {
        const dx = n.x - pointer.x;
        const dy = n.y - pointer.y;
        const d = Math.hypot(dx, dy);
        if (d < RADIUS && d > 0.5) {
          const k = (1 - d / RADIUS) ** 2 * PUSH;
          tx = (dx / d) * k;
          ty = (dy / d) * k;
        }
      }
      const o = off.get(id) || { x: 0, y: 0 };
      o.x += (tx - o.x) * 0.18;
      o.y += (ty - o.y) * 0.18;
      off.set(id, o);
      if (Math.abs(tx - o.x) > 0.05 || Math.abs(ty - o.y) > 0.05) moving = true;
      setPos(n, o.x, o.y);
    });
    for (const e of g.edges) {
      const a = g.nodes.get(e.hub);
      const b = g.nodes.get(e.tech);
      const oa = off.get(e.hub);
      const ob = off.get(e.tech);
      e.el.setAttribute('x1', (a.x + oa.x).toFixed(1));
      e.el.setAttribute('y1', (a.y + oa.y).toFixed(1));
      e.el.setAttribute('x2', (b.x + ob.x).toFixed(1));
      e.el.setAttribute('y2', (b.y + ob.y).toFixed(1));
    }
    if (moving) raf = requestAnimationFrame(tick);
  };

  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const svg = getGraph()?.svg;
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
    if (!raf) raf = requestAnimationFrame(tick);
  }, { passive: true });
  stage.addEventListener('pointerleave', () => {
    pointer = null;
    if (!raf) raf = requestAnimationFrame(tick);
  });
}

/* -------------------------------------------------------------------------- */

function setPos(n, ox, oy) {
  n.el.setAttribute('transform', `translate(${(n.x + ox).toFixed(1)} ${(n.y + oy).toFixed(1)})`);
}

function el(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
