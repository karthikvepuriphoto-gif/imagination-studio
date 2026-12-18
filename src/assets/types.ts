/** A sticker is an original SVG drawing the child can drag onto the canvas. */
export interface Sticker {
  id: string; // unique across all packs, e.g. "football/ball"
  name: string; // short label shown under the picture
  svg: string; // complete <svg> document with width/height attributes
}

/** A background is drawn to fit the exact canvas size. */
export interface Background {
  id: string;
  name: string;
  render: (width: number, height: number) => string; // returns an <svg> document
}

export interface AssetPack {
  id: string;
  name: string;
  icon: string; // emoji used only as a tab label
  stickers: Sticker[];
  backgrounds: Background[];
  /** Where the artwork came from and under what licence. */
  source: { author: string; license: string; notes?: string };
}

export function svgToDataUrl(svg: string): string {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
