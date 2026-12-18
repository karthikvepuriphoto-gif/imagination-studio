/**
 * The Super Bowl 60 poster workflow, end to end, on the real engine and the
 * real storage code (IndexedDB is fake-indexeddb; the canvas is @napi-rs/canvas).
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { Editor, renderDocToDataUrl, isProjectDoc, type ProjectDoc } from '../src/engine/Editor';
import { findSticker, findBackground } from '../src/assets';
import { SIZES } from '../src/engine/sizes';
import { createProject } from '../src/storage/create';
import { getDoc, getMeta, listProjects, saveProject, deleteEverything, duplicateProject, renameProject, deleteProject, exportBackup, importBackup } from '../src/storage/db';

function mount(w: number, h: number, scale = 0.5) {
  const el = document.createElement('canvas');
  document.body.appendChild(el);
  const ed = new Editor(el, w, h);
  ed.setViewScale(scale);
  // jsdom has no layout, so give the drawing surface a real on-screen box.
  const box = () => ({ left: 0, top: 0, right: w * scale, bottom: h * scale, width: w * scale, height: h * scale, x: 0, y: 0, toJSON() {} }) as DOMRect;
  ed.canvas.upperCanvasEl.getBoundingClientRect = box;
  ed.canvas.lowerCanvasEl.getBoundingClientRect = box;
  ed.canvas.calcOffset();
  return ed;
}

/**
 * Drag across the canvas in screen pixels. "touch" sends the same touch events
 * an iPad sends for a finger or Apple Pencil; "mouse" sends mouse events.
 */
function fingerDrag(ed: Editor, pts: [number, number][], kind: 'touch' | 'mouse' = 'touch') {
  const up = ed.canvas.upperCanvasEl;
  const doc = up.ownerDocument;
  const touchEv = (type: string, x: number, y: number, ended = false) => {
    const e = new Event(type, { bubbles: true, cancelable: true });
    const t = { identifier: 7, clientX: x, clientY: y, pageX: x, pageY: y, screenX: x, screenY: y, target: up };
    Object.defineProperty(e, 'touches', { value: ended ? [] : [t] });
    Object.defineProperty(e, 'changedTouches', { value: [t] });
    return e;
  };
  const mouseEv = (type: string, x: number, y: number) =>
    new MouseEvent(type, { clientX: x, clientY: y, bubbles: true, cancelable: true, button: 0, buttons: type === 'mouseup' ? 0 : 1 });
  const [x0, y0] = pts[0];
  const [xn, yn] = pts[pts.length - 1];
  if (kind === 'touch') {
    up.dispatchEvent(touchEv('touchstart', x0, y0));
    for (const [x, y] of pts.slice(1)) doc.dispatchEvent(touchEv('touchmove', x, y));
    doc.dispatchEvent(touchEv('touchend', xn, yn, true));
  } else {
    up.dispatchEvent(mouseEv('mousedown', x0, y0));
    for (const [x, y] of pts.slice(1)) doc.dispatchEvent(mouseEv('mousemove', x, y));
    doc.dispatchEvent(mouseEv('mouseup', xn, yn));
  }
}

async function pngPixels(url: string, w: number, h: number) {
  const img = new Image();
  img.src = url;
  await new Promise<void>((res, rej) => {
    img.onload = () => res();
    img.onerror = () => rej(new Error('png did not load'));
  });
  expect(img.width).toBe(w);
  expect(img.height).toBe(h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0);
  return ctx.getImageData(0, 0, w, h).data;
}

function diffRatio(a: Uint8ClampedArray, b: Uint8ClampedArray) {
  let diff = 0;
  for (let i = 0; i < a.length; i += 4) {
    if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 30) diff++;
  }
  return diff / (a.length / 4);
}

beforeEach(async () => {
  await deleteEverything();
});

