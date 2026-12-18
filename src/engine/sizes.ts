export interface CanvasSize {
  id: string;
  label: string;
  width: number;
  height: number;
}

/** Sizes a child can pick. Custom sizes live in the grown-ups area. */
export const SIZES: CanvasSize[] = [
  { id: 'square', label: 'Square', width: 1080, height: 1080 },
  { id: 'landscape', label: 'Wide', width: 1600, height: 900 },
  { id: 'portrait', label: 'Tall', width: 900, height: 1600 },
  { id: 'poster', label: 'Poster', width: 1200, height: 1800 },
];

export const MIN_SIDE = 200;
export const MAX_SIDE = 4000;

export function clampSide(n: number): number {
  if (!Number.isFinite(n)) return 1080;
  return Math.round(Math.min(MAX_SIDE, Math.max(MIN_SIDE, n)));
}
