// The upgrade door, towards the next Windows: Windows Update on XP (it offers Vista), Windows Anytime Upgrade on Vista
// (to 7) and on 7 (to 11), Windows Update in 11's Settings (its feature update leads to the console's year, 2026).
// Then the screen of the next system's installation (Vista's and 7's « Installation de Windows », 11's « Mise à jour
// en cours »), the restart, and the next version boots: its boot screen, its welcome screen, its desktop.
import { iconImg } from '../icons';
import { getSet } from '../settings';
import { xsnd } from '../sounds';
import type { Ctx } from '../types';
import { esc } from '../util';
import { ED, SYS_NAME, V } from '../win';
import type { WM } from '../wm';
import { yearOf, type SystemId } from '../../registry';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const NEXT = V.next;
const nextName = (fr: boolean) => (NEXT === 'console' ? (fr ? 'MMC Console' : 'MMC Console') : SYS_NAME[NEXT]);

/** What the next version brings (the Anytime Upgrade page, the Windows Update offer). */
function news(fr: boolean): string[] {
  if (NEXT === 'vista') return fr
    ? ['Aero : des fenêtres en verre, le bouton Démarrer rond', 'Le Volet Windows et ses gadgets (horloge, diaporama des projets)', 'Flip 3D (Windows+Tab) : les fenêtres en cascade, en trois dimensions', 'La recherche dans le menu Démarrer']
    : ['Aero: glass windows, the round Start button', 'Windows Sidebar and its gadgets (clock, project slideshow)', 'Flip 3D (Windows+Tab): your windows stacked in three dimensions', 'Search in the Start menu'];
  if (NEXT === 'seven') return fr
    ? ['La nouvelle barre des tâches : programmes épinglés, aperçus des fenêtres', 'Aero Snap : glissez une fenêtre au bord de l’écran', 'Aero Shake : secouez une fenêtre pour réduire les autres', 'Aero Peek : un coup d’œil au bureau']
    : ['The new taskbar: pinned programs, window previews', 'Aero Snap: drag a window to the edge of the screen', 'Aero Shake: shake a window to minimise the others', 'Aero Peek: a glance at the desktop'];
  if (NEXT === 'eleven') return fr
    ? ['Le menu Démarrer au centre, les applications épinglées', 'Les dispositions d’ancrage : survolez le bouton Agrandir', 'Des coins arrondis, Mica, le nouveau Paramètres', 'L’écran de verrouillage et la vue des tâches']
    : ['Start in the centre, your pinned apps', 'Snap layouts: hover over the Maximise button', 'Rounded corners, Mica, the new Settings', 'The lock screen and Task View'];
  return fr
    ? ['Mise à jour des fonctionnalités : le portfolio en 2026', 'La console MMC, ses tuiles et ses jeux', 'Retour à Windows à tout moment, par le menu de démarrage']
    : ['Feature update: the portfolio in 2026', 'The MMC Console, its tiles and its games', 'Come back to Windows any time, from the boot menu'];
}

/** Windows Update as each version had it (edition.ts › update): XP's web site, Vista's and 7's Control Panel page,
 *  11's Settings page. Windows Anytime Upgrade (Vista, 7) is the other way to the next version. */
export function openUpgrade(wm: WM, ctx: Ctx, kind: 'update' | 'anytime') {
  if (kind === 'anytime' && ED.update === 'panel') return anytime(wm, ctx);
  if (ED.update === 'settings') { ctx.open('settings:update'); return; }
  if (ED.update === 'panel') return panelUpdate(wm, ctx);
  return xpUpdate(wm, ctx);
}

