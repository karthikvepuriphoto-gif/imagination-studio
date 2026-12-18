import { useMemo, useRef, useState, useEffect } from 'react';
import {
  ArrowDownToLine,
  ArrowUpToLine,
  Camera,
  Copy,
  FlipHorizontal2,
  FlipVertical2,
  Plus,
  Trash2,
  Type,
} from 'lucide-react';
import type { Editor, EditorState, TextEffect } from '../engine/Editor';
import { BRUSH_WIDTHS } from '../engine/Editor';
import { SHAPE_KINDS, type ShapeKind } from '../engine/shapes';
import { PACKS } from '../assets';
import { svgToDataUrl, type Sticker } from '../assets/types';
import { FONTS, fontWeightFor } from '../fonts';
import { ColorRow, PALETTE } from './common';

export type PanelKind = 'select' | 'draw' | 'eraser' | 'stickers' | 'shapes' | 'text' | 'background';

const KIND_LABEL: Record<string, string> = {
  text: 'Words',
  shape: 'Shape',
  sticker: 'Sticker',
  drawing: 'Drawing',
  image: 'Photo',
  mixed: 'Things',
};

// ---------------- selection actions ----------------

export function SelectionBar({ editor, st, onEditText }: { editor: Editor; st: EditorState; onEditText: () => void }) {
  const sel = st.selection;
  if (!sel) return null;
  const colorable = sel.kind === 'text' || sel.kind === 'shape' || sel.kind === 'drawing';
  return (
    <div className="selbar" aria-label="Change the selected thing">
      <div className="selbar-title">
        {sel.count > 1 ? `${sel.count} things picked` : `${KIND_LABEL[sel.kind]} picked`}
      </div>
      <div className="actions">
        <Act icon={<FlipHorizontal2 />} label="Flip" onClick={() => editor.flipSelected('x')} />
        <Act icon={<FlipVertical2 />} label="Upside" onClick={() => editor.flipSelected('y')} />
        <Act icon={<Copy />} label="Copy" onClick={() => editor.duplicateSelected()} />
        <Act icon={<ArrowUpToLine />} label="Front" onClick={() => editor.bringForward()} />
        <Act icon={<ArrowDownToLine />} label="Back" onClick={() => editor.sendBackward()} />
        <Act icon={<Trash2 />} label="Delete" danger onClick={() => editor.deleteSelected()} />
        {sel.kind === 'text' && <Act icon={<Type />} label="Words" onClick={onEditText} />}
      </div>
      {colorable && <ColorRow label="Colour" value={sel.fill} onPick={(c) => editor.colorSelected(c)} />}
      {(sel.kind === 'shape' || sel.kind === 'text') && (
        <div className="section">
          <button type="button" className={'toggle' + (sel.outline ? ' on' : '')} aria-pressed={sel.outline} onClick={() => editor.setOutlineSelected(!sel.outline)}>
            Dark outline {sel.outline ? 'on' : 'off'}
          </button>
        </div>
      )}
    </div>
  );
}

function Act({ icon, label, onClick, danger }: { icon: React.ReactNode; label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button type="button" className={'act' + (danger ? ' danger' : '')} onClick={onClick}>
      {icon}
      <span>{label}</span>
    </button>
  );
}

// ---------------- drawing ----------------

export function SizeRow({ editor, st, eraser }: { editor: Editor; st: EditorState; eraser?: boolean }) {
  const widths = BRUSH_WIDTHS[eraser ? 'eraser' : st.tool === 'marker' ? 'marker' : st.tool === 'brush' ? 'brush' : 'pencil'];
  return (
    <div className="section">
      <div className="section-title">Size</div>
      <div className="sizes" role="radiogroup" aria-label="Size">
        {['Small', 'Medium', 'Big'].map((label, i) => (
          <button
            key={label}
            type="button"
            role="radio"
            aria-checked={st.size === i}
            aria-label={label}
            className={'size' + (st.size === i ? ' on' : '')}
            onClick={() => editor.setSize(i)}
          >
            <span className="dot" style={{ width: 8 + i * 12, height: 8 + i * 12, background: eraser ? '#9aa0b5' : st.color }} />
            <span className="size-label">{label}</span>
          </button>
        ))}
      </div>
      <div className="hint">{eraser ? 'Rub out drawings, stickers and photos. The background stays.' : `Line width ${widths[st.size]}`}</div>
    </div>
  );
}

