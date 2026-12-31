'use strict';
/* Le film, image par image : image(T) dessine l'instant T, avec les dessins du jeu lui-même. */
const { U, D } = TP;
const TEMPS = 60 / PLAN.bpm;
const B = (m) => m * 4 * TEMPS;
const Bt = (b) => b * TEMPS;
const DUREE = Bt(PLAN.fin) + PLAN.reste;
const cv = document.getElementById('film');
const c = cv.getContext('2d', { alpha: false });
const avantSeg = TP.segments;
TP.segments = (id, p) => (id === 'trailer' ? segmentsDuPlan(TP) : avantSeg(id, p));
const P = new TP.Partie({ id: 'trailer' });
const ENC = D.encre;

/* ---------- un stage du plan, à un instant donné, joué sans une faute (sauf si le plan dit « rate ») */
function etat(seg, b) {
  const { S } = P;
  S.b = b; S.t = P.T(b); S.spb = TEMPS; S.seg = seg; S.cues = seg.cues; S.prog = U.seg(b, seg.b0, seg.b1); S.global = b / P.fin;
  S.dern = S.lache = null; S.tenu = false; S.appuis = []; S.rateT = -9; S.rateCoup = null; S.combo = 12; S.lecon = false;
  for (const q of seg.cues) for (const k of q.coups) {
    const t = k.t + (q.rate ? TP.FENETRES.limite : 0);
    k.res = null; k.a = null; k.ecart = 0;
    if (t > S.t) continue;
    k.res = q.rate ? 'rate' : 'parfait'; k.a = t;
    if (q.rate) { S.rateT = t; S.rateCoup = k; continue; }
    if (k.genre === 'rien') continue;
    const a = { t, b: k.b, res: 'parfait', k, ecart: 0 };
    if (k.genre === 'haut') { S.lache = a; S.tenu = false; } else { S.dern = a; S.appuis.push(a); S.tenu = k.genre === 'bas'; }
  }
  return S;
}
const genesDe = (id) => [...new Set(TP.geneurs.plan[id].map((g) => g[2]))];
function toi(jeu, b, k, gros) {
  if (k <= 0) return;
  const [x, y, dessous] = jeu.toi;
  const e = U.lerp(gros, 1.2, U.io(U.seg(k, 1.2, 2.6)));
  D.a(U.clamp(x, 60, 900), dessous ? y : Math.max(y, 62 * e), () => D.toi(0, 0, b, Math.min(1, k * 3), dessous), { s: e });
}
function stage(seg, b, { coupe = true } = {}) {
  const S = etat(seg, b);
  const o = seg.o;
  const dt = S.t - P.T(seg.b0);
  const z = coupe ? 0.08 * (1 - U.out(U.seg(dt, 0, 0.22))) : 0;
  const dessine = () => { D.c.save(); if (z) { D.c.translate(480, 270); D.c.scale(1 + z, 1 + z); D.c.translate(-480, -270); } seg.jeu.dessine(S); D.c.restore(); };
  if (o.gene) TP.geneurs.peint([{ b0: seg.b0 + o.gene[1], b1: seg.b0 + o.gene[2], type: genesDe(seg.jeu.id)[o.gene[0]], n: o.gene[3], calme: !!o.gene[4] }], P, S, dessine);
  else dessine();
  if (o.duo === 'ensemble') { const deux = S.b >= seg.b0 + 4; TP.repere(Object.assign(S, { qui: { mot: deux ? [TP.tr('VOUS DEUX'), TP.Duo.COULEURS.TOUS] : [o.nom, TP.Duo.COULEURS.LUI], k: U.seg(S.b, seg.b0 + (deux ? 4 : 0.3), seg.b0 + (deux ? 4.4 : 0.7)) } })); }
  S.qui = null;
  if (o.duo && coupe) aDeux(seg, S, S.t);
  if (o.hud) hud(seg, S);
  if (o.toi === 99) return;
  if (o.toi !== undefined) { if (!o.gene || b < seg.b0 + o.gene[1]) toi(seg.jeu, b, (b - seg.b0 - o.toi) * TEMPS / 0.3, 1.8); }
  else toi(seg.jeu, b, 9, 1.2);
}

