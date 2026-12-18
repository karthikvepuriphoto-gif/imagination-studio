# Phase 0: research and architecture

## Libraries compared (checked December 2026)

| Option | License | Fit for a kids poster studio |
|---|---|---|
| **Fabric.js 7.4** | MIT | Objects with move/resize/rotate handles, free drawing brushes, editable text, JSON save/load, PNG export, touch support. Active (release Dec 2026, ~32k stars). Eraser via @erase2d/fabric (MIT). **Chosen.** |
| Konva 10 + react-konva | MIT | Fast and well made, but no built-in free-draw brushes, text editing or full-scene save; we would write those ourselves. |
| Excalidraw | MIT | A whiteboard with a hand-drawn look, not a poster editor; fonts and styling are fixed to its look. |
| tldraw | tldraw license | Needs a license key for production use. Not suitable. |
| TOAST UI Image Editor | MIT | Archived in 2023, no longer maintained. |
| perfect-freehand | MIT | Nice pressure strokes; a possible later upgrade for the pencil. |
| OpenMoji stickers | CC BY-SA | Share-alike terms would follow the art; avoided. All stickers are drawn in-house instead. |

## Recommendation

Option B, the preferred option: **React + TypeScript + Vite + Fabric.js**, as a
static web app (no server). I looked for something better and didn't find
one. Konva would mean rebuilding brushes, text editing and saving, and the
whiteboard tools are the wrong shape for posters. No paid parts, no keys, no
accounts.

## How it fits together

- **Editor engine** (`src/engine/Editor.ts`): wraps one Fabric canvas. Tools,
  undo/redo as saved snapshots (40 steps), load that skips any broken piece
  instead of failing, export at full size whatever the screen zoom.
- **Screen fit**: the art keeps its real size (for example 1200×1800); the
  canvas is shown scaled to fit the screen. Each canvas layer is kept under
  about 10 million pixels so iPad Safari's canvas limits are never hit.
- **Storage** (`src/storage/db.ts`): IndexedDB with two stores, small gallery
  info and the full artwork, so the gallery opens fast. Damaged saves are
  detected and shown as damaged instead of crashing.
- **Assets** (`src/assets/`): stickers and scenes are SVG drawn in code, so
  they stay sharp at any size and add almost nothing to download size. Packs
  are plain data, so new packs are easy to add.
- **Layout**: iPad landscape (tools left, options right), iPad portrait
  (options at the bottom), iPhone portrait (tools along the bottom),
  iPhone landscape (compact).

## Phase 1 acceptance (what was tested)

Automated tests (Vitest + jsdom with a real canvas renderer):

- The full Super Bowl 60 poster: stadium scene, stickers (including a
  drag-and-drop position), outlined title text, finger painting, erasing,
  move/rotate/flip/copy/layer/delete, undo and redo, save, a fresh reopen
  (like a refresh) that matches the saved picture pixel for pixel, edits
  after reopening, and a full-size PNG export.
- Every canvas size plus a custom size; clear-and-undo; finger drag moves a
  sticker; mouse drawing.
- Damaged saves, a broken picture inside a save, a missing background
  picture, and an export that fails.
- Gallery rename, copy, delete with confirm, export; backup and restore
  (never overwrites).
- Click-through of the real screens with touch-type taps: Home → Football
  poster → stickers → text → undo/redo → zoom → Home → gallery → reopen →
  clear with confirm; the Grown-ups gate.
- Static checks: nothing invisible sits over the canvas, and the app code has
  no tracking or outside requests.

Not tested: a real iPad or iPhone. The test machine has no real browser, so
look and feel on Safari still needs a check by hand.

## Risks

- **Safari storage**: Safari may clear site storage after 7 days without a
  visit. Mitigations: Home Screen install, a persistent-storage request, and
  backup files.
- **iPad memory**: very large custom canvases with many photos could run out
  of memory; sizes are capped at 4000 px and photos are shrunk to 1600 px.
- **No two-finger pinch on objects yet**: resizing uses the corner handles.
- **One device per gallery**: no sync, by design (no accounts). Backups move
  art between devices.
