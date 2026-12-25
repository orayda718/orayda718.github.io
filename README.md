# Orayda Shagifa's portfolio

Live at [orayda718.github.io](https://orayda718.github.io/).

A one-page portfolio where every flower is drawn live in the browser. There are no flower images, no libraries and no build step.

## How it works

- `js/garden.js` grows the flowers. Petals, stems and stamens are drawn with WebGL2 as sheer layers that absorb light, like an X-ray. A second pass prints them as an X-ray, halftone, rhinestones, pixels, scanlines, ASCII or contour lines, and bends them behind the glass buttons.
- `js/main.js` runs the page: where each flower stands, the big project flower that changes as you scroll, the picture viewer, the glass bead that is the pointer, the frame that shows a flower as another print when you point at it, and the butterfly.
- `js/ink.js` holds the pen strokes behind the name on the landing page, so it can write itself. The letters are outlines in `index.html`.
- `assets/work/` holds the project pictures, and `assets/icon.svg` is the favicon.
- `css/main.css` holds the layout, type, colours and the light on the glass.

Add `data-glass` to a `.button` and the flowers behind it blur and bend.

The page respects reduced-motion settings, and still shows all its content without WebGL or JavaScript.

## Run it locally

```
python3 -m http.server
```

Then open http://localhost:8000. Opening `index.html` directly won't work, because browsers block JavaScript modules from `file://`.

## Add or change a project

Each project is an `<article class="project">` in `index.html`. Copy one that is there and change it. The page makes room for it and adds it to the list by itself.

Its pictures are `<figure>` elements inside `<details class="pictures">`. They open in the viewer. Keep the `width` and `height` of each file, so nothing jumps while it loads, and change the number in the button. A project without pictures, such as CheckMate, leaves the `<details>` out.

Set the project's flower with these attributes on the article:

- `data-flower`: `poppy`, `anemone`, `lily`, `tulip`, `orchid` or `hibiscus`
- `data-print`: `xray`, `halftone`, `rhinestone`, `pixel`, `scan`, `ascii` or `contour`
- `data-tint`: `glow`, `pearl`, `blush` or `ember`
- `data-dense`: how solid the petals are, around `0.4` to `1`

## Fonts

The text is in [Switzer](https://www.fontshare.com/fonts/switzer) and the headings are in [Melodrama](https://www.fontshare.com/fonts/melodrama). Both load from Fontshare under the ITF Free Font License. The name on the landing page is drawn from outlines of WindSong Medium, under the SIL Open Font License.
