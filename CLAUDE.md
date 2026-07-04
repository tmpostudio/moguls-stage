# CLAUDE.md

Guidance for AI assistants working in this repository.

## What this is

**Moguls** is a single-page "coming soon" landing page for a coffee table book
about the history of British Columbia's ski hills (launching Fall 2026, by
Farley Media). The page collects email signups for pre-order access and shows a
brief info panel.

It is a **hand-written static site** — plain HTML, CSS, and vanilla JavaScript.
There is **no build step, no framework, no package manager, and no dependencies**.
Files are served exactly as they sit in the repo.

## Project structure

```
index.html      # The entire page: markup + inline panel/reveal JS
styles.css      # All styling (single stylesheet, no preprocessor)
ski-effect.js   # Canvas cursor effect (ski tracks + snow particles)
assets/         # SVGs, PNGs, and the TeX Gyre Adventor webfont (eot/ttf/woff)
.gitignore      # Ignores .DS_Store and .claude/
```

There is no `package.json`, no config files, and no CI/deploy config in the repo.

## Running / previewing

Open `index.html` directly, or serve the folder over a static server so the
webfont and asset paths resolve correctly:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

Use a real server (not `file://`) when testing — some browsers restrict font
loading and other behavior on the `file://` protocol.

There are no tests, no linter, and no build to run. "Verifying" a change means
opening the page in a browser and confirming it looks and behaves correctly on
both desktop and mobile widths.

## Key architecture & behaviors

### Layout
- Full-viewport, `overflow: hidden` — the page never scrolls; everything is
  `position: fixed`.
- Background is `#F1F1F1`; brand red is `#D32506` (the Moguls logo); primary
  UI black is `#000`/`#111`.
- The **subscribe widget** is centered in the upper `66vh` (`.subscribe-area`).
- The **Moguls logo** is a fixed inline SVG pinned to the bottom, spanning the
  full width minus margins.
- Top-left: Instagram link. Top-right: the info trigger / expanding panel.

### Info panel (`index.html` inline `<script>`)
- The top-right "INFO" bar expands diagonally into a panel via animated
  `width`/`height` transitions. `getOpenSize()` measures the target height by
  briefly rendering the open state offscreen, then animates to it.
- Opening/closing is driven by CSS classes `is-open` (on both `#infoPanel` and
  `#infoTrigger`) and `is-hidden` (on the click overlay).
- Text reveals word-by-word: `wrapWords()` / `wrapEmailLine()` split text into
  `.line-word` spans and set a staggered `--delay` CSS custom property per word.
  `wrapEmailLine()` specifically preserves the `<a>` email link while wrapping.
- Closed by: clicking the X, clicking outside the panel, or pressing `Escape`.

### Ski-track cursor effect (`ski-effect.js`)
- A single IIFE that prepends a full-screen `<canvas>` (`z-index: 0`,
  `pointer-events: none`) behind all content.
- Draws two fading ski tracks that follow a smoothed (lerped) cursor position,
  plus snow particles sprayed backward. Intensity scales with cursor velocity.
- Desktop uses `mousemove`; touch devices use `touchstart`/`touchmove`/`touchend`
  (drag to draw). Detected via `'ontouchstart' in window`.
- Tunable constants live at the top: `SMOOTH`, `TRACK_*`, `MAX_PARTICLES`,
  `TRACK_LIFETIME`, etc. Adjust these to change feel rather than rewriting logic.

### Email signup
- The form posts directly to a **Mailchimp** hosted endpoint (`farleymedia.us22`)
  with `target="_blank"`. There is no backend of our own.
- The offscreen `b_...` input is Mailchimp's bot honeypot — keep it.

## Conventions

- **Vanilla only.** Do not introduce a framework, bundler, npm packages, or a
  build step. Keep everything dependency-free and directly servable.
- **CSS:** BEM-ish class names (`info-panel__text--email`), section headers in
  `/* ── TITLE ── */` comment banners. State is toggled with `is-*` classes.
- **JS:** Plain ES (no modules/imports), wrapped in IIFEs where appropriate.
  Panel logic is inline in `index.html`; the cursor effect is its own file.
- **Responsive:** The single mobile breakpoint is `max-width: 767px`. Match it
  when adding responsive rules.
- **Accessibility:** Preserve `aria-*` attributes, `aria-label`s, and the
  visually-hidden honeypot when editing markup.
- Keep icons as **inline SVG** (as existing ones are) so they can be styled and
  animated via CSS.

## Deployment

Static hosting — deploy the repository contents as-is (no build output). There
is no deploy configuration committed to the repo, so confirm the current host
before assuming a workflow.

## Git workflow

- Default branch: `main`.
- Commit messages are short and imperative (e.g. "Fix oversized IG icon on
  mobile, tighten mobile title").
- Only commit and push when asked; push with `git push -u origin <branch>`.