// ------------------------------------------------------------------ Vista, 7: Control Panel › Windows Update
function panelUpdate(wm: WM, ctx: Ctx) {
  const fr = ctx.D.lang === 'fr';
  const T = fr
    ? { title: 'Windows Update', h: 'Windows Update', banner: 'Télécharger et installer les mises à jour pour votre ordinateur', one: '1 mise à jour importante est disponible', sel: `${SYS_NAME[NEXT]} Édition MMC (${yearOf(NEXT)}), sélectionnée`, go: 'Installer les mises à jour', last: 'Dernière recherche de mises à jour :', today: 'Aujourd’hui', inst: 'Les mises à jour ont été installées :', never: 'Jamais', recv: 'Vous recevez les mises à jour :', recvV: 'Pour Windows uniquement.', tasks: ['Rechercher des mises à jour', 'Modifier les paramètres', 'Afficher l’historique des mises à jour', 'Restaurer les mises à jour masquées', 'Mises à jour : questions fréquentes'], see: 'Voir aussi', anytime: 'Windows Anytime Upgrade', dl: 'Téléchargement des mises à jour…', of: 'sur', checking: 'Recherche des mises à jour…', what: 'Ce que vous obtenez :' }
    : { title: 'Windows Update', h: 'Windows Update', banner: 'Download and install updates for your computer', one: '1 important update is available', sel: `${SYS_NAME[NEXT]} MMC Edition (${yearOf(NEXT)}), selected`, go: 'Install updates', last: 'Most recent check for updates:', today: 'Today', inst: 'Updates were installed:', never: 'Never', recv: 'You receive updates:', recvV: 'For Windows only.', tasks: ['Check for updates', 'Change settings', 'View update history', 'Restore hidden updates', 'Updates: frequently asked questions'], see: 'See also', anytime: 'Windows Anytime Upgrade', dl: 'Downloading updates…', of: 'of', checking: 'Checking for updates…', what: 'What you get:' };
  return wm.open({
    id: 'update',
    title: T.title,
    icon: 'update',
    width: 760,
    height: 520,
    minWidth: 360,
    cls: 'xw-app xw-wu7',
    build: (body) => {
      body.innerHTML = `<div class="xw-split"><aside class="xtp"><details class="xtp-s" open><summary>${esc(T.h)}</summary><div class="xtp-b">${T.tasks.map((t, i) => `<button type="button" class="xtp-l" data-x="${i === 0 ? 'check' : 'none'}"><span>${esc(t)}</span></button>`).join('')}</div></details><details class="xtp-s" open><summary>${esc(T.see)}</summary><div class="xtp-b"><button type="button" class="xtp-l" data-x="anytime">${iconImg('anytime', 16)}<span>${esc(T.anytime)}</span></button></div></details></aside>
        <div class="xw-doc wu7"><h1>${esc(T.h)}</h1><div class="wu7-ban"><span class="wu7-shield">${iconImg('update', 48)}</span><div class="wu7-txt"><b>${esc(T.banner)}</b><p>${esc(T.one)}</p><p class="wu7-sel">${esc(T.sel)}</p></div><button type="button" class="xbtn wu7-go" data-x="go">${esc(T.go)}</button></div>
        <div class="wu7-news"><div class="wup-art wup-art-${NEXT}" aria-hidden="true"></div><div><p><b>${esc(T.what)}</b></p><ul>${news(fr).map((n) => `<li>${esc(n)}</li>`).join('')}</ul></div></div>
        <dl class="wu7-dl"><dt>${esc(T.last)}</dt><dd data-last>${esc(T.today)}</dd><dt>${esc(T.inst)}</dt><dd>${esc(T.never)}</dd><dt>${esc(T.recv)}</dt><dd>${esc(T.recvV)}</dd></dl></div></div>`;
      const ban = body.querySelector('.wu7-ban') as HTMLElement;
      body.addEventListener('click', async (e) => {
        const x = (e.target as HTMLElement).closest<HTMLElement>('[data-x]')?.dataset.x;
        if (x === 'anytime') { ctx.open('anytime'); return; }
        if (x === 'check') {
          const last = body.querySelector('[data-last]') as HTMLElement;
          last.textContent = T.checking;
          await wait(calm() ? 100 : 1200);
          last.textContent = `${T.today}, ${new Intl.DateTimeFormat(ctx.D.lang, { hour: '2-digit', minute: '2-digit' }).format(new Date())}`;
          return;
        }
        if (x !== 'go') return;
        ban.innerHTML = `<span class="wu7-shield">${iconImg('update', 48)}</span><div class="wu7-txt"><b>${esc(T.dl)}</b><p data-what></p><div class="xprog"><i data-p></i></div></div>`;
        const what = ban.querySelector('[data-what]') as HTMLElement, bar = ban.querySelector('[data-p]') as HTMLElement;
        for (let i = 1; i <= 5; i++) {
          what.textContent = `${i * 401} ${T.of} 2 007 ${fr ? 'Mo' : 'MB'}`;
          bar.style.width = `${(i / 5) * 100}%`;
          xsnd.disk(3);
          await wait(calm() ? 80 : 520);
        }
        install(ctx);
      });
    },
  });
}

