import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Download, ShieldCheck, Upload } from 'lucide-react';
import { MAX_SIDE, MIN_SIDE, clampSide } from '../engine/sizes';
import { askPersistent, deleteEverything, exportBackup, importBackup, storageEstimate } from '../storage/db';
import { createProject } from '../storage/create';
import { Dialog } from './common';

interface Props {
  onBack: () => void;
  onOpen: (id: string) => void;
}

/** A small grown-ups gate: a times-table question. It slows children down; it is not security. */
function Gate({ onPass, onBack }: { onPass: () => void; onBack: () => void }) {
  const q = useMemo(() => {
    const a = 6 + Math.floor(Math.random() * 4);
    const b = 6 + Math.floor(Math.random() * 4);
    return { a, b };
  }, []);
  const [v, setV] = useState('');
  const [wrong, setWrong] = useState(false);
  return (
    <div className="screen center">
      <div className="card gate">
        <h2>Grown-ups only</h2>
        <p>
          What is {q.a} × {q.b}?
        </p>
        <input
          className="words"
          inputMode="numeric"
          value={v}
          aria-label="Answer"
          onChange={(e) => {
            setV(e.target.value.replace(/\D/g, ''));
            setWrong(false);
          }}
          onKeyDown={(e) => e.key === 'Enter' && (Number(v) === q.a * q.b ? onPass() : setWrong(true))}
        />
        {wrong && <p className="warn">Not quite.</p>}
        <div className="dialog-actions">
          <button type="button" className="secondary" onClick={onBack}>
            Back
          </button>
          <button type="button" className="primary" onClick={() => (Number(v) === q.a * q.b ? onPass() : setWrong(true))}>
            Enter
          </button>
        </div>
      </div>
    </div>
  );
}

const fmt = (n: number) => (n > 1e9 ? `${(n / 1e9).toFixed(1)} GB` : `${Math.round(n / 1e6)} MB`);

export function ParentArea({ onBack, onOpen }: Props) {
  const [ok, setOk] = useState(false);
  const [w, setW] = useState('1920');
  const [h, setH] = useState('1080');
  const [est, setEst] = useState<{ usage: number; quota: number } | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [msg, setMsg] = useState('');
  const [confirmWipe, setConfirmWipe] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!ok) return;
    storageEstimate().then(setEst);
    navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(null));
  }, [ok]);

  if (!ok) return <Gate onPass={() => setOk(true)} onBack={onBack} />;

  return (
    <div className="screen parent">
      <header className="screen-head">
        <button type="button" className="tb" onClick={onBack} aria-label="Back">
          <ArrowLeft />
          <span>Back</span>
        </button>
        <h1>Grown-ups</h1>
        <span />
      </header>

      <section className="card">
        <h2>Custom canvas size</h2>
        <p>
          Width and height in pixels, {MIN_SIDE} to {MAX_SIDE}. Very big canvases can be slow on older iPads.
        </p>
        <div className="row">
          <label>
            Width <input className="num" inputMode="numeric" value={w} onChange={(e) => setW(e.target.value.replace(/\D/g, ''))} />
          </label>
          <label>
            Height <input className="num" inputMode="numeric" value={h} onChange={(e) => setH(e.target.value.replace(/\D/g, ''))} />
          </label>
          <button
            type="button"
            className="primary"
            onClick={async () => {
              const meta = await createProject(clampSide(Number(w)), clampSide(Number(h)));
              onOpen(meta.id);
            }}
          >
            Start
          </button>
        </div>
      </section>

      <section className="card">
        <h2>Keep the art safe</h2>
        <p>
          Art is saved only in this browser on this device. Safari can clear website data that is not used for a few weeks, and
          clearing history removes it. To be safe, add Imagination Studio to the Home Screen (Share, then Add to Home Screen) and make a
          backup now and then.
        </p>
        <p className="small">
          {est ? `Using ${fmt(est.usage)} of about ${fmt(est.quota)}.` : 'Storage size not available.'}{' '}
          {persisted === true ? 'The browser has agreed to keep this data.' : ''}
        </p>
        <div className="row">
          <button
            type="button"
            className="secondary"
            onClick={async () => {
              const b = await exportBackup();
              const blob = new Blob([JSON.stringify(b)], { type: 'application/json' });
              const a = document.createElement('a');
              a.href = URL.createObjectURL(blob);
              a.download = `imagination-studio-backup-${new Date().toISOString().slice(0, 10)}.json`;
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 5000);
              setMsg(`Backup made with ${b.projects.length} art pieces.`);
            }}
          >
            <Download /> Make a backup file
          </button>
          <button type="button" className="secondary" onClick={() => fileRef.current?.click()}>
            <Upload /> Restore from a backup
          </button>
          <button
            type="button"
            className="secondary"
            onClick={async () => {
              const p = await askPersistent();
              setPersisted(p);
              setMsg(p ? 'The browser will keep this data.' : 'The browser did not agree. Adding to the Home Screen helps.');
            }}
          >
            <ShieldCheck /> Ask the browser to keep data
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (!f) return;
            try {
              const n = await importBackup(JSON.parse(await f.text()));
              setMsg(`Restored ${n} art pieces. Nothing was overwritten.`);
            } catch (err) {
              setMsg((err as Error).message || 'That file could not be read.');
            }
          }}
        />
        {msg && <p className="note">{msg}</p>}
      </section>

      <section className="card">
        <h2>Privacy</h2>
        <ul className="plain">
          <li>No accounts, ads, chat, tracking or sharing. Nothing is uploaded.</li>
          <li>The app loads no fonts, pictures or scripts from other websites.</li>
          <li>Saving a picture uses the device's own Save or Share sheet, only when your child presses Picture.</li>
          <li>AI helpers and voice input are not built yet. They will stay off until a grown-up turns them on here.</li>
        </ul>
      </section>

      <section className="card">
        <h2>Delete all art</h2>
        <button type="button" className="danger" onClick={() => setConfirmWipe(true)}>
          Delete everything on this device
        </button>
      </section>

      {confirmWipe && (
        <Dialog
          title="Delete all art on this device?"
          onClose={() => setConfirmWipe(false)}
          actions={
            <>
              <button type="button" className="secondary" onClick={() => setConfirmWipe(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="danger"
                onClick={async () => {
                  await deleteEverything();
                  setConfirmWipe(false);
                  setMsg('All art deleted.');
                }}
              >
                Delete all
              </button>
            </>
          }
        >
          <p>This cannot be undone. Make a backup first if you want to keep anything.</p>
        </Dialog>
      )}
    </div>
  );
}
