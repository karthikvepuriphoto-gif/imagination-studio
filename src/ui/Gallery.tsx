import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Copy, ImageDown, PencilLine, Plus, Trash2 } from 'lucide-react';
import { renderDocToDataUrl } from '../engine/Editor';
import { deleteProject, duplicateProject, getDoc, listProjects, renameProject, type ProjectMeta } from '../storage/db';
import { Dialog, Toast, savePicture, timeAgo } from './common';

interface Props {
  onOpen: (id: string) => void;
  onBack: () => void;
  onNew: () => void;
}

export function Gallery({ onOpen, onBack, onNew }: Props) {
  const [items, setItems] = useState<ProjectMeta[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<ProjectMeta | null>(null);
  const [renaming, setRenaming] = useState<{ meta: ProjectMeta; text: string } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [ready, setReady] = useState<{ url: string; name: string } | null>(null);

  const say = (t: string) => {
    setToast(t);
    setTimeout(() => setToast(null), 2500);
  };

  const refresh = useCallback(() => {
    listProjects()
      .then((l) => {
        setItems(l);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, []);
  useEffect(refresh, [refresh]);

  const exportOne = async (m: ProjectMeta) => {
    const doc = await getDoc(m.id);
    if (!doc) return say('This art is damaged and cannot make a picture.');
    try {
      // Make the picture first, then let the child tap Save: iPad Safari only
      // opens the share sheet straight after a tap.
      setReady({ url: await renderDocToDataUrl(doc), name: m.name });
    } catch {
      say('Sorry, the picture could not be made.');
    }
  };

  return (
    <div className="screen gallery-screen">
      <header className="screen-head">
        <button type="button" className="tb" onClick={onBack} aria-label="Back">
          <ArrowLeft />
          <span>Back</span>
        </button>
        <h1>My art gallery</h1>
        <button type="button" className="primary" onClick={onNew}>
          <Plus /> New
        </button>
      </header>

      {failed && <p className="empty">The gallery could not open. Try closing and opening the app again.</p>}
      {items && items.length === 0 && (
        <div className="empty">
          <p>No art yet. Make your first one!</p>
          <button type="button" className="primary big" onClick={onNew}>
            <Plus /> New creation
          </button>
        </div>
      )}

      <div className="gallery-grid">
        {items?.map((m) => (
          <div key={m.id} className="art-card">
            <button type="button" className="art-thumb" onClick={() => onOpen(m.id)} aria-label={`Open ${m.name}`}>
              {m.thumb ? <img src={m.thumb} alt="" style={{ aspectRatio: `${m.width} / ${m.height}` }} /> : <div className="no-thumb">Open</div>}
            </button>
            <div className="art-name">{m.name}</div>
            <div className="art-date">{timeAgo(m.updatedAt)}</div>
            <div className="art-actions">
              <button type="button" aria-label={`Rename ${m.name}`} onClick={() => setRenaming({ meta: m, text: m.name })}>
                <PencilLine />
              </button>
              <button
                type="button"
                aria-label={`Copy ${m.name}`}
                onClick={async () => {
                  const c = await duplicateProject(m.id);
                  if (!c) say('This art is damaged and cannot be copied.');
                  refresh();
                }}
              >
                <Copy />
              </button>
              <button type="button" aria-label={`Save ${m.name} as a picture`} onClick={() => exportOne(m)}>
                <ImageDown />
              </button>
              <button type="button" className="danger-icon" aria-label={`Delete ${m.name}`} onClick={() => setConfirmDelete(m)}>
                <Trash2 />
              </button>
            </div>
          </div>
        ))}
      </div>

      {confirmDelete && (
        <Dialog
          title={`Delete "${confirmDelete.name}"?`}
          onClose={() => setConfirmDelete(null)}
          actions={
            <>
              <button type="button" className="secondary" onClick={() => setConfirmDelete(null)}>
                Keep it
              </button>
              <button
                type="button"
                className="danger"
                onClick={async () => {
                  await deleteProject(confirmDelete.id);
                  setConfirmDelete(null);
                  refresh();
                }}
              >
                Delete
              </button>
            </>
          }
        >
          <p>This art will be gone for good.</p>
        </Dialog>
      )}

      {renaming && (
        <Dialog
          title="Name your art"
          onClose={() => setRenaming(null)}
          actions={
            <>
              <button type="button" className="secondary" onClick={() => setRenaming(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="primary"
                onClick={async () => {
                  await renameProject(renaming.meta.id, renaming.text);
                  setRenaming(null);
                  refresh();
                }}
              >
                Save name
              </button>
            </>
          }
        >
          <input className="words" value={renaming.text} maxLength={60} aria-label="Name" onChange={(e) => setRenaming({ ...renaming, text: e.target.value })} />
        </Dialog>
      )}
      {ready && (
        <Dialog
          title="Your picture is ready"
          onClose={() => setReady(null)}
          actions={
            <>
              <button type="button" className="secondary" onClick={() => setReady(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="primary"
                onClick={async () => {
                  const r = ready;
                  setReady(null);
                  try {
                    const how = await savePicture(r.url, r.name);
                    if (how === 'downloaded') say('Picture saved to Downloads');
                  } catch {
                    say('Sorry, the picture could not be saved.');
                  }
                }}
              >
                <ImageDown /> Save picture
              </button>
            </>
          }
        >
          <img className="ready-preview" src={ready.url} alt={ready.name} />
        </Dialog>
      )}
      <Toast text={toast} />
    </div>
  );
}
