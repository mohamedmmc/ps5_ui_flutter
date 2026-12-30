// The program that welcomes a visitor, as each version had it, from one content: XP's tour (animated screens, a
// little music loop, Previous / Next), Vista's Welcome Center and 7's Getting Started (the selected task above, the
// tasks below), 11's Tips (collections of cards, then one page per card). Which program, its name and its look come
// from the edition (edition.ts › welcome); what it says is the portfolio in a minute: who Mohamed is, the numbers,
// three projects, the era's programs to explore (MSN or Facebook, Winamp or YouTube, Internet Explorer or Edge),
// how to reach him, and the doors of the system (its look, Windows Update, the other systems).
import { tone } from '../../../scripts/sound';
import type { Edition } from '../edition';
import { flagSvg, iconImg } from '../icons';
import { getSet } from '../settings';
import type { Ctx } from '../types';
import { esc } from '../util';
import { ED, era, SYS_NAME, tr, V, YT_URL } from '../win';
import type { Win, WM } from '../wm';

type Section = { id: string; icon: string; title: string; sub: string; body: string };
type Content = ReturnType<typeof content>;

/** What every welcome program says, in the language of the page and the programs of the era. */
function content(ctx: Ctx) {
  const { D, S } = ctx;
  const fr = D.lang === 'fr';
  const P = D.person;
  const users = ctx.bySlug('the-landlord')?.metric?.value ?? '146 000+';
  const stars = ['the-landlord', 'nightfarer-ledger', 'hang-on-kitty'].map((s) => ctx.bySlug(s)).filter(Boolean) as NonNullable<ReturnType<typeof ctx.bySlug>>[];
  const fb = ED.messenger.kind === 'facebook';
  const msg = fb ? 'Facebook' : S.msn;
  const media = era({
    xp: { icon: 'winamp', title: S.winamp, text: fr ? 'Les musiques de ses trailers' : 'The music of his trailers', open: 'winamp' },
    seven: { icon: 'youtube', title: 'YouTube', text: fr ? 'Ses trailers, en vidéo' : 'His trailers, on video', open: `ie:${YT_URL}` },
  });
  const T = {
    s1: fr ? `Bienvenue dans ${V.name}` : `Welcome to ${V.name}`,
    s1b: fr ? 'Découvrez le portfolio de Mohamed en une minute.' : 'Discover Mohamed’s portfolio in one minute.',
    s2: fr ? 'Qui est Mohamed ?' : 'Who is Mohamed?',
    s3: fr ? 'En chiffres' : 'By the numbers',
    s4: fr ? 'Trois projets à voir' : 'Three projects to see',
    s5: fr ? 'Explorez à votre façon' : 'Explore your way',
    s6: fr ? 'On en parle ?' : 'Shall we talk?',
    open: fr ? 'Ouvrir' : 'Open',
  };
  const nums = [
    { n: Number(users.replace(/\D/g, '')), suffix: users.replace(/[\d\s  .,]/g, ''), label: fr ? 'utilisateurs actifs sur The Landlord' : 'active users on The Landlord' },
    { n: D.projects.length, suffix: '', label: fr ? 'projets livrés' : 'projects shipped' },
    { n: new Set(D.projects.flatMap((p) => p.tech)).size, suffix: '', label: fr ? 'technologies utilisées' : 'technologies used' },
  ];
  const tips = [
    { icon: 'projects', title: S.myProjects, text: fr ? `Les ${D.projects.length} projets, rangés en ${D.shelves.length} rayons` : `All ${D.projects.length} projects, on ${D.shelves.length} shelves`, open: 'folder:projects' },
    { icon: ED.messenger.icon, title: msg, text: fb ? (fr ? 'Sa page : écrivez-lui' : 'His page: message him') : (fr ? 'Écrivez-lui, envoyez un Wizz' : 'Message him, send a nudge'), open: 'msn' },
    media,
    { icon: 'ie', title: S.ie, text: fr ? 'Ses sites en ligne' : 'His live sites', open: 'ie' },
  ];
  const ctas = [
    { label: fr ? 'Voir le CV' : 'See the résumé', attr: 'data-open="cv"' },
    { label: fr ? `Écrire sur ${msg}` : `Message on ${msg}`, attr: 'data-open="msn"' },
    { label: 'LinkedIn', attr: `data-url="${esc(P.linkedin)}"` },
  ];

  // the pieces, the same markup in every program (each one's CSS dresses it)
  const html = {
    nums: `<div class="tr-nums">${nums.map((x) => `<p><b data-count="${x.n}" data-suffix="${esc(x.suffix)}">0</b><span>${esc(x.label)}</span></p>`).join('')}</div>`,
    cards: `<div class="tr-cards">${stars.map((p, i) => `<button type="button" class="tr-card" style="--i:${i}" data-open="project:${p.slug}"><span class="tr-cv${p.coverLogo ? ' logo' : ''}"><img src="${p.thumb}" alt="" loading="lazy"></span><img class="tr-ci" src="${p.icon}" alt=""><b>${esc(p.name)}</b><small>${esc(p.category)}${p.metric ? ` · ${esc(p.metric.value)} ${esc(p.metric.label)}` : ''}</small><span>${esc(T.open)} ›</span></button>`).join('')}</div>`,
    tips: `<ul class="tr-tips">${tips.map((x, i) => `<li style="--i:${i}"><button type="button" class="tr-tip" data-open="${esc(x.open)}">${iconImg(x.icon, 40)}<p><b>${esc(x.title)}</b>${esc(x.text)}</p><span>${esc(T.open)} ›</span></button></li>`).join('')}</ul>`,
    cta: `<div class="tr-cta">${ctas.map((c) => `<button type="button" class="xbtn" ${c.attr}>${esc(c.label)}</button>`).join('')}</div>`,
    who: `<div class="wl-who"><img src="${P.photo}" alt="" class="wl-photo"><div><p class="wl-big">${esc(P.name)}</p><p>${esc(P.role)}</p><p>${esc(P.location)} · ${esc(P.available)}</p></div></div>`,
  };
  const act = (to: string, label: string, text: string) => `<p>${esc(text)}</p><p><button type="button" class="xbtn wl-go" data-open="${to}">${esc(label)}</button></p>`;

  /** The tasks of Vista's and 7's windows and 11's cards: the portfolio first, then the doors of the system. */
  const sections: Section[] = [
    { id: 'who', icon: 'users', title: T.s2, sub: P.role, body: html.who },
    { id: 'numbers', icon: 'perf', title: T.s3, sub: `${users} ${nums[0].label}`, body: html.nums },
    { id: 'projects', icon: 'projects', title: T.s4, sub: stars.map((p) => p.name).join(', '), body: html.cards },
    { id: 'explore', icon: 'explorer', title: T.s5, sub: tips.map((x) => x.title).join(', '), body: html.tips },
    { id: 'contact', icon: 'mail', title: T.s6, sub: P.email, body: `<p class="wl-mail">${esc(P.email)}</p>${html.cta}` },
    { id: 'look', icon: 'appearance', title: tr(era({ xp: { fr: 'Personnaliser Windows', en: 'Personalize Windows' }, eleven: { fr: 'Personnaliser votre PC', en: 'Personalise your PC' } }), fr), sub: fr ? 'La couleur des fenêtres, l’arrière-plan, l’écran de veille' : 'Window colour, background, screen saver', body: act('display', T.open, fr ? `Choisissez les couleurs, l’arrière-plan et l’écran de veille de ${V.name} : ses vrais fonds d’écran, ou ceux des projets.` : `Pick ${V.name}’s colours, background and screen saver: its real wallpapers, or the projects’ ones.`) },
    { id: 'update', icon: 'update', title: 'Windows Update', sub: V.next === 'console' ? (fr ? 'La mise à jour des fonctionnalités' : 'The feature update') : (fr ? `Passer à ${nextName()}` : `Upgrade to ${nextName()}`), body: act('update', T.open, fr ? 'Windows Update emmène ce PC à l’étape suivante de l’histoire de Windows.' : 'Windows Update takes this PC to the next step of the Windows story.') },
    { id: 'doors', icon: 'switchOs', title: fr ? 'Changer de système' : 'Switch system', sub: fr ? 'La console PS5, le Mac, les autres Windows' : 'The PS5 console, the Mac, the other Windows', body: act('switchos', T.open, fr ? 'Ce PC démarre aussi sur la console PS5, sur macOS et sur les autres Windows : choisissez au redémarrage.' : 'This PC also boots the PS5 console, macOS and the other Windows: pick one at restart.') },
  ];
  return { fr, P, T, html, sections, stars };
}
const nextName = () => SYS_NAME[V.next];

