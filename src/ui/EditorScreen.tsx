import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Brush,
  Camera,
  Check,
  Eraser,
  Hand,
  Highlighter,
  House,
  ImageDown,
  Maximize,
  MoreHorizontal,
  MousePointer2,
  Pencil,
  Redo2,
  Shapes,
  Sticker as StickerIcon,
  Type,
  Undo2,
  Wallpaper,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Editor, type EditorState, type Tool } from '../engine/Editor';
import { getDoc, getMeta, saveProject, renameProject, type ProjectMeta } from '../storage/db';
import { findBackground } from '../assets';
import type { Sticker } from '../assets/types';
import { Dialog, Toast, readPhoto, savePicture } from './common';
import {
  BackgroundPanel,
  DrawPanel,
  SelectionBar,
  ShapePanel,
  SizeRow,
  StickerPanel,
  TextPanel,
  type PanelKind,
  type TextDraft,
} from './Panels';

export interface StartSetup {
  theme: 'blank' | 'football';
}

interface Props {
  projectId: string;
  setup?: StartSetup;
  onExit: () => void;
}

const RAIL: { id: string; label: string; icon: React.ReactNode; tool?: Tool; panel: PanelKind }[] = [
  { id: 'select', label: 'Move', icon: <MousePointer2 />, tool: 'select', panel: 'select' },
  { id: 'pencil', label: 'Pencil', icon: <Pencil />, tool: 'pencil', panel: 'draw' },
  { id: 'marker', label: 'Marker', icon: <Highlighter />, tool: 'marker', panel: 'draw' },
  { id: 'brush', label: 'Paint', icon: <Brush />, tool: 'brush', panel: 'draw' },
  { id: 'eraser', label: 'Eraser', icon: <Eraser />, tool: 'eraser', panel: 'eraser' },
  { id: 'stickers', label: 'Stickers', icon: <StickerIcon />, tool: 'select', panel: 'stickers' },
  { id: 'shapes', label: 'Shapes', icon: <Shapes />, tool: 'select', panel: 'shapes' },
  { id: 'text', label: 'Text', icon: <Type />, tool: 'select', panel: 'text' },
  { id: 'background', label: 'Scene', icon: <Wallpaper />, tool: 'select', panel: 'background' },
];

/** Keep each canvas layer under ~10 million pixels (iPad Safari has a hard limit). */
function maxScaleFor(w: number, h: number) {
  const dpr = Math.max(1, window.devicePixelRatio || 1);
  return Math.sqrt(10_000_000 / (w * h)) / dpr;
}

