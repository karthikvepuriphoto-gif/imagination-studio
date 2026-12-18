/**
 * Canvas engine. Wraps Fabric.js so the React UI never touches Fabric directly.
 * Everything a child does goes through this class, which keeps undo/redo
 * history and produces the saved project document.
 */
import {
  ActiveSelection,
  Canvas,
  FabricImage,
  FabricObject,
  IText,
  PencilBrush,
  Shadow,
  StaticCanvas,
  util,
} from 'fabric';
import { EraserBrush } from '@erase2d/fabric';
import { makeShape, type ShapeKind } from './shapes';
import { svgToDataUrl, type Background, type Sticker } from '../assets/types';

/** Our own properties that must survive save/load and undo. */
export const EXTRA_PROPS = ['kidKind', 'shapeKind', 'assetId', 'erasable', 'textEffect'];

export type Tool = 'select' | 'pencil' | 'marker' | 'brush' | 'eraser' | 'hand';
export const DRAW_TOOLS: Tool[] = ['pencil', 'marker', 'brush'];

export type TextEffect = 'none' | 'shadow' | 'glow' | 'pop';

export interface ProjectDoc {
  app: 'imagination-studio';
  v: 1;
  width: number;
  height: number;
  fabric: Record<string, unknown>;
}

export type ObjectKind = 'text' | 'shape' | 'sticker' | 'drawing' | 'image' | 'mixed';

export interface SelectionInfo {
  count: number;
  kind: ObjectKind;
  fill?: string;
  outline: boolean;
  text?: string;
  fontFamily?: string;
  effect?: TextEffect;
}

export interface EditorState {
  tool: Tool;
  color: string;
  size: number; // 0, 1, 2 = small, medium, large
  canUndo: boolean;
  canRedo: boolean;
  selection: SelectionInfo | null;
  busy: boolean;
}

export const BRUSH_WIDTHS: Record<'pencil' | 'marker' | 'brush' | 'eraser', number[]> = {
  pencil: [3, 7, 12],
  marker: [10, 18, 30],
  brush: [22, 40, 64],
  eraser: [18, 40, 80],
};

const OUTLINE = '#1b1b2f';
const HISTORY_LIMIT = 40;

// Big, round, touch-friendly handles for every object.
Object.assign(FabricObject.ownDefaults, {
  cornerSize: 26,
  touchCornerSize: 46,
  cornerStyle: 'circle',
  transparentCorners: false,
  cornerColor: '#ffffff',
  cornerStrokeColor: '#6c4dff',
  borderColor: '#6c4dff',
  borderScaleFactor: 3,
  padding: 8,
  lockScalingFlip: true,
  erasable: true,
});

export function isProjectDoc(x: unknown): x is ProjectDoc {
  if (!x || typeof x !== 'object') return false;
  const d = x as ProjectDoc;
  return (
    d.app === 'imagination-studio' &&
    typeof d.width === 'number' &&
    typeof d.height === 'number' &&
    d.width > 0 &&
    d.height > 0 &&
    !!d.fabric &&
    typeof d.fabric === 'object'
  );
}

/**
 * Load a saved Fabric document into a canvas one object at a time, so one
 * broken or missing picture never stops the rest of the artwork from opening.
 * Returns how many pieces could not be loaded.
 */
export async function loadInto(canvas: StaticCanvas, json: Record<string, unknown>): Promise<number> {
  let skipped = 0;
  (canvas as StaticCanvas & { discardActiveObject?: () => void }).discardActiveObject?.();
  canvas.remove(...canvas.getObjects());
  canvas.backgroundImage = undefined;
  // Fabric saves the background colour under "background".
  const bgColor = json.background ?? json.backgroundColor;
  canvas.backgroundColor = typeof bgColor === 'string' && bgColor ? bgColor : '#ffffff';
  if (json.backgroundImage && typeof json.backgroundImage === 'object') {
    try {
      const [bg] = await util.enlivenObjects<FabricObject>([json.backgroundImage]);
      bg.set({ erasable: false });
      canvas.backgroundImage = bg;
    } catch {
      skipped++;
    }
  }
  const list = Array.isArray(json.objects) ? json.objects : [];
  const loaded = await Promise.all(
    list.map((o) =>
      util
        .enlivenObjects<FabricObject>([o])
        .then((r) => r[0] ?? null)
        .catch(() => null),
    ),
  );
  for (const obj of loaded) {
    if (obj) canvas.add(obj);
    else skipped++;
  }
  canvas.requestRenderAll();
  return skipped;
}