// ------------------------------------------------------------------ XP: Windows Update offers Windows Vista
function xpUpdate(wm: WM, ctx: Ctx) {
  const fr = ctx.D.lang === 'fr';
  const T = fr
    ? { title: 'Windows Update - Microsoft Internet Explorer', head: 'Windows Update', side: 'Mise à niveau', sideSub: 'Une nouvelle version de Windows est disponible pour cet ordinateur.', others: 'Autres mises à jour (rapide)…', h1: `Mise à niveau prioritaire : ${SYS_NAME[NEXT]} Édition MMC`, p1: `Sortie en ${yearOf(NEXT)}. Vos projets, vos paramètres et vos programmes sont conservés.`, size: 'Taille du téléchargement : 2 007 Mo · Temps estimé : quelques secondes (connexion haut débit)', go: `Installer ${SYS_NAME[NEXT]}`, dl: 'Téléchargement de la mise à niveau…', of: 'sur', fan: 'Hommage fan-made : rien n’est téléchargé ni installé.' }
    : { title: 'Windows Update - Microsoft Internet Explorer', head: 'Windows Update', side: 'Upgrade', sideSub: 'A new version of Windows is available for this computer.', others: 'Other updates (express)…', h1: `High-priority upgrade: ${SYS_NAME[NEXT]} MMC Edition`, p1: `Released in ${yearOf(NEXT)}. Your projects, settings and programs are kept.`, size: 'Download size: 2,007 MB · Estimated time: a few seconds (broadband connection)', go: `Install ${SYS_NAME[NEXT]}`, dl: 'Downloading the upgrade…', of: 'of', fan: 'Fan-made tribute: nothing is downloaded or installed.' };
  return wm.open({
    id: 'update',
    title: T.title,
    icon: 'update',
    width: 760,
    height: 520,
    cls: 'xw-app xw-update',
    build: (body) => {
      body.innerHTML = `<div class="xwu"><header class="xwu-h">${iconImg('update', 40)}<b>${esc(T.head)}</b></header><div class="xwu-cols"><nav class="xwu-nav"><p>${esc(T.side)}</p><small>${esc(T.sideSub)}</small><p class="xwu-other"><a href="#" data-x="others">${esc(T.others)}</a></p></nav><main class="xwu-main">
        <div class="wup-offer"><div class="wup-art wup-art-${NEXT}" aria-hidden="true"></div><div><h1>${esc(T.h1)}</h1><p>${esc(T.p1)}</p><ul>${news(fr).map((n) => `<li>${esc(n)}</li>`).join('')}</ul><p class="wup-size">${esc(T.size)}</p><button type="button" class="xbtn xwu-go" data-x="go">${esc(T.go)}</button><p class="wup-fan">${esc(T.fan)}</p></div></div>
      </main></div></div>`;
      const main = body.querySelector('.xwu-main') as HTMLElement;
      body.addEventListener('click', async (e) => {
        const x = (e.target as HTMLElement).closest<HTMLElement>('[data-x]');
        if (!x) return;
        e.preventDefault();
        if (x.dataset.x === 'others') { (await import('./tools')).openUpdate(wm, ctx); return; }
        if (x.dataset.x !== 'go') return;
        main.innerHTML = `<h1>${esc(T.dl)}</h1><p data-what></p><div class="xprog"><i data-p></i></div>`;
        const what = main.querySelector('[data-what]') as HTMLElement, bar = main.querySelector('[data-p]') as HTMLElement;
        const steps = 5;
        for (let i = 1; i <= steps; i++) {
          what.textContent = `${i * 401} ${T.of} 2 007 Mo`;
          bar.style.width = `${(i / steps) * 100}%`;
          xsnd.disk(3);
          await wait(calm() ? 80 : 520);
        }
        install(ctx);
      });
    },
  });
}

