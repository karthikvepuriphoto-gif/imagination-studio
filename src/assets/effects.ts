/** Shapes and effects pack: confetti, fireworks, lightning and more. Original artwork. */
import type { AssetPack } from './types';
import { partyLights, skyClouds, space, sunset } from './backgrounds';

const O = '#1b1b2f';
const svg = (w: number, h: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;

function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a * 1103515245 + 12345) & 0x7fffffff;
    return a / 0x7fffffff;
  };
}

const COLORS = ['#ff4d6d', '#ffd21f', '#3a86ff', '#2ec4b6', '#b06bff', '#ff8c42', '#ffffff'];

const confetti = (() => {
  const r = rng(11);
  let b = '';
  for (let i = 0; i < 46; i++) {
    const x = 30 + r() * 452;
    const y = 30 + r() * 452;
    const c = COLORS[i % COLORS.length];
    const a = Math.round(r() * 180);
    const t = i % 3;
    if (t === 0) b += `<rect x="${(x - 9).toFixed(0)}" y="${(y - 16).toFixed(0)}" width="18" height="32" rx="3" fill="${c}" stroke="${O}" stroke-width="3" transform="rotate(${a} ${x.toFixed(0)} ${y.toFixed(0)})"/>`;
    else if (t === 1) b += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="9" fill="${c}" stroke="${O}" stroke-width="3"/>`;
    else b += `<path d="M ${(x - 18).toFixed(0)} ${y.toFixed(0)} q 9 -14 18 0 t 18 0" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" transform="rotate(${a} ${x.toFixed(0)} ${y.toFixed(0)})"/>`;
  }
  return svg(512, 512, b);
})();

const firework = (c1: string, c2: string) =>
  svg(
    512,
    512,
    Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2;
      const r1 = 60;
      const r2 = i % 2 ? 200 : 236;
      const x1 = 256 + Math.cos(a) * r1;
      const y1 = 256 + Math.sin(a) * r1;
      const x2 = 256 + Math.cos(a) * r2;
      const y2 = 256 + Math.sin(a) * r2;
      const c = i % 2 ? c1 : c2;
      return `<path d="M ${x1.toFixed(0)} ${y1.toFixed(0)} L ${x2.toFixed(0)} ${y2.toFixed(0)}" stroke="${c}" stroke-width="12" stroke-linecap="round"/><circle cx="${x2.toFixed(0)}" cy="${y2.toFixed(0)}" r="12" fill="${c}"/>`;
    }).join('') + `<circle cx="256" cy="256" r="26" fill="#fff"/>`,
  );

const bolt = (fill: string) =>
  svg(
    360,
    560,
    `<path d="M 220 20 L 60 320 L 170 320 L 120 540 L 310 220 L 196 220 L 270 20 Z" fill="${fill}" stroke="${O}" stroke-width="14" stroke-linejoin="round"/>
<path d="M 222 52 L 110 280" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity="0.7"/>`,
  );

const pow = (fill: string) => {
  const pts = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    const r = i % 2 ? 150 : 236;
    return `${(256 + Math.cos(a) * r * 1.1).toFixed(0)},${(256 + Math.sin(a) * r * 0.9).toFixed(0)}`;
  }).join(' ');
  return svg(560, 512, `<g transform="translate(24 0)"><polygon points="${pts}" fill="${fill}" stroke="${O}" stroke-width="14" stroke-linejoin="round"/></g>`);
};

const sparkle = (x: number, y: number, s: number, c: string) =>
  `<path d="M ${x} ${y - s} Q ${x + s * 0.18} ${y - s * 0.18} ${x + s} ${y} Q ${x + s * 0.18} ${y + s * 0.18} ${x} ${y + s} Q ${x - s * 0.18} ${y + s * 0.18} ${x - s} ${y} Q ${x - s * 0.18} ${y - s * 0.18} ${x} ${y - s} Z" fill="${c}" stroke="${O}" stroke-width="8" stroke-linejoin="round"/>`;

const sparkles = svg(512, 512, sparkle(200, 220, 150, '#ffd21f') + sparkle(390, 120, 70, '#ffffff') + sparkle(380, 390, 90, '#7fd1ff'));

const flames = svg(
  420,
  560,
  `<path d="M 210 20 C 260 120 380 170 370 330 C 362 450 290 540 210 540 C 130 540 58 450 50 330 C 44 230 120 200 130 110 C 170 160 180 200 190 230 C 200 160 190 90 210 20 Z" fill="#ff4d2e" stroke="${O}" stroke-width="14" stroke-linejoin="round"/>
<path d="M 210 190 C 240 260 320 290 310 380 C 304 450 260 500 210 500 C 160 500 116 450 112 390 C 108 330 150 310 158 260 C 180 290 186 310 190 330 C 200 280 196 240 210 190 Z" fill="#ff9f1c"/>
<path d="M 210 330 C 226 370 262 390 258 430 C 254 466 236 484 210 484 C 184 484 164 466 162 434 C 160 400 186 390 192 366 C 200 382 204 392 206 400 Z" fill="#ffe066"/>`,
);

const speedLines = svg(
  640,
  360,
  [40, 100, 160, 220, 280, 320]
    .map((y, i) => {
      const x = 40 + (i % 3) * 60;
      const len = 380 - (i % 3) * 80;
      return `<path d="M ${x} ${y} L ${x + len} ${y}" stroke="${O}" stroke-width="22" stroke-linecap="round"/><path d="M ${x} ${y} L ${x + len} ${y}" stroke="#ffffff" stroke-width="12" stroke-linecap="round"/>`;
    })
    .join(''),
);

