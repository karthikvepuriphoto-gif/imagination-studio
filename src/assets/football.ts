/**
 * Football starter kit. Every drawing here is original artwork made for
 * Imagination Studio. No team names, logos, league marks or player likenesses.
 */
import type { AssetPack, Sticker } from './types';
import { stadium, fieldTopDown } from './backgrounds';

const O = '#1b1b2f'; // outline colour
const svg = (w: number, h: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;

/** Draw a line twice: thick dark underneath, coloured on top, for a cartoon outline. */
const inked = (d: string, color: string, w: number, ow = 10) =>
  `<path d="${d}" fill="none" stroke="${O}" stroke-width="${w + ow}" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

const BALL_SHAPE = 'M 56 256 C 130 120 382 120 456 256 C 382 392 130 392 56 256 Z';
const ballBody = (id: string) => `
<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#b5652c"/><stop offset="1" stop-color="#7a3b14"/></linearGradient></defs>
<path d="${BALL_SHAPE}" fill="url(#${id})" stroke="${O}" stroke-width="12" stroke-linejoin="round"/>
<path d="M 120 205 C 190 160 320 160 392 205" fill="none" stroke="#e0a370" stroke-width="12" stroke-linecap="round" opacity="0.7"/>
<path d="M 128 186 C 120 225 120 287 128 326" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round"/>
<path d="M 384 186 C 392 225 392 287 384 326" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round"/>
<path d="M 186 256 L 326 256" stroke="#fff" stroke-width="12" stroke-linecap="round"/>
${[200, 228, 256, 284, 312].map((x) => `<path d="M ${x} 238 L ${x} 274" stroke="#fff" stroke-width="10" stroke-linecap="round"/>`).join('')}`;

const football = svg(512, 512, `<g transform="rotate(-28 256 256)">${ballBody('fb1')}</g>`);

const spinningBall = svg(
  640,
  512,
  `${[150, 215, 280, 345].map((y, i) => inked(`M ${40 + i * 18} ${y} L ${200 + i * 10} ${y}`, '#ffffff', 14, 8)).join('')}
<g transform="translate(150 0) rotate(-12 256 256)">${ballBody('fb2')}</g>`,
);

const helmet = (shell: string, stripe: string, id: string) =>
  svg(
    512,
    460,
    `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.45"/><stop offset="0.5" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
<path d="M 92 330 C 52 220 100 90 240 66 C 370 46 462 130 462 236 C 462 268 452 286 434 292 L 344 292 C 334 314 334 338 344 360 L 198 388 C 150 396 108 376 92 330 Z" fill="${shell}" stroke="${O}" stroke-width="12" stroke-linejoin="round"/>
<path d="M 92 330 C 52 220 100 90 240 66 C 370 46 462 130 462 236 C 462 268 452 286 434 292 L 344 292 C 334 314 334 338 344 360 L 198 388 C 150 396 108 376 92 330 Z" fill="url(#${id})"/>
${inked('M 118 140 C 200 70 340 62 440 160', stripe, 24, 10)}
<circle cx="222" cy="268" r="24" fill="#3a3a4f" stroke="${O}" stroke-width="10"/>
${inked('M 344 300 L 352 392', '#d5d8e3', 14)}
${inked('M 344 318 L 482 318', '#d5d8e3', 14)}
${inked('M 350 362 L 472 362', '#d5d8e3', 14)}
${inked('M 482 300 C 500 340 492 380 462 402 L 352 398', '#d5d8e3', 14)}
${inked('M 420 318 L 420 398', '#d5d8e3', 12)}
${inked('M 210 384 C 240 420 300 430 352 402', '#3a3a4f', 10, 8)}`,
  );

const goalpost = svg(
  512,
  560,
  `<ellipse cx="256" cy="530" rx="90" ry="20" fill="#000" opacity="0.18"/>
${inked('M 256 300 L 256 520', '#ffd21f', 26, 12)}
${inked('M 110 300 L 402 300', '#ffd21f', 26, 12)}
${inked('M 110 300 L 110 40', '#ffd21f', 22, 12)}
${inked('M 402 300 L 402 40', '#ffd21f', 22, 12)}
<path d="M 110 44 L 160 58 L 110 74 Z" fill="#ff4d6d" stroke="${O}" stroke-width="6" stroke-linejoin="round"/>
<path d="M 402 44 L 452 58 L 402 74 Z" fill="#ff4d6d" stroke="${O}" stroke-width="6" stroke-linejoin="round"/>
<rect x="230" y="500" width="52" height="26" rx="6" fill="#55586b" stroke="${O}" stroke-width="8"/>`,
);

const trophy = svg(
  512,
  560,
  `<defs><linearGradient id="gold" x1="0" y1="0" x2="1" y2="0">
<stop offset="0" stop-color="#e09a00"/><stop offset="0.35" stop-color="#ffe27a"/><stop offset="0.6" stop-color="#ffc21f"/><stop offset="1" stop-color="#c77d00"/></linearGradient></defs>
${inked('M 130 110 C 40 110 50 250 170 260', '#ffc21f', 22, 12)}
${inked('M 382 110 C 472 110 462 250 342 260', '#ffc21f', 22, 12)}
<path d="M 110 70 L 402 70 L 386 190 C 376 280 320 330 256 330 C 192 330 136 280 126 190 Z" fill="url(#gold)" stroke="${O}" stroke-width="12" stroke-linejoin="round"/>
<rect x="104" y="56" width="304" height="30" rx="12" fill="#ffd54a" stroke="${O}" stroke-width="12"/>
<path d="M 256 128 L 274 168 L 318 172 L 285 200 L 295 243 L 256 220 L 217 243 L 227 200 L 194 172 L 238 168 Z" fill="#fff6c9" stroke="${O}" stroke-width="8" stroke-linejoin="round"/>
<path d="M 228 330 L 284 330 L 276 400 L 236 400 Z" fill="url(#gold)" stroke="${O}" stroke-width="12" stroke-linejoin="round"/>
<rect x="196" y="396" width="120" height="30" rx="8" fill="#ffc21f" stroke="${O}" stroke-width="12"/>
<rect x="150" y="424" width="212" height="92" rx="14" fill="#3b2a6b" stroke="${O}" stroke-width="12"/>
<rect x="190" y="450" width="132" height="40" rx="6" fill="#ffd54a" stroke="${O}" stroke-width="6"/>
<path d="M 150 96 C 160 160 170 200 196 250" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity="0.6"/>`,
);

const player = (jersey: string, trim: string, skin: string, num: string, cheering: boolean) =>
  svg(
    420,
    540,
    `<ellipse cx="200" cy="522" rx="120" ry="14" fill="#000" opacity="0.15"/>
<path d="M 140 370 L 196 370 L 192 440 L 144 440 Z" fill="#f2f2f6" stroke="${O}" stroke-width="10" stroke-linejoin="round"/>
<path d="M 204 370 L 260 370 L 256 440 L 208 440 Z" fill="#f2f2f6" stroke="${O}" stroke-width="10" stroke-linejoin="round"/>
<rect x="146" y="436" width="44" height="46" fill="${jersey}" stroke="${O}" stroke-width="10"/>
<rect x="210" y="436" width="44" height="46" fill="${jersey}" stroke="${O}" stroke-width="10"/>
<path d="M 136 480 L 196 480 L 198 508 L 120 508 C 118 494 124 484 136 480 Z" fill="#2b2b3a" stroke="${O}" stroke-width="10" stroke-linejoin="round"/>
<path d="M 204 480 L 264 480 C 276 484 282 494 280 508 L 202 508 Z" fill="#2b2b3a" stroke="${O}" stroke-width="10" stroke-linejoin="round"/>
${
  cheering
    ? inked('M 300 236 L 344 150', jersey, 34, 12) + `<circle cx="350" cy="134" r="22" fill="${skin}" stroke="${O}" stroke-width="10"/>`
    : inked('M 300 240 L 320 330', jersey, 34, 12) + `<circle cx="322" cy="344" r="22" fill="${skin}" stroke="${O}" stroke-width="10"/>`
}
${inked('M 100 240 L 82 330', jersey, 34, 12)}
<circle cx="80" cy="344" r="22" fill="${skin}" stroke="${O}" stroke-width="10"/>
<path d="M 86 252 Q 92 206 140 200 L 260 200 Q 308 206 314 252 L 296 282 L 274 276 L 268 376 L 132 376 L 126 276 L 104 282 Z" fill="${jersey}" stroke="${O}" stroke-width="12" stroke-linejoin="round"/>
<path d="M 170 202 Q 200 228 230 202" fill="none" stroke="${trim}" stroke-width="10" stroke-linecap="round"/>
<rect x="132" y="352" width="136" height="18" fill="${trim}" stroke="${O}" stroke-width="8"/>
<text x="200" y="334" text-anchor="middle" font-family="Arial Black, Arial, Helvetica, sans-serif" font-weight="900" font-size="96" fill="#ffffff" stroke="${O}" stroke-width="8" paint-order="stroke">${num}</text>
<circle cx="200" cy="124" r="92" fill="${jersey}" stroke="${O}" stroke-width="12"/>
${inked('M 200 34 L 200 100', trim, 18, 10)}
<ellipse cx="200" cy="150" rx="60" ry="50" fill="${skin}" stroke="${O}" stroke-width="10"/>
<circle cx="178" cy="140" r="11" fill="${O}"/><circle cx="222" cy="140" r="11" fill="${O}"/>
<circle cx="182" cy="136" r="4" fill="#fff"/><circle cx="226" cy="136" r="4" fill="#fff"/>
<path d="M 180 172 Q 200 190 220 172" fill="none" stroke="${O}" stroke-width="7" stroke-linecap="round"/>
${inked('M 136 160 L 264 160', '#d5d8e3', 9, 8)}
${inked('M 146 190 L 254 190', '#d5d8e3', 9, 8)}
${inked('M 200 160 L 200 198', '#d5d8e3', 8, 8)}
${cheering ? `<g transform="translate(300 40) rotate(-40 60 60) scale(0.24)">${ballBody('pb' + num)}</g>` : ''}`,
  );

const jersey = svg(
  512,
  512,
  `<path d="M 176 60 Q 256 110 336 60 L 452 120 L 410 220 L 364 196 L 364 470 L 148 470 L 148 196 L 102 220 L 60 120 Z" fill="#ff4d6d" stroke="${O}" stroke-width="12" stroke-linejoin="round"/>
<path d="M 176 60 Q 256 110 336 60" fill="none" stroke="#fff" stroke-width="16"/>
<path d="M 72 130 L 120 154 M 440 130 L 392 154" stroke="#fff" stroke-width="14"/>
<text x="256" y="380" text-anchor="middle" font-family="Arial Black, Arial, Helvetica, sans-serif" font-weight="900" font-size="190" fill="#fff" stroke="${O}" stroke-width="10" paint-order="stroke">00</text>`,
);

const scoreboard = svg(
  640,
  480,
  `<rect x="120" y="330" width="40" height="140" fill="#55586b" stroke="${O}" stroke-width="10"/>
<rect x="480" y="330" width="40" height="140" fill="#55586b" stroke="${O}" stroke-width="10"/>
<rect x="30" y="30" width="580" height="320" rx="26" fill="#2b2d42" stroke="${O}" stroke-width="12"/>
<rect x="54" y="54" width="532" height="60" rx="12" fill="#ff4d6d" stroke="${O}" stroke-width="8"/>
<text x="320" y="98" text-anchor="middle" font-family="Arial Black, Arial, Helvetica, sans-serif" font-weight="900" font-size="40" fill="#fff">SCORE</text>
<text x="170" y="164" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="34" fill="#cfd3ff">HOME</text>
<text x="470" y="164" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="34" fill="#cfd3ff">GUEST</text>
<rect x="80" y="182" width="180" height="130" rx="12" fill="#111220" stroke="#4a4e6e" stroke-width="6"/>
<rect x="380" y="182" width="180" height="130" rx="12" fill="#111220" stroke="#4a4e6e" stroke-width="6"/>
<text x="170" y="290" text-anchor="middle" font-family="Courier New, monospace" font-weight="700" font-size="110" fill="#ffd21f">00</text>
<text x="470" y="290" text-anchor="middle" font-family="Courier New, monospace" font-weight="700" font-size="110" fill="#ffd21f">00</text>
<circle cx="320" cy="250" r="10" fill="#ffd21f"/><circle cx="320" cy="210" r="10" fill="#ffd21f"/>`,
);

const foamFinger = svg(
  420,
  600,
  `<path d="M 170 40 C 170 16 230 16 230 40 L 232 240 L 300 236 C 340 236 352 262 350 300 L 340 470 L 120 470 L 80 330 C 70 290 80 262 112 256 L 170 254 Z" fill="#ffd21f" stroke="${O}" stroke-width="12" stroke-linejoin="round"/>
<path d="M 232 300 L 340 300 M 232 350 L 344 350" stroke="${O}" stroke-width="8" stroke-linecap="round" opacity="0.5"/>
<rect x="110" y="460" width="250" height="110" rx="16" fill="#6c4dff" stroke="${O}" stroke-width="12"/>
<text x="235" y="545" text-anchor="middle" font-family="Arial Black, Arial, Helvetica, sans-serif" font-weight="900" font-size="80" fill="#fff" stroke="${O}" stroke-width="6" paint-order="stroke">#1</text>`,
);