export function DrawPanel({ editor, st }: { editor: Editor; st: EditorState }) {
  return (
    <>
      <ColorRow value={st.color} onPick={(c) => editor.setColor(c)} />
      <SizeRow editor={editor} st={st} />
    </>
  );
}

// ---------------- stickers ----------------

/**
 * A sticker tile: tap to add it in the middle; press and drag it onto the
 * canvas to drop it exactly there. A quick swipe still scrolls the list.
 */
function StickerTile({ sticker, onAdd }: { sticker: Sticker; onAdd: (s: Sticker, client?: { x: number; y: number }) => void }) {
  const url = useMemo(() => svgToDataUrl(sticker.svg), [sticker]);
  const ref = useRef<HTMLButtonElement>(null);
  const [ghost, setGhost] = useState<{ x: number; y: number } | null>(null);
  const g = useRef({ id: -1, x0: 0, y0: 0, timer: 0 as unknown as ReturnType<typeof setTimeout>, dragging: false, moved: false });

  useEffect(() => {
    // While dragging on touch, stop the page from scrolling.
    const el = ref.current;
    if (!el) return;
    const stop = (e: TouchEvent) => {
      if (g.current.dragging) e.preventDefault();
    };
    el.addEventListener('touchmove', stop, { passive: false });
    return () => el.removeEventListener('touchmove', stop);
  }, []);

  const end = () => {
    clearTimeout(g.current.timer);
    g.current.dragging = false;
    g.current.id = -1;
    setGhost(null);
  };

  return (
    <>
      <button
        ref={ref}
        type="button"
        className="tile"
        aria-label={`Add ${sticker.name}`}
        title={sticker.name}
        onPointerDown={(e) => {
          g.current = { ...g.current, id: e.pointerId, x0: e.clientX, y0: e.clientY, dragging: false, moved: false };
          clearTimeout(g.current.timer);
          if (e.pointerType !== 'mouse') {
            // press and hold, then drag
            g.current.timer = setTimeout(() => {
              if (g.current.moved) return;
              g.current.dragging = true;
              setGhost({ x: g.current.x0, y: g.current.y0 });
              try {
                ref.current?.setPointerCapture(e.pointerId);
              } catch {
                /* ignore */
              }
            }, 220);
          }
        }}
        onPointerMove={(e) => {
          if (e.pointerId !== g.current.id) return;
          const dist = Math.hypot(e.clientX - g.current.x0, e.clientY - g.current.y0);
          if (!g.current.dragging) {
            if (dist > 8) {
              g.current.moved = true;
              if (e.pointerType === 'mouse' && e.buttons === 1) {
                g.current.dragging = true;
                try {
                  ref.current?.setPointerCapture(e.pointerId);
                } catch {
                  /* ignore */
                }
              }
            }
          }
          if (g.current.dragging) setGhost({ x: e.clientX, y: e.clientY });
        }}
        onPointerUp={(e) => {
          if (e.pointerId !== g.current.id) return;
          const wasDragging = g.current.dragging;
          const moved = g.current.moved;
          end();
          if (wasDragging) onAdd(sticker, { x: e.clientX, y: e.clientY });
          else if (!moved) onAdd(sticker);
        }}
        onPointerCancel={end}
        onContextMenu={(e) => e.preventDefault()}
      >
        <img src={url} alt="" draggable={false} />
        <span>{sticker.name}</span>
      </button>
      {ghost && <img className="drag-ghost" src={url} alt="" style={{ left: ghost.x, top: ghost.y }} />}
    </>
  );
}

