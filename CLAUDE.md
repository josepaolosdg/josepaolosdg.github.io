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

## Current architecture (pre-redesign)

- `index.html` is the entire live site: all CSS sits in one inline `<style>` block and all JS in two inline `<script>` blocks. It loads Google Fonts and Font Awesome from CDNs; integration logos are local files in `assets/img/logos/`.
- The page does not scroll the document: `body` has `overflow: hidden`, and `main.content` is the scroll container. The section reveal (IntersectionObserver), the active-nav highlight and nav clicks all use `main.content` as their scroll root, so `window` scroll APIs and `#hash` anchors don't work as expected.
- Project galleries: a clickable element calls `openProjectGallery('<key>')`. The key is looked up in the `projectImages` map (file names per project), and the image folder is derived as `img/<key with "_" replaced by "-">/`. A new gallery needs both the folder under `img/` and a matching entry in `projectImages`. Screenshots are WebP (max 1920px wide); the original PNG/JPG files exist only in git history. Gallery triggers are made keyboard-operable by script (`role="button"`, Enter/Space), and the dialog moves focus in and returns it on close.
- Git runs with `core.ignorecase=true` and some image files were committed with lowercase extensions but exist on disk in uppercase: use `git ls-files` rather than `find -name` when matching tracked files by extension.

## Redesign code (in progress)

- `assets/css/tokens.css` is the design-token source of truth (colour, type, space, motion). Use `--electric-text` for small electric-blue text and `--electric-fill` for filled buttons; plain `--electric` fails AA contrast at small sizes.
- `hero-preview.html` is a temporary review page for the new hero (`noindex`). It is merged into `index.html` in Phase 1, and then deleted.
- The hero's animated background (`assets/js/signal-field.js`) is dependency-free Canvas 2D, not WebGL.
- `docs/` is git-ignored local reference material; the published CV is `assets/cv/jose-paolo-de-guzman-cv.pdf`.

## Redesign direction (agreed with the user)

- Work in phases. The user reviews and approves each phase before it starts; don't begin the next phase, or modify files outside the approved scope, without that approval.
- Stay framework-free: vanilla HTML/CSS with native ES modules and an import map, and pinned third-party libraries vendored under `/vendor`. Don't introduce React, Next.js, a bundler or any other build step without first explaining why it is necessary and getting approval.
- Planned libraries: GSAP + ScrollTrigger (with SplitText and DrawSVG), Lenis, d3-force for the skills graph, and PhotoSwipe 5 for galleries. Add a library only when CSS or plain JS can't do the job well (the hero needed neither GSAP nor WebGL).
- Use progressive enhancement: all content lives in semantic HTML, and JS only adds motion and interactivity. Use document scroll, not an inner scroll container. Respect `prefers-reduced-motion`, and turn off WebGL and the custom cursor on touch and low-power devices.
- Visual direction: deep navy backgrounds with electric and cobalt blue accents, strong display typography, and unconventional layouts.

## Content rules

The sources of truth are the existing `index.html` content and the user's CV at `docs/reference/portfolio.pdf`. Never invent achievements, outcomes, metrics, clients or experience; if something is missing, ask the user.

- The site is about the work the user has done, not an interactive copy of the CV: **no dates anywhere**, no experience timeline, and no list of job titles.
- **No company or client names** on projects; group projects by kind of system instead. The Head of Development work appears as a "Technical leadership" capability, without a title or dates.
- Hero title: a combination, such as "Senior Web Developer · AI Automation". "10+ years" comes from the user's own positioning brief.
- **Skills section:** don't list .NET, MSSQL, AngularJS, React Native or MongoDB as skills. **Project tech tags** stay complete and may include them. No skill proficiency percentages or bars.
- "Now building" (a dashboard ingesting Gmail, ServiceM8, Xero and Dialpad via n8n): show it as a diagram only, and never name the client.
- No GitHub link. Contact is email and LinkedIn only.
- Offer the CV PDF as a download.
- The only quantitative claim available is "14+ RPA scripts" (from the CV). Don't add other figures unless the user provides them.