/* ---------- les verdicts, la série qui grimpe, et l'écran à deux : les dessins du jeu, nourris de ce que joue le plan */
const V = TP.verdicts;
const FOLIE = P.segs.filter((s) => s.o.hud === 1).flatMap((s) => s.cues.flatMap((q) => q.coups).filter((k) => k.genre !== 'rien' && k.b >= s.b0 - 0.01)).sort((a, b) => a.t - b.t);
FOLIE.forEach((k, i) => (k.serie = 30 - FOLIE.length + i + 1));
const joueVerdicts = (S, coups) => { V.neuf(); for (const k of coups) if (k.t + (k.cue.rate ? TP.FENETRES.limite : 0) <= S.t && S.t - k.t < 3) V.note(k, { t: k.t + (k.cue.rate ? TP.FENETRES.limite : 0), b: k.b, combo: k.cue.rate ? 0 : k.serie || 4, seg: k.cue.seg }, k.cue.rate ? 0 : (k.serie || 4) - 1); };
function hud(seg, S) {
  const miens = seg.cues.flatMap((q) => q.coups).filter((k) => k.genre !== 'rien' && k.b >= seg.b0 - 0.01);
  V.sobre = false;
  if (seg.o.hud === 'rate') { joueVerdicts(S, miens.slice(0, 1)); return V.peint(S, false); }
  joueVerdicts(S, miens); S.combo = 0; V.peint(S, false);
  joueVerdicts(S, FOLIE);
  S.combo = 30 - FOLIE.length + FOLIE.filter((k) => k.t <= S.t).length;
  V.serie(S, false);
}
const duos = {};
function aDeux(seg, S, T) {
  const o = seg.o;
  const d = (duos[seg.n] ??= Object.assign(new TP.Duo({ id: seg.jeu.id, mode: o.duo, i: 0, nom: o.nom }), { p: P, plan: { tours: [{ b: seg.b0, qui: 2 }], qui: () => 2 } }));
  const miens = seg.cues.flatMap((q) => q.coups).filter((k) => k.genre !== 'rien').sort((a, b) => a.t - b.t);
  const faits = miens.filter((k) => k.t <= S.t);
  V.sobre = true;
  miens.forEach((k, i) => (k.serie = 12 + i));
  joueVerdicts(S, miens);
  S.combo = 11 + faits.length;
  V.peint(S, false); V.serie(S, false);
  const der = faits[faits.length - 1];
  Object.assign(d.lui, { combo: 13 + faits.length, vu: der ? { r: 'parfait', ecart: 0, t: der.t * 1000 + 40 } : null });
  if (o.duo === 'contre') {
    d.corde = U.lerp(0.18, -0.34, U.io(U.seg(S.b, seg.b0 + 4, seg.b0 + 11))) + 0.02 * Math.sin(T * 5);
    d.moi.pts = 10; d.lui.pts = 10 - d.corde * 9;
    const quand = Bt(seg.b0 + 4.6);
    d.recu = T >= quand ? { t: quand * 1000, nom: TP.tr(TP.geneurs.types[genesDe(seg.jeu.id)[o.gene[0]]].nom) } : null;
  }
  d.tour = o.duo === 'ensemble' && S.b >= seg.b0 + 3.3 ? { b: seg.b0 + 4.2, qui: 2 } : { b: seg.b0 + 0.9, qui: 1 };
  d.peint(S);
}

