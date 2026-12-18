import { createCanvas, loadImage } from '@napi-rs/canvas';
import { writeFileSync } from 'node:fs';
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a6dff"/><stop offset="1" stop-color="#4b2fd6"/></linearGradient></defs>
<rect width="512" height="512" rx="0" fill="url(#g)"/>
<circle cx="120" cy="120" r="34" fill="#ffc531"/><circle cx="400" cy="110" r="22" fill="#2aa8ff"/><circle cx="410" cy="400" r="28" fill="#1fbf75"/>
<path d="M256 92l42 86 95 14-69 67 16 95-84-45-84 45 16-95-69-67 95-14z" fill="#ffc531" stroke="#fff" stroke-width="14" stroke-linejoin="round"/>
<path d="M150 440c40-90 120-120 210-110" fill="none" stroke="#ff4f6d" stroke-width="30" stroke-linecap="round"/>
</svg>`;
const img = await loadImage(Buffer.from(svg));
for (const [name, size] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180]]) {
  const c = createCanvas(size, size);
  c.getContext('2d').drawImage(img, 0, 0, size, size);
  writeFileSync('public/' + name, c.toBuffer('image/png'));
}
writeFileSync('public/icon.svg', svg);
console.log('icons done');
