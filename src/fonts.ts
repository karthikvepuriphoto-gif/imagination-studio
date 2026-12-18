// Fonts are bundled with the app (no font server, works offline).
import '@fontsource/luckiest-guy/latin-400.css';
import '@fontsource/bangers/latin-400.css';
import '@fontsource/bungee/latin-400.css';
import '@fontsource/fredoka/latin-500.css';
import '@fontsource/fredoka/latin-700.css';
import '@fontsource/permanent-marker/latin-400.css';
import '@fontsource/press-start-2p/latin-400.css';
import '@fontsource/baloo-2/latin-800.css';

export interface FontChoice {
  family: string;
  weight: number;
  label: string;
}

export const FONTS: FontChoice[] = [
  { family: 'Luckiest Guy', weight: 400, label: 'Poster' },
  { family: 'Bangers', weight: 400, label: 'Comic' },
  { family: 'Bungee', weight: 400, label: 'Sport' },
  { family: 'Fredoka', weight: 700, label: 'Round' },
  { family: 'Baloo 2', weight: 800, label: 'Bubble' },
  { family: 'Permanent Marker', weight: 400, label: 'Marker' },
  { family: 'Press Start 2P', weight: 400, label: 'Game' },
];

export function fontWeightFor(family: string): number {
  return FONTS.find((f) => f.family === family)?.weight ?? 400;
}

/** Wait for the fonts so text on the canvas is measured with the right shapes. */
export async function loadFonts(timeoutMs = 5000): Promise<void> {
  const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
  if (!fonts?.load) return;
  const all = Promise.all(
    [...FONTS.map((f) => `${f.weight} 40px "${f.family}"`), '500 20px "Fredoka"'].map((spec) =>
      fonts.load(spec).catch(() => []),
    ),
  );
  await Promise.race([all, new Promise((r) => setTimeout(r, timeoutMs))]);
}