export function EditorScreen({ projectId, setup, onExit }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const photoTarget = useRef<'object' | 'background'>('object');
  const [editor, setEditor] = useState<Editor | null>(null);
  const [st, setSt] = useState<EditorState | null>(null);
  const [meta, setMeta] = useState<ProjectMeta | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [panel, setPanel] = useState<PanelKind>(setup?.theme === 'football' ? 'stickers' : 'draw');
  const [pack, setPack] = useState('football');
  const [shapeFill, setShapeFill] = useState('#ffd21f');
  const [draft, setDraft] = useState<TextDraft>({ text: '', font: 'Luckiest Guy', color: '#ffd21f', outline: true, effect: 'pop' });
  const [zoom, setZoom] = useState(1);
  const [fit, setFit] = useState(0.5);
  const [toast, setToast] = useState<string | null>(null);
  const [dialog, setDialog] = useState<null | 'clear' | 'rename' | 'more'>(null);
  const [renameText, setRenameText] = useState('');
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const saving = useRef<Promise<void> | null>(null);
  const metaRef = useRef<ProjectMeta | null>(null);
  metaRef.current = meta;

  const say = useCallback((text: string, ms = 1800) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), ms);
  }, []);

  // ---------- saving ----------
  const saveNow = useCallback(async (ed: Editor | null) => {
    const m = metaRef.current;
    if (!ed || !m) return;
    clearTimeout(saveTimer.current);
    // read the picture now (sync), write it after
    const doc = ed.getDoc();
    let thumb = m.thumb;
    try {
      thumb = ed.thumbnail();
    } catch {
      /* keep old thumbnail */
    }
    const next = { ...m, thumb, updatedAt: Date.now() };
    metaRef.current = next;
    const p = (saving.current ?? Promise.resolve()).then(() => saveProject(next, doc));
    saving.current = p.catch(() => undefined);
    await p;
  }, []);

  // ---------- create the canvas ----------
  useEffect(() => {
    let disposed = false;
    let ed: Editor | null = null;
    let unsub = () => {};
    (async () => {
      try {
        const m = await getMeta(projectId);
        if (!m) throw new Error('This art could not be found.');
        const doc = await getDoc(projectId);
        if (disposed || !hostRef.current) return;
        const el = document.createElement('canvas');
        hostRef.current.appendChild(el);
        ed = new Editor(el, m.width, m.height);
        metaRef.current = m;
        setMeta(m);
        unsub = ed.subscribe(setSt);
        if (doc) {
          const skipped = await ed.load(doc);
          if (skipped) say(`${skipped} piece${skipped > 1 ? 's' : ''} could not be loaded`, 3500);
        } else if (m.updatedAt !== m.createdAt) {
          say('Part of this art was damaged, so it starts fresh', 4000);
        }
        if (setup?.theme === 'football' && ed.objectCount() === 0 && !ed.canvas.backgroundImage) {
          const bg = findBackground('football/stadium-night');
          if (bg) await ed.setBackgroundScene(bg);
          ed.resetHistory();
        }
        ed.setTool(setup?.theme === 'football' ? 'select' : 'pencil');
        ed.onCommit = () => {
          clearTimeout(saveTimer.current);
          saveTimer.current = setTimeout(() => saveNow(ed), 800);
        };
        if (disposed) return;
        setEditor(ed);
        setSt(ed.getState());
        if (!doc) await saveNow(ed);
      } catch (e) {
        if (!disposed) setError((e as Error).message || 'Something went wrong opening this art.');
      }
    })();
    return () => {
      disposed = true;
      unsub();
      if (ed) {
        const e2 = ed;
        saveNow(e2).finally(() => e2.dispose());
      }
      if (hostRef.current) hostRef.current.innerHTML = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  // Save when the app is hidden (switching apps, closing the tab).
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') saveNow(editor);
    };
    const onPageHide = () => saveNow(editor);
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [editor, saveNow]);

  // ---------- fit to screen ----------
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage || !meta) return;
    const measure = () => {
      const pad = 16;
      const f = Math.min((stage.clientWidth - pad * 2) / meta.width, (stage.clientHeight - pad * 2) / meta.height);
      if (f > 0) setFit(f);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    return () => ro.disconnect();
  }, [meta]);

  const maxZoom = meta ? Math.max(1, maxScaleFor(meta.width, meta.height) / fit) : 1;
  const scale = Math.min(fit * zoom, meta ? maxScaleFor(meta.width, meta.height) : 1);
  useEffect(() => {
    if (editor && scale > 0) editor.setViewScale(scale);
  }, [editor, scale]);

  // ---------- keyboard ----------
  useEffect(() => {
    if (!editor) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) editor.redo();
        else editor.undo();
      } else if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        editor.redo();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && editor.hasSelection() && !dialog) {
        e.preventDefault();
        editor.deleteSelected();
      } else if (e.key === 'Escape') editor.deselect();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editor, dialog]);

  // ---------- mouse drag to look around when zoomed ----------
  const panDrag = useRef<{ x: number; y: number; sl: number; st: number } | null>(null);

  const pickRail = (r: (typeof RAIL)[number]) => {
    if (!editor) return;
    if (r.tool) editor.setTool(r.tool);
    setPanel(r.panel);
  };

  const onPhoto = (target: 'object' | 'background') => {
    photoTarget.current = target;
    fileRef.current?.click();
  };

  const addSticker = async (s: Sticker, client?: { x: number; y: number }) => {
    if (!editor) return;
    const at = client ? editor.clientToCanvas(client.x, client.y) : null;
    if (client && !at) return; // dropped outside the canvas
    await editor.addSticker(s, at ?? undefined);
  };

  const exportPng = async () => {
    if (!editor || !meta) return;
    try {
      const url = editor.toPngDataUrl();
      const how = await savePicture(url, meta.name);
      saveNow(editor).catch(() => undefined);
      if (how === 'downloaded') say('Picture saved to Downloads');
      else if (how === 'shared') say('Done!');
    } catch {
      say('Sorry, the picture could not be made. Your art is still saved.', 4000);
    }
  };

  if (error) {
    return (
      <div className="screen center">
        <div className="card msg">
          <h2>Oops</h2>
          <p>{error}</p>
          <button type="button" className="primary big" onClick={onExit}>
            <House /> Go home
          </button>
        </div>
      </div>
    );
  }

  const tool = st?.tool ?? 'select';
  const activeRail = panel === 'draw' || panel === 'eraser' ? tool : panel === 'select' ? 'select' : panel;
  const panning = tool === 'hand';

  return (
    <div className={'editor' + (panning ? ' is-panning' : '')}>
      <header className="topbar">
        <button
          type="button"
          className="tb"
          aria-label="Home"
          onClick={async () => {
            await saveNow(editor);
            onExit();
          }}
        >
          <House />
          <span>Home</span>
        </button>
        <button
          type="button"
          className="title"
          onClick={() => {
            setRenameText(meta?.name ?? '');
            setDialog('rename');
          }}
          aria-label="Rename this art"
        >
          {meta?.name ?? '...'}
        </button>
        <div className="spacer" />
        <button type="button" className="tb" aria-label="Undo" disabled={!st?.canUndo || st?.busy} onClick={() => editor?.undo()}>
          <Undo2 />
          <span>Undo</span>
        </button>
        <button type="button" className="tb" aria-label="Redo" disabled={!st?.canRedo || st?.busy} onClick={() => editor?.redo()}>
          <Redo2 />
          <span>Redo</span>
        </button>
        <div className="tb-group zoom">
          <button type="button" className="tb small" aria-label="Zoom out" disabled={zoom <= 1} onClick={() => setZoom((z) => Math.max(1, +(z / 1.4).toFixed(2)))}>
            <ZoomOut />
          </button>
          <button type="button" className="tb small" aria-label="Fit to screen" onClick={() => setZoom(1)}>
            <Maximize />
          </button>
          <button type="button" className="tb small" aria-label="Zoom in" disabled={zoom >= maxZoom - 0.01} onClick={() => setZoom((z) => Math.min(maxZoom, +(z * 1.4).toFixed(2)))}>
            <ZoomIn />
          </button>
          {zoom > 1 && (
            <button
              type="button"
              className={'tb small' + (panning ? ' on' : '')}
              aria-label="Look around"
              aria-pressed={panning}
              onClick={() => editor?.setTool(panning ? 'select' : 'hand')}
            >
              <Hand />
            </button>
          )}
        </div>
        <button type="button" className="tb" aria-label="More" onClick={() => setDialog('more')}>
          <MoreHorizontal />
          <span>More</span>
        </button>
        <button
          type="button"
          className="tb save"
          aria-label="Save"
          onClick={async () => {
            try {
              await saveNow(editor);
              say('Saved!');
            } catch {
              say('Saving did not work. Try again in a moment.', 4000);
            }
          }}
        >
          <Check />
          <span>Save</span>
        </button>
        <button type="button" className="tb export" aria-label="Save picture" onClick={exportPng}>
          <ImageDown />
          <span>Picture</span>
        </button>
      </header>

      <nav className="rail" aria-label="Tools">
        {RAIL.map((r) => (
          <button key={r.id} type="button" className={'rail-btn' + (activeRail === r.id ? ' on' : '')} aria-pressed={activeRail === r.id} onClick={() => pickRail(r)}>
            {r.icon}
            <span>{r.label}</span>
          </button>
        ))}
        <button type="button" className="rail-btn" onClick={() => onPhoto('object')}>
          <Camera />
          <span>Photo</span>
        </button>
      </nav>

      <main
        className="stage"
        ref={stageRef}
        onPointerDown={(e) => {
          if (!panning || e.pointerType !== 'mouse') return;
          const s = stageRef.current!;
          panDrag.current = { x: e.clientX, y: e.clientY, sl: s.scrollLeft, st: s.scrollTop };
        }}
        onPointerMove={(e) => {
          if (!panDrag.current) return;
          const s = stageRef.current!;
          s.scrollLeft = panDrag.current.sl - (e.clientX - panDrag.current.x);
          s.scrollTop = panDrag.current.st - (e.clientY - panDrag.current.y);
        }}
        onPointerUp={() => (panDrag.current = null)}
        onPointerLeave={() => (panDrag.current = null)}
      >
        <div className="artboard" ref={hostRef} />
      </main>

      <aside className="panel" aria-label="Options">
        {editor && st && (
          <>
            <SelectionBar editor={editor} st={st} onEditText={() => setPanel('text')} />
            {panel === 'select' && !st.selection && (
              <div className="hint big-hint">
                Tap something on your picture to pick it. Drag it to move. Pull a corner to make it bigger. Use the top handle to turn it.
              </div>
            )}
            {panel === 'draw' && <DrawPanel editor={editor} st={st} />}
            {panel === 'eraser' && <SizeRow editor={editor} st={st} eraser />}
            {panel === 'stickers' && <StickerPanel pack={pack} setPack={setPack} onAdd={addSticker} />}
            {panel === 'shapes' && (
              <ShapePanel
                editor={editor}
                fill={shapeFill}
                setFill={(c) => {
                  setShapeFill(c);
                  if (st.selection?.kind === 'shape') editor.colorSelected(c);
                }}
              />
            )}
            {panel === 'text' && <TextPanel editor={editor} st={st} draft={draft} setDraft={setDraft} />}
            {panel === 'background' && <BackgroundPanel editor={editor} onPhoto={() => onPhoto('background')} />}
          </>
        )}
      </aside>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f || !editor) return;
          try {
            const url = await readPhoto(f);
            if (photoTarget.current === 'background') await editor.setBackgroundPhoto(url);
            else {
              await editor.addImage(url);
              setPanel('select');
            }
          } catch (err) {
            say((err as Error).message || 'That picture could not be opened.', 3500);
          }
        }}
      />

      {dialog === 'more' && (
        <Dialog
          title="More"
          onClose={() => setDialog(null)}
          actions={
            <button type="button" className="secondary" onClick={() => setDialog(null)}>
              Close
            </button>
          }
        >
          <div className="menu">
            <button
              type="button"
              className="secondary big"
              onClick={() => {
                setRenameText(meta?.name ?? '');
                setDialog('rename');
              }}
            >
              Rename this art
            </button>
            <button type="button" className="danger big" onClick={() => setDialog('clear')}>
              Clear everything
            </button>
          </div>
        </Dialog>
      )}

      {dialog === 'clear' && (
        <Dialog
          title="Clear the whole picture?"
          onClose={() => setDialog(null)}
          actions={
            <>
              <button type="button" className="secondary" onClick={() => setDialog(null)}>
                Keep it
              </button>
              <button
                type="button"
                className="danger"
                onClick={() => {
                  editor?.clearAll();
                  setDialog(null);
                  say('Cleared. Undo brings it back.', 2500);
                }}
              >
                Clear
              </button>
            </>
          }
        >
          <p>Everything on the canvas goes away. You can still press Undo to get it back.</p>
        </Dialog>
      )}

      {dialog === 'rename' && (
        <Dialog
          title="Name your art"
          onClose={() => setDialog(null)}
          actions={
            <>
              <button type="button" className="secondary" onClick={() => setDialog(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="primary"
                onClick={async () => {
                  const name = renameText.trim().slice(0, 60);
                  if (name && meta) {
                    await renameProject(meta.id, name);
                    const next = { ...(metaRef.current ?? meta), name };
                    metaRef.current = next;
                    setMeta(next);
                  }
                  setDialog(null);
                }}
              >
                Save name
              </button>
            </>
          }
        >
          <input className="words" value={renameText} maxLength={60} onChange={(e) => setRenameText(e.target.value)} aria-label="Name" />
        </Dialog>
      )}

      <Toast text={toast} />
    </div>
  );
}
