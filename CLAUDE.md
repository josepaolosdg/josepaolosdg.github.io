# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Personal developer portfolio of Jose Paolo de Guzman, published as a GitHub Pages user site (`josepaolosdg/josepaolosdg.github.io`). GitHub Pages serves the repository root of `master` as-is: there is no build step, and pushing to `master` deploys. A redesign is in progress on the `redesign` branch; the live site must not change until the user approves the merge.

## Commands

There is no build, lint or test tooling. Preview with any static server from the repo root, for example:

```
python -m http.server 8000
```

Open pages through a server rather than `file://`, so that ES modules and relative asset paths behave as on GitHub Pages.

## Architecture (redesign branch)

- `index.html` is a single semantic page: hero, Now building, Capabilities (with Technical leadership), Work (featured case studies plus a grouped index), Automation Lab, Contact. All content is in the HTML; JS only adds behaviour. There are no CDN dependencies: fonts, logos and icons (an inline SVG sprite at the top of `<body>`) are local.
- CSS is plain files loaded in order: `tokens.css` (design-token source of truth; use `--electric-text` for small electric-blue text and `--electric-fill` for filled buttons, since plain `--electric` fails AA at small sizes), `base.css` (reset, focus, reduced motion), `layout.css` (header, mobile menu, sections), `components.css` (buttons, tags, logos, PhotoSwipe theme), `hero.css`, `sections.css`, `motion.css`, `effects.css`, `viz.css`.
- JS is native ES modules: `main.js` imports `nav.js` (header state, scroll spy, mobile menu with focus trap), `gallery.js` (PhotoSwipe lightbox) and `signal-field.js` (the hero background, dependency-free Canvas 2D); it also runs `constellation.js` and `runner.js`.
- Motion: `motion.js` decides what animates (a `REVEALS` list of selector, variant and stagger), tags elements with `data-reveal`, adds `html.motion`, and adds `.is-in` once an element enters the viewport. `motion.css` holds all the choreography, scoped under `html.motion`, so content is visible without JS, under reduced motion and in print. Reveals run once and never intercept scrolling. Animate only transform, opacity and clip-path. GSAP and Lenis were deliberately not added in Phase 2 because IntersectionObserver and CSS covered every effect; revisit only if a scroll-scrubbed timeline is needed.
- Effects layer: `decode.js` (mono labels scramble then resolve; the scrambled copy is `aria-hidden` and the real text sits in a `.visually-hidden` span until the original text node is restored, so only use it on monospaced text), `ticker.js` (the decorative, `aria-hidden` technology bands between Capabilities and Work, driven by scroll velocity and running only while on screen), and `effects.js` (spotlight, cover tilt, magnetic actions and the blueprint dot grid). Pointer effects add `html.fx` only for fine pointers without reduced motion; tilt and the blueprint are also skipped on low-power devices. One delegated `pointermove` listener batches writes per frame. The ticker lists only technologies that appear elsewhere on the page and must follow the skills exclusion rule.
- Visualisations (`viz.css`): `constellation.js` builds the capabilities map into `[data-constellation]` from the `.cap` rows (each row's `data-short` is its map label), so the rows stay the single source and the no-JS version; its layout is a small seeded force relaxation, chosen over d3-force because about 44 nodes don't justify the library. `runner.js` adds a "Run workflow" trace to each `.flow`: steps light in order, `.flow__step--guard` is a standby branch, and only the start and finish are announced.
- The document scrolls (`html` has `scroll-behavior: smooth`, off under reduced motion), and `[id]` has `scroll-margin-top` for the fixed header. In headless tests, set `scroll-behavior: auto` before reading positions after `scrollTo`.
- Galleries use PhotoSwipe 5.4.4, vendored in `vendor/photoswipe/5.4.4/` (MIT licence included) and mapped by the import map in `index.html`; the core is loaded on first open only. The markup is plain links, so galleries work without JS: a `[data-pswp-gallery data-title]` container holds `a[data-pswp-width][data-pswp-height]` links to each full image (extra Lab images are `hidden` links). Project covers (`a.feature__media[data-cover]`) open at the screenshot currently previewed; hovering or focusing a `.filmstrip` thumbnail previews it in the cover. Each gallery image `img/<folder>/N.webp` (max 1920px wide) has a `sm/N.webp` thumbnail (fits 360px) and, when wider than 960px, an `md/N.webp` for cover `srcset`; regenerate both and the `data-pswp-*` sizes when screenshots change. The original PNG/JPG files exist only in git history.
- Git runs with `core.ignorecase=true` and some image files were committed with lowercase extensions but exist on disk in uppercase: use `git ls-files` rather than `find -name` when matching tracked files by extension.
- Integration logos in `assets/img/logos/` render in 24px squares, so each SVG's `viewBox` is cropped to the icon mark (wordmark lettering falls outside it).
- Launch files: `404.html` (absolute asset paths, since GitHub Pages serves it at any depth), `robots.txt`, `sitemap.xml`, and a Person JSON-LD block in the head. `assets/img/og-image.jpg` (1200×630) is a screenshot of the hero; regenerate it if the hero changes. `main.js` loads `gallery.js` with a dynamic import, so a browser without import maps loses only the lightbox (the links still open the images).
- Image folders are named by kind of system (`benchmarks`, `telecom`, `hospital`, `expo`, `delivery`), never by client; keep it that way for new galleries.
- `docs/` is git-ignored local reference material; the published CV is `assets/cv/jose-paolo-de-guzman-cv.pdf`.

## Redesign direction (agreed with the user)

- Work in phases. The user reviews and approves each phase before it starts; don't begin the next phase, or modify files outside the approved scope, without that approval.
- Stay framework-free: vanilla HTML/CSS with native ES modules and an import map, and pinned third-party libraries vendored under `/vendor`. Don't introduce React, Next.js, a bundler or any other build step without first explaining why it is necessary and getting approval.
- Planned libraries: GSAP + ScrollTrigger (with SplitText and DrawSVG), Lenis, d3-force for the skills graph, and PhotoSwipe 5 for galleries. Add a library only when CSS or plain JS can't do the job well (the hero needed neither GSAP nor WebGL).
- Use progressive enhancement: all content lives in semantic HTML, and JS only adds motion and interactivity. Use document scroll, not an inner scroll container. Respect `prefers-reduced-motion`, and turn off WebGL and the custom cursor on touch and low-power devices.
- Visual direction: deep navy backgrounds with electric and cobalt blue accents, strong display typography, and unconventional layouts.

## Content rules

The sources of truth are the existing `index.html` content and the user's CV at `docs/reference/portfolio.pdf`. Never invent achievements, outcomes, metrics, clients or experience; if something is missing, ask the user.

- The site is about the work the user has done, not an interactive copy of the CV: **no dates anywhere** (the footer copyright year, set by `main.js`, is the one agreed exception), no experience timeline, and no list of job titles.
- **No company or client names** on projects; group projects by kind of system instead. The Head of Development work appears as a "Technical leadership" capability, without a title or dates.
- Hero title: a combination, such as "Senior Web Developer · AI Automation". "10+ years" comes from the user's own positioning brief.
- **Skills section:** don't list .NET, MSSQL, AngularJS, React Native or MongoDB as skills. **Project tech tags** stay complete and may include them. No skill proficiency percentages or bars.
- "Now building" (a dashboard ingesting Gmail, ServiceM8, Xero and Dialpad via n8n): show it as a diagram only, and never name the client.
- No GitHub link. Contact is email and LinkedIn only.
- Offer the CV PDF as a download.
- The only quantitative claim available is "14+ RPA scripts" (from the CV). Don't add other figures unless the user provides them.
