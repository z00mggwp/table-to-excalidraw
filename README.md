# Table to Excalidraw

Paste cells from a spreadsheet, CSV or a Markdown table, press **Copy for Excalidraw**, then paste into [Excalidraw](https://excalidraw.com). You get a table made of ordinary rectangles and text, grouped, in the same hand-drawn style as the rest of your drawing.

**[Open the tool](https://z00mggwp.github.io/table-to-excalidraw/)**

![The page with a four column table and its preview](docs/screenshot.png)

Excalidraw has no table element yet. The request for one, [excalidraw#4847](https://github.com/excalidraw/excalidraw/issues/4847), has been open since 2022.

## What it does

- Reads cells copied from Excel, Google Sheets or Numbers, CSV with `,` or `;`, and Markdown tables, including their column alignment.
- Right-aligns number columns.
- Measures text with the fonts Excalidraw uses, so columns are as wide as their contents.
- Offers the three Excalidraw fonts, four text sizes, three line styles and a header colour.
- Saves a `.excalidraw` file if you would rather open one than paste.
- Goes the other way: copy a table of boxes in Excalidraw, paste it into the page, get Markdown or CSV.

Everything runs in your browser. The page makes no network requests with your data.

## Good to know

- Cell text is free text placed inside a box, not text bound to the box. Excalidraw re-measures bound text the moment you paste it, sometimes before its font has loaded, and cuts words off. The downside is that a cell does not grow by itself when you type more into it.
- Tables are limited to 2,000 cells.
- Reading a table back works for a plain grid. Merged cells are not supported.

## Run it locally

Clone the repository and open `index.html`. There is no build step and nothing to install. Tests run with `node --test` (Node 22 or newer).

## Licence

MIT, see [LICENSE](LICENSE). The fonts in `fonts/` have their own licences, listed in [fonts/README.md](fonts/README.md). This project is not affiliated with Excalidraw.