describe('Super Bowl 60 poster', () => {
  it('makes, saves, reopens, edits and exports the poster', async () => {
    const poster = SIZES.find((s) => s.id === 'poster')!;
    const meta = await createProject(poster.width, poster.height);
    expect(meta.name).toBe('My Art 1');

    const ed = mount(poster.width, poster.height, 0.4);
    await ed.load((await getDoc(meta.id))!);

    // 1. Stadium background.
    await ed.setBackgroundScene(findBackground('football/stadium-night')!);
    expect(ed.canvas.backgroundImage).toBeTruthy();

    // 2. Football stickers: ball, helmet, trophy, player.
    for (const id of ['football/ball', 'football/helmet-red', 'football/trophy', 'football/player-cheer']) {
      const s = findSticker(id);
      expect(s, id).toBeTruthy();
      await ed.addSticker(s!);
    }
    // Drop one at a chosen spot, like a drag and drop from the panel.
    await ed.addSticker(findSticker('effects/confetti')!, { x: 300, y: 300 });
    expect(ed.objectCount()).toBe(5);
    const confetti = ed.canvas.getObjects()[4];
    expect(Math.round(confetti.getCenterPoint().x)).toBe(300);

    // 3. Title text typed by the child.
    ed.addText('SUPER BOWL 60', { fontFamily: 'Luckiest Guy', fontWeight: 400, fill: '#ffc531', outline: true, effect: 'pop' });
    expect(ed.objectCount()).toBe(6);
    const text = ed.canvas.getObjects()[5] as unknown as { text: string; stroke: string | null };
    expect(text.text).toBe('SUPER BOWL 60');
    expect(text.stroke).toBeTruthy();

    // 4. Draw with the paintbrush using a finger.
    ed.setTool('brush');
    ed.setColor('#1fbf75');
    fingerDrag(ed, [
      [40, 600],
      [80, 610],
      [120, 630],
      [160, 640],
      [200, 650],
    ]);
    expect(ed.objectCount()).toBe(7);
    expect(ed.canvas.getObjects()[6].get('kidKind')).toBe('drawing');

    // 5. Erase across the drawing.
    ed.setTool('eraser');
    fingerDrag(ed, [
      [100, 590],
      [100, 620],
      [100, 660],
    ]);
    await new Promise((r) => setTimeout(r, 50));
    const drawing = ed.canvas.getObjects()[6];
    expect(drawing.clipPath, 'eraser should leave a clip on the drawing').toBeTruthy();

    // 6. Move, rotate, flip, duplicate, layer, delete.
    ed.setTool('select');
    const helmet = ed.canvas.getObjects()[1];
    ed.selectAt(helmet);
    expect(ed.getState().selection?.kind).toBe('sticker');
    helmet.set({ left: 200, top: 1500, angle: 20 });
    ed.canvas.fire('object:modified', { target: helmet } as never);
    ed.flipSelected('x');
    expect(helmet.flipX).toBe(true);
    await ed.duplicateSelected();
    expect(ed.objectCount()).toBe(8);
    ed.bringForward();
    ed.sendBackward();
    ed.deleteSelected();
    expect(ed.objectCount()).toBe(7);

    // 7. Undo brings the copy back, redo removes it again.
    await ed.undo();
    expect(ed.objectCount()).toBe(8);
    await ed.redo();
    expect(ed.objectCount()).toBe(7);

    // 8. Save, as autosave does, then export.
    const doc = ed.getDoc();
    expect(isProjectDoc(doc)).toBe(true);
    await saveProject({ ...meta, updatedAt: Date.now(), thumb: ed.thumbnail() }, doc);
    const png1 = ed.toPngDataUrl();
    expect(png1.startsWith('data:image/png')).toBe(true);
    const px1 = await pngPixels(png1, poster.width, poster.height);
    ed.dispose();

    // 9. "Refresh": a brand new editor loads the saved poster from storage.
    const reopened = (await getDoc(meta.id)) as ProjectDoc;
    expect(reopened.width).toBe(1200);
    const ed2 = mount(poster.width, poster.height, 0.7);
    const skipped = await ed2.load(reopened);
    expect(skipped).toBe(0);
    expect(ed2.objectCount()).toBe(7);
    const px2 = await pngPixels(ed2.toPngDataUrl(), poster.width, poster.height);
    // The reopened poster looks the same, at a different screen zoom.
    expect(diffRatio(px1, px2)).toBeLessThan(0.002);

    // 10. Edit after reopening: change the title words and colour.
    const t = ed2.canvas.getObjects().find((o) => o.get('kidKind') === 'text')!;
    ed2.selectAt(t);
    ed2.updateText({ text: 'SUPER BOWL 60 CHAMPS' });
    ed2.colorSelected('#2aa8ff');
    expect((t as unknown as { text: string }).text).toBe('SUPER BOWL 60 CHAMPS');
    expect(ed2.getState().canUndo).toBe(true);
    await saveProject({ ...meta, updatedAt: Date.now() }, ed2.getDoc());
    expect(((await getDoc(meta.id))!.fabric.objects as unknown[]).length).toBe(7);

    // 11. Gallery export path renders the saved doc without an editor.
    const galleryPng = await renderDocToDataUrl((await getDoc(meta.id))!);
    await pngPixels(galleryPng, 1200, 1800);
    ed2.dispose();
  });

  it('works for every canvas size and a custom size', async () => {
    for (const s of [...SIZES, { id: 'custom', width: 700, height: 300 }]) {
      const ed = mount(s.width, s.height, 0.3);
      await ed.setBackgroundScene(findBackground('football/field')!);
      await ed.addSticker(findSticker('football/ball')!);
      await pngPixels(ed.toPngDataUrl(), s.width, s.height);
      ed.dispose();
    }
  });

  it('clear everything can be undone', async () => {
    const ed = mount(1080, 1080);
    await ed.addSticker(findSticker('football/ball')!);
    ed.addShape('star', '#ffc531');
    ed.clearAll();
    expect(ed.objectCount()).toBe(0);
    await ed.undo();
    expect(ed.objectCount()).toBe(2);
    ed.dispose();
  });
});

