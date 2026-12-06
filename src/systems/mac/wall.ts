// The desktop picture of macOS Big Sur, édition MMC, redrawn for the site (not Apple's photograph): the coast at dusk,
// ridges of mountains falling into the Pacific from the left, the sea and its sea stacks on the right, mist along the
// shore and the last light on the horizon. The night variant (stars, deep blues) goes with the dark appearance, as the
// dynamic desktop did. Generated once from a seeded noise, served as a data URI so its gradient ids never collide.

let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
/** A smooth noise: a few sines with seeded phases, summed. */
function noiseFn(oct: number[]) {
  const ph = oct.map(() => rnd() * Math.PI * 2);
  return (x: number) => oct.reduce((s, f, i) => s + Math.sin(x * f + ph[i]) / (i + 1.4), 0);
}

type Ridge = { y0: number; slope: number; amp: number; coast: number; drop: number; water: number; oct: number[] };
const W = 1600, H = 1000, SEA = 640;
/** A ridge from the left edge to its cliff at `coast`, where it plunges below the sea line. */
function ridge(r: Ridge) {
  const n = noiseFn(r.oct);
  const pts: string[] = [];
  for (let x = -20; x <= r.coast; x += 16) {
    const fall = x > r.coast - r.drop ? ((x - (r.coast - r.drop)) / r.drop) ** 1.6 : 0;
    const y = r.y0 + r.slope * x + n(x) * r.amp;
    pts.push(`${x} ${(y + fall * (r.water - y)).toFixed(1)}`);
  }
  return `M${pts.join('L')}L${r.coast + 30} ${H}L-20 ${H}Z`;
}

const RIDGES: Ridge[] = [
  { y0: 420, slope: 0.12, amp: 18, coast: 1330, drop: 280, water: SEA + 8, oct: [0.004, 0.011, 0.031] },
  { y0: 440, slope: 0.11, amp: 26, coast: 1200, drop: 320, water: SEA + 26, oct: [0.005, 0.013, 0.037] },
  { y0: 490, slope: 0.1, amp: 30, coast: 1060, drop: 340, water: SEA + 70, oct: [0.006, 0.017, 0.043] },
  { y0: 560, slope: 0.09, amp: 34, coast: 920, drop: 360, water: SEA + 150, oct: [0.007, 0.019, 0.051] },
  { y0: 660, slope: 0.08, amp: 40, coast: 780, drop: 360, water: SEA + 300, oct: [0.008, 0.023, 0.06] },
];
const PATHS = RIDGES.map(ridge);
// the sea stacks off the coast
const STACKS = [[880, 16, 22], [960, 10, 14], [1130, 22, 30], [1210, 9, 12], [1380, 14, 16]]
  .map(([x, w, h]) => `M${x - w} ${SEA + 10}Q${x - w * 0.6} ${SEA - h} ${x} ${SEA - h - 4}Q${x + w * 0.7} ${SEA - h} ${x + w} ${SEA + 10}Z`).join('');
const STARS = Array.from({ length: 90 }, () => [rnd() * W, rnd() * 420, rnd() * 1.3 + 0.4, rnd() * 0.6 + 0.3]);

type Pal = { sky: string[]; sun: string; sunA: number; sea: string[]; glint: number; ridges: string[]; mist: number; stack: string; stars: boolean };
const PAL: Record<'day' | 'night', Pal> = {
  day: { sky: ['#21307a', '#5a58b2', '#c070a6', '#ffb07c'], sun: '#ffd9a8', sunA: 0.85, sea: ['#4a5fa8', '#1f2b63'], glint: 0.5, ridges: ['#a07ab8', '#7a5a9e', '#56407e', '#3a2a60', '#221a42'], mist: 0.5, stack: '#251c46', stars: false },
  night: { sky: ['#030719', '#0c1840', '#2a2f72', '#5a4f98'], sun: '#b9a7ff', sunA: 0.35, sea: ['#1d2a5c', '#070c24'], glint: 0.18, ridges: ['#3e3a78', '#2c2a5e', '#201f4a', '#151538', '#0c0c24'], mist: 0.22, stack: '#0b0b22', stars: true },
};

function wallSvg(k: 'day' | 'night') {
  const p = PAL[k];
  const stops = p.sky.map((c, i) => `<stop offset="${[0, 0.38, 0.6, 0.66][i]}" stop-color="${c}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs>
<linearGradient id="s" x1="0" y1="0" x2="0" y2="1">${stops}</linearGradient>
<radialGradient id="g" cx="${1180 / W}" cy="${SEA / H}" r=".45"><stop offset="0" stop-color="${p.sun}" stop-opacity="${p.sunA}"/><stop offset="1" stop-color="${p.sun}" stop-opacity="0"/></radialGradient>
<linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.sea[0]}"/><stop offset="1" stop-color="${p.sea[1]}"/></linearGradient>
<linearGradient id="r" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="${p.sun}" stop-opacity="${p.glint}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
${p.ridges.map((c, i) => `<linearGradient id="m${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${p.ridges[Math.min(4, i + 1)]}"/></linearGradient>`).join('')}
<filter id="b" x="-10%" y="-50%" width="120%" height="200%"><feGaussianBlur stdDeviation="18"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#s)"/>
${p.stars ? STARS.map(([x, y, r, a]) => `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(1)}" fill="#fff" opacity="${a.toFixed(2)}"/>`).join('') : ''}
<rect width="${W}" height="${H}" fill="url(#g)"/>
<rect y="${SEA}" width="${W}" height="${H - SEA}" fill="url(#w)"/>
<rect x="900" y="${SEA + 4}" width="600" height="40" fill="url(#r)" filter="url(#b)"/>
${[0, 1, 2, 3, 4].map((i) => `<rect x="${980 + i * 70}" y="${SEA + 18 + i * 22}" width="${260 - i * 30}" height="2" fill="#fff" opacity="${(p.glint * 0.5).toFixed(2)}"/>`).join('')}
<path d="${STACKS}" fill="${p.stack}"/>
${PATHS.map((d, i) => `<path d="${d}" fill="url(#m${i})"/>${i < 4 ? `<ellipse cx="${RIDGES[i].coast - 60}" cy="${RIDGES[i].water - 10}" rx="${260 - i * 30}" ry="26" fill="#fff" opacity="${(p.mist * (0.5 - i * 0.08)).toFixed(2)}" filter="url(#b)"/>` : ''}`).join('')}
</svg>`;
}

const uri = (s: string) => `data:image/svg+xml;utf8,${encodeURIComponent(s)}`;
/** The two pictures, as data URIs: dusk for the light appearance, night for the dark one. */
export const BIGSUR = { day: uri(wallSvg('day')), night: uri(wallSvg('night')) };