const whistle = svg(
  560,
  400,
  `${inked('M 470 120 C 540 160 520 260 440 280', '#ff4d6d', 10, 8)}
<path d="M 60 170 L 240 150 C 250 100 300 80 350 90 C 430 106 470 180 440 250 C 410 320 310 330 260 280 L 60 230 Z" fill="#d5d8e3" stroke="${O}" stroke-width="12" stroke-linejoin="round"/>
<circle cx="350" cy="200" r="54" fill="#eef0f7" stroke="${O}" stroke-width="10"/>
<rect x="44" y="164" width="40" height="72" rx="10" fill="#55586b" stroke="${O}" stroke-width="10"/>
<path d="M 300 130 C 330 120 360 124 380 136" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"/>
<circle cx="468" cy="116" r="22" fill="none" stroke="${O}" stroke-width="10"/>`,
);

const pennant = svg(
  600,
  420,
  `${inked('M 60 30 L 60 400', '#8a5a2b', 16, 10)}
<path d="M 66 50 L 560 170 L 66 290 Z" fill="#3a86ff" stroke="${O}" stroke-width="12" stroke-linejoin="round"/>
<path d="M 66 70 L 66 270 L 130 254 L 130 86 Z" fill="#ffd21f" stroke="${O}" stroke-width="8" stroke-linejoin="round"/>`,
);