export function StickerPanel({
  pack,
  setPack,
  onAdd,
}: {
  pack: string;
  setPack: (id: string) => void;
  onAdd: (s: Sticker, client?: { x: number; y: number }) => void;
}) {
  const current = PACKS.find((p) => p.id === pack) ?? PACKS[0];
  return (
    <>
      <div className="tabs" role="tablist" aria-label="Sticker packs">
        {PACKS.map((p) => (
          <button key={p.id} type="button" role="tab" aria-selected={p.id === current.id} className={'tab' + (p.id === current.id ? ' on' : '')} onClick={() => setPack(p.id)}>
            <span aria-hidden="true">{p.icon}</span> {p.name}
          </button>
        ))}
      </div>
      <div className="hint">Tap to add. Hold and drag to drop it in a spot.</div>
      <div className="grid stickers">
        {current.stickers.map((s) => (
          <StickerTile key={s.id} sticker={s} onAdd={onAdd} />
        ))}
      </div>
    </>
  );
}

// ---------------- shapes ----------------

const SHAPE_ICON: Record<ShapeKind, string> = {
  rect: '<rect x="6" y="12" width="36" height="26" rx="5"/>',
  circle: '<circle cx="24" cy="24" r="17"/>',
  triangle: '<path d="M24 6 L42 40 L6 40 Z"/>',
  star: '<path d="M24 4 L29 18 L44 18 L32 27 L36 42 L24 33 L12 42 L16 27 L4 18 L19 18 Z"/>',
  heart: '<path d="M24 41 C12 32 4 25 4 16 C4 9 9 5 15 5 C19 5 22 7 24 11 C26 7 29 5 33 5 C39 5 44 9 44 16 C44 25 36 32 24 41 Z"/>',
  arrow: '<path d="M4 18 L26 18 L26 9 L44 24 L26 39 L26 30 L4 30 Z"/>',
  bubble: '<path d="M8 6 L40 6 Q44 6 44 10 L44 28 Q44 32 40 32 L20 32 L12 41 L13 32 L8 32 Q4 32 4 28 L4 10 Q4 6 8 6 Z"/>',
  hexagon: '<path d="M24 4 L41 14 L41 34 L24 44 L7 34 L7 14 Z"/>',
};

export function ShapePanel({ editor, fill, setFill }: { editor: Editor; fill: string; setFill: (c: string) => void }) {
  return (
    <>
      <div className="grid shapes">
        {SHAPE_KINDS.map((s) => (
          <button key={s.kind} type="button" className="tile" aria-label={`Add ${s.label}`} onClick={() => editor.addShape(s.kind, fill)}>
            <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true">
              <g fill={fill} stroke="#1b1b2f" strokeWidth="3" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: SHAPE_ICON[s.kind] }} />
            </svg>
            <span>{s.label}</span>
          </button>
        ))}
      </div>
      <ColorRow label="Shape colour" value={fill} onPick={setFill} />
    </>
  );
}

// ---------------- text ----------------

export interface TextDraft {
  text: string;
  font: string;
  color: string;
  outline: boolean;
  effect: TextEffect;
}

const EFFECTS: { id: TextEffect; label: string }[] = [
  { id: 'none', label: 'Plain' },
  { id: 'pop', label: 'Pop' },
  { id: 'shadow', label: 'Shadow' },
  { id: 'glow', label: 'Glow' },
];

