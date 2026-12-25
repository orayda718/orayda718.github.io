# Orayda Shagifa's portfolio

Live at [orayda718.github.io](https://orayda718.github.io/).

A one-page portfolio where every flower is drawn live in the browser. There are no flower images, no libraries and no build step.

## How it works

- `js/garden.js` grows the flowers. Petals, stems and stamens are drawn with WebGL2 as sheer layers that absorb light, like an X-ray. A second pass then prints them as an X-ray, halftone, rhinestones, pixels, scanlines, ASCII or contour lines.
- `js/main.js` runs the page: where each flower stands, the frame that follows the cursor, the project stage, the butterfly, and the flower grown from a typed name.
- `js/ink.js` holds the pen strokes behind the name on the landing page, so it can write itself. The letters are outlines in `index.html`.
- `assets/lace-*.svg` are the three lace borders, each one repeat of its pattern.
- `css/main.css` holds the layout, type and colours.

The page respects reduced-motion settings, and still shows all its content without WebGL or JavaScript.

## Run it locally

```
python3 -m http.server
```

Then open http://localhost:8000. Opening `index.html` directly won't work, because browsers block JavaScript modules from `file://`.

## Add or change a project

Each project is an `<article class="project">` in `index.html`. Its screenshot goes in the `plate` link. Set its look with these attributes:

- `data-flower`: `poppy`, `anemone`, `lily`, `tulip`, `orchid` or `hibiscus`
- `data-print`: `xray`, `halftone`, `rhinestone`, `pixel`, `scan`, `ascii` or `contour`
- `data-tint`: `glow`, `pearl`, `blush` or `ember`
- `data-dense`: how solid the petals are, around `0.4` to `1`

## Fonts

Kalnia and Host Grotesk, both under the SIL Open Font License (copies in `fonts/`). The name on the landing page is drawn from outlines of Ballet, also under the SIL Open Font License.
