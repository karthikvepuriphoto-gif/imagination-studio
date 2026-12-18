/**
 * Background scenes, drawn to fit any canvas size. Original artwork.
 * Each function returns an SVG document exactly width x height.
 */

const O = '#1b1b2f';

/** Small repeatable random numbers so a scene looks the same every time. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n: number) => n.toFixed(1);
const doc = (w: number, h: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;

function stars(w: number, h: number, maxY: number, count: number, seed: number) {
  const r = rng(seed);
  const m = Math.min(w, h);
  let s = '';
  for (let i = 0; i < count; i++) {
    const x = r() * w;
    const y = r() * maxY;
    const size = (0.0015 + r() * 0.003) * m;
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(size)}" fill="#fff" opacity="${(0.4 + r() * 0.6).toFixed(2)}"/>`;
  }
  return s;
}

export function stadium(w: number, h: number, mode: 'night' | 'purple' | 'day'): string {
  const m = Math.min(w, h);
  const horizon = h * 0.56;
  const standsTop = h * 0.3;
  const r = rng(42);
  const sky =
    mode === 'day'
      ? ['#5ab0ff', '#bfe3ff']
      : mode === 'purple'
        ? ['#1a0b3d', '#5b1f8f']
        : ['#070b24', '#24306b'];
  let body = `<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>
<linearGradient id="grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mode === 'day' ? '#4caf50' : '#2e8b3e'}"/><stop offset="1" stop-color="${mode === 'day' ? '#2f8a35' : '#16602a'}"/></linearGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#fffbe0" stop-opacity="0.9"/><stop offset="0.4" stop-color="#fff3b0" stop-opacity="0.35"/><stop offset="1" stop-color="#fff3b0" stop-opacity="0"/></radialGradient>
<radialGradient id="pglow"><stop offset="0" stop-color="#ffd1ff" stop-opacity="0.95"/><stop offset="0.4" stop-color="#c04dff" stop-opacity="0.45"/><stop offset="1" stop-color="#9b2cff" stop-opacity="0"/></radialGradient>
<linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3a6ff" stop-opacity="0.55"/><stop offset="1" stop-color="#b14dff" stop-opacity="0"/></linearGradient>
</defs>
<rect width="${w}" height="${h}" fill="url(#sky)"/>`;

  if (mode !== 'day') body += stars(w, h, standsTop, Math.round((w * h) / 9000), 7);
  else {
    for (let i = 0; i < 4; i++) {
      const cx = w * (0.12 + i * 0.26 + r() * 0.05);
      const cy = h * (0.08 + r() * 0.1);
      const s = m * (0.05 + r() * 0.03);
      body += `<g fill="#fff" opacity="0.95"><ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(s * 1.6)}" ry="${f(s * 0.7)}"/><circle cx="${f(cx - s * 0.5)}" cy="${f(cy - s * 0.3)}" r="${f(s * 0.6)}"/><circle cx="${f(cx + s * 0.4)}" cy="${f(cy - s * 0.45)}" r="${f(s * 0.75)}"/></g>`;
    }
  }

  // Coloured light beams for the purple show.
  if (mode === 'purple') {
    const bw = w * 0.05;
    [0.08, 0.92].forEach((x0, side) => {
      for (let i = 0; i < 3; i++) {
        const tx = w * (side ? 0.15 + i * 0.22 : 0.85 - i * 0.22);
        body += `<path d="M ${f(w * x0 - bw * 0.3)} ${f(h * 0.1)} L ${f(tx - bw * 2)} ${f(horizon)} L ${f(tx + bw * 2)} ${f(horizon)} L ${f(w * x0 + bw * 0.3)} ${f(h * 0.1)} Z" fill="url(#beam)"/>`;
      }
    });
  }

  // Stands with crowd.
  body += `<rect x="0" y="${f(standsTop - h * 0.04)}" width="${w}" height="${f(h * 0.05)}" fill="${mode === 'day' ? '#55607d' : '#1d2140'}"/>`;
  body += `<rect x="0" y="${f(standsTop)}" width="${w}" height="${f(horizon - standsTop)}" fill="${mode === 'day' ? '#7a84a3' : '#2a2f55'}"/>`;
  const crowd =
    mode === 'day'
      ? ['#ff4d6d', '#ffd21f', '#3a86ff', '#ffffff', '#2ec4b6', '#ff8c42', '#7b2cbf', '#f1c27d', '#8d5524']
      : ['#ff4d6d', '#ffd21f', '#3a86ff', '#e0e0ff', '#2ec4b6', '#ff8c42', '#b06bff', '#c68642', '#6b4a35'];
  const rowH = m * 0.024;
  const dotR = m * 0.0085;
  for (let y = standsTop + rowH * 0.6; y < horizon - rowH * 0.3; y += rowH) {
    const shade = 0.55 + (0.45 * (y - standsTop)) / (horizon - standsTop);
    body += `<g opacity="${shade.toFixed(2)}">`;
    for (let x = (r() * rowH) / 2; x < w; x += rowH * 0.9) {
      body += `<circle cx="${f(x + r() * 3)}" cy="${f(y + r() * 3)}" r="${f(dotR)}" fill="${crowd[Math.floor(r() * crowd.length)]}"/>`;
    }
    body += `</g>`;
  }
  body += `<rect x="0" y="${f(horizon - h * 0.025)}" width="${w}" height="${f(h * 0.025)}" fill="${mode === 'day' ? '#3a4466' : '#14172e'}"/>`;
  body += `<rect x="0" y="${f(horizon - h * 0.025)}" width="${w}" height="${f(h * 0.006)}" fill="#ffd21f" opacity="0.8"/>`;

  // Light towers.
  [0.08, 0.92].forEach((x0) => {
    const cx = w * x0;
    const pw = m * 0.13;
    const ph = m * 0.08;
    const top = h * 0.06;
    if (mode !== 'day') body += `<ellipse cx="${f(cx)}" cy="${f(top + ph / 2)}" rx="${f(pw * 1.6)}" ry="${f(ph * 2.2)}" fill="url(#${mode === 'purple' ? 'pglow' : 'glow'})"/>`;
    body += `<rect x="${f(cx - m * 0.008)}" y="${f(top + ph)}" width="${f(m * 0.016)}" height="${f(standsTop - top - ph)}" fill="#3a3d55"/>`;
    body += `<rect x="${f(cx - pw / 2)}" y="${f(top)}" width="${f(pw)}" height="${f(ph)}" rx="${f(m * 0.008)}" fill="#3a3d55" stroke="${O}" stroke-width="${f(m * 0.004)}"/>`;
    const lit = mode === 'day' ? '#e6e8f2' : mode === 'purple' ? '#ffe1ff' : '#fffbe0';
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 2; j++)
        body += `<circle cx="${f(cx - pw / 2 + pw * (0.14 + i * 0.24))}" cy="${f(top + ph * (0.3 + j * 0.42))}" r="${f(m * 0.011)}" fill="${lit}"/>`;
  });

  // Field with stripes and yard lines.
  body += `<rect x="0" y="${f(horizon)}" width="${w}" height="${f(h - horizon)}" fill="url(#grass)"/>`;
  let y = horizon;
  let band = (h - horizon) * 0.06;
  let k = 0;
  while (y < h) {
    if (k % 2) body += `<rect x="0" y="${f(y)}" width="${w}" height="${f(band)}" fill="#000" opacity="0.07"/>`;
    y += band;
    band *= 1.25;
    k++;
  }
  body += `<rect x="0" y="${f(horizon + (h - horizon) * 0.04)}" width="${w}" height="${f(m * 0.006)}" fill="#fff" opacity="0.85"/>`;
  for (let i = -8; i <= 8; i++) {
    const x1 = w / 2 + i * w * 0.07;
    const x2 = w / 2 + i * w * 0.2;
    body += `<path d="M ${f(x1)} ${f(horizon + (h - horizon) * 0.04)} L ${f(x2)} ${h}" stroke="#fff" stroke-width="${f(m * 0.005)}" opacity="0.6"/>`;
  }
  if (mode !== 'day') body += `<rect x="0" y="${f(horizon)}" width="${w}" height="${f(h - horizon)}" fill="${mode === 'purple' ? '#5b1f8f' : '#0b1035'}" opacity="0.18"/>`;
  return doc(w, h, body);
}

export function fieldTopDown(w: number, h: number): string {
  const portrait = h > w;
  const L = portrait ? h : w;
  const S = portrait ? w : h;
  const ez = L / 12;
  let g = `<rect width="${L}" height="${S}" fill="#2f9e44"/>`;
  for (let i = 0; i < 20; i++) {
    if (i % 2) g += `<rect x="${f(ez + (i * (L - 2 * ez)) / 20)}" y="0" width="${f((L - 2 * ez) / 20)}" height="${S}" fill="#000" opacity="0.08"/>`;
  }
  g += `<rect x="0" y="0" width="${f(ez)}" height="${S}" fill="#3a86ff"/>`;
  g += `<rect x="${f(L - ez)}" y="0" width="${f(ez)}" height="${S}" fill="#e63946"/>`;
  const lw = S * 0.008;
  for (let i = 0; i <= 10; i++) {
    const x = ez + (i * (L - 2 * ez)) / 10;
    g += `<rect x="${f(x - lw / 2)}" y="0" width="${f(lw)}" height="${S}" fill="#fff"/>`;
  }
  for (let i = 0; i <= 50; i++) {
    const x = ez + (i * (L - 2 * ez)) / 50;
    g += `<rect x="${f(x - lw / 3)}" y="${f(S * 0.33)}" width="${f((lw * 2) / 3)}" height="${f(S * 0.04)}" fill="#fff" opacity="0.9"/>`;
    g += `<rect x="${f(x - lw / 3)}" y="${f(S * 0.63)}" width="${f((lw * 2) / 3)}" height="${f(S * 0.04)}" fill="#fff" opacity="0.9"/>`;
  }
  const nums = [10, 20, 30, 40, 50, 40, 30, 20, 10];
  const fs = S * 0.08;
  nums.forEach((n, i) => {
    const x = ez + ((i + 1) * (L - 2 * ez)) / 10;
    g += `<text x="${f(x)}" y="${f(S * 0.17)}" text-anchor="middle" font-family="Arial Black, Arial, Helvetica, sans-serif" font-weight="900" font-size="${f(fs)}" fill="#fff" opacity="0.9">${n}</text>`;
    g += `<text x="${f(x)}" y="${f(S * 0.9)}" text-anchor="middle" font-family="Arial Black, Arial, Helvetica, sans-serif" font-weight="900" font-size="${f(fs)}" fill="#fff" opacity="0.9">${n}</text>`;
  });
  g += `<rect x="0" y="0" width="${L}" height="${S}" fill="none" stroke="#fff" stroke-width="${f(lw * 2)}"/>`;
  const body = portrait ? `<g transform="translate(${w} 0) rotate(90)">${g}</g>` : g;
  return doc(w, h, body);
}

export function sunset(w: number, h: number): string {
  const m = Math.min(w, h);
  return doc(
    w,
    h,
    `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b2a8a"/><stop offset="0.45" stop-color="#ff5e78"/><stop offset="0.75" stop-color="#ffb347"/><stop offset="1" stop-color="#ffe08a"/></linearGradient></defs>
<rect width="${w}" height="${h}" fill="url(#s)"/>
<circle cx="${f(w / 2)}" cy="${f(h * 0.72)}" r="${f(m * 0.2)}" fill="#fff3b0" opacity="0.9"/>
<path d="M 0 ${f(h * 0.8)} Q ${f(w * 0.25)} ${f(h * 0.7)} ${f(w * 0.5)} ${f(h * 0.8)} T ${w} ${f(h * 0.78)} L ${w} ${h} L 0 ${h} Z" fill="#3b2a6b" opacity="0.85"/>
<path d="M 0 ${f(h * 0.88)} Q ${f(w * 0.3)} ${f(h * 0.8)} ${f(w * 0.6)} ${f(h * 0.9)} T ${w} ${f(h * 0.86)} L ${w} ${h} L 0 ${h} Z" fill="#24184a"/>`,
  );
}

export function space(w: number, h: number): string {
  const m = Math.min(w, h);
  return doc(
    w,
    h,
    `<defs><radialGradient id="n" cx="0.3" cy="0.3" r="0.9"><stop offset="0" stop-color="#3b1f7a"/><stop offset="1" stop-color="#05051a"/></radialGradient>
<radialGradient id="p" cx="0.35" cy="0.35"><stop offset="0" stop-color="#ffb3c7"/><stop offset="1" stop-color="#c2185b"/></radialGradient></defs>
<rect width="${w}" height="${h}" fill="url(#n)"/>${stars(w, h, h, Math.round((w * h) / 5000), 3)}
<circle cx="${f(w * 0.78)}" cy="${f(h * 0.28)}" r="${f(m * 0.16)}" fill="url(#p)"/>
<ellipse cx="${f(w * 0.78)}" cy="${f(h * 0.28)}" rx="${f(m * 0.28)}" ry="${f(m * 0.05)}" fill="none" stroke="#ffd21f" stroke-width="${f(m * 0.012)}" opacity="0.8" transform="rotate(-18 ${f(w * 0.78)} ${f(h * 0.28)})"/>
<circle cx="${f(w * 0.18)}" cy="${f(h * 0.78)}" r="${f(m * 0.07)}" fill="#7fd1ff" opacity="0.9"/>`,
  );
}

export function partyLights(w: number, h: number): string {
  const r = rng(99);
  const m = Math.min(w, h);
  const cols = ['#ff4d6d', '#ffd21f', '#3a86ff', '#2ec4b6', '#b06bff', '#ff8c42'];
  let b = `<rect width="${w}" height="${h}" fill="#1a1238"/>`;
  for (let i = 0; i < 40; i++) {
    b += `<circle cx="${f(r() * w)}" cy="${f(r() * h)}" r="${f(m * (0.03 + r() * 0.09))}" fill="${cols[i % cols.length]}" opacity="${(0.15 + r() * 0.3).toFixed(2)}"/>`;
  }
  return doc(w, h, b);
}

export function skyClouds(w: number, h: number): string {
  const r = rng(5);
  const m = Math.min(w, h);
  let b = `<defs><linearGradient id="k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4aa8ff"/><stop offset="1" stop-color="#d6f0ff"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#k)"/>`;
  for (let i = 0; i < 7; i++) {
    const cx = r() * w;
    const cy = r() * h * 0.8;
    const s = m * (0.05 + r() * 0.06);
    b += `<g fill="#fff" opacity="0.92"><ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(s * 1.7)}" ry="${f(s * 0.7)}"/><circle cx="${f(cx - s * 0.5)}" cy="${f(cy - s * 0.3)}" r="${f(s * 0.65)}"/><circle cx="${f(cx + s * 0.5)}" cy="${f(cy - s * 0.4)}" r="${f(s * 0.8)}"/></g>`;
  }
  return doc(w, h, b);
}