export function TextPanel({ editor, st, draft, setDraft }: { editor: Editor; st: EditorState; draft: TextDraft; setDraft: (d: TextDraft) => void }) {
  const sel = st.selection;
  const editing = sel?.kind === 'text' && sel.count === 1;
  const words = editing ? (sel.text ?? '') : draft.text;
  const font = editing ? (sel.fontFamily ?? draft.font) : draft.font;
  const effect = editing ? (sel.effect ?? 'none') : draft.effect;
  const add = () => {
    editor.addText(draft.text.trim() || 'My words', {
      fontFamily: draft.font,
      fontWeight: fontWeightFor(draft.font),
      fill: draft.color,
      outline: draft.outline,
      effect: draft.effect,
    });
  };
  return (
    <>
      <div className="section">
        <label className="section-title" htmlFor="words">
          {editing ? 'Change the words' : 'Type your words'}
        </label>
        <div className="text-row">
          <input
            id="words"
            className="words"
            value={words}
            maxLength={120}
            placeholder="SUPER BOWL 60"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint={editing ? 'done' : 'go'}
            onChange={(e) => (editing ? editor.updateText({ text: e.target.value }) : setDraft({ ...draft, text: e.target.value }))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                if (editing) (e.target as HTMLInputElement).blur();
                else add();
              }
            }}
          />
          {!editing && (
            <button type="button" className="primary big" onClick={add}>
              <Plus /> Add
            </button>
          )}
        </div>
        {editing && (
          <button type="button" className="link" onClick={() => editor.deselect()}>
            Done, make new words instead
          </button>
        )}
      </div>
      <div className="section">
        <div className="section-title">Letters</div>
        <div className="fonts">
          {FONTS.map((f) => (
            <button
              key={f.family}
              type="button"
              className={'font' + (font === f.family ? ' on' : '')}
              style={{ fontFamily: `"${f.family}"`, fontWeight: f.weight }}
              aria-pressed={font === f.family}
              aria-label={`${f.label} letters`}
              onClick={() => {
                setDraft({ ...draft, font: f.family });
                if (editing) editor.updateText({ fontFamily: f.family, fontWeight: f.weight });
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>
      {!editing && <ColorRow label="Colour" value={draft.color} onPick={(c) => setDraft({ ...draft, color: c })} />}
      <div className="section">
        <div className="section-title">Style</div>
        <div className="chips">
          {EFFECTS.map((e) => (
            <button
              key={e.id}
              type="button"
              className={'chip' + (effect === e.id ? ' on' : '')}
              aria-pressed={effect === e.id}
              onClick={() => {
                setDraft({ ...draft, effect: e.id });
                if (editing) editor.updateText({ effect: e.id });
              }}
            >
              {e.label}
            </button>
          ))}
          {!editing && (
            <button type="button" className={'chip' + (draft.outline ? ' on' : '')} aria-pressed={draft.outline} onClick={() => setDraft({ ...draft, outline: !draft.outline })}>
              Outline
            </button>
          )}
        </div>
      </div>
    </>
  );
}

// ---------------- background ----------------

export function BackgroundPanel({ editor, onPhoto }: { editor: Editor; onPhoto: () => void }) {
  const scenes = useMemo(
    () => PACKS.flatMap((p) => p.backgrounds).map((b) => ({ bg: b, url: svgToDataUrl(b.render(editor.width, editor.height)) })),
    [editor],
  );
  const portrait = editor.height > editor.width;
  return (
    <>
      <div className="section">
        <div className="section-title">Scenes</div>
        <div className={'grid scenes' + (portrait ? ' portrait' : '')}>
          {scenes.map(({ bg, url }) => (
            <button key={bg.id} type="button" className="tile scene" aria-label={`Background: ${bg.name}`} onClick={() => editor.setBackgroundScene(bg)}>
              <img src={url} alt="" draggable={false} style={{ aspectRatio: `${editor.width} / ${editor.height}` }} />
              <span>{bg.name}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="section">
        <div className="section-title">Plain colour</div>
        <div className="swatches">
          {PALETTE.map((c) => (
            <button key={c} type="button" className="swatch" style={{ background: c }} aria-label={`Background colour ${c}`} onClick={() => editor.setBackgroundColor(c)} />
          ))}
        </div>
      </div>
      <div className="section">
        <button type="button" className="secondary big" onClick={onPhoto}>
          <Camera /> Use a photo
        </button>
      </div>
    </>
  );
}