/** The numbers count up when they appear. */
function count(root: HTMLElement, lang: string) {
  root.querySelectorAll<HTMLElement>('[data-count]').forEach((b) => {
    const target = Number(b.dataset.count);
    const t0 = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / 1400);
      b.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))).toLocaleString(lang) + (b.dataset.suffix ?? '');
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

/** Links inside any welcome program: programs, projects, the web. */
function follow(ctx: Ctx, t: HTMLElement) {
  const op = t.closest<HTMLElement>('[data-open]')?.dataset.open;
  if (op) { ctx.open(op); return true; }
  const url = t.closest<HTMLElement>('[data-url]')?.dataset.url;
  if (url) { window.open(url, '_blank', 'noopener'); return true; }
  return false;
}

const SKINS: Record<Edition['welcome']['kind'], (wm: WM, ctx: Ctx, C: Content) => Win> = { tour, center, started: center, tips };

export function openTour(wm: WM, ctx: Ctx) {
  return SKINS[ED.welcome.kind](wm, ctx, content(ctx));
}

// ------------------------------------------------------------------ XP: the tour
function tour(wm: WM, ctx: Ctx, C: Content) {
  const { fr, P, T, html } = C;
  const title = tr(ED.welcome.name, fr);
  const U = fr
    ? { prev: 'Précédent', next: 'Suivant', exit: 'Quitter la visite', music: 'Musique', end: 'Terminer', steps: ['Bienvenue', 'Qui est Mohamed ?', 'En chiffres', 'Trois projets', 'Explorer', 'Le contacter'] }
    : { prev: 'Back', next: 'Next', exit: 'Exit Tour', music: 'Music', end: 'Finish', steps: ['Welcome', 'Who is Mohamed?', 'By the numbers', 'Three projects', 'Explore', 'Get in touch'] };
  const scenes = [
    `<div class="tr-s tr-1"><div class="tr-hero"><img src="${P.photo}" alt="" class="tr-me">${flagSvg('tour1', 'tr-flag')}</div><h1>${esc(T.s1)}</h1><p>${esc(T.s1b)}</p><p class="tr-who">${esc(P.name)} · ${esc(P.role)}</p></div>`,
    `<div class="tr-s tr-2"><img src="${P.photo}" alt="" class="tr-photo"><div><h1>${esc(T.s2)}</h1><p class="tr-big">${esc(P.name)}</p><p>${esc(P.role)}</p><p>${esc(P.location)} · ${esc(P.available)}</p></div></div>`,
    `<div class="tr-s tr-3"><h1>${esc(T.s3)}</h1>${html.nums}</div>`,
    `<div class="tr-s tr-4"><h1>${esc(T.s4)}</h1>${html.cards}</div>`,
    `<div class="tr-s tr-5"><h1>${esc(T.s5)}</h1>${html.tips}</div>`,
    `<div class="tr-s tr-6"><h1>${esc(T.s6)}</h1><p>${esc(P.email)}</p>${html.cta}</div>`,
  ];

  let i = 0;
  let auto = 0;
  let music = 0;
  let musicOn = getSet().sounds !== 'none';
  // a gentle four-chord loop
  const loop = () => {
    const chords = [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]];
    let k = 0;
    const play = () => {
      if (!musicOn) return;
      const c = chords[k++ % chords.length];
      c.forEach((f, j) => tone(f, 2.2, { vol: 0.03, attack: 0.3, delay: j * 0.02, type: 'triangle' }));
      [c[0] * 2, c[1] * 2, c[2] * 2, c[1] * 2].forEach((f, j) => tone(f, 0.4, { vol: 0.02, delay: 0.2 + j * 0.45 }));
    };
    play();
    music = window.setInterval(play, 2000);
  };

  return wm.open({
    id: 'tour',
    title,
    icon: ED.welcome.icon,
    width: 880,
    height: 540,
    resizable: false,
    cls: 'xw-tour',
    onClose: () => { clearInterval(music); clearTimeout(auto); },
    build: (body, win) => {
      body.innerHTML = `<div class="tr"><div class="tr-main"><nav class="tr-steps" aria-label="${esc(title)}">${U.steps.map((l, k) => `<button type="button" data-d="${k}"><i>${k + 1}</i>${esc(l)}</button>`).join('')}</nav><div class="tr-stage"></div></div>
        <footer class="tr-f"><button type="button" class="tr-b" data-x="music" aria-pressed="${musicOn}">♫ ${esc(U.music)}</button><span class="tr-sp"></span><button type="button" class="tr-b" data-x="prev">‹ ${esc(U.prev)}</button><button type="button" class="tr-b tr-next" data-x="next">${esc(U.next)} ›</button><button type="button" class="tr-b" data-x="exit">${esc(U.exit)}</button></footer></div>`;
      const stage = body.querySelector('.tr-stage') as HTMLElement;
      const show = (k: number) => {
        i = Math.max(0, Math.min(scenes.length - 1, k));
        stage.innerHTML = scenes[i];
        body.querySelectorAll('[data-d]').forEach((d, j) => { d.classList.toggle('on', j === i); if (j === i) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); });
        body.querySelector('.tr-steps .on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        (body.querySelector('[data-x="next"]') as HTMLElement).textContent = i === scenes.length - 1 ? U.end : `${U.next} ›`;
        count(stage, ctx.D.lang);
        clearTimeout(auto);
        if (i < scenes.length - 1) auto = window.setTimeout(() => show(i + 1), 9000);
      };
      body.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        const x = t.closest<HTMLElement>('[data-x]')?.dataset.x;
        if (x === 'next') { if (i === scenes.length - 1) win.close(); else show(i + 1); return; }
        if (x === 'prev') { show(i - 1); return; }
        if (x === 'exit') { win.close(); return; }
        if (x === 'music') { musicOn = !musicOn; t.closest('[data-x]')!.setAttribute('aria-pressed', String(musicOn)); return; }
        const d = t.closest<HTMLElement>('[data-d]')?.dataset.d;
        if (d) { show(Number(d)); return; }
        follow(ctx, t);
      });
      win.el.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') show(i + 1); else if (e.key === 'ArrowLeft') show(i - 1); });
      show(0);
      loop();
    },
  });
}

