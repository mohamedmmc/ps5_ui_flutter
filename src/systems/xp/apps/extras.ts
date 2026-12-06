// Corbeille (the old Flutter site, with a wink), the blue screen of death, the paperclip assistant, and the
// « Windows XP » screen saver. All fan-made.
import { iconImg } from '../icons';
import { xsnd } from '../sounds';
import type { Ctx } from '../types';
import { esc } from '../util';
import type { WM } from '../wm';

export function openBin(wm: WM, ctx: Ctx) {
  const { D, S } = ctx;
  const fr = D.lang === 'fr';
  const T = fr
    ? { empty: 'Vider la Corbeille', restoreAll: 'Restaurer tous les éléments', item: 'Ancien portfolio (Flutter)', type: 'Dossier supprimé', shortcut: 'Raccourci supprimé', note: 'L’ancien site, un dashboard façon console en Flutter. Remplacé par celui-ci. Gardé par nostalgie.', tasks: 'Tâches de la Corbeille', confirm: 'Voulez-vous vraiment supprimer définitivement tous les éléments de la Corbeille ?', restored: 'L’ancien portfolio restera bien au chaud ici.', back: 'Restauré sur le bureau.' }
    : { empty: 'Empty the Recycle Bin', restoreAll: 'Restore all items', item: 'Old portfolio (Flutter)', type: 'Deleted Folder', shortcut: 'Deleted Shortcut', note: 'The old site, a console-style dashboard in Flutter. Replaced by this one. Kept for old times’ sake.', tasks: 'Recycle Bin Tasks', confirm: 'Are you sure you want to permanently delete all the items in the Recycle Bin?', restored: 'The old portfolio will stay safe right here.', back: 'Restored to the desktop.' };
  return wm.open({
    id: 'bin',
    title: S.recycleBin,
    icon: 'binFull',
    width: 720,
    height: 480,
    cls: 'xw-app',
    build: (body) => {
      const paint = () => {
        const gone = ctx.desk().deletedIcons();
        body.innerHTML = `
          <div class="xw-menu">${[S.file, S.edit, S.view, S.favorites, S.tools, S.helpMenu].map((m) => `<span>${esc(m)}</span>`).join('')}</div>
          <div class="xw-split">
            <aside class="xtp">
              <details class="xtp-s" open><summary>${esc(T.tasks)}</summary><div class="xtp-b">
                <button type="button" class="xtp-l" data-a="empty">${iconImg('bin', 16)}<span>${esc(T.empty)}</span></button>
                <button type="button" class="xtp-l" data-a="all">${iconImg('restart', 16)}<span>${esc(T.restoreAll)}</span></button>
              </div></details>
            </aside>
            <div class="xw-doc xe xe-tiles">
              <button type="button" class="xe-i" data-a="old">${iconImg('desktopIcon', 48)}<span><b>${esc(T.item)}</b><small>${esc(T.type)}</small></span></button>
              ${gone.map((g) => `<button type="button" class="xe-i" data-r="${esc(g.id)}">${iconImg(g.icon, 48)}<span><b>${esc(g.label)}</b><small>${esc(T.shortcut)}</small></span></button>`).join('')}
            </div>
          </div>
          <div class="xw-status"><span>${S.items(gone.length + 1)}</span><span>${esc(T.note)}</span></div>`;
      };
      paint();
      body.addEventListener('click', async (e) => {
        const t = e.target as HTMLElement;
        const r = t.closest<HTMLElement>('[data-r]')?.dataset.r;
        if (r) { ctx.desk().restoreDeleted(r); xsnd.click(); paint(); return; }
        const a = t.closest<HTMLElement>('[data-a]')?.dataset.a;
        const { msgbox } = await import('../dialogs');
        if (a === 'empty') {
          const k = await msgbox(wm, S, { title: fr ? 'Confirmer la suppression de plusieurs fichiers' : 'Confirm Multiple File Delete', text: T.confirm, icon: 'question', buttons: [S.yes, S.no] });
          // the old portfolio refuses to go: the system crashes rather than delete history
          if (k === 0) { xsnd.crumple(); setTimeout(() => ctx.open('bsod'), 600); }
        } else if (a === 'all') { ctx.desk().restoreDeleted(); paint(); msgbox(wm, S, { title: S.recycleBin, text: T.back, icon: 'info' }); }
        else if (a === 'old') msgbox(wm, S, { title: S.recycleBin, text: T.restored, icon: 'info' });
      });
    },
  });
}