const lightTower = svg(
  360,
  600,
  `<defs><radialGradient id="glow"><stop offset="0" stop-color="#fffbe0" stop-opacity="0.95"/><stop offset="1" stop-color="#fff7b0" stop-opacity="0"/></radialGradient></defs>
<ellipse cx="180" cy="110" rx="180" ry="120" fill="url(#glow)"/>
${inked('M 180 200 L 180 590', '#8b8fa6', 22, 10)}
${inked('M 140 590 L 180 200 L 220 590', '#8b8fa6', 8, 8)}
<rect x="60" y="40" width="240" height="160" rx="12" fill="#3a3d55" stroke="${O}" stroke-width="12"/>
${[0, 1, 2]
  .flatMap((r) => [0, 1, 2, 3].map((c) => `<circle cx="${96 + c * 56}" cy="${78 + r * 46}" r="18" fill="#fffbe0" stroke="${O}" stroke-width="5"/>`))
  .join('')}`,
);

const megaphone = svg(
  560,
  420,
  `<path d="M 120 170 L 400 50 L 400 370 L 120 250 Z" fill="#ff8c42" stroke="${O}" stroke-width="12" stroke-linejoin="round"/>
<ellipse cx="400" cy="210" rx="56" ry="160" fill="#ffb37a" stroke="${O}" stroke-width="12"/>
<ellipse cx="400" cy="210" rx="30" ry="100" fill="#d9682a"/>
<rect x="70" y="160" width="60" height="100" rx="14" fill="#55586b" stroke="${O}" stroke-width="12"/>
<path d="M 180 250 L 190 340 L 240 340 L 236 276" fill="#55586b" stroke="${O}" stroke-width="10" stroke-linejoin="round"/>
${inked('M 486 120 L 530 90', '#ffd21f', 10, 8)}${inked('M 496 210 L 546 210', '#ffd21f', 10, 8)}${inked('M 486 300 L 530 330', '#ffd21f', 10, 8)}`,
);

