import { dataUrlToBlob } from '../engine/Editor';
import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export const PALETTE = [
  '#1b1b2f', '#ffffff', '#9aa0b5', '#8b5a2b',
  '#e63946', '#ff4d6d', '#ff70c4', '#ff8c42',
  '#ffd21f', '#a7e34b', '#2ec4b6', '#2a9d8f',
  '#4cc9f0', '#3a86ff', '#6c4dff', '#b06bff',
];

export function ColorRow({ value, onPick, label = 'Colours' }: { value?: string; onPick: (c: string) => void; label?: string }) {
  const v = (value ?? '').toLowerCase();
  return (
    <div className="section">
      <div className="section-title">{label}</div>
      <div className="swatches" role="radiogroup" aria-label={label}>
        {PALETTE.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={v === c}
            aria-label={`Colour ${c}`}
            className={'swatch' + (v === c ? ' on' : '')}
            style={{ background: c }}
            onClick={() => onPick(c)}
          />
        ))}
        <label className="swatch custom" aria-label="Pick any colour" title="Pick any colour">
          <input type="color" value={/^#[0-9a-f]{6}$/.test(v) ? v : '#ff4d6d'} onChange={(e) => onPick(e.target.value)} />
        </label>
      </div>
    </div>
  );
}

export function Dialog({
  title,
  children,
  onClose,
  actions,
}: {
  title: string;
  children?: ReactNode;
  onClose: () => void;
  actions: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    ref.current?.querySelector<HTMLElement>('input, button.primary')?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="dialog-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dialog" role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <button type="button" className="dialog-x" aria-label="Close" onClick={onClose}>
          <X size={22} />
        </button>
        <h2>{title}</h2>
        {children}
        <div className="dialog-actions">{actions}</div>
      </div>
    </div>
  );
}

export function Toast({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <div className="toast" role="status">
      {text}
    </div>
  );
}

/** Save a PNG: share sheet on iPad/iPhone (Save Image), download elsewhere. */
export async function savePicture(dataUrl: string, name: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const safe = (name || 'my-art').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'my-art';
  // No awaits before share(): iPad Safari only allows sharing right after a tap.
  const blob = dataUrlToBlob(dataUrl);
  const file = new File([blob], `${safe}.png`, { type: 'image/png' });
  const touch = navigator.maxTouchPoints > 0;
  const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
  if (touch && nav.canShare?.({ files: [file] }) && nav.share) {
    try {
      await nav.share({ files: [file] });
      return 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled';
      // fall through to download
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return 'downloaded';
}

/** Shrink a photo so saves stay small. Keeps PNG (see-through parts), else JPEG. */
export async function readPhoto(file: File, maxSide = 1600): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await new Promise((res, rej) => {
      img.onload = res;
      img.onerror = () => rej(new Error('That picture could not be opened.'));
    });
    const s = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * s));
    c.height = Math.max(1, Math.round(img.naturalHeight * s));
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return file.type === 'image/png' ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.88);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function timeAgo(t: number): string {
  if (!t) return '';
  const d = Date.now() - t;
  if (d < 60_000) return 'just now';
  if (d < 3_600_000) return `${Math.round(d / 60_000)} min ago`;
  if (d < 86_400_000) return `${Math.round(d / 3_600_000)} h ago`;
  return new Date(t).toLocaleDateString();
}
