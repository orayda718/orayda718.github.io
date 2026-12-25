# Orayda Shagifa's portfolio

Live at [orayda718.github.io](https://orayda718.github.io/).

A one-page portfolio where every flower is drawn live in the browser. There are no flower images, no libraries and no build step.

## How it works

- `js/garden.js` grows the flowers. Petals, stems and stamens are drawn with WebGL2 as sheer layers that absorb light, like an X-ray. A second pass then prints them as an X-ray, halftone, rhinestones, pixels, scanlines, ASCII or contour lines.
- `js/main.js` runs the page: where each flower stands, the frame that follows the cursor, the pictures that arrive as negatives and develop, the picture viewer, the butterfly, and the flower grown from a typed name.
- `js/ink.js` holds the pen strokes behind the name on the landing page, so it can write itself. The letters are outlines in `index.html`.
- `assets/lace-*.svg` are the three laces (`guipure`, `eyelash` and `galloon`), each one repeat of its pattern.
- `assets/work/` holds the project pictures.
- `css/main.css` holds the layout, type and colours.

The page respects reduced-motion settings, and still shows all its content without WebGL or JavaScript.

## Run it locally

```
python3 -m http.server
```

Then open http://localhost:8000. Opening `index.html` directly won't work, because browsers block JavaScript modules from `file://`.

## Add or change a project

Each large project is an `<article class="project">` in `index.html`, with its text and flower on the left and its pictures on the right. Copy one that is there and change it.

Pictures are `<figure class="shot">` elements. The page has a 12-column grid for them, and a class such as `c-1-7` or `c-all` says how wide one is. `drop` moves a picture down a little. Keep the `width` and `height` of the file, so the page doesn't jump while it loads.

The flower is the `<div class="spot">`. Set its look with these attributes:

- `data-flower`: `poppy`, `anemone`, `lily`, `tulip`, `orchid` or `hibiscus`
- `data-print`: `xray`, `halftone`, `rhinestone`, `pixel`, `scan`, `ascii` or `contour`
- `data-tint`: `glow`, `pearl`, `blush` or `ember` on black, `rose`, `wine`, `smoke` or `mauve` on paper
- `data-dense`: how solid the petals are, around `0.4` to `1`

Smaller projects are `<li class="small">` elements with one or two `thumb` pictures. CheckMate has a flower in that place until it has a picture. Jobs are `<li class="job">` elements in the Experience section.

## Fonts

Kalnia and Host Grotesk, both under the SIL Open Font License (copies in `fonts/`). The name on the landing page is drawn from outlines of Pinyon Script, also under the SIL Open Font License.