const coin = svg(
  420,
  420,
  `<circle cx="210" cy="210" r="186" fill="#ffc21f" stroke="${O}" stroke-width="12"/>
<circle cx="210" cy="210" r="148" fill="#ffd54a" stroke="#c98a00" stroke-width="8"/>
<path d="M 210 104 L 236 168 L 304 172 L 252 214 L 268 282 L 210 244 L 152 282 L 168 214 L 116 172 L 184 168 Z" fill="#fff3b0" stroke="${O}" stroke-width="8" stroke-linejoin="round"/>
<path d="M 92 150 A 130 130 0 0 1 170 74" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity="0.7"/>`,
);

const ticket = svg(
  640,
  320,
  `<path d="M 40 40 L 600 40 L 600 120 A 40 40 0 0 0 600 200 L 600 280 L 40 280 L 40 200 A 40 40 0 0 0 40 120 Z" fill="#ffd21f" stroke="${O}" stroke-width="12" stroke-linejoin="round"/>
<path d="M 470 52 L 470 268" stroke="${O}" stroke-width="6" stroke-dasharray="14 12"/>
<text x="255" y="140" text-anchor="middle" font-family="Arial Black, Arial, Helvetica, sans-serif" font-weight="900" font-size="64" fill="${O}">GAME DAY</text>
<text x="255" y="210" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="38" fill="#6c4dff">ADMIT ONE</text>
<text x="535" y="185" text-anchor="middle" font-family="Arial Black, Arial, Helvetica, sans-serif" font-size="56" fill="#ff4d6d" transform="rotate(-90 535 165)">VIP</text>`,
);