// ------------------------------------------------------------------ Vista, 7: Windows Anytime Upgrade
function anytime(wm: WM, ctx: Ctx) {
  const fr = ctx.D.lang === 'fr';
  const T = fr
    ? { title: 'Windows Anytime Upgrade', h: `Passez à ${nextName(true)}`, sub: `Édition MMC · ${yearOf(NEXT)}`, what: 'Ce que vous obtenez :', go: 'Mettre à niveau maintenant', key: 'Entrez votre clé de produit', keyP: 'La clé de cette édition est déjà inscrite (elle figure sur l’étiquette de l’ordinateur).', lic: 'Lisez les termes du contrat de licence', licT: `${nextName(true)} Édition MMC est un hommage fan-made, redessiné pour un portfolio : aucun fichier de Microsoft, rien n’est installé. Vous pourrez revenir à ${V.name} quand vous voudrez, par le menu de démarrage.`, agree: 'J’accepte', next: 'Suivant', cancel: 'Annuler', back: 'Précédent', ready: 'Prêt pour la mise à niveau', readyP: 'Enregistrez votre travail et fermez vos programmes : l’ordinateur va redémarrer plusieurs fois.', up: 'Mettre à niveau' }
    : { title: 'Windows Anytime Upgrade', h: `Upgrade to ${nextName(false)}`, sub: `MMC Edition · ${yearOf(NEXT)}`, what: 'What you get:', go: 'Upgrade now', key: 'Type your product key', keyP: 'This edition’s key is already filled in (it is on the computer’s label).', lic: 'Read the license terms', licT: `${nextName(false)} MMC Edition is a fan-made tribute, redrawn for a portfolio: no Microsoft file, nothing is installed. You can come back to ${V.name} whenever you like, from the boot menu.`, agree: 'I accept', next: 'Next', cancel: 'Cancel', back: 'Back', ready: 'Ready to upgrade', readyP: 'Save your work and close your programs: the computer will restart several times.', up: 'Upgrade' };
  const KEY = `MMC${yearOf(NEXT) % 100}-2026M-${V.short.padStart(2, '0')}XP0-PS5EE-146K0`.toUpperCase();
  let step = 0;
  return wm.open({
    id: 'anytime',
    title: T.title,
    icon: 'anytime',
    width: 640,
    height: 470,
    resizable: false,
    cls: 'xw-app xw-anytime',
    build: (body, win) => {
      body.innerHTML = `<div class="wau"><div class="wau-page"></div><div class="wau-foot"><button type="button" class="xbtn" data-x="back"></button><button type="button" class="xbtn" data-x="next"></button><button type="button" class="xbtn" data-x="cancel">${esc(T.cancel)}</button></div></div>`;
      const page = body.querySelector('.wau-page') as HTMLElement;
      const bBack = body.querySelector('[data-x="back"]') as HTMLButtonElement, bNext = body.querySelector('[data-x="next"]') as HTMLButtonElement;
      const render = () => {
        bBack.textContent = T.back;
        bBack.hidden = step === 0;
        bNext.textContent = step === 0 ? T.go : step === 2 ? T.agree : step === 3 ? T.up : T.next;
        if (step === 0) page.innerHTML = `<div class="wau-hero"><div class="wup-art wup-art-${NEXT}" aria-hidden="true"></div><div><h2>${esc(T.h)}</h2><p class="wau-sub">${esc(T.sub)}</p><p><b>${esc(T.what)}</b></p><ul>${news(fr).map((n) => `<li>${esc(n)}</li>`).join('')}</ul></div></div>`;
        else if (step === 1) page.innerHTML = `<h2>${esc(T.key)}</h2><p>${esc(T.keyP)}</p><input class="xinput wau-key" value="${KEY}" readonly aria-label="${esc(T.key)}">`;
        else if (step === 2) page.innerHTML = `<h2>${esc(T.lic)}</h2><div class="wau-lic">${esc(T.licT)}</div>`;
        else page.innerHTML = `<h2>${esc(T.ready)}</h2><div class="wau-ready">${iconImg('anytime', 48)}<p>${esc(T.readyP)}</p></div>`;
        bNext.focus({ preventScroll: true });
      };
      body.querySelector('.wau-foot')!.addEventListener('click', (e) => {
        const x = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-x]');
        if (!x) return;
        if (x.dataset.x === 'cancel') { win.close(); return; }
        if (x.dataset.x === 'back') { step = Math.max(0, step - 1); render(); return; }
        if (step < 3) { step++; render(); return; }
        win.close();
        install(ctx);
      });
      render();
    },
  });
}

