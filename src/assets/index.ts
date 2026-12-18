import type { AssetPack, Background, Sticker } from './types';
import { footballPack } from './football';
import { effectsPack } from './effects';

/**
 * All asset packs. A new pack is one file exporting an AssetPack, added here.
 * The editor reads only this list, so packs can grow without editor changes.
 */
export const PACKS: AssetPack[] = [footballPack, effectsPack];

export const ALL_BACKGROUNDS: Background[] = PACKS.flatMap((p) => p.backgrounds);

export function findSticker(id: string): Sticker | undefined {
  for (const p of PACKS) {
    const s = p.stickers.find((x) => x.id === id);
    if (s) return s;
  }
  return undefined;
}

export function findBackground(id: string): Background | undefined {
  return ALL_BACKGROUNDS.find((b) => b.id === id);
}
