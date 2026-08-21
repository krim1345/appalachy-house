# Photography — Mosswood Retreat

Sixteen files, all supplied by the client, renamed and wired into the page.

## What is where

| File | Where it lands |
| --- | --- |
| `hero.mp4` | The hero. Autoplays muted on loop, closes in and dissolves as you scroll past it. Two turbulence fog plates drift over the top of it. |
| `forest-road.jpg` | **The forest remembers** — the trail going into fog. The far end of it is deliberately unreadable. |
| `cabin-night.jpg` | **Come closer** — the reveal after the folklore section. Also gallery plate 10. |
| `pines.jpg` | The Pines. Also gallery plate 6. |
| `ridge.jpg` | The Ridge. Also gallery plate 7. |
| `creek.jpg` | The Creek House. |
| `night-forest.jpg` | **When the sun goes down** — moon, ridge, one light in the valley. |
| `trail.jpg` | 6:12 AM · The trail. |
| `valley-river.jpg` | 11:48 AM · The river. Also gallery plate 9. |
| `fire.jpg` | 7:36 PM · The fire. Also gallery plate 5. |
| `deep-forest.jpg` | 11:54 PM · The forest — the darkest frame on the page. Also gallery plate 8. |
| `dawn.jpg` | **Leave the noise behind** — the closing frame. |
| `mountains.jpg` | Gallery plate 1. |
| `trestle.jpg` | Gallery plate 2. |
| `trail-sign.jpg` | Gallery plate 3. |
| `canopy.jpg` | Gallery plate 4. |

## Resampling

The originals live in `_source/` and are never touched. They are 640–1024 px on
the long edge — at that size, used full-bleed, the browser's own scaler was
stretching them and they came out mushy.

Everything in this folder has been re-rendered from `_source/` at **2× with a
Lanczos-3 kernel plus an unsharp mask**, then re-encoded as progressive mozjpeg
at q80. This does not invent detail that was never in the negative — but a real
resample with a real sharpening pass beats a bilinear upscale by a wide margin,
and at 1280–1600 px the plates now render at or near 1:1 instead of being blown
up on the fly.

The pipeline is [`../tools/resample.js`](../tools/resample.js) — `npm i sharp`
then `npm run images`. It always reads from `_source/`, so it is safe to run
again; change the sharpening constants at the top and re-render.

**If genuine high-resolution originals exist, use them.** Drop them into
`_source/` over the same filenames and re-run. That is the only thing that will
make these truly sharp; everything else is damage control on a small file.

## The grade

Every photograph runs through one CSS filter stack, so a set shot on different
days, cameras and light reads as one roll of film. Four variants, all tokens in
[`../tokens.css`](../tokens.css):

- `--grade` — the default. Desaturated, contrast up, a stop and a bit under, warm.
- `--grade-warm` — for frames where the light *is* the subject (the cabin, the
  fire, the moon, the dawn). Keeps more of it.
- `--grade-cold` — used once, on `trestle.jpg`. Shot on a blue day with a blue
  sky, the only image in the set that fights the palette. Pulled most of the way
  to monochrome so it sits down.
- `--grade-lift` — what a plate looks like when you hover it, and how every
  photograph is shown in the viewer. The weather comes off and the stop comes back.

Change these in `tokens.css` and the whole site moves together.

## Cropping

The set is portrait, square and landscape mixed, dropped into slots that are
none of those. Left on defaults, `object-fit: cover` was cutting the subject
straight out of frame — the fire cropped to bare trunks, the trail sign to
gravel. Every frame that needed it now has an explicit `object-position` in
[`../styles.css`](../styles.css); search for *where each frame is cropped*. The
rules are keyed off the filename, so **if you swap a photograph, check its crop
there.**

## The plates are openable

Every photograph on the page is a plate. Hover and the weather lifts off it, the
grade comes up a stop, and the note from the back of the print gathers out of
the bottom edge. Click — or Tab to it and press Enter, they are all keyboard
reachable — and it opens full size in the viewer: ← → walk the whole set of
twenty, Esc puts it back.

The note text lives on the `data-note` attribute of each `<figure>` in
[`../index.html`](../index.html). Keep them in the register of a caption on a
contact sheet — a place, a time, a fact. Not marketing.

## One thing worth knowing

**`hero.mp4` is 900 KB and has no poster frame.** It preloads at high priority
and the hero plate carries a dark gradient underneath, so there is no white
flash while it arrives — but on a slow connection the first second is a dark
plate rather than a picture. If that matters, export a single frame from around
1.4 s as `hero-poster.jpg`, then add `poster="images/hero-poster.jpg"` to the
`<video>` tag in [`../index.html`](../index.html).

## If you shoot more

Match the set: 35 mm, overcast or first/last light, fog, moisture, grain left
in. Deep shadows allowed to clip — several frames here go unreadable in the back
third, and that is the point. No midday sun, no blue sky, no drone, no noise
reduction. Long edge 2400 px into `_source/`, and let the resample handle the rest.