/* ---------- le gros bouton : celui de l'entraînement, seul sous un projecteur, puis devant tout le monde */
function bouton(x, y, s, e, doigt = 1) {
  D.a(x, y, () => {
    D.ov(0, 9, 50, 45, '#A8232B', { ep: 5 });
    D.ov(0, 6, 40, 36, '#D9820F', { ep: 5 });
    D.ov(0, -9 + 13 * e, 40, 36, '#FFB32E', { ep: 5 });
    D.ov(-14, -22 + 13 * e, 9, 5, '#FFE9A8', { ep: 0, r: -0.5 });
    if (doigt !== null) D.a(8 + 60 * (1 - doigt), -30 + 13 * e - 34 * (1 - e) - 120 * (1 - doigt), () => { D.membre([[0, 14], [20, -16]], 18, '#fff'); D.ov(32, -32, 25, 21, '#fff', { ep: 5, r: -0.7 }); D.trait([[24, -22], [38, -14]], 4); D.boite(36, -72, 34, 30, 8, '#F2493D', { ep: 5 }); });
  }, { s });
}
const menu = [];
function monde(T) { /* « In a world full of buttons » : le vrai menu, d'abord le nez dans les canettes, puis on recule */
  const k = U.io(U.seg(T, 0.45, 3.1));
  const im = menu[Math.min(menu.length - 1, Math.max(0, Math.round(T * 60)))];
  const z = U.lerp(2.7, 1.0, k);
  const x = U.lerp(300 + 14 * T, 480, k), y = U.lerp(365, 270, k);
  c.save(); c.translate(480, 270); c.scale(z, z); c.translate(-U.clamp(x, 480 / z, 960 - 480 / z), -U.clamp(y, 270 / z, 540 - 270 / z));
  c.imageSmoothingQuality = 'high';
  if (im) c.drawImage(im, 0, 0, 960, 540);
  c.restore();
  const n = 1 - U.seg(T, 0, 0.9);
  if (n > 0) { c.fillStyle = `rgba(20,8,48,${n})`; c.fillRect(0, 0, 960, 540); }
}
function seul(T, t0, t1, doigt) { /* t0 : le projecteur s'allume ; doigt : le gant entre ; t1 : il appuie */
  const z = 1 + 0.13 * U.seg(T, t0, t1);
  D.fond('#170A36');
  D.a(480, 300, () => {
    const g = c.createRadialGradient(0, 40, 10, 0, 40, 330);
    g.addColorStop(0, 'rgba(133,115,224,.55)'); g.addColorStop(1, 'rgba(133,115,224,0)');
    c.fillStyle = g; c.fillRect(-600, -400, 1200, 800);
    c.save(); c.globalAlpha = 0.2 + 0.02 * Math.sin(T * 9); D.poly([[-46, -420], [46, -420], [250, 132], [-250, 132]], '#FFF3C4', { ep: 0 }); c.restore();
    D.ov(0, 132, 252, 46, 'rgba(255,243,196,.32)', { ep: 0 });
    D.ov(0, 128, 150, 30, '#5B45A8', { ep: 7 }); D.lisse([[-150, 128], [-150, 168], [0, 200], [150, 168], [150, 128], [0, 158]], '#4A3796', { ep: 7 });
    const d = U.out(U.seg(T, doigt, doigt + 0.55));
    const e = U.in_(U.seg(T, t1 - 0.14, t1));
    const tr = 2.2 * Math.sin(T * 34) * U.seg(T, doigt + 0.5, t1 - 0.3) * (1 - e);
    D.a(tr * 0.25, 0, () => bouton(0, 60, 2.3 + 0.05 * U.pouls(T / TEMPS), e, d));
  }, { s: z });
}

