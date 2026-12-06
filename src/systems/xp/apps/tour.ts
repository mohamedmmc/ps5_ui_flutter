// « Visite guidée de MMC XP », in the manner of XP's own tour: animated screens, a little music loop, Previous /
// Next / Exit. It presents the portfolio in about a minute: who, the numbers, three projects, how to explore, contact.
import { tone } from '../../../scripts/sound';
import { flagSvg, iconImg } from '../icons';
import { getSet } from '../settings';
import type { Ctx } from '../types';
import { esc } from '../util';
import type { WM } from '../wm';

export function openTour(wm: WM, ctx: Ctx) {
  const { D } = ctx;
  const fr = D.lang === 'fr';
  const P = D.person;
  const users = ctx.bySlug('the-landlord')?.metric?.value ?? '146 000+';
  const stars = ['the-landlord', 'nightfarer-ledger', 'oiia-swing'].map((s) => ctx.bySlug(s)).filter(Boolean) as NonNullable<ReturnType<typeof ctx.bySlug>>[];
  const T = fr
    ? { title: 'Visite guidée de MMC XP', prev: 'Précédent', next: 'Suivant', exit: 'Quitter la visite', music: 'Musique', s1: 'Bienvenue dans MMC XP', s1b: 'Découvrez le portfolio de Mohamed en une minute.', s2: 'Qui est Mohamed ?', s3: 'En chiffres', users: 'utilisateurs actifs sur The Landlord', projects: 'projets livrés', tech: 'technologies utilisées', s4: 'Trois projets à voir', open: 'Ouvrir', s5: 'Explorez à votre façon', tips: [['Mes projets', `Les ${D.projects.length} projets, rangés en ${D.shelves.length} rayons`], ['MSN Messenger', 'Écrivez-lui, envoyez un Wizz'], ['Winamp', 'Les musiques de ses trailers'], ['Internet Explorer', 'Ses sites en ligne']], s6: 'On en parle ?', cv: 'Voir le CV', msn: 'Écrire sur MSN', end: 'Terminer', steps: ['Bienvenue', 'Qui est Mohamed ?', 'En chiffres', 'Trois projets', 'Explorer', 'Le contacter'], go: 'Ouvrir' }
    : { title: 'MMC XP Tour', prev: 'Back', next: 'Next', exit: 'Exit Tour', music: 'Music', s1: 'Welcome to MMC XP', s1b: 'Discover Mohamed’s portfolio in one minute.', s2: 'Who is Mohamed?', s3: 'By the numbers', users: 'active users on The Landlord', projects: 'projects shipped', tech: 'technologies used', s4: 'Three projects to see', open: 'Open', s5: 'Explore your way', tips: [['My Projects', `All ${D.projects.length} projects, on ${D.shelves.length} shelves`], ['MSN Messenger', 'Message him, send a nudge'], ['Winamp', 'The music of his trailers'], ['Internet Explorer', 'His live sites']], s6: 'Shall we talk?', cv: 'See the résumé', msn: 'Message on MSN', end: 'Finish', steps: ['Welcome', 'Who is Mohamed?', 'By the numbers', 'Three projects', 'Explore', 'Get in touch'], go: 'Open' };
  const tipIcons = ['projects', 'msn', 'winamp', 'ie'];
  const tipTargets = ['folder:projects', 'msn', 'winamp', 'ie'];
  const scenes = [
    `<div class="tr-s tr-1"><div class="tr-hero"><img src="${P.photo}" alt="" class="tr-me">${flagSvg('tour1', 'tr-flag')}</div><h1>${esc(T.s1)}</h1><p>${esc(T.s1b)}</p><p class="tr-who">${esc(P.name)} · ${esc(P.role)}</p></div>`,
    `<div class="tr-s tr-2"><img src="${P.photo}" alt="" class="tr-photo"><div><h1>${esc(T.s2)}</h1><p class="tr-big">${esc(P.name)}</p><p>${esc(P.role)}</p><p>${esc(P.location)} · ${esc(P.available)}</p></div></div>`,
    `<div class="tr-s tr-3"><h1>${esc(T.s3)}</h1><div class="tr-nums"><p><b data-count="${users.replace(/\D/g, '')}" data-suffix="${esc(users.replace(/[\d\s\u202f\u00a0.,]/g, ''))}">0</b><span>${esc(T.users)}</span></p><p><b data-count="${D.projects.length}">0</b><span>${esc(T.projects)}</span></p><p><b data-count="${new Set(D.projects.flatMap((p) => p.tech)).size}">0</b><span>${esc(T.tech)}</span></p></div></div>`,
    `<div class="tr-s tr-4"><h1>${esc(T.s4)}</h1><div class="tr-cards">${stars.map((p, i) => `<button type="button" class="tr-card" style="--i:${i}" data-open="project:${p.slug}"><span class="tr-cv${p.coverLogo ? ' logo' : ''}"><img src="${p.thumb}" alt="" loading="lazy"></span><img class="tr-ci" src="${p.icon}" alt=""><b>${esc(p.name)}</b><small>${esc(p.category)}${p.metric ? ` · ${esc(p.metric.value)} ${esc(p.metric.label)}` : ''}</small><span>${esc(T.open)} ›</span></button>`).join('')}</div></div>`,
    `<div class="tr-s tr-5"><h1>${esc(T.s5)}</h1><ul>${T.tips.map(([a, b], i) => `<li style="--i:${i}"><button type="button" class="tr-tip" data-open="${tipTargets[i]}">${iconImg(tipIcons[i], 40)}<p><b>${esc(a)}</b>${esc(b)}</p><span>${esc(T.go)} ›</span></button></li>`).join('')}</ul></div>`,
    `<div class="tr-s tr-6"><h1>${esc(T.s6)}</h1><p>${esc(P.email)}</p><div class="tr-cta"><button type="button" class="xbtn" data-open="cv">${esc(T.cv)}</button><button type="button" class="xbtn" data-open="msn">${esc(T.msn)}</button><button type="button" class="xbtn" data-url="${esc(P.linkedin)}">LinkedIn</button></div></div>`,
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
    title: T.title,
    icon: 'tour',
    width: 880,
    height: 540,
    resizable: false,
    cls: 'xw-tour',
    onClose: () => { clearInterval(music); clearTimeout(auto); },
    build: (body, win) => {
      body.innerHTML = `<div class="tr"><div class="tr-main"><nav class="tr-steps" aria-label="${esc(T.title)}">${T.steps.map((l, k) => `<button type="button" data-d="${k}"><i>${k + 1}</i>${esc(l)}</button>`).join('')}</nav><div class="tr-stage"></div></div>
        <footer class="tr-f"><button type="button" class="tr-b" data-x="music" aria-pressed="${musicOn}">♫ ${esc(T.music)}</button><span class="tr-sp"></span><button type="button" class="tr-b" data-x="prev">‹ ${esc(T.prev)}</button><button type="button" class="tr-b tr-next" data-x="next">${esc(T.next)} ›</button><button type="button" class="tr-b" data-x="exit">${esc(T.exit)}</button></footer></div>`;
      const stage = body.querySelector('.tr-stage') as HTMLElement;
      const show = (k: number) => {
        i = Math.max(0, Math.min(scenes.length - 1, k));
        stage.innerHTML = scenes[i];
        body.querySelectorAll('[data-d]').forEach((d, j) => { d.classList.toggle('on', j === i); if (j === i) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); });
        body.querySelector('.tr-steps .on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        (body.querySelector('[data-x="next"]') as HTMLElement).textContent = i === scenes.length - 1 ? T.end : `${T.next} ›`;
        stage.querySelectorAll<HTMLElement>('[data-count]').forEach((b) => {
          const target = Number(b.dataset.count);
          const t0 = performance.now();
          const step = (now: number) => {
            const p = Math.min(1, (now - t0) / 1400);
            b.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))).toLocaleString(D.lang) + (b.dataset.suffix ?? '');
            if (p < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        });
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
        const op = t.closest<HTMLElement>('[data-open]')?.dataset.open;
        if (op) { ctx.open(op); return; }
        const url = t.closest<HTMLElement>('[data-url]')?.dataset.url;
        if (url) window.open(url, '_blank', 'noopener');
      });
      win.el.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') show(i + 1); else if (e.key === 'ArrowLeft') show(i - 1); });
      show(0);
      loop();
    },
  });
}
