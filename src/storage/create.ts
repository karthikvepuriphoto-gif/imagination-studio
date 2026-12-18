import type { ProjectDoc } from '../engine/Editor';
import { listProjects, newId, saveProject, type ProjectMeta } from './db';

export function blankDoc(width: number, height: number): ProjectDoc {
  return { app: 'imagination-studio', v: 1, width, height, fabric: { objects: [], background: '#ffffff' } };
}

/** Make and save a new empty project. Returns its meta. */
export async function createProject(width: number, height: number): Promise<ProjectMeta> {
  const count = (await listProjects()).length;
  const now = Date.now();
  const meta: ProjectMeta = {
    id: newId(),
    name: `My Art ${count + 1}`,
    width,
    height,
    createdAt: now,
    updatedAt: now,
    thumb: '',
  };
  await saveProject(meta, blankDoc(width, height));
  return meta;
}