// ------------------------------------------------------------------ Vista's Welcome Center, 7's Getting Started
function center(wm: WM, ctx: Ctx, C: Content) {
  const { fr, P, sections, stars } = C;
  const vista = ED.welcome.kind === 'center';
  // Vista opens on the computer's details (here: Mohamed's); 7 on its first task
  const intro = `<div class="wc-d wc-me"><img src="${P.photo}" alt="" class="wc-photo"><div><h1>${esc(P.name)}</h1><p class="wc-role">${esc(P.role)}</p><dl class="wc-dl"><dt>${fr ? 'Lieu' : 'Location'}</dt><dd>${esc(P.location)}</dd><dt>${fr ? 'Disponibilité' : 'Availability'}</dt><dd>${esc(P.available)}</dd><dt>${fr ? 'Projets' : 'Projects'}</dt><dd>${ctx.D.projects.length}</dd><dt>${fr ? 'Système' : 'System'}</dt><dd>${esc(V.name)} ${esc(ED.servicePack)}</dd></dl><button type="button" class="wc-more" data-s="who">${fr ? 'Afficher plus de détails' : 'Show more details'}</button></div></div>`;
  const detail = (s: Section) => `<div class="wc-d"><span class="wc-d-i">${iconImg(s.icon, 48)}</span><div class="wc-d-b"><h1>${esc(s.title)}</h1>${s.body}</div></div>`;
  const H = vista
    ? { tasks: fr ? 'Prise en main de Windows' : 'Get started with Windows', more: fr ? 'Les projets de Mohamed' : 'Mohamed’s projects' }
    : { tasks: '', more: '' };
  return wm.open({
    id: 'tour',
    title: tr(ED.welcome.name, fr),
    icon: ED.welcome.icon,
    width: 780,
    height: 580,
    minWidth: 360,
    cls: `xw-app xw-wc wc-${ED.welcome.kind}`,
    build: (body) => {
      body.innerHTML = `<div class="wc"><div class="wc-top" aria-live="polite"></div><div class="wc-body">
        ${H.tasks ? `<h2>${esc(H.tasks)} (${sections.length})</h2>` : ''}
        <div class="wc-grid" role="listbox" aria-label="${esc(tr(ED.welcome.name, fr))}">${sections.map((s) => `<button type="button" class="wc-i" role="option" aria-selected="false" data-s="${s.id}">${iconImg(s.icon, 32)}<span><b>${esc(s.title)}</b>${vista ? '' : `<small>${esc(s.sub)}</small>`}</span></button>`).join('')}</div>
        ${H.more ? `<h2>${esc(H.more)} (${stars.length})</h2><div class="wc-grid">${stars.map((p) => `<button type="button" class="wc-i" data-open="project:${p.slug}"><img class="xi" src="${p.icon}" alt="" width="32" height="32"><span><b>${esc(p.name)}</b></span></button>`).join('')}</div>` : ''}
      </div></div>`;
      const top = body.querySelector('.wc-top') as HTMLElement;
      const pick = (id: string) => {
        const s = sections.find((x) => x.id === id);
        top.innerHTML = s ? detail(s) : intro;
        body.querySelectorAll<HTMLElement>('.wc-i[data-s]').forEach((b) => { b.classList.toggle('on', b.dataset.s === id); b.setAttribute('aria-selected', String(b.dataset.s === id)); });
        count(top, ctx.D.lang);
      };
      body.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        const s = t.closest<HTMLElement>('[data-s]')?.dataset.s;
        if (s) { pick(s); return; }
        follow(ctx, t);
      });
      // a double-click on a task opens it, as on the real ones
      body.addEventListener('dblclick', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('.wc-i[data-s]'); const go = b && top.querySelector<HTMLElement>('.wl-go'); if (go) go.click(); });
      pick(vista ? '' : sections[0].id);
    },
  });
}