const pompom = (c1: string, c2: string) =>
  svg(
    480,
    520,
    `${Array.from({ length: 28 }, (_, i) => {
      const a = (i / 28) * Math.PI * 2;
      const x = 240 + Math.cos(a) * 170;
      const y = 220 + Math.sin(a) * 170;
      return `<path d="M 240 220 L ${x.toFixed(0)} ${y.toFixed(0)}" stroke="${O}" stroke-width="34" stroke-linecap="round"/>`;
    }).join('')}
${Array.from({ length: 28 }, (_, i) => {
  const a = (i / 28) * Math.PI * 2;
  const x = 240 + Math.cos(a) * 170;
  const y = 220 + Math.sin(a) * 170;
  return `<path d="M 240 220 L ${x.toFixed(0)} ${y.toFixed(0)}" stroke="${i % 2 ? c1 : c2}" stroke-width="22" stroke-linecap="round"/>`;
}).join('')}
<rect x="214" y="300" width="52" height="200" rx="18" fill="#55586b" stroke="${O}" stroke-width="10"/>`,
  );

const stickers: Sticker[] = [
  { id: 'football/ball', name: 'Football', svg: football },
  { id: 'football/spin', name: 'Fast ball', svg: spinningBall },
  { id: 'football/helmet-red', name: 'Red helmet', svg: helmet('#e63946', '#ffffff', 'hr') },
  { id: 'football/helmet-blue', name: 'Blue helmet', svg: helmet('#3a86ff', '#ffd21f', 'hb') },
  { id: 'football/helmet-green', name: 'Green helmet', svg: helmet('#2a9d8f', '#ff8c42', 'hg') },
  { id: 'football/player-cheer', name: 'Cheering player', svg: player('#e63946', '#ffffff', '#c68642', '7', true) },
  { id: 'football/player-blue', name: 'Blue player', svg: player('#3a86ff', '#ffd21f', '#f1c27d', '12', false) },
  { id: 'football/player-purple', name: 'Purple player', svg: player('#7b2cbf', '#ffd21f', '#8d5524', '88', true) },
  { id: 'football/goalpost', name: 'Goalpost', svg: goalpost },
  { id: 'football/trophy', name: 'Trophy', svg: trophy },
  { id: 'football/scoreboard', name: 'Scoreboard', svg: scoreboard },
  { id: 'football/jersey', name: 'Jersey', svg: jersey },
  { id: 'football/foam-finger', name: 'Foam finger', svg: foamFinger },
  { id: 'football/whistle', name: 'Whistle', svg: whistle },
  { id: 'football/pennant', name: 'Flag', svg: pennant },
  { id: 'football/lights', name: 'Stadium light', svg: lightTower },
  { id: 'football/megaphone', name: 'Megaphone', svg: megaphone },
  { id: 'football/coin', name: 'Coin toss', svg: coin },
  { id: 'football/ticket', name: 'Ticket', svg: ticket },
  { id: 'football/pompom', name: 'Pom-pom', svg: pompom('#ff4d6d', '#ffffff') },
];

export const footballPack: AssetPack = {
  id: 'football',
  name: 'Football',
  icon: '🏈',
  stickers,
  backgrounds: [
    { id: 'football/stadium-night', name: 'Night stadium', render: (w, h) => stadium(w, h, 'night') },
    { id: 'football/stadium-purple', name: 'Purple lights', render: (w, h) => stadium(w, h, 'purple') },
    { id: 'football/stadium-day', name: 'Sunny stadium', render: (w, h) => stadium(w, h, 'day') },
    { id: 'football/field', name: 'Field from above', render: fieldTopDown },
  ],
  source: {
    author: 'Imagination Studio (original artwork drawn in SVG for this project)',
    license: 'MIT, same as the app',
    notes: 'Generic football art only. No team, league or player marks.',
  },
};
