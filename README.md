# Mosswood Retreat

### ▶ **[Open the site — krim1345.github.io/appalachy-house](https://krim1345.github.io/appalachy-house/)**

Anyone can open that link. No account, no login, nothing to install.

[![Mosswood Retreat](docs/hero.jpg)](https://krim1345.github.io/appalachy-house/)

A landing page for a private retreat in the Appalachian mountains — three
cabins, four hundred acres, and no road past the gate.

The brief was atmosphere before information. It should read as beautiful first,
remote second, and slightly uneasy third, without ever using a single horror
device. Everything that does that work is photography, typography, spacing and
weather.

Plain HTML, CSS and JavaScript. No framework, no build step, nothing to install
at runtime.

---

## Look around

|  |  |
| --- | --- |
| [![The cabins](docs/cabins.jpg)](https://krim1345.github.io/appalachy-house/#stay) | [![The survey](docs/survey.jpg)](https://krim1345.github.io/appalachy-house/#land) |
| **The cabins.** Drawn trunks frame every fold, so the page reads as a clearing you are standing in rather than a screen you are looking at. | **The land.** Not an image — a hand-drawn survey in inline SVG. The five marked points answer when you touch them. |
| [![The viewer](docs/viewer.jpg)](https://krim1345.github.io/appalachy-house/) | [![Holding a date](docs/reserve.jpg)](https://krim1345.github.io/appalachy-house/#reserve) |
| **Every photograph opens.** Hover a plate and the weather lifts off it; click and it opens full size, ← → through all twenty, Esc to put it back. | **Holding a date.** Cabin, dates, two-night minimum, capacity, running total — validated live, no backend. |

### Worth trying

- **Move the mouse across the hero.** The fog opens where your hand is and
  closes back in a couple of seconds behind it.
- **Press `SOUND` in the header.** Wind, water, a low drone and one piece of
  timber moving somewhere off to the side — all generated in the browser, no
  audio files. The mix follows the scroll.
- **Click any photograph.** Twenty of them, all openable, all keyboard reachable.
- **Open `THE LAND`** and hover the markers on the survey.

---

## Running it

The site is static, so opening `index.html` mostly works — but the hero video
and a few relative paths behave better over HTTP:

```bash
node tools/serve.js
```

Then open http://localhost:4173.

## What is in here

```
index.html          the whole page
tokens.css          every colour, face, size, duration — the single source
styles.css          layout and behaviour
script.js           ~650 lines: scroll, fog, viewer, sound, booking
images/             the photographs, plus _source/ originals
images/README.md    what each photograph is, how the grade works, how to reshoot
docs/               screenshots used by this README
tools/serve.js      static dev server
tools/resample.js   the photograph pipeline (needs `npm i sharp`)
```

## Design notes

**Palette.** Paper is `oklch(15.6% 0.005 145)` — a green-black forest floor,
never `#000`. The only accent is a muted candlelight amber at
`oklch(74% 0.125 72)`, and it is kept under about 3 % of any screen: a lit
window, a marker on the survey, the fire on the timeline. Shadows are tinted
cold green, light is tinted warm, and nothing in the palette is a neutral grey.

**Type.** Fraunces on its variable axes — `opsz 144`, `SOFT 60`, `WONK 1` —
which in caps stops reading as a book serif and starts reading as a routed
wooden sign. Spectral underneath it for running text, and Space Mono in exactly
two places: the coordinates, and the lettering on the survey map.

**The grade.** The photographs were not shot together, so all of them run
through one CSS filter stack with three variants — default, warm for the frames
where the light is the subject, and one cold pass for the single frame that was
shot on a blue day. Change the tokens and every plate on the site moves at once.

**The treeline.** Two drawn trunks down each edge of the window, held far
enough out that no line of type ever runs into them. Almost the colour of the
paper, so on the writing sections they are barely there — it is over the
photographs that they do their work. They drift on a long sine as you scroll,
so you pass them the way you pass real ones.

**Motion.** Slow enough that you should never catch it happening. `transform`
and `opacity` only, three named easings, and a `prefers-reduced-motion`
fallback on every path. The hero closes in and dissolves; photographs drift a
beat behind the scroll; the fog parts around the cursor and closes back in
several seconds later.

**The survey.** Not an image — 15 hand-generated contour paths, a creek, a
dashed trail and five marked points, drawn as inline SVG so it stays sharp and
the markers can answer when you touch them.

## Things that are worth knowing

**The photographs are small.** The originals in `images/_source/` are 640–1024
px on the long edge. They are re-rendered at 2× with a Lanczos-3 kernel and an
unsharp mask, which holds them together at display size but cannot invent
detail. Real high-resolution originals dropped into `_source/` and re-run
through `tools/resample.js` are the only genuine fix.

**Sound never autoplays.** The ambient bed is built at runtime out of pink
noise and four low oscillators — wind, water, a drone, and one piece of timber
moving somewhere off to the side about once a minute. There are no audio files.
The mix follows the scroll, so the water comes up when you are standing at the
river. It starts only when the visitor presses the control in the header, and
the choice is remembered.

**Booking is client-side only.** The form validates dates, enforces the
two-night minimum, holds guests to the cabin's capacity and totals the stay,
then composes the request and hands it to the visitor's own mail client.
Nothing is stored and nothing is charged. Point the submit handler in
`script.js` (section 9) at a real endpoint when there is one.

**Copy and rates are placeholder.** The property, the stories, the coordinates,
the phone number and the nightly rates are all written for the design. Replace
them before this goes anywhere real.

## Credits

Typefaces: [Fraunces](https://fonts.google.com/specimen/Fraunces),
[Spectral](https://fonts.google.com/specimen/Spectral) and
[Space Mono](https://fonts.google.com/specimen/Space+Mono), all Open Font
License, served from Google Fonts.

Photography supplied for the project; see `images/README.md`.

© 2026
