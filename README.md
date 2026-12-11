# Shudha Loks — animated combos page

A single-page, 2D-animated story page for six Shudha Loks combos.

## Files

```
index.html   markup
styles.css   styling, responsive layouts and product mockups
main.js      GSAP timelines, ScrollTrigger, cursor, 2D product motion
images/      six product photos used by the combo story
```

## Run locally

Any static server works:

```bash
npx serve .
# or
python3 -m http.server 8080
```

Open `index.html` — no build step, GSAP loads from CDN.

## Product photos

The six local photos are mapped by combo order in the `IMAGES` object at the
top of `main.js`. Replace a value there to use another local path or hosted
image URL; each photo becomes the sticky visual for its matching scroll step.

## What is animated

- **Preloader** — brand mark pulse, progress bar, 0→100 counter, curtain wipe.
- **Hero** — word-by-word headline reveal, staggered product-photo collage,
  flat 2D float, parallax glow blobs, animated scroll cue.
- **Ticker** — infinite seamless marquee.
- **Combos** — a sticky product image changes with each scroll step while the
  matching combo details and six-step selector stay in sync.
- **Ritual** — sticky heading column with steps revealing on scroll.
- **Why** — number counters that run once when in view.
- **CTA / footer** — scale-in headline, parallax glow.
- **Global** — scroll progress bar, custom cursor that expands over links,
  magnetic buttons, flat 2D pack motion, film grain overlay.

## Accessibility

`prefers-reduced-motion: reduce` disables the loader, float loop, parallax and
marquee; combo image changes remain available without animated transitions.

## Deploying to Cloudflare Workers

Upload the contents of this folder (not the folder itself) as static assets:

1. Workers & Pages → **Create application** → **Upload your static files**.
2. Drag in `index.html`, `styles.css`, `main.js` and `images/`.
3. It goes live on `<worker-name>.<subdomain>.workers.dev`.

No build command and no output directory are needed — it is already static.

## Editing content

All copy lives in `index.html`. Each combo is one `<article class="combo">`
block; change the `data-theme` attribute (`sun`, `lilac`, `sky`, `peach`,
`mint`, `rose`) to recolour its background gradient. Combo buttons link to the
Shuddhalooks story-preview page.

To add another combo, copy an `<article class="combo">` block, update its
`combo__num` and `data-theme`, add its image to `IMAGES` in `main.js`, and add
a matching numbered button in the story pager in `index.html`. Update the
story counter to the new total as well.
