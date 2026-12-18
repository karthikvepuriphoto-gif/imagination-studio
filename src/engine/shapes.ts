import { Circle, FabricObject, Path, Polygon, Rect, Triangle } from 'fabric';

export type ShapeKind =
  | 'rect'
  | 'circle'
  | 'triangle'
  | 'star'
  | 'heart'
  | 'arrow'
  | 'bubble'
  | 'hexagon';

export const SHAPE_KINDS: { kind: ShapeKind; label: string }[] = [
  { kind: 'rect', label: 'Box' },
  { kind: 'circle', label: 'Circle' },
  { kind: 'triangle', label: 'Triangle' },
  { kind: 'star', label: 'Star' },
  { kind: 'heart', label: 'Heart' },
  { kind: 'arrow', label: 'Arrow' },
  { kind: 'bubble', label: 'Speech' },
  { kind: 'hexagon', label: 'Hexagon' },
];

function starPoints(spikes: number, outer: number, inner: number) {
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI / spikes) * i - Math.PI / 2;
    pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
  }
  return pts;
}

function polyPoints(sides: number, r: number) {
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < sides; i++) {
    const a = ((Math.PI * 2) / sides) * i - Math.PI / 2;
    pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
  }
  return pts;
}

const HEART =
  'M 100 180 C 40 135 0 100 0 55 C 0 22 25 0 55 0 C 75 0 92 11 100 28 C 108 11 125 0 145 0 C 175 0 200 22 200 55 C 200 100 160 135 100 180 Z';
const ARROW = 'M 0 60 L 130 60 L 130 20 L 220 100 L 130 180 L 130 140 L 0 140 Z';
const BUBBLE =
  'M 30 0 L 230 0 Q 260 0 260 30 L 260 130 Q 260 160 230 160 L 110 160 L 60 210 L 70 160 L 30 160 Q 0 160 0 130 L 0 30 Q 0 0 30 0 Z';

/** Build a fresh shape object. Size is about 220 canvas units. */
export function makeShape(kind: ShapeKind, fill: string, stroke: string): FabricObject {
  const common = {
    fill,
    stroke,
    strokeWidth: 8,
    strokeLineJoin: 'round' as const,
    strokeUniform: true,
    originX: 'center' as const,
    originY: 'center' as const,
  };
  let obj: FabricObject;
  switch (kind) {
    case 'rect':
      obj = new Rect({ ...common, width: 240, height: 180, rx: 24, ry: 24 });
      break;
    case 'circle':
      obj = new Circle({ ...common, radius: 110 });
      break;
    case 'triangle':
      obj = new Triangle({ ...common, width: 230, height: 200 });
      break;
    case 'star':
      obj = new Polygon(starPoints(5, 120, 52), common);
      break;
    case 'hexagon':
      obj = new Polygon(polyPoints(6, 115), common);
      break;
    case 'heart':
      obj = new Path(HEART, common);
      break;
    case 'arrow':
      obj = new Path(ARROW, common);
      break;
    case 'bubble':
      obj = new Path(BUBBLE, common);
      break;
  }
  obj.set({ kidKind: 'shape', shapeKind: kind });
  return obj;
}
