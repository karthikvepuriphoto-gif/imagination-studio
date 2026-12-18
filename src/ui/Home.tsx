import { useEffect, useMemo, useState } from 'react';
import { Images, Lock, Plus, Sparkles } from 'lucide-react';
import { SIZES } from '../engine/sizes';
import { findSticker } from '../assets';
import { svgToDataUrl } from '../assets/types';
import { listProjects, type ProjectMeta } from '../storage/db';
import { createProject } from '../storage/create';
import type { StartSetup } from './EditorScreen';

interface Props {
  onOpen: (id: string, setup?: StartSetup) => void;
  onGallery: () => void;
  onParent: () => void;
  startPicking?: boolean;
}

const THEMES: { id: StartSetup['theme']; label: string; sticker?: string; note: string }[] = [
  { id: 'blank', label: 'Blank canvas', note: 'Start from nothing' },
  { id: 'football', label: 'Football poster', sticker: 'football/ball', note: 'Stadium, players, trophies' },
];

export function Home({ onOpen, onGallery, onParent, startPicking = false }: Props) {
  const [last, setLast] = useState<ProjectMeta | null>(null);
  const [picking, setPicking] = useState(startPicking);
  const [theme, setTheme] = useState<StartSetup['theme']>('football');
  const [busy, setBusy] = useState(false);
  const art = useMemo(
    () => ({
      trophy: svgToDataUrl(findSticker('football/trophy')!.svg),
      ball: svgToDataUrl(findSticker('football/ball')!.svg),
      star: svgToDataUrl(findSticker('effects/sparkles')!.svg),
      bolt: svgToDataUrl(findSticker('effects/bolt-yellow')!.svg),
    }),
    [],
  );

  useEffect(() => {
    listProjects()
      .then((l) => setLast(l[0] ?? null))
      .catch(() => setLast(null));
  }, []);

  const start = async (w: number, h: number) => {
    if (busy) return;
    setBusy(true);
    try {
      const meta = await createProject(w, h);
      onOpen(meta.id, { theme });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="screen home">
      <div className="home-head">
        <img className="float f1" src={art.ball} alt="" />
        <img className="float f2" src={art.star} alt="" />
        <img className="float f3" src={art.bolt} alt="" />
        <img className="float f4" src={art.trophy} alt="" />
        <h1 className="logo">
          Imagination <span>Studio</span>
        </h1>
        <p className="tagline">Draw it. Build it. Make it yours.</p>
      </div>

      {!picking ? (
        <div className="home-actions">
          <button type="button" className="big-card new" onClick={() => setPicking(true)}>
            <Plus size={44} />
            <span className="bc-title">New creation</span>
          </button>
          <button type="button" className="big-card gallery" onClick={onGallery}>
            <Images size={44} />
            <span className="bc-title">My art gallery</span>
          </button>
          {last && (
            <button type="button" className="big-card continue" onClick={() => onOpen(last.id)}>
              {last.thumb ? <img src={last.thumb} alt="" /> : <Sparkles size={44} />}
              <span className="bc-title">Keep going</span>
              <span className="bc-sub">{last.name}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="picker card">
          <h2>What will you make?</h2>
          <div className="theme-row">
            {THEMES.map((t) => (
              <button key={t.id} type="button" className={'theme' + (theme === t.id ? ' on' : '')} aria-pressed={theme === t.id} onClick={() => setTheme(t.id)}>
                {t.sticker ? <img src={svgToDataUrl(findSticker(t.sticker)!.svg)} alt="" /> : <span className="blank-swatch" />}
                <span className="t-label">{t.label}</span>
                <span className="t-note">{t.note}</span>
              </button>
            ))}
          </div>
          <h2>Pick a shape</h2>
          <div className="size-row">
            {SIZES.map((s) => (
              <button key={s.id} type="button" className="size-card" disabled={busy} onClick={() => start(s.width, s.height)}>
                <span className="size-shape" style={{ aspectRatio: `${s.width} / ${s.height}` }} />
                <span>{s.label}</span>
              </button>
            ))}
          </div>
          <button type="button" className="link" onClick={() => setPicking(false)}>
            Back
          </button>
        </div>
      )}

      <button type="button" className="grownups" onClick={onParent}>
        <Lock size={16} /> Grown-ups
      </button>
    </div>
  );
}