const ribbon = (fill: string, dark: string) =>
  svg(
    900,
    300,
    `<path d="M 20 110 L 150 110 L 150 250 L 20 250 L 70 180 Z" fill="${dark}" stroke="${O}" stroke-width="12" stroke-linejoin="round"/>
<path d="M 880 110 L 750 110 L 750 250 L 880 250 L 830 180 Z" fill="${dark}" stroke="${O}" stroke-width="12" stroke-linejoin="round"/>
<path d="M 110 60 L 790 60 L 790 220 L 110 220 Z" fill="${fill}" stroke="${O}" stroke-width="12" stroke-linejoin="round"/>
<path d="M 110 220 L 150 250 L 150 220 Z M 790 220 L 750 250 L 750 220 Z" fill="${O}"/>
<path d="M 130 84 L 770 84" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity="0.5"/>`,
  );

const star = svg(
  512,
  512,
  `<path d="M 256 30 L 318 180 L 480 190 L 356 296 L 396 456 L 256 370 L 116 456 L 156 296 L 32 190 L 194 180 Z" fill="#ffd21f" stroke="${O}" stroke-width="14" stroke-linejoin="round"/>
<path d="M 250 90 L 214 196" stroke="#fff" stroke-width="14" stroke-linecap="round" opacity="0.7"/>`,
);

const spotlight = svg(
  480,
  640,
  `<defs><linearGradient id="sb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff7b0" stop-opacity="0.85"/><stop offset="1" stop-color="#fff7b0" stop-opacity="0"/></linearGradient></defs>
<path d="M 200 70 L 280 70 L 470 640 L 10 640 Z" fill="url(#sb)"/>
<rect x="180" y="20" width="120" height="70" rx="14" fill="#3a3d55" stroke="${O}" stroke-width="12"/>`,
);

const cloud = svg(
  560,
  360,
  `<path d="M 120 300 C 40 300 30 200 110 190 C 100 110 210 80 250 140 C 280 60 420 70 420 170 C 500 160 530 300 440 300 Z" fill="#ffffff" stroke="${O}" stroke-width="14" stroke-linejoin="round"/>
<path d="M 150 260 C 200 270 330 270 420 262" stroke="#cfe3ff" stroke-width="14" stroke-linecap="round" fill="none"/>`,
);

const rosette = (fill: string) =>
  svg(
    440,
    600,
    `<path d="M 150 300 L 110 560 L 170 520 L 210 580 L 230 330 Z" fill="${fill}" stroke="${O}" stroke-width="12" stroke-linejoin="round"/>
<path d="M 290 300 L 330 560 L 270 520 L 230 580 L 210 330 Z" fill="${fill}" stroke="${O}" stroke-width="12" stroke-linejoin="round"/>
<polygon points="${Array.from({ length: 32 }, (_, i) => {
      const a = (i / 32) * Math.PI * 2;
      const r = i % 2 ? 170 : 196;
      return `${(220 + Math.cos(a) * r).toFixed(0)},${(220 + Math.sin(a) * r).toFixed(0)}`;
    }).join(' ')}" fill="#ffd21f" stroke="${O}" stroke-width="12" stroke-linejoin="round"/>
<circle cx="220" cy="220" r="130" fill="#fff8dc" stroke="${O}" stroke-width="10"/>`,
  );

export const effectsPack: AssetPack = {
  id: 'effects',
  name: 'Effects',
  icon: '✨',
  stickers: [
    { id: 'effects/confetti', name: 'Confetti', svg: confetti },
    { id: 'effects/firework-gold', name: 'Firework', svg: firework('#ffd21f', '#ff4d6d') },
    { id: 'effects/firework-blue', name: 'Blue firework', svg: firework('#7fd1ff', '#b06bff') },
    { id: 'effects/bolt-yellow', name: 'Lightning', svg: bolt('#ffd21f') },
    { id: 'effects/bolt-blue', name: 'Blue lightning', svg: bolt('#4cc9f0') },
    { id: 'effects/pow', name: 'Burst', svg: pow('#ffd21f') },
    { id: 'effects/pow-red', name: 'Red burst', svg: pow('#ff4d6d') },
    { id: 'effects/sparkles', name: 'Sparkles', svg: sparkles },
    { id: 'effects/flames', name: 'Flames', svg: flames },
    { id: 'effects/speed', name: 'Speed lines', svg: speedLines },
    { id: 'effects/ribbon-red', name: 'Banner', svg: ribbon('#ff4d6d', '#b8293f') },
    { id: 'effects/ribbon-blue', name: 'Blue banner', svg: ribbon('#3a86ff', '#1f57b0') },
    { id: 'effects/star', name: 'Star', svg: star },
    { id: 'effects/spotlight', name: 'Spotlight', svg: spotlight },
    { id: 'effects/cloud', name: 'Cloud', svg: cloud },
    { id: 'effects/rosette', name: 'Award', svg: rosette('#3a86ff') },
  ],
  backgrounds: [
    { id: 'effects/sunset', name: 'Sunset', render: sunset },
    { id: 'effects/space', name: 'Space', render: space },
    { id: 'effects/party', name: 'Party lights', render: partyLights },
    { id: 'effects/sky', name: 'Blue sky', render: skyClouds },
  ],
  source: {
    author: 'Imagination Studio (original artwork drawn in SVG for this project)',
    license: 'MIT, same as the app',
  },
};