// ------------------------------------------------------------------ 11's Tips
function tips(wm: WM, ctx: Ctx, C: Content) {
  const { fr, P, T, sections } = C;
  const U = fr ? { start: 'Commencer', prev: 'Précédent', next: 'Suivant', back: 'Retour', all: 'Toutes les astuces', of: (a: number, b: number) => `${a} sur ${b}` } : { start: 'Get started', prev: 'Previous', next: 'Next', back: 'Back', all: 'All tips', of: (a: number, b: number) => `${a} of ${b}` };
  return wm.open({
    id: 'tour',
    title: tr(ED.welcome.name, fr),
    icon: ED.welcome.icon,
    width: 860,
    height: 600,
    minWidth: 360,
    cls: 'xw-app xw-tp',
    build: (body) => {
      body.innerHTML = `<div class="tp"><header class="tp-h"><button type="button" class="tp-back" data-x="home" aria-label="${esc(U.back)}" hidden>←</button><b>${esc(tr(ED.welcome.name, fr))}</b></header><div class="tp-v"></div></div>`;
      const view = body.querySelector('.tp-v') as HTMLElement;
      const back = body.querySelector('.tp-back') as HTMLElement;
      let cur = -1;
      const home = () => {
        cur = -1;
        back.hidden = true;
        view.innerHTML = `<section class="tp-hero"><img src="${P.photo}" alt=""><div><h1>${esc(T.s1)}</h1><p>${esc(T.s1b)}</p><button type="button" class="tp-btn" data-i="0">${esc(U.start)}</button></div></section>
          <h2>${esc(U.all)}</h2><div class="tp-cards">${sections.map((s, i) => `<button type="button" class="tp-c" style="--i:${i}" data-i="${i}"><span class="tp-c-p">${iconImg(s.icon, 48)}</span><b>${esc(s.title)}</b><small>${esc(s.sub)}</small></button>`).join('')}</div>`;
        view.scrollTop = 0;
      };
      const page = (i: number) => {
        cur = Math.max(0, Math.min(sections.length - 1, i));
        const s = sections[cur];
        back.hidden = false;
        view.innerHTML = `<article class="tp-p"><span class="tp-p-i">${iconImg(s.icon, 48)}</span><h1>${esc(s.title)}</h1><div class="tp-p-b">${s.body}</div></article>
          <footer class="tp-f"><span>${esc(U.of(cur + 1, sections.length))}</span><span class="tp-dots">${sections.map((_, k) => `<i${k === cur ? ' class="on"' : ''}></i>`).join('')}</span><button type="button" class="tp-btn tp-ghost" data-x="prev"${cur === 0 ? ' disabled' : ''}>${esc(U.prev)}</button><button type="button" class="tp-btn" data-x="next">${esc(cur === sections.length - 1 ? U.back : U.next)}</button></footer>`;
        view.scrollTop = 0;
        count(view, ctx.D.lang);
      };
      body.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        const x = t.closest<HTMLElement>('[data-x]')?.dataset.x;
        if (x === 'home') { home(); return; }
        if (x === 'prev') { page(cur - 1); return; }
        if (x === 'next') { if (cur === sections.length - 1) home(); else page(cur + 1); return; }
        const i = t.closest<HTMLElement>('[data-i]')?.dataset.i;
        if (i) { page(Number(i)); return; }
        follow(ctx, t);
      });
      home();
    },
  });
}