/** The blue screen of death, then an auto-restart to the boot menu (or the console intro). */
export async function bsod(ctx: Ctx) {
  const { root } = ctx;
  const el = document.createElement('div');
  el.className = 'xbsod';
  el.tabIndex = -1;
  el.innerHTML = `<pre>A problem has been detected and MMC Windows has been shut down to prevent
damage to your portfolio.

PORTFOLIO_LOOKS_TOO_GOOD

If this is the first time you've seen this stop error screen,
don't worry: it's a joke. No file was harmed.

*** STOP: 0x000000MMC (0x14600000, 0x00000026, 0x00000005, 0xDEADBEEF)

Collecting data for crash dump ...
Physical memory dump complete (146000 K).
Rebooting the whole thing in a moment...</pre>`;
  root.appendChild(el);
  el.focus();
  xsnd.error();
  await new Promise((r) => setTimeout(r, 4200));
  el.remove();
  // reboot: send us through the boot manager
  const { runBootManager } = await import('../../bootmgr');
  runBootManager('xp', { skipShutdown: false, prefer: 'xp', onCancel: () => location.reload() });
}

/** The paperclip assistant: shown the first time the visitor opens Help (never on its own), closes on a click. */
export function maybeAssistant(ctx: Ctx) {
  let seen = false;
  try { seen = localStorage.getItem('mmc-xp-clip') === '1'; } catch {}
  if (seen) return;
  const { D } = ctx;
  const fr = D.lang === 'fr';
  const lines = fr
    ? ['On dirait que vous cherchez un développeur…', 'Besoin d’aide pour visiter ce portfolio ?']
    : ['It looks like you’re looking for a developer…', 'Need a hand exploring this portfolio?'];
  const opts = fr
    ? [['Voir les projets', 'folder:projects'], ['Lire le CV', 'cv'], ['Me contacter (MSN)', 'msn'], ['Non merci', '']]
    : [['See the projects', 'folder:projects'], ['Read the résumé', 'cv'], ['Contact me (MSN)', 'msn'], ['No thanks', '']];
  const el = document.createElement('div');
  el.className = 'xclip';
  el.innerHTML = `
    <div class="xclip-bubble">
      <button type="button" class="xclip-x" aria-label="Close"></button>
      <p>${esc(lines[Math.floor(Math.random() * lines.length)])}</p>
      <div class="xclip-opts">${opts.map(([l, t]) => `<button type="button" data-t="${esc(t)}">${esc(l)}</button>`).join('')}</div>
    </div>
    <svg class="xclip-art" viewBox="0 0 70 100" aria-hidden="true">
      <g fill="none" stroke="#c9ccd6" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">
        <path d="M24 70V30a14 14 0 0 1 28 0v44a22 22 0 0 1-44 0V34"/>
      </g>
      <g fill="none" stroke="#8a8f9c" stroke-width="2.4"><path d="M24 70V30a14 14 0 0 1 28 0v44a22 22 0 0 1-44 0V34"/></g>
      <g class="xclip-eyes"><ellipse cx="30" cy="30" rx="6" ry="8" fill="#fff" stroke="#333" stroke-width="2"/><ellipse cx="46" cy="30" rx="6" ry="8" fill="#fff" stroke="#333" stroke-width="2"/><circle cx="31" cy="32" r="2.6" fill="#222"/><circle cx="47" cy="32" r="2.6" fill="#222"/><path d="M22 20q8-7 14 0M40 20q8-7 14 0" stroke="#5a5f6c" stroke-width="2.4" fill="none"/></g>
    </svg>`;
  ctx.root.appendChild(el);
  try { localStorage.setItem('mmc-xp-clip', '1'); } catch {}
  const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 300); };
  el.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest<HTMLElement>('[data-t], .xclip-x');
    if (!t) return;
    const target = (t as HTMLElement).dataset?.t;
    close();
    if (target) ctx.open(target);
  });
  setTimeout(() => { if (el.isConnected) close(); }, 16000);
}

/** « L'Explorateur Windows a rencontré un problème et doit fermer. » The taskbar and the desktop icons vanish,
 * the error-report dialog asks to send its report (nothing is sent: it says so), then Explorer comes back. */