describe('touch and mouse on the canvas', () => {
  it('a finger moves a sticker, the mouse draws with the pencil', async () => {
    const ed = mount(1000, 1000, 0.5);
    await ed.addSticker(findSticker('football/ball')!, { x: 500, y: 500 });
    const ball = ed.canvas.getObjects()[0];
    ed.setTool('select');
    // Finger lands on the ball (screen 250,250 = canvas 500,500) and drags it.
    fingerDrag(ed, [
      [250, 250],
      [270, 260],
      [300, 280],
      [350, 300],
    ]);
    const c = ball.getCenterPoint();
    expect(Math.round(c.x)).toBe(700);
    expect(Math.round(c.y)).toBe(600);
    expect(ed.getState().canUndo).toBe(true);

    // Fabric ignores mouse presses for 400ms after a touch (ghost clicks).
    await new Promise((r) => setTimeout(r, 450));
    ed.setTool('pencil');
    fingerDrag(
      ed,
      [
        [20, 20],
        [60, 40],
        [100, 80],
      ],
      'mouse',
    );
    expect(ed.objectCount()).toBe(2);
    expect(ed.canvas.getObjects()[1].get('kidKind')).toBe('drawing');

    // Marker too, with a finger.
    ed.setTool('marker');
    fingerDrag(ed, [
      [20, 400],
      [200, 420],
      [300, 450],
    ]);
    expect(ed.objectCount()).toBe(3);
    ed.dispose();
  });
});

describe('damaged data and missing pieces', () => {
  it('opens a doc with a broken picture and keeps the rest', async () => {
    const ed = mount(800, 600);
    await ed.addSticker(findSticker('football/ball')!);
    ed.addText('HI', { fontFamily: 'Bangers', fontWeight: 400, fill: '#000', outline: false, effect: 'none' });
    const doc = ed.getDoc();
    const objs = doc.fabric.objects as Record<string, unknown>[];
    objs.push({ ...objs[0], src: 'data:image/png;base64,broken!!' });
    objs.push({ type: 'NoSuchShape', left: 1 });
    ed.dispose();

    const ed2 = mount(800, 600);
    const skipped = await ed2.load(doc);
    expect(skipped).toBe(2);
    expect(ed2.objectCount()).toBe(2);
    ed2.dispose();
  });

  it('opens a doc whose background picture is missing', async () => {
    const doc: ProjectDoc = {
      app: 'imagination-studio',
      v: 1,
      width: 400,
      height: 400,
      fabric: { objects: [], background: '#ff0000', backgroundImage: { type: 'Image', src: 'https://example.invalid/gone.png', width: 10, height: 10 } },
    };
    const ed = mount(400, 400);
    const skipped = await ed.load(doc);
    expect(skipped).toBe(1);
    const px = await pngPixels(ed.toPngDataUrl(), 400, 400);
    expect([px[0], px[1], px[2]]).toEqual([255, 0, 0]);
    ed.dispose();
  });

  it('reports damaged saved art instead of crashing', async () => {
    const meta = await createProject(500, 500);
    // Corrupt the stored doc directly.
    await new Promise<void>((res, rej) => {
      const r = indexedDB.open('imagination-studio');
      r.onsuccess = () => {
        const tx = r.result.transaction('docs', 'readwrite');
        tx.objectStore('docs').put('{not json', meta.id);
        tx.oncomplete = () => res();
        tx.onerror = () => rej(tx.error);
      };
    });
    expect(await getDoc(meta.id)).toBeNull();
    // The gallery still lists it, and copying it fails politely.
    expect((await listProjects()).length).toBe(1);
    expect(await duplicateProject(meta.id)).toBeNull();
    expect(isProjectDoc({ app: 'other' })).toBe(false);
  });

  it('export failure is reported, not silent', async () => {
    const ed = mount(400, 400);
    const orig = ed.canvas.toDataURL.bind(ed.canvas);
    ed.canvas.toDataURL = () => {
      throw new Error('Security error');
    };
    expect(() => ed.toPngDataUrl()).toThrow();
    ed.canvas.toDataURL = orig;
    ed.dispose();
  });
});

describe('gallery and backups', () => {
  it('rename, copy, delete, backup and restore', async () => {
    const a = await createProject(600, 600);
    const b = await createProject(600, 600);
    expect(b.name).toBe('My Art 2');
    await renameProject(a.id, 'Super Bowl Poster');
    expect((await getMeta(a.id))!.name).toBe('Super Bowl Poster');
    const c = await duplicateProject(a.id);
    expect(c!.name).toContain('Super Bowl Poster');
    expect((await listProjects()).length).toBe(3);
    await deleteProject(b.id);
    expect((await listProjects()).length).toBe(2);

    const backup = await exportBackup();
    const json = JSON.parse(JSON.stringify(backup));
    await deleteEverything();
    expect((await listProjects()).length).toBe(0);
    expect(await importBackup(json)).toBe(2);
    expect((await listProjects()).map((m) => m.name).sort()).toEqual([c!.name, 'Super Bowl Poster'].sort());
    // Restoring twice never overwrites, it adds copies.
    expect(await importBackup(json)).toBe(2);
    expect((await listProjects()).length).toBe(4);
    await expect(importBackup({ junk: true })).rejects.toThrow();
  });
});