/** Render a saved project to a PNG data URL at its full size, without an editor on screen. */
export async function renderDocToDataUrl(doc: ProjectDoc, maxSide?: number): Promise<string> {
  const el = document.createElement('canvas');
  const sc = new StaticCanvas(el, { width: doc.width, height: doc.height, enableRetinaScaling: false });
  try {
    await loadInto(sc, doc.fabric);
    sc.renderAll();
    const m = maxSide ? Math.min(1, maxSide / Math.max(doc.width, doc.height)) : 1;
    return sc.toDataURL({ format: 'png', multiplier: m });
  } finally {
    sc.dispose();
  }
}

export function dataUrlToBlob(url: string): Blob {
  const [head, body] = url.split(',');
  const mime = /data:([^;]+)/.exec(head)?.[1] ?? 'application/octet-stream';
  const bin = atob(body);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

function kindOf(o: FabricObject): ObjectKind {
  const k = (o as FabricObject & { kidKind?: string }).kidKind;
  if (k === 'text' || k === 'shape' || k === 'sticker' || k === 'drawing' || k === 'image') return k;
  if (o instanceof IText) return 'text';
  if (o instanceof FabricImage) return 'image';
  if (o.type === 'path') return 'drawing';
  return 'shape';
}

function effectShadow(effect: TextEffect, color: string, fontSize: number): Shadow | null {
  switch (effect) {
    case 'shadow':
      return new Shadow({ color: 'rgba(0,0,0,0.45)', blur: fontSize * 0.12, offsetX: fontSize * 0.05, offsetY: fontSize * 0.06 });
    case 'glow':
      return new Shadow({ color, blur: fontSize * 0.35, offsetX: 0, offsetY: 0 });
    case 'pop':
      return new Shadow({ color: OUTLINE, blur: 0, offsetX: fontSize * 0.06, offsetY: fontSize * 0.07 });
    default:
      return null;
  }
}

type Listener = (s: EditorState) => void;

export class Editor {
  readonly canvas: Canvas;
  readonly width: number;
  readonly height: number;
  private state: EditorState;
  private listeners = new Set<Listener>();
  private undoStack: string[] = [];
  private redoStack: string[] = [];
  private current = '';
  private restoring = false;
  private commitTimer: ReturnType<typeof setTimeout> | null = null;
  private pencil: PencilBrush;
  private eraser: EraserBrush;
  private addCount = 0;
  private scale = 1;
  /** Called after every change that should be saved. */
  onCommit: (() => void) | null = null;

  constructor(el: HTMLCanvasElement, width: number, height: number) {
    this.width = width;
    this.height = height;
    this.canvas = new Canvas(el, {
      width,
      height,
      backgroundColor: '#ffffff',
      preserveObjectStacking: true,
      selectionColor: 'rgba(108,77,255,0.12)',
      selectionBorderColor: '#6c4dff',
      selectionLineWidth: 2,
      stopContextMenu: true,
    });
    this.canvas.setTargetFindTolerance?.(10);
    this.pencil = new PencilBrush(this.canvas);
    this.eraser = new EraserBrush(this.canvas);
    this.state = {
      tool: 'select',
      color: '#ff4d6d',
      size: 1,
      canUndo: false,
      canRedo: false,
      selection: null,
      busy: false,
    };

    const c = this.canvas;
    c.on('path:created', (e) => {
      if (!DRAW_TOOLS.includes(this.state.tool)) return;
      (e.path as FabricObject).set({ kidKind: 'drawing', erasable: true });
      this.commit();
    });
    c.on('object:modified', () => this.commit());
    c.on('selection:created', () => this.emit());
    c.on('selection:updated', () => this.emit());
    c.on('selection:cleared', () => this.emit());
    this.eraser.on('end', async (e) => {
      e.preventDefault();
      await this.eraser.commit(e.detail);
      c.requestRenderAll();
      this.commit();
    });
    this.current = this.snapshot();
    this.applyTool();
  }

  // ---------- state & events ----------

  getState(): EditorState {
    return this.state;
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(patch: Partial<EditorState> = {}) {
    this.state = {
      ...this.state,
      ...patch,
      canUndo: this.undoStack.length > 0,
      canRedo: this.redoStack.length > 0,
      selection: this.selectionInfo(),
    };
    this.listeners.forEach((fn) => fn(this.state));
  }

  // ---------- history ----------

  private snapshot(): string {
    return JSON.stringify(this.canvas.toObject(EXTRA_PROPS));
  }

  /** Record the current picture as one undo step. */
  commit() {
    if (this.restoring) return;
    if (this.commitTimer) {
      clearTimeout(this.commitTimer);
      this.commitTimer = null;
    }
    const s = this.snapshot();
    if (s === this.current) {
      this.emit();
      return;
    }
    this.undoStack.push(this.current);
    if (this.undoStack.length > HISTORY_LIMIT) this.undoStack.shift();
    this.redoStack = [];
    this.current = s;
    this.emit();
    this.onCommit?.();
  }

  /** Commit after a short pause, for typing. */
  commitSoon(ms = 700) {
    if (this.commitTimer) clearTimeout(this.commitTimer);
    this.commitTimer = setTimeout(() => this.commit(), ms);
  }

  /** Finish any waiting commit now (before saving or leaving). */
  flush() {
    if (this.commitTimer) this.commit();
  }

  private async restore(s: string) {
    this.restoring = true;
    this.emit({ busy: true });
    try {
      await loadInto(this.canvas, JSON.parse(s));
    } finally {
      this.restoring = false;
      this.emit({ busy: false });
    }
  }

  async undo() {
    this.flush();
    if (this.restoring || !this.undoStack.length) return;
    this.redoStack.push(this.current);
    this.current = this.undoStack.pop()!;
    await this.restore(this.current);
    this.onCommit?.();
  }

  async redo() {
    if (this.restoring || !this.redoStack.length) return;
    this.undoStack.push(this.current);
    this.current = this.redoStack.pop()!;
    await this.restore(this.current);
    this.onCommit?.();
  }

  // ---------- load / save ----------

  getDoc(): ProjectDoc {
    this.flush();
    return {
      app: 'imagination-studio',
      v: 1,
      width: this.width,
      height: this.height,
      fabric: this.canvas.toObject(EXTRA_PROPS),
    };
  }

  /** Open a saved project. Resets undo history. Returns pieces that failed to load. */
  async load(doc: ProjectDoc): Promise<number> {
    this.restoring = true;
    let skipped = 0;
    try {
      skipped = await loadInto(this.canvas, doc.fabric);
    } finally {
      this.restoring = false;
    }
    this.undoStack = [];
    this.redoStack = [];
    this.current = this.snapshot();
    this.emit();
    return skipped;
  }

  /** Forget undo history (used after setting up a brand new picture). */
  resetHistory() {
    this.undoStack = [];
    this.redoStack = [];
    this.current = this.snapshot();
    this.emit();
  }

  // ---------- view ----------

  /** Display scale: canvas units to screen pixels. Saved art keeps its real size. */
  setViewScale(scale: number) {
    this.scale = scale;
    this.canvas.setDimensions({ width: Math.round(this.width * scale), height: Math.round(this.height * scale) });
    this.canvas.setZoom(scale);
    this.canvas.requestRenderAll();
  }

  getViewScale() {
    return this.scale;
  }

  // ---------- tools ----------

  setTool(tool: Tool) {
    this.flush();
    this.emit({ tool });
    this.applyTool();
  }

  setColor(color: string) {
    this.emit({ color });
    this.applyTool();
  }

  setSize(size: number) {
    this.emit({ size: Math.max(0, Math.min(2, size)) });
    this.applyTool();
  }

  private applyTool() {
    const c = this.canvas;
    const { tool, color, size } = this.state;
    if (tool === 'eraser') {
      this.eraser.width = BRUSH_WIDTHS.eraser[size];
      c.freeDrawingBrush = this.eraser;
      c.isDrawingMode = true;
      c.discardActiveObject();
    } else if (tool === 'pencil' || tool === 'marker' || tool === 'brush') {
      const b = this.pencil;
      b.width = BRUSH_WIDTHS[tool][size];
      b.color = color;
      b.strokeLineCap = 'round';
      b.strokeLineJoin = 'round';
      b.shadow = tool === 'brush' ? new Shadow({ color, blur: b.width * 0.45, offsetX: 0, offsetY: 0 }) : null;
      c.freeDrawingBrush = b;
      c.isDrawingMode = true;
      c.discardActiveObject();
    } else {
      c.isDrawingMode = false;
      if (tool === 'hand') c.discardActiveObject();
    }
    c.selection = tool === 'select';
    c.requestRenderAll();
  }

  // ---------- adding things ----------

  private nextCenter() {
    const step = (this.addCount++ % 6) * 0.03;
    return { left: this.width * (0.5 + step - 0.075), top: this.height * (0.5 + step - 0.075) };
  }

  private place(obj: FabricObject, maxFraction = 0.3, at?: { x: number; y: number }) {
    const target = Math.min(this.width, this.height) * maxFraction;
    const w = obj.width || 1;
    const h = obj.height || 1;
    const s = target / Math.max(w, h);
    const pos = at ? { left: at.x, top: at.y } : this.nextCenter();
    obj.set({ originX: 'center', originY: 'center', scaleX: s, scaleY: s, ...pos });
    this.canvas.add(obj);
    obj.setCoords();
    this.setTool('select');
    this.canvas.setActiveObject(obj);
    this.canvas.requestRenderAll();
    this.commit();
  }

  /** Add a sticker, at the middle or at a canvas point (from drag and drop). */
  async addSticker(sticker: Sticker, at?: { x: number; y: number }) {
    const img = await FabricImage.fromURL(svgToDataUrl(sticker.svg));
    img.set({ kidKind: 'sticker', assetId: sticker.id, erasable: true });
    this.place(img, 0.32, at);
    return img;
  }

  /** Turn a screen position into a canvas point, or null if it is outside the canvas. */
  clientToCanvas(clientX: number, clientY: number): { x: number; y: number } | null {
    const r = this.canvas.upperCanvasEl.getBoundingClientRect();
    if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) return null;
    return { x: (clientX - r.left) / this.scale, y: (clientY - r.top) / this.scale };
  }

  async addImage(dataUrl: string) {
    const img = await FabricImage.fromURL(dataUrl);
    img.set({ kidKind: 'image', erasable: true });
    this.place(img, 0.5);
    return img;
  }

  addShape(kind: ShapeKind, fill: string) {
    const obj = makeShape(kind, fill, OUTLINE);
    this.place(obj, 0.28);
    return obj;
  }

  addText(
    text: string,
    opts: { fontFamily: string; fontWeight?: number; fill: string; outline?: boolean; effect?: TextEffect },
  ) {
    const fontSize = Math.round(Math.min(this.width, this.height) * 0.12);
    const effect = opts.effect ?? 'pop';
    const t = new IText(text || 'Text', {
      fontFamily: opts.fontFamily,
      fontWeight: opts.fontWeight ?? 400,
      fontSize,
      fill: opts.fill,
      textAlign: 'center',
      editable: false,
      paintFirst: 'stroke',
      stroke: opts.outline === false ? null : OUTLINE,
      strokeWidth: opts.outline === false ? 0 : Math.max(2, fontSize * 0.07),
      strokeLineJoin: 'round',
      shadow: effectShadow(effect, opts.fill, fontSize),
    });
    t.set({ kidKind: 'text', textEffect: effect });
    t.set({ originX: 'center', originY: 'center', ...this.nextCenter() });
    this.canvas.add(t);
    t.setCoords();
    this.setTool('select');
    this.canvas.setActiveObject(t);
    this.canvas.requestRenderAll();
    this.commit();
    return t;
  }

  // ---------- background ----------

  setBackgroundColor(color: string) {
    this.canvas.backgroundImage = undefined;
    this.canvas.backgroundColor = color;
    this.canvas.requestRenderAll();
    this.commit();
  }

  async setBackgroundScene(bg: Background) {
    const img = await FabricImage.fromURL(svgToDataUrl(bg.render(this.width, this.height)));
    this.setBackgroundObject(img, bg.id);
  }

  async setBackgroundPhoto(dataUrl: string) {
    const img = await FabricImage.fromURL(dataUrl);
    this.setBackgroundObject(img, 'photo');
  }

  private setBackgroundObject(img: FabricImage, assetId: string) {
    const s = Math.max(this.width / (img.width || 1), this.height / (img.height || 1));
    img.set({
      originX: 'center',
      originY: 'center',
      left: this.width / 2,
      top: this.height / 2,
      scaleX: s,
      scaleY: s,
      erasable: false,
      assetId,
    });
    this.canvas.backgroundImage = img;
    this.canvas.requestRenderAll();
    this.commit();
  }

  // ---------- selection actions ----------

  private selectionInfo(): SelectionInfo | null {
    const objs = this.canvas.getActiveObjects();
    if (!objs.length) return null;
    const kinds = new Set(objs.map(kindOf));
    const kind: ObjectKind = kinds.size === 1 ? [...kinds][0] : 'mixed';
    const first = objs[0];
    const info: SelectionInfo = {
      count: objs.length,
      kind,
      outline: !!first.stroke && (first.strokeWidth ?? 0) > 0,
      fill: kind === 'drawing' ? (first.stroke as string) : typeof first.fill === 'string' ? first.fill : undefined,
    };
    if (first instanceof IText) {
      info.text = first.text;
      info.fontFamily = first.fontFamily;
      info.effect = ((first as IText & { textEffect?: TextEffect }).textEffect ?? 'none') as TextEffect;
    }
    return info;
  }

  hasSelection() {
    return this.canvas.getActiveObjects().length > 0;
  }

  selectAt(obj: FabricObject) {
    this.canvas.setActiveObject(obj);
    this.canvas.requestRenderAll();
    this.emit();
  }

  deselect() {
    this.canvas.discardActiveObject();
    this.canvas.requestRenderAll();
    this.emit();
  }

  deleteSelected() {
    const objs = this.canvas.getActiveObjects();
    if (!objs.length) return;
    this.canvas.discardActiveObject();
    this.canvas.remove(...objs);
    this.canvas.requestRenderAll();
    this.commit();
  }

  async duplicateSelected() {
    const active = this.canvas.getActiveObject();
    if (!active) return;
    const copy = await active.clone(EXTRA_PROPS);
    this.canvas.discardActiveObject();
    const d = Math.min(this.width, this.height) * 0.04;
    copy.set({ left: copy.left + d, top: copy.top + d, evented: true });
    if (copy instanceof ActiveSelection) {
      copy.canvas = this.canvas;
      copy.forEachObject((o) => this.canvas.add(o));
      copy.setCoords();
    } else {
      this.canvas.add(copy);
    }
    this.canvas.setActiveObject(copy);
    this.canvas.requestRenderAll();
    this.commit();
  }

  flipSelected(axis: 'x' | 'y') {
    const active = this.canvas.getActiveObject();
    if (!active) return;
    if (axis === 'x') active.set('flipX', !active.flipX);
    else active.set('flipY', !active.flipY);
    active.setCoords();
    this.canvas.requestRenderAll();
    this.commit();
  }

  bringForward() {
    const objs = this.canvas.getActiveObjects();
    // move the top-most first so the group keeps its own order
    [...objs]
      .sort((a, b) => this.canvas.getObjects().indexOf(b) - this.canvas.getObjects().indexOf(a))
      .forEach((o) => this.canvas.bringObjectForward(o));
    this.canvas.requestRenderAll();
    this.commit();
  }

  sendBackward() {
    const objs = this.canvas.getActiveObjects();
    [...objs]
      .sort((a, b) => this.canvas.getObjects().indexOf(a) - this.canvas.getObjects().indexOf(b))
      .forEach((o) => this.canvas.sendObjectBackwards(o));
    this.canvas.requestRenderAll();
    this.commit();
  }

  /** Change the main colour of what is selected. */
  colorSelected(color: string) {
    for (const o of this.canvas.getActiveObjects()) {
      const k = kindOf(o);
      if (k === 'drawing') o.set('stroke', color);
      else if (k === 'text' || k === 'shape') {
        o.set('fill', color);
        if (k === 'text') {
          const t = o as IText & { textEffect?: TextEffect };
          if (t.textEffect === 'glow') t.set('shadow', effectShadow('glow', color, t.fontSize));
        }
      }
    }
    this.canvas.requestRenderAll();
    this.commit();
  }

  /** Turn the dark outline on or off for selected shapes and text. */
  setOutlineSelected(on: boolean) {
    for (const o of this.canvas.getActiveObjects()) {
      const k = kindOf(o);
      if (k === 'shape') o.set({ stroke: on ? OUTLINE : null, strokeWidth: on ? 8 : 0 });
      if (k === 'text') {
        const fs = (o as IText).fontSize;
        o.set({ stroke: on ? OUTLINE : null, strokeWidth: on ? Math.max(2, fs * 0.07) : 0 });
      }
    }
    this.canvas.requestRenderAll();
    this.commit();
  }

  /** Change text words, font or effect for the selected text. Typing commits after a pause. */
  updateText(p: { text?: string; fontFamily?: string; fontWeight?: number; effect?: TextEffect }) {
    let changed = false;
    for (const o of this.canvas.getActiveObjects()) {
      if (!(o instanceof IText)) continue;
      const t = o as IText & { textEffect?: TextEffect };
      if (p.text !== undefined) t.set('text', p.text || ' ');
      if (p.fontFamily) t.set({ fontFamily: p.fontFamily, fontWeight: p.fontWeight ?? 400 });
      if (p.effect) {
        t.set({ textEffect: p.effect, shadow: effectShadow(p.effect, String(t.fill), t.fontSize) });
      }
      t.initDimensions();
      t.setCoords();
      changed = true;
    }
    if (!changed) return;
    this.canvas.requestRenderAll();
    if (p.text !== undefined) {
      this.emit();
      this.commitSoon();
    } else this.commit();
  }

  /** Remove every object and the background. */
  clearAll() {
    this.canvas.discardActiveObject();
    this.canvas.remove(...this.canvas.getObjects());
    this.canvas.backgroundImage = undefined;
    this.canvas.backgroundColor = '#ffffff';
    this.canvas.requestRenderAll();
    this.commit();
  }

  objectCount() {
    return this.canvas.getObjects().length;
  }

  // ---------- export ----------

  /** Full-size PNG of the artwork, without selection handles. */
  toPngDataUrl(): string {
    this.flush();
    this.canvas.renderAll();
    return this.canvas.toDataURL({ format: 'png', multiplier: 1 / this.scale });
  }

  thumbnail(maxSide = 360): string {
    const m = Math.min(1, maxSide / Math.max(this.width, this.height)) / this.scale;
    return this.canvas.toDataURL({ format: 'jpeg', quality: 0.82, multiplier: m });
  }

  dispose() {
    if (this.commitTimer) clearTimeout(this.commitTimer);
    this.listeners.clear();
    return this.canvas.dispose();
  }
}