export function explorerCrash(ctx: Ctx) {
  const { D, root } = ctx;
  const wm = ctx.wm();
  const fr = D.lang === 'fr';
  const T = fr
    ? { title: 'Explorateur Windows', head: 'L’Explorateur Windows a rencontré un problème et doit fermer. Nous vous prions de nous excuser pour le désagrément.', lost: 'Si vous étiez en train de travailler, les informations sur lesquelles vous travailliez ont peut-être été perdues.', box: 'Signalez ce problème à Mohamed.', boxText: 'Nous avons créé un rapport d’erreur que vous pouvez envoyer pour nous aider à améliorer ce portfolio. Ce rapport sera traité comme confidentiel et anonyme.', see: 'Pour voir les données que contient ce rapport d’erreur,', click: 'cliquez ici.', send: 'Envoyer le rapport d’erreur', dont: 'Ne pas envoyer', sending: 'Envoi du rapport d’erreur…', thanks: 'Rapport envoyé dans la corbeille de Mohamed. (C’est une blague : rien n’a été envoyé.)', close: 'Fermer' }
    : { title: 'Windows Explorer', head: 'Windows Explorer has encountered a problem and needs to close. We are sorry for the inconvenience.', lost: 'If you were in the middle of something, the information you were working on might be lost.', box: 'Please tell Mohamed about this problem.', boxText: 'We have created an error report that you can send to help us improve this portfolio. We will treat this report as confidential and anonymous.', see: 'To see what data this error report contains,', click: 'click here.', send: 'Send Error Report', dont: 'Don’t Send', sending: 'Sending error report…', thanks: 'Report sent to Mohamed’s Recycle Bin. (Just kidding: nothing was sent.)', close: 'Close' };
  try { localStorage.setItem('mmc-xp-crashed', '1'); } catch {}
  root.querySelectorAll<HTMLElement>('.xs, .xsc-menu').forEach((m) => (m.hidden = true));
  root.classList.add('xp-noexp');
  xsnd.error();
  const restart = () => setTimeout(() => {
    root.classList.remove('xp-noexp');
    root.classList.add('xp-exp-back');
    setTimeout(() => root.classList.remove('xp-exp-back'), 900);
  }, 1100);
  let done = false;
  const win = wm.open({
    id: 'explorer-crash',
    title: T.title,
    icon: 'error',
    dialog: true,
    width: 470,
    cls: 'xw-werr',
    onClose: () => { if (!done) { done = true; restart(); } },
    build: (body) => {
      body.innerHTML = `<div class="werr-h">${iconImg('error', 32)}<p><b>${esc(T.head)}</b></p></div>
        <div class="werr-b"><p>${esc(T.lost)}</p>
          <div class="werr-box"><b>${esc(T.box)}</b><p>${esc(T.boxText)}</p><p>${esc(T.see)} <a href="#" class="werr-see">${esc(T.click)}</a></p>
          <pre class="werr-data" hidden>AppName: explorer.exe   AppVer: 6.0.2900.MMC
ModName: portfolio.dll   ModVer: 2026.12.5
Offset: 0x00C0FFEE   Reason: TOO_MANY_PROGRAMS_OPEN</pre></div></div>
        <div class="werr-f"><button type="button" class="xbtn" data-send>${esc(T.send)}</button><button type="button" class="xbtn" data-dont>${esc(T.dont)}</button></div>`;
      body.querySelector('.werr-see')!.addEventListener('click', (e) => { e.preventDefault(); (body.querySelector('.werr-data') as HTMLElement).hidden = false; });
      body.querySelector('[data-dont]')!.addEventListener('click', () => win.close());
      body.querySelector('[data-send]')!.addEventListener('click', () => {
        const f = body.querySelector('.werr-f') as HTMLElement;
        const b = body.querySelector('.werr-b') as HTMLElement;
        b.innerHTML = `<p>${esc(T.sending)}</p><div class="werr-prog"><i></i></div>`;
        f.hidden = true;
        const bar = b.querySelector('.werr-prog i') as HTMLElement;
        let p = 0;
        const t = setInterval(() => {
          p += 8 + Math.random() * 14;
          bar.style.width = `${Math.min(100, p)}%`;
          if (p < 100) return;
          clearInterval(t);
          b.innerHTML = `<p>${esc(T.thanks)}</p>`;
          f.innerHTML = `<button type="button" class="xbtn">${esc(T.close)}</button>`;
          f.hidden = false;
          f.querySelector('button')!.addEventListener('click', () => win.close());
        }, 180);
      });
    },
  });
  (win.body.querySelector('[data-send]') as HTMLElement | null)?.focus();
}

/** Eight programs open at once: Explorer gives up (« Reason: TOO_MANY_PROGRAMS_OPEN »), once per visitor. */
export function crowdCrash(ctx: Ctx) {
  try { if (localStorage.getItem('mmc-xp-crashed')) return; } catch { return; }
  if (!ctx.root.isConnected || ctx.root.querySelector('.xbsod, .xsd, .xw-werr')) return;
  explorerCrash(ctx);
}
