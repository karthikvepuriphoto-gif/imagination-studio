# Imagination Studio

A creative art and poster studio for kids, built for iPad first and also
working on iPhone and computers. Draw, paint, add stickers, shapes and big
poster text, then save a picture. It runs in the web browser, needs no account,
shows no ads, sends nothing anywhere, and keeps every artwork on the device.

**Open it:** https://karthikvepuriphoto-gif.github.io/imagination-studio/
(works once GitHub Pages is switched on, see "Publishing" below).

On iPad: open the link in Safari, tap **Share → Add to Home Screen**. It then
opens full screen like an app, and Safari keeps its saved art (see "Saving").

## What's in version 1 (Phase 1)

- **Home**: New creation (blank or Football poster starter, four canvas
  shapes), My art gallery, Keep going, Grown-ups.
- **Draw**: pencil, marker, paintbrush, eraser; 3 sizes; 16 colours plus a
  colour picker. Works with a finger, Apple Pencil or mouse.
- **Stickers**: tap to add, or press-and-hold and drag onto the picture.
  Football pack (20) and Effects pack (16), all original art.
- **Shapes**: rectangle, circle, triangle, star, heart, arrow, speech bubble,
  hexagon.
- **Text**: 7 poster fonts, colours, outline, Pop / Shadow / Glow effects;
  edit words, font and colour later.
- **Scenes**: 8 backgrounds (stadiums, field, sunset, space, party, sky),
  plain colours, or a photo.
- **Change things**: move, resize, rotate, flip, upside down, copy, front,
  back, delete, recolour.
- **Undo / redo** (40 steps), zoom in/out with a "look around" hand, clear
  (asks first, and undo brings it back).
- **Sizes**: Square 1080×1080, Wide 1600×900, Tall 900×1600, Poster
  1200×1800; any custom size (200–4000 px) from the Grown-ups area.
- **Saving**: automatic, a moment after every change and when the app is
  hidden. Gallery: open, rename, copy, delete (asks first), save as PNG.
- **Save picture**: full-size PNG. On iPad/iPhone this opens the share sheet
  (Save Image / Files); on a computer it downloads.
- **Grown-ups area** (behind a times-table question): custom size, backup to a
  file and restore, storage info, delete everything.

Not in version 1: missions, Surprise me, AI image tools, voice. Those are
design notes only (see `design/PHASES.md`).

## Run it on a Windows PC

1. Install **Node.js LTS** from https://nodejs.org (accept the defaults).
2. Download this project: on GitHub press **Code → Download ZIP**, then
   right-click the zip → **Extract All**.
3. Open the extracted folder, click the address bar, type `cmd`, press Enter.
4. Type these, pressing Enter after each:

   ```
   npm install
   npm run dev
   ```

5. Open http://localhost:5173 in Edge or Chrome. To use it from an iPad on
   the same Wi-Fi, open the "Network" address that `npm run dev` prints.
   Windows may ask to allow Node through the firewall the first time.

Stop it with **Ctrl + C** in that window. If `npm install` prints a warning
about an optional package called `canvas`, it is safe to ignore; the app does
not use it.

Other commands:

```
npm test          # runs the automated tests
npm run build     # rebuilds the published app into the docs folder
npm run preview   # serves the built app from docs
```

## Publishing (GitHub Pages)

The built app lives in `docs/`, so no build server is needed. In the GitHub
repository: **Settings → Pages → Build and deployment → Deploy from a branch →
main → /docs → Save**. After a minute the link above works. After changing the
code, run `npm run build` and push the updated `docs` folder.

## Saving and privacy

- Art is saved in the browser's own storage (IndexedDB) on that device. It is
  never uploaded. Different browsers and devices have separate galleries.
- Safari can clear a website's storage if the site isn't opened for 7 days.
  Adding it to the Home Screen avoids that, and the app also asks the browser
  to keep its storage. Grown-ups → **Make a backup file** saves a file you can
  restore later or on another device.
- No accounts, ads, analytics, chat, sharing feeds, location or outside
  links. The only outside connection is loading the app itself.

## How it's built

React 19 + TypeScript + Vite, with **Fabric.js 7** (MIT) for the canvas.
See `design/ARCHITECTURE.md` for the design and the library comparison.

```
src/engine/   Editor (canvas, tools, undo, load/save, export), shapes, sizes
src/assets/   original SVG stickers and backgrounds (Football, Effects)
src/storage/  IndexedDB gallery, backups
src/ui/       Home, Editor screen, panels, Gallery, Grown-ups area
tests/        workflow, damaged-data and click-through tests (Vitest + jsdom)
```

Licenses for code, fonts and art: `THIRD_PARTY.md`. App license: MIT.
