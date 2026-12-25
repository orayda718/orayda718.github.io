# Orayda Shagifa's portfolio

Live at [orayda718.github.io](https://orayda718.github.io/).

A one-page portfolio where every flower is drawn live in the browser. There are no flower images, no libraries and no build step.

## How it works

- `js/garden.js` grows the flowers. Petals, stems and stamens are drawn with WebGL2 as sheer layers that absorb light, like an X-ray. A second pass prints them as an X-ray, halftone, rhinestones, pixels, scanlines, ASCII, contour lines or glass. That pass also looks through all the glass on the page, so it can blur and bend the flowers behind it.
- `js/main.js` runs the page: where each flower stands, the big project flower that changes as you scroll, the glass door in front of each picture, the picture viewer, the glass drop that follows the pointer and wipes the fog off the panes, and the butterfly.
- `js/ink.js` holds the pen strokes behind the name on the landing page, so it can write itself. The letters, tendrils and leaves are outlines in `index.html`.
- `assets/work/` holds the project pictures.
- `css/main.css` holds the layout, type, colours and the light on the glass.

Any element can become glass with `data-glass`: `frost` for a frosted pane, `reed` for ribbed glass, or `pill` for a button.

The page respects reduced-motion settings, and still shows all its content without WebGL or JavaScript.

## Run it locally

```
python3 -m http.server
```

Then open http://localhost:8000. Opening `index.html` directly won't work, because browsers block JavaScript modules from `file://`.

## Add or change a project

Each project is an `<article class="project">` in `index.html`. Copy one that is there and change it. The page makes room for it and adds it to the list by itself.

Its pictures are `<figure>` elements inside `<details class="pictures">`. The first one shows behind the glass door, from its top left corner, and all of them open in the viewer. Keep the `width` and `height` of each file, so nothing jumps while it loads, and change the number in the button. A project without pictures, such as CheckMate, leaves the `<details>` out.

Set the project's flower with these attributes on the article:

- `data-flower`: `poppy`, `anemone`, `lily`, `tulip`, `orchid` or `hibiscus`
- `data-print`: `xray`, `halftone`, `rhinestone`, `pixel`, `scan`, `ascii`, `contour` or `glass`
- `data-tint`: `glow`, `pearl`, `blush` or `ember`
- `data-dense`: how solid the petals are, around `0.4` to `1`

## Fonts

The text is in Switzer, loaded from [Fontshare](https://www.fontshare.com/fonts/switzer) under the ITF Free Font License. The headings are in Kalnia, under the SIL Open Font License (copy in `fonts/`). The name on the landing page is drawn from outlines of WindSong Medium, also under the SIL Open Font License.