/* ---------- les cinquante à la fois : la réunion n'était qu'un écran parmi d'autres */
const vus = {};
const IDS = TP.ordre.filter((x) => TP.jeux[x]);
function mur(T, b) {
  const u = T - Bt(34);
  const x = U.seg(u, 0, 1.3);
  const z = 1 / U.lerp(1, 7.15, x * x * (3 - 2 * x));
  const seg = P.segs.find((s) => s.jeu.id === 'curling');
  const ordre = [...IDS.filter((x) => x !== 'curling')];
  D.fond(ENC);
  c.save(); c.translate(480, 270); c.scale(z, z);
  const R = Math.min(4, Math.ceil(0.5 / z + 0.5));
  let n = 0;
  for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) {
    const id = i || j ? ordre[U.mod(n++ * 3, ordre.length)] : 'curling';
    if (Math.abs(i) > R || Math.abs(j) > R) continue;
    if ((Math.abs(i) - 0.5) * 960 > 482 / z || (Math.abs(j) - 0.5) * 540 > 272 / z) continue;
    c.save(); c.translate(i * 960, j * 540); c.beginPath(); c.rect(-480, -270, 960, 540); c.clip(); c.translate(-480, -270);
    if (id === 'curling') stage(seg, b, { coupe: false });
    else { const p = (vus[id] ??= new TP.Partie({ id })); const S = TP.apercu(p, b + (n * 5) % 24); S.seg.jeu.dessine(S); }
    c.restore();
    c.lineWidth = 14; c.strokeStyle = '#4A3796'; c.strokeRect(i * 960 - 480, j * 540 - 270, 960, 540);
  }
  c.restore();
  /* pendant qu'on recule vite, la salle s'éteint à moitié : cinquante écrans qui défilent ne doivent pas clignoter */
  const nuit = 0.5 * U.seg(u, 0.08, 0.3) * (1 - U.seg(u, 0.85, 1.25));
  if (nuit > 0) { c.fillStyle = `rgba(20,8,48,${nuit})`; c.fillRect(-20, -20, 1000, 580); }
}