// ------------------------------------------------------------------ 11: Settings › Windows Update
/** The Windows Update page of 11's Settings: « Vous êtes à jour », then the feature update to the next system. */
export function update11(el: HTMLElement, ctx: Ctx) {
  const fr = ctx.D.lang === 'fr';
  const T = fr
    ? { h: 'Windows Update', ok: 'Vous êtes à jour', last: `Dernière vérification : aujourd’hui, ${new Intl.DateTimeFormat('fr', { hour: '2-digit', minute: '2-digit' }).format(new Date())}`, check: 'Rechercher des mises à jour', feat: `Mise à jour des fonctionnalités : ${nextName(true)} (${yearOf(NEXT)})`, featP: 'La prochaine version est prête. Vos projets et vos paramètres sont conservés ; vous pourrez revenir à Windows 11 par le menu de démarrage.', dl: 'Télécharger et installer', getting: 'Téléchargement', installing: 'Installation', restart: 'Redémarrer maintenant', pending: 'Redémarrage requis', more: 'Plus d’options', hist: 'Historique des mises à jour', adv: 'Options avancées' }
    : { h: 'Windows Update', ok: 'You’re up to date', last: `Last checked: today, ${new Intl.DateTimeFormat('en', { hour: '2-digit', minute: '2-digit' }).format(new Date())}`, check: 'Check for updates', feat: `Feature update: ${nextName(false)} (${yearOf(NEXT)})`, featP: 'The next version is ready. Your projects and settings are kept; you can come back to Windows 11 from the boot menu.', dl: 'Download & install', getting: 'Downloading', installing: 'Installing', restart: 'Restart now', pending: 'Restart required', more: 'More options', hist: 'Update history', adv: 'Advanced options' };
  el.innerHTML = `<div class="s11-wu">${iconImg('update', 48)}<div><b>${esc(T.ok)}</b><small>${esc(T.last)}</small></div><button type="button" class="s11-btn" data-x="check">${esc(T.check)}</button></div>
    <div class="s11-card s11-feat"><div class="wup-art wup-art-${NEXT}" aria-hidden="true"></div><div><b>${esc(T.feat)}</b><p>${esc(T.featP)}</p><ul>${news(fr).map((n) => `<li>${esc(n)}</li>`).join('')}</ul><div class="s11-row"><button type="button" class="s11-btn s11-acc" data-x="dl">${esc(T.dl)}</button><span class="s11-st" aria-live="polite"></span></div><div class="s11-bar" hidden><i></i></div></div></div>
    <h3>${esc(T.more)}</h3><div class="s11-card s11-link">${iconImg('clock', 24)}<span>${esc(T.hist)}</span></div><div class="s11-card s11-link">${iconImg('control', 24)}<span>${esc(T.adv)}</span></div>`;
  const st = el.querySelector('.s11-st') as HTMLElement, bar = el.querySelector('.s11-bar') as HTMLElement, fill = bar.querySelector('i') as HTMLElement;
  let state = 0;
  el.addEventListener('click', async (e) => {
    const x = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-x]');
    if (!x) return;
    if (x.dataset.x === 'check') { x.disabled = true; st.textContent = ''; await wait(calm() ? 100 : 900); x.disabled = false; return; }
    if (x.dataset.x !== 'dl') return;
    if (state === 2) { install(ctx); return; }
    if (state === 1) return;
    state = 1;
    x.disabled = true;
    bar.hidden = false;
    for (let i = 0; i <= 100; i += 4) {
      st.textContent = `${i < 60 ? T.getting : T.installing} – ${i} %`;
      fill.style.width = `${i}%`;
      await wait(calm() ? 8 : 70);
    }
    state = 2;
    bar.hidden = true;
    st.textContent = T.pending;
    x.disabled = false;
    x.textContent = T.restart;
    x.focus();
  });
}

// ------------------------------------------------------------------ the installation screen, then the restart
/**
 * The screen of the upgrade, drawn after the system that is coming: Vista's and 7's « Installation de Windows »
 * (the steps ticked one by one), 11's « Mise à jour en cours » (and, from 11, the same towards the console).
 * Then the next system boots, on the same page. A click or a key hurries it.
 */
