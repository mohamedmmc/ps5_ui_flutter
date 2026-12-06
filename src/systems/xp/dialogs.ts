// Message boxes, and the two big system dialogs (Arrêter l'ordinateur, Fermer la session) that grey the screen behind.
import { flagSvg, iconImg } from './icons';
import { xsnd } from './sounds';
import type { Strings } from './strings';
import type { WM } from './wm';

let boxes = 0;

/** A message box (info / warning / error / question). Resolves with the index of the button pressed (-1 = closed). */
export function msgbox(wm: WM, S: Strings, o: { title: string; text: string; icon?: 'info' | 'warn' | 'error' | 'question'; buttons?: string[] }): Promise<number> {
  const icon = o.icon ?? 'info';
  (icon === 'error' ? xsnd.error : xsnd.ding)();
  return new Promise((resolve) => {
    let answered = false;
    const win = wm.open({
      id: `msgbox-${++boxes}`,
      title: o.title,
      icon,
      dialog: true,
      width: Math.min(420, innerWidth - 24),
      build: (body) => {
        body.classList.add('xmb-body');
        body.innerHTML = `<div class="xmb">${iconImg(icon, 32)}<p></p></div><div class="xmb-btns"></div>`;
        (body.querySelector('p') as HTMLElement).textContent = o.text;
        const row = body.querySelector('.xmb-btns') as HTMLElement;
        (o.buttons ?? [S.ok]).forEach((label, i) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'xbtn';
          b.textContent = label;
          if (i === 0) b.autofocus = true;
          b.addEventListener('click', () => { answered = true; resolve(i); win.close(); });
          row.appendChild(b);
        });
      },
      onClose: () => { if (!answered) resolve(-1); },
    });
    (win.body.querySelector('.xbtn') as HTMLElement | null)?.focus();
  });
}

/** « Arrêter l'ordinateur » / « Fermer la session »: three round buttons, the desktop fades to grey behind. */
function bigDialog(root: HTMLElement, title: string, choices: { id: string; icon: string; label: string }[], cancel: string): Promise<string | null> {
  return new Promise((resolve) => {
    root.classList.add('xp-gray');
    const dim = document.createElement('div');
    dim.className = 'xsd-dim';
    const el = document.createElement('div');
    el.className = 'xsd';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', title);
    el.innerHTML = `
      <div class="xsd-h"><span></span>${flagSvg('sd', 'xsd-flag')}</div>
      <div class="xsd-b"></div>
      <div class="xsd-f"><button type="button" class="xbtn" data-cancel></button></div>`;
    (el.querySelector('.xsd-h span') as HTMLElement).textContent = title;
    (el.querySelector('[data-cancel]') as HTMLElement).textContent = cancel;
    const row = el.querySelector('.xsd-b') as HTMLElement;
    for (const c of choices) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'xsd-c';
      b.innerHTML = `${iconImg(c.icon, 36)}<span></span>`;
      (b.querySelector('span') as HTMLElement).textContent = c.label;
      b.addEventListener('click', () => finish(c.id));
      row.appendChild(b);
    }
    root.append(dim, el);
    (row.querySelector('button') as HTMLElement).focus();
    const keys = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); finish(null); }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const bs = [...row.querySelectorAll<HTMLElement>('button')];
        const k = bs.indexOf(document.activeElement as HTMLElement);
        bs[(k + (e.key === 'ArrowRight' ? 1 : -1) + bs.length) % bs.length]?.focus();
      }
    };
    el.addEventListener('keydown', keys);
    (el.querySelector('[data-cancel]') as HTMLElement).addEventListener('click', () => finish(null));
    function finish(v: string | null) {
      el.remove();
      dim.remove();
      if (v === null) root.classList.remove('xp-gray');
      resolve(v);
    }
  });
}

export const shutdownDialog = (root: HTMLElement, S: Strings) =>
  bigDialog(root, S.sdTitle, [
    { id: 'standby', icon: 'standby', label: S.standBy },
    { id: 'off', icon: 'power', label: S.off },
    { id: 'restart', icon: 'restart', label: S.restart },
  ], S.cancel);

export const logoffDialog = (root: HTMLElement, S: Strings) =>
  bigDialog(root, S.logoffTitle, [
    { id: 'switch', icon: 'user', label: S.switchUser },
    { id: 'logoff', icon: 'logoff', label: S.logOff },
  ], S.cancel);
