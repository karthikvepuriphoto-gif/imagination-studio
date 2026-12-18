/**
 * Local project storage in IndexedDB. Nothing leaves the device.
 * Two stores: "meta" (small: names, dates, thumbnails) and "docs" (the full
 * editable artwork), so the gallery opens fast even with big photos inside.
 */
import { isProjectDoc, type ProjectDoc } from '../engine/Editor';

export interface ProjectMeta {
  id: string;
  name: string;
  width: number;
  height: number;
  createdAt: number;
  updatedAt: number;
  thumb: string; // small JPEG data URL, may be ''
}

export interface Backup {
  app: 'imagination-studio-backup';
  v: 1;
  exportedAt: number;
  projects: { meta: ProjectMeta; doc: ProjectDoc }[];
}

const DB_NAME = 'imagination-studio';
const VERSION = 1;
let dbPromise: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('docs')) db.createObjectStore('docs');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error);
    };
  });
  return dbPromise;
}

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error('Saving was stopped'));
  });
}

function req<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

function cleanMeta(m: unknown): ProjectMeta | null {
  if (!m || typeof m !== 'object') return null;
  const x = m as Partial<ProjectMeta>;
  if (typeof x.id !== 'string') return null;
  return {
    id: x.id,
    name: typeof x.name === 'string' && x.name.trim() ? x.name : 'My art',
    width: typeof x.width === 'number' ? x.width : 1080,
    height: typeof x.height === 'number' ? x.height : 1080,
    createdAt: typeof x.createdAt === 'number' ? x.createdAt : 0,
    updatedAt: typeof x.updatedAt === 'number' ? x.updatedAt : 0,
    thumb: typeof x.thumb === 'string' ? x.thumb : '',
  };
}

/** All projects, newest first. Broken records are skipped, not fatal. */
export async function listProjects(): Promise<ProjectMeta[]> {
  const db = await open();
  const tx = db.transaction('meta', 'readonly');
  const all = await req(tx.objectStore('meta').getAll());
  return all
    .map(cleanMeta)
    .filter((m): m is ProjectMeta => !!m)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getMeta(id: string): Promise<ProjectMeta | null> {
  const db = await open();
  return cleanMeta(await req(db.transaction('meta', 'readonly').objectStore('meta').get(id)));
}

/** The editable artwork, or null if it is missing or damaged. */
export async function getDoc(id: string): Promise<ProjectDoc | null> {
  const db = await open();
  const raw = await req(db.transaction('docs', 'readonly').objectStore('docs').get(id));
  let doc: unknown = raw;
  if (typeof raw === 'string') {
    try {
      doc = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  return isProjectDoc(doc) ? doc : null;
}

export async function saveProject(meta: ProjectMeta, doc: ProjectDoc): Promise<void> {
  const db = await open();
  const tx = db.transaction(['meta', 'docs'], 'readwrite');
  tx.objectStore('meta').put(meta);
  // Stored as text: one clean copy, independent of in-memory objects.
  tx.objectStore('docs').put(JSON.stringify(doc), meta.id);
  await done(tx);
}

export async function renameProject(id: string, name: string): Promise<void> {
  const meta = await getMeta(id);
  if (!meta) return;
  const db = await open();
  const tx = db.transaction('meta', 'readwrite');
  tx.objectStore('meta').put({ ...meta, name: name.trim().slice(0, 60) || meta.name });
  await done(tx);
}

export async function deleteProject(id: string): Promise<void> {
  const db = await open();
  const tx = db.transaction(['meta', 'docs'], 'readwrite');
  tx.objectStore('meta').delete(id);
  tx.objectStore('docs').delete(id);
  await done(tx);
}

export async function duplicateProject(id: string): Promise<ProjectMeta | null> {
  const meta = await getMeta(id);
  const doc = await getDoc(id);
  if (!meta || !doc) return null;
  const now = Date.now();
  const copy: ProjectMeta = { ...meta, id: newId(), name: `${meta.name} (copy)`.slice(0, 60), createdAt: now, updatedAt: now };
  await saveProject(copy, doc);
  return copy;
}

export async function exportBackup(): Promise<Backup> {
  const metas = await listProjects();
  const projects: Backup['projects'] = [];
  for (const meta of metas) {
    const doc = await getDoc(meta.id);
    if (doc) projects.push({ meta, doc });
  }
  return { app: 'imagination-studio-backup', v: 1, exportedAt: Date.now(), projects };
}

/** Adds projects from a backup file. Never overwrites: clashing ids get new ids. Returns count added. */
export async function importBackup(data: unknown): Promise<number> {
  const b = data as Backup;
  if (!b || b.app !== 'imagination-studio-backup' || !Array.isArray(b.projects)) {
    throw new Error('This file is not an Imagination Studio backup.');
  }
  const existing = new Set((await listProjects()).map((m) => m.id));
  let added = 0;
  for (const p of b.projects) {
    const meta = cleanMeta(p?.meta);
    if (!meta || !isProjectDoc(p?.doc)) continue;
    if (existing.has(meta.id)) meta.id = newId();
    await saveProject(meta, p.doc);
    added++;
  }
  return added;
}

export async function deleteEverything(): Promise<void> {
  const db = await open();
  const tx = db.transaction(['meta', 'docs'], 'readwrite');
  tx.objectStore('meta').clear();
  tx.objectStore('docs').clear();
  await done(tx);
}

/** Ask the browser to keep our data even when space is low. Safe to call often. */
export async function askPersistent(): Promise<boolean> {
  try {
    if (navigator.storage?.persisted && (await navigator.storage.persisted())) return true;
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}

export async function storageEstimate(): Promise<{ usage: number; quota: number } | null> {
  try {
    const e = await navigator.storage?.estimate?.();
    return e ? { usage: e.usage ?? 0, quota: e.quota ?? 0 } : null;
  } catch {
    return null;
  }
}
