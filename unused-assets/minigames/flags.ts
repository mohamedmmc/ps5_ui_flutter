// Flag data for the « Drapeaux express » mini-game: every flag is drawn as inline SVG from its official
// construction (stripe order and weights, cross offsets, disc and star sizes) in its official aspect ratio.
// Deliberately left out because a twin would make a question unfair at a glance: Indonesia / Monaco,
// Romania / Chad, Mali / Guinea / Senegal, Ireland / Côte d'Ivoire, Netherlands / Luxembourg,
// Austria / Latvia, Lithuania / Bolivia, Tunisia / Turkey.

export type FlagGroup = 'vertical' | 'horizontal' | 'cross' | 'emblem' | 'band';

export interface Flag {
  id: string;
  name: { fr: string; en: string };
  /** SVG viewBox. */
  vb: string;
  /** Width / height, as officially used. */
  ratio: number;
  /** 1: widely known, 2: medium, 3: hard. Rounds get harder as the game goes. */
  tier: 1 | 2 | 3;
  /** Visual family, used to pick plausible wrong answers. */
  group: FlagGroup;
  /** Shapes drawn inside the viewBox. */
  body: string;
}

const W = '#FFFFFF';
const n = (v: number) => String(Math.round(v * 1000) / 1000);
const rect = (x: number, y: number, w: number, h: number, fill: string) =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}"/>`;

/**
 * Stripes painted from the last one to the first, each covering everything above its bottom edge,
 * so two neighbouring colours always overlap and no hairline seam shows when the flag is scaled.
 */
function stripes(dir: 'h' | 'v', w: number, h: number, colors: string[], weights: number[] = colors.map(() => 1)) {
  const total = weights.reduce((a, b) => a + b, 0);
  let out = '';
  for (let i = colors.length - 1; i >= 0; i--) {
    const end = weights.slice(0, i + 1).reduce((a, b) => a + b, 0) / total;
    out += dir === 'h' ? rect(0, 0, w, h * end, colors[i]) : rect(0, 0, w * end, h, colors[i]);
  }
  return out;
}
const hs = (w: number, h: number, c: string[], wt?: number[]) => stripes('h', w, h, c, wt);
const vs = (w: number, h: number, c: string[], wt?: number[]) => stripes('v', w, h, c, wt);