/* ---------- le titre */
function logo(x, y, t, r, T, slam) {
  const mots = [...'TEMPORA!'];
  c.save();
  c.font = `${t}px ${D.police}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineJoin = 'miter'; c.miterLimit = 3;
  const l = mots.map((m) => c.measureText(m).width);
  const tot = l.reduce((a, q) => a + q, 0);
  c.translate(x, y); c.rotate(r); c.scale(slam, slam);
  for (const passe of [0, 1, 2]) {
    let px = -tot / 2;
    mots.forEach((m, i) => {
      const saut = -0.09 * t * U.ad(T - Bt(92) - 0.28 - i * 0.045, 0.09, 0.32) - 0.02 * t * U.pouls(T / TEMPS + i * 0.06);
      c.save(); c.translate(px, saut);
      if (passe === 0) { c.fillStyle = '#F2493D'; c.strokeStyle = '#F2493D'; c.lineWidth = 0.05 * t; c.translate(0.055 * t, 0.065 * t); c.strokeText(m, 0, 0); c.fillText(m, 0, 0); }
      if (passe === 1) { c.strokeStyle = ENC; c.lineWidth = 0.095 * t; c.strokeText(m, 0, 0); }
      if (passe === 2) { c.fillStyle = '#fff'; c.fillText(m, 0, 0); }
      c.restore();
      px += l[i];
    });
  }
  c.restore();
}
function fete(T) { /* rayons, crevettes et miettes */
  const b = T / TEMPS;
  D.fond('#FFB32E');
  c.save(); c.translate(480, 300); c.rotate(T * 0.16);
  for (let i = 0; i < 16; i++) { c.rotate(Math.PI / 8); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 900, -0.1, 0.1); c.closePath(); c.fillStyle = '#FFC437'; c.fill(); }
  c.restore();
  for (let i = 0; i < 46; i++) D.a(U.alea(i) * 960, U.mod(U.alea(i * 3) * 620 + (T - Bt(92)) * (120 + U.alea(i) * 120), 620) - 40, () => D.plat(-7, -4, 14, 9, ['#F2493D', '#fff', '#37C28E', '#3E8BFF', '#FF8FB1'][i % 5]), { r: T * 4 + i });
  for (let i = 0; i < 9; i++) {
    const x = 40 + i * 110, haut = i % 2 ? 0 : 1;
    D.ebi(x, 556 - 74 * Math.abs(Math.sin((b + (haut ? 0 : 0.5)) * Math.PI)) + 260 * (1 - U.out(U.seg(T - Bt(92), 0.05 + i * 0.02, 0.4 + i * 0.02))), 1.05, { b, cuisson: [2, 1, 3][i % 3], bras: U.pouls(b + haut), oeil: 'joie', boil: Math.floor(T * 6) + i });
  }
}
function accueil(T) {
  TP.machine.film = { k: 0 };
  TP.machine.accueil(c, 960, 540, T, Math.floor(T * 6));
}
function fin(T) { /* le bouton est enfoncé : la machine s'allume, l'adresse s'écrit */
  const u = T - Bt(PLAN.fin);
  accueil(T);
  const bas = 0.95 * U.io(U.seg(u, 0.12, 0.5));
  if (bas > 0) { const g = c.createLinearGradient(0, 322, 0, 432); g.addColorStop(0, 'rgba(26,11,58,0)'); g.addColorStop(1, `rgba(26,11,58,${bas})`); c.fillStyle = g; c.fillRect(-20, 320, 1000, 240); }
  logo(480, 71, 113.4, -0.0524, T, U.lerp(1.4, 1, U.out(U.seg(u, 0, 0.16))) * (1 + 0.05 * U.ad(u - 0.16, 0.05, 0.25)));
  const k = U.seg(u, 0.45, 0.75);
  if (k > 0 && window.A_POSTER) { c.save(); c.globalAlpha = k; D.texte('Fifty mini-games. One button. Free.', 480, 446, 34, '#fff', { brut: true }); c.restore(); } /* sur le site, la page écrit ce texte elle-même, en deux langues */
  if (k > 0) { c.save(); c.globalAlpha = k; D.texte('tempora.mohamedmelekchtourou.com', 480, 499, 20, '#FFD23F', { brut: true }); c.restore(); }
}
function etoile(x, y, r, txt, corps, col, t0, T, rot) { /* l'étiquette en étoile des vraies pubs */
  const u = T - t0;
  if (u < 0) return;
  D.a(x, y, () => {
    const pts = Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2; const q = i % 2 ? r * 0.8 : r; return [Math.cos(a) * q * 1.22, Math.sin(a) * q]; });
    D.poly(pts, col, { ep: 8 });
    txt.forEach((l, i) => D.texte(l, 0, (i - (txt.length - 1) / 2) * corps * 1.02 + 2, corps, '#fff', { contour: corps * 0.13, cc: D.encre, brut: true }));
  }, { r: rot + 0.05 * Math.sin(T * 7), s: U.lerp(2.2, 1, U.out(U.seg(u, 0, 0.13))) * (1 + 0.1 * U.ad(u - 0.13, 0.04, 0.22)) * (1 + 0.03 * U.pouls(T / TEMPS)) });
}
const COLLE = [Bt(92) + 1.32, Bt(92) + 3.08]; /* sur « one button », sur « free » */
function titre(T) {
  fete(T);
  const slam = U.lerp(1.25, 1, U.out(U.seg(T - Bt(92), 0, 0.16))) * (1 + 0.05 * U.ad(T - Bt(92) - 0.16, 0.05, 0.25));
  logo(480, 226, 134, -0.0524, T, slam);
  etoile(182, 396, 104, ['ONE', 'BUTTON'], 43, '#3E8BFF', COLLE[0], T, -0.14);
  etoile(770, 384, 124, ['FREE!'], 66, '#F2493D', COLLE[1], T, 0.13);
}

/* ---------- le film */
window.image = (T) => {
  HEURE = T;
  D.vers(c);
  c.setTransform(2, 0, 0, 2, 0, 0);
  c.globalAlpha = 1;
  const b = T / TEMPS + 1e-6;
  let sec = 0; /* un tremblement sur les grands impacts */
  for (const [t, a] of [[Bt(16), 9], [Bt(92), 4], [Bt(108), 9]]) if (T >= t) sec += a * Math.exp(-(T - t) * 13) * Math.cos((T - t) * 70);
  c.save();
  if (Math.abs(sec) > 0.05) { c.translate(480, 270); const e = 1 + Math.abs(sec) / 200; c.scale(e, e); c.translate(-480 + sec * 0.4, -270 + sec); }
  if (T < Bt(8) - 0.35) monde(T);
  else if (b < 16) {
    const n = 1 - U.io(U.seg(T, Bt(8) - 0.35, Bt(8) + 0.1));
    seul(T, Bt(8), Bt(16), 4.55);
    if (n > 0) { c.save(); c.globalAlpha = n; monde(T); c.restore(); }
  } else if (b >= PLAN.fin) fin(T);
  else if (b >= 102) { /* le projecteur revient sur le bouton */
    const u = T - Bt(102);
    const r = 640 * (1 - U.io(U.seg(u, -0.05, 0.4)));
    seul(T, Bt(102), Bt(PLAN.fin), Bt(102) + 0.42);
    if (r > 1) { c.save(); c.beginPath(); c.arc(480, 320, r, 0, 7); c.clip(); titre(T); c.restore(); }
  } else if (b >= 92) titre(T);
  else if (b >= 34 && b < 40) mur(T, b);
  else {
    const s = P.segs.find((x) => b >= x.b0 - 1e-4 && b < x.b1 - 1e-4);
    if (s) {
      stage(s, b);
      if (s.o.duo === 'ensemble' && T - Bt(s.b0) < 0.4) { /* on sort de la chasse d'eau par un cercle qui s'ouvre */
        const r = 620 * U.io(U.seg(T - Bt(s.b0), 0, 0.4));
        c.save(); c.beginPath(); c.rect(-30, -30, 1020, 600); c.moveTo(480 + r, 290); c.arc(480, 290, Math.max(0.1, r), 0, 2 * Math.PI); c.closePath(); c.fillStyle = ENC; c.fill('evenodd'); c.restore();
      }
    }
  }
  c.restore();
  if (window.A_POSTER) for (const [t0, t1, mot] of window.MOTS || []) if (T >= t0 && T < t1) { /* la version à poster se comprend sans le son */
    const l = 40 + mot.length * 17.5;
    const y = T > Bt(16) && T < Bt(24) ? 44 : 503;
    D.a(480, y, () => { D.boite(-l / 2, -23, l, 46, 12, ENC, { ep: 0 }); D.texte(mot, 0, 2, 27, '#fff', { brut: true }); }, { s: U.back(U.seg(T, t0, t0 + 0.14)) * 0.15 + 0.85 });
  }
  const nuit = U.seg(T, DUREE - 0.4, DUREE - 0.02);
  if (nuit > 0) { c.fillStyle = `rgba(20,8,48,${nuit})`; c.fillRect(0, 0, 960, 540); }
};
window.prepare = async () => {
  const n = await fetch('menu/n.txt').then((r) => (r.ok ? r.text() : '0')).then(Number).catch(() => 0);
  const lit = (i) => new Promise((ok) => { const m = new Image(); m.onload = m.onerror = () => { menu[i] = m; ok(); }; m.src = `menu/${String(i).padStart(4, '0')}.jpg`; });
  if (!window.SANS_MENU) for (let i = 0; i < n; i += 24) await Promise.all(Array.from({ length: Math.min(24, n - i) }, (_, k) => lit(i + k).then(() => menu[i + k].decode?.().catch(() => {}))));
  if (window.A_POSTER) window.MOTS = await (await fetch('mots.json')).json();
  window.DUREE = DUREE;
};