export async function install(ctx: Ctx) {
  const fr = ctx.D.lang === 'fr';
  const to: SystemId = NEXT;
  xsnd.shutdown();
  ctx.root.querySelectorAll('.xm, .xs, .xsc-menu').forEach((n) => (n as HTMLElement).hidden = true);
  const el = document.createElement('div');
  const modern = to === 'eleven' || to === 'console';
  el.className = `wup wup-${modern ? 'm' : 'setup'} wup-to-${to}`;
  el.setAttribute('role', 'status');
  const steps = fr
    ? ['Copie des fichiers de Windows', 'Collecte des fichiers, paramètres et programmes', 'Décompression des fichiers de Windows', 'Installation des fonctionnalités et des mises à jour', 'Transfert des fichiers, paramètres et programmes']
    : ['Copying Windows files', 'Gathering files, settings and programs', 'Expanding Windows files', 'Installing features and updates', 'Transferring files, settings and programs'];
  if (modern) {
    el.innerHTML = `<div class="wup-m-c"><span class="w-dots" aria-hidden="true">${'<i></i>'.repeat(5)}</span><p class="wup-pc"></p><p>${fr ? 'Ne pas éteindre votre PC. Cela prendra un certain temps.' : 'Don’t turn off your PC. This will take a while.'}</p><p>${fr ? 'Votre PC va redémarrer plusieurs fois.' : 'Your PC will restart several times.'}</p></div>`;
  } else {
    el.innerHTML = `<div class="wup-win"><div class="wup-tb">${fr ? 'Mise à niveau de Windows' : 'Upgrading Windows'}</div><div class="wup-body"><h2>${fr ? 'Mise à niveau de Windows…' : 'Upgrading Windows…'}</h2><p>${fr ? `${SYS_NAME[to]} Édition MMC remplace ${V.name}. L’ordinateur va redémarrer plusieurs fois. Cela peut prendre un certain temps.` : `${SYS_NAME[to]} MMC Edition is replacing ${V.name}. Your computer will restart several times. This might take a while.`}</p><ul class="wup-steps">${steps.map((s) => `<li><span>${esc(s)}</span><em></em></li>`).join('')}</ul></div><div class="wup-foot"><span class="on">1 ${fr ? 'Collecte des informations' : 'Collecting information'}</span><span>2 ${fr ? 'Installation de Windows' : 'Installing Windows'}</span><i class="wup-bar"><b></b></i></div></div>`;
  }
  ctx.root.appendChild(el);
  requestAnimationFrame(() => el.classList.add('in'));
  let hurry = false;
  const skip = () => { hurry = true; };
  el.addEventListener('pointerdown', skip);
  addEventListener('keydown', skip);
  const total = calm() ? 1200 : 7600;
  const t0 = performance.now();
  const pc = el.querySelector('.wup-pc') as HTMLElement | null;
  const lis = [...el.querySelectorAll<HTMLElement>('.wup-steps li')];
  const fill = el.querySelector('.wup-bar b') as HTMLElement | null;
  const foot = [...el.querySelectorAll<HTMLElement>('.wup-foot span')];
  await new Promise<void>((done) => {
    const tick = () => {
      const k = hurry ? 1 : Math.min(1, (performance.now() - t0) / total);
      if (pc) pc.textContent = fr ? `Mise à jour en cours ${Math.round(k * 100)} %` : `Working on updates ${Math.round(k * 100)}%`;
      lis.forEach((li, i) => {
        const a = i / lis.length, b = (i + 1) / lis.length;
        li.classList.toggle('done', k >= b);
        li.classList.toggle('now', k >= a && k < b);
        const em = li.querySelector('em') as HTMLElement;
        em.textContent = k >= a && k < b ? `(${Math.round(((k - a) / (b - a)) * 100)} %)` : '';
      });
      if (fill) fill.style.width = `${k * 100}%`;
      foot.forEach((f, i) => f.classList.toggle('on', i === (k < 0.25 ? 0 : 1)));
      if (k < 1) requestAnimationFrame(tick); else done();
    };
    requestAnimationFrame(tick);
  });
  removeEventListener('keydown', skip);
  el.classList.add('out');
  if (getSet().sounds !== 'none') xsnd.disk(6);
  await wait(calm() ? 50 : 700);
  const { bootInto } = await import('../../registry');
  bootInto(to);
}