/** Regular five-pointed star: centre, outer radius, angle of the first point in degrees (-90 = up). */
function star(cx: number, cy: number, r: number, angle: number, fill: string) {
  const inner = r * 0.381966; // regular pentagram
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = ((angle + i * 36) * Math.PI) / 180;
    const rr = i % 2 ? inner : r;
    pts.push(`${n(cx + rr * Math.cos(a))},${n(cy + rr * Math.sin(a))}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}"/>`;
}

/** Nordic cross: field, then the cross (and an inner cross for Norway / Iceland). Offsets in flag units. */
function nordic(w: number, h: number, field: string, crosses: { x: number; y: number; t: number; c: string }[]) {
  return rect(0, 0, w, h, field) + crosses.map(({ x, y, t, c }) => rect(x, 0, t, h, c) + rect(0, y, w, t, c)).join('');
}

// Canadian maple leaf (11 points), centred on x = 0, from y = -2000 (top) to y = 2030 (stem), in a 9600 × 4800 flag.
const MAPLE =
  'M-90 2030l45-863a95 95 0 0 0-111-98l-859 151 116-320a65 65 0 0 0-20-73l-941-762 212-99a65 65 0 0 0 34-79' +
  'l-186-572 542 115a65 65 0 0 0 73-38l105-247 423 454a65 65 0 0 0 111-57l-204-1052 327 189a65 65 0 0 0 91-27' +
  'l332-652 332 652a65 65 0 0 0 91 27l327-189-204 1052a65 65 0 0 0 111 57l423-454 105 247a65 65 0 0 0 73 38' +
  'l542-115-186 572a65 65 0 0 0 34 79l212 99-941 762a65 65 0 0 0-20 73l116 320-859-151a95 95 0 0 0-111 98l45 863z';

const f = (
  id: string, fr: string, en: string, w: number, h: number, tier: Flag['tier'], group: FlagGroup, body: string, vb = `0 0 ${w} ${h}`,
): Flag => ({ id, name: { fr, en }, vb, ratio: w / h, tier, group, body });

export const FLAGS: Flag[] = [
  // ---- vertical tricolours ----
  f('france', 'France', 'France', 3, 2, 1, 'vertical', vs(3, 2, ['#0055A4', W, '#EF4135'])),
  f('italy', 'Italie', 'Italy', 3, 2, 1, 'vertical', vs(3, 2, ['#009246', W, '#CE2B37'])),
  f('ireland', 'Irlande', 'Ireland', 2, 1, 1, 'vertical', vs(2, 1, ['#169B62', W, '#FF883E'])),
  f('belgium', 'Belgique', 'Belgium', 15, 13, 1, 'vertical', vs(15, 13, ['#000000', '#FDDA24', '#EF3340'])),
  f('nigeria', 'Nigeria', 'Nigeria', 2, 1, 2, 'vertical', vs(2, 1, ['#008751', W, '#008751'])),
  f('peru', 'Pérou', 'Peru', 3, 2, 2, 'vertical', vs(3, 2, ['#D91023', W, '#D91023'])),
  f('mali', 'Mali', 'Mali', 3, 2, 2, 'vertical', vs(3, 2, ['#14B53A', '#FCD116', '#CE1126'])),
  f('romania', 'Roumanie', 'Romania', 3, 2, 2, 'vertical', vs(3, 2, ['#002B7F', '#FCD116', '#CE1126'])),

  // ---- horizontal stripes ----
  f('germany', 'Allemagne', 'Germany', 5, 3, 1, 'horizontal', hs(5, 3, ['#000000', '#DD0000', '#FFCE00'])),
  f('netherlands', 'Pays-Bas', 'Netherlands', 3, 2, 1, 'horizontal', hs(3, 2, ['#AE1C28', W, '#21468B'])),
  f('russia', 'Russie', 'Russia', 3, 2, 1, 'horizontal', hs(3, 2, [W, '#0039A6', '#D52B1E'])),
  f('ukraine', 'Ukraine', 'Ukraine', 3, 2, 1, 'horizontal', hs(3, 2, ['#0057B7', '#FFD700'])),
  f('poland', 'Pologne', 'Poland', 8, 5, 1, 'horizontal', hs(8, 5, [W, '#DC143C'])),
  f('austria', 'Autriche', 'Austria', 3, 2, 2, 'horizontal', hs(3, 2, ['#C8102E', W, '#C8102E'])),
  f('hungary', 'Hongrie', 'Hungary', 2, 1, 2, 'horizontal', hs(2, 1, ['#CE2939', W, '#477050'])),
  f('bulgaria', 'Bulgarie', 'Bulgaria', 5, 3, 2, 'horizontal', hs(5, 3, [W, '#00966E', '#D62612'])),
  f('lithuania', 'Lituanie', 'Lithuania', 5, 3, 2, 'horizontal', hs(5, 3, ['#FDB913', '#006A44', '#C1272D'])),
  f('estonia', 'Estonie', 'Estonia', 11, 7, 2, 'horizontal', hs(11, 7, ['#0072CE', '#000000', W])),
  f('colombia', 'Colombie', 'Colombia', 3, 2, 2, 'horizontal', hs(3, 2, ['#FCD116', '#003893', '#CE1126'], [2, 1, 1])),
  f('thailand', 'Thaïlande', 'Thailand', 9, 6, 2, 'horizontal', hs(9, 6, ['#A51931', W, '#2D2A4A', W, '#A51931'], [1, 1, 2, 1, 1])),
  f('armenia', 'Arménie', 'Armenia', 2, 1, 2, 'horizontal', hs(2, 1, ['#D90012', '#0033A0', '#F2A800'])),
  f('yemen', 'Yémen', 'Yemen', 3, 2, 3, 'horizontal', hs(3, 2, ['#CE1126', W, '#000000'])),
  f('gabon', 'Gabon', 'Gabon', 4, 3, 3, 'horizontal', hs(4, 3, ['#009E60', '#FCD116', '#3A75C4'])),
  f('sierra-leone', 'Sierra Leone', 'Sierra Leone', 3, 2, 3, 'horizontal', hs(3, 2, ['#1EB53A', W, '#0072C6'])),
  f('botswana', 'Botswana', 'Botswana', 36, 24, 3, 'horizontal', hs(36, 24, ['#75AADB', W, '#000000', W, '#75AADB'], [9, 1, 4, 1, 9])),
  f('mauritius', 'Île Maurice', 'Mauritius', 3, 2, 3, 'horizontal', hs(3, 2, ['#EA2839', '#1A206D', '#FFD500', '#00A551'])),

  // ---- crosses ----
  // Sweden 5-2-9 × 4-2-4, Finland 5-3-10 × 4-3-4, Denmark 12-4-21 × 12-4-12,
  // Norway 6-1-2-1-12 × 6-1-2-1-6, Iceland 7-1-2-1-14 × 7-1-2-1-7, Switzerland 32 × 32 with 6-wide arms.
  f('sweden', 'Suède', 'Sweden', 16, 10, 1, 'cross', nordic(16, 10, '#006AA7', [{ x: 5, y: 4, t: 2, c: '#FECC02' }])),
  f('denmark', 'Danemark', 'Denmark', 37, 28, 1, 'cross', nordic(37, 28, '#C8102E', [{ x: 12, y: 12, t: 4, c: W }])),
  f('finland', 'Finlande', 'Finland', 18, 11, 2, 'cross', nordic(18, 11, W, [{ x: 5, y: 4, t: 3, c: '#002F6C' }])),
  f('norway', 'Norvège', 'Norway', 22, 16, 2, 'cross',
    nordic(22, 16, '#BA0C2F', [{ x: 6, y: 6, t: 4, c: W }, { x: 7, y: 7, t: 2, c: '#00205B' }])),
  f('iceland', 'Islande', 'Iceland', 25, 18, 2, 'cross',
    nordic(25, 18, '#02529C', [{ x: 7, y: 7, t: 4, c: W }, { x: 8, y: 8, t: 2, c: '#DC1E35' }])),
  f('switzerland', 'Suisse', 'Switzerland', 32, 32, 1, 'cross',
    rect(0, 0, 32, 32, '#DA291C') + `<path d="M13 6h6v7h7v6h-7v7h-6v-7H6v-6h7z" fill="${W}"/>`),
  // Greece: nine stripes (blue first), square canton five stripes high with a white cross one stripe wide.
  f('greece', 'Grèce', 'Greece', 27, 18, 1, 'cross',
    rect(0, 0, 27, 18, '#0D5EAF') + [2, 6, 10, 14].map((y) => rect(0, y, 27, 2, W)).join('') +
    rect(0, 0, 10, 10, '#0D5EAF') + rect(0, 4, 10, 2, W) + rect(4, 0, 2, 10, W)),

  // ---- discs, stars, crescent, leaf ----
  // Japan: disc 3/5 of the height. Bangladesh: radius 1/5 of the length, centre at 9/20 of the length.
  f('japan', 'Japon', 'Japan', 900, 600, 1, 'emblem', rect(0, 0, 900, 600, W) + '<circle cx="450" cy="300" r="180" fill="#BC002D"/>'),
  f('bangladesh', 'Bangladesh', 'Bangladesh', 10, 6, 2, 'emblem', rect(0, 0, 10, 6, '#006A4E') + '<circle cx="4.5" cy="3" r="2" fill="#F42A41"/>'),
  // Laos: red-blue-red 1:2:1, white disc 4/5 of the blue band.
  f('laos', 'Laos', 'Laos', 30, 20, 3, 'emblem', hs(30, 20, ['#CE1126', '#002868', '#CE1126'], [1, 2, 1]) + `<circle cx="15" cy="10" r="4" fill="${W}"/>`),
  // Vietnam: star radius 1/5 of the length.
  f('vietnam', 'Vietnam', 'Vietnam', 30, 20, 1, 'emblem', rect(0, 0, 30, 20, '#DA251D') + star(15, 10, 6, -90, '#FFFF00')),
  // Tunisia: white disc (radius 1/4 of the height), red crescent opening to the fly, red star pointing to the hoist.
  f('tunisia', 'Tunisie', 'Tunisia', 120, 80, 1, 'emblem',
    rect(-60, -40, 120, 80, '#E70013') + `<circle r="20" fill="${W}"/><circle r="15" fill="#E70013"/><circle cx="4" r="12" fill="${W}"/>` +
    star(4, 0, 9, 180, '#E70013'), '-60 -40 120 80'),
  // Canada: red-white-red 1:2:1 (white square), leaf 4030 tall with its top 400 below the top edge.
  f('canada', 'Canada', 'Canada', 9600, 4800, 1, 'emblem',
    rect(0, 0, 9600, 4800, W) + rect(0, 0, 2400, 4800, '#D52B1E') + rect(7200, 0, 2400, 4800, '#D52B1E') +
    `<path transform="translate(4800 2400)" d="${MAPLE}" fill="#D52B1E"/>`),

  // ---- hoist bands, triangles, cantons ----
  // Czechia: blue triangle reaching the middle of the flag.
  f('czechia', 'Tchéquie', 'Czechia', 900, 600, 2, 'band', hs(900, 600, [W, '#D7141A']) + '<path d="M0 0L450 300L0 600z" fill="#11457E"/>'),
  // Chile: square blue canton (1/3 of the length, half the height), white star half the canton wide.
  f('chile', 'Chili', 'Chile', 1500, 1000, 2, 'band',
    hs(1500, 1000, [W, '#D52B1E']) + rect(0, 0, 500, 500, '#0039A6') + star(250, 250, 125, -90, W)),
  // Benin: green band 2/5 of the length. Madagascar: white band 1/3. UAE: red band 1/4.
  f('benin', 'Bénin', 'Benin', 900, 600, 3, 'band', hs(900, 600, ['#FCD116', '#E8112D']) + rect(0, 0, 360, 600, '#008751')),
  f('madagascar', 'Madagascar', 'Madagascar', 900, 600, 2, 'band', hs(900, 600, ['#FC3D32', '#007E3A']) + rect(0, 0, 300, 600, W)),
  f('uae', 'Émirats arabes unis', 'United Arab Emirates', 12, 6, 3, 'band', hs(12, 6, ['#00732F', W, '#000000']) + rect(0, 0, 3, 6, '#FF0000')),
];

/** Pairs never offered together (none of today's flags are twins; kept as a guard for future additions). */
export const AVOID: [string, string][] = [['gabon', 'sierra-leone']];

/** Full <svg> markup for a flag. The label must not name the country. */
export function flagSvg(flag: Flag, label: string | null): string {
  const a11y = label ? `role="img" aria-label="${label.replace(/[&"<>]/g, '')}"` : 'aria-hidden="true" focusable="false"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${flag.vb}" preserveAspectRatio="none" ${a11y}>${flag.body}</svg>`;
}
