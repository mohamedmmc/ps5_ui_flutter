// Full-screen moments: the boot screen, the welcome (log-on) screen, « Fermeture de la session… »,
// « Arrêt de Windows en cours… » and the safe-to-turn-off screen.
import { flagSvg, iconImg } from './icons';
import { xsnd } from './sounds';
import type { Strings } from './strings';
import type { XData } from './types';

export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');

const brand = (id: string, sub = '') =>
  `<div class="xp-brand">${flagSvg(id, 'xp-brand-flag')}<div class="xp-brand-w"><small>Microsoft<sup>®</sup></small><b>Windows</b><i>xp</i>${sub ? `<em>${sub}</em>` : ''}</div></div>`;

/** Black screen, the logo, the three blue blocks gliding. Ends once `ready` resolves and the minimum time has passed. */
export async function bootScreen(root: HTMLElement, S: Strings, ready: Promise<unknown>) {
  const el = document.createElement('div');
  el.className = 'xb';
  el.innerHTML = `${brand('bt', S.edition)}
    <div class="xb-bar" aria-hidden="true"><span></span><span></span><span></span></div>
    <p class="xb-copy">${S.tribute} · Mohamed Melek Chtourou</p>
    <p class="xb-corner">MMC</p>`;
  root.appendChild(el);
  let skip = false;
  const onSkip = (e: Event) => { if (e instanceof KeyboardEvent && e.key !== 'Escape' && e.key !== 'Enter') return; skip = true; };
  addEventListener('keydown', onSkip);
  el.addEventListener('pointerdown', onSkip);
  const t0 = performance.now();
  await ready;
  const min = calm() ? 500 : 3600;
  while (!skip && performance.now() - t0 < min) await wait(80);
  removeEventListener('keydown', onSkip);
  el.classList.add('out');
  await wait(calm() ? 50 : 450);
  el.remove();
}

/** The welcome screen: the four visitor profiles as user accounts. Resolves with the chosen profile id. */
export function logonScreen(root: HTMLElement, D: XData, S: Strings, onTurnOff: () => void): Promise<string> {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = 'xl';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', S.toBegin);
    el.innerHTML = `
      <div class="xl-top"></div>
      <div class="xl-mid">
        <div class="xl-left">${brand('lg', S.edition)}<p class="xl-msg"></p></div>
        <div class="xl-sep" aria-hidden="true"></div>
        <div class="xl-users" role="list"></div>
      </div>
      <div class="xl-bot">
        <button type="button" class="xl-off">${iconImg('power', 26)}<span></span></button>
        <p class="xl-hint"></p>
      </div>`;
    const msg = el.querySelector('.xl-msg') as HTMLElement;
    msg.textContent = S.toBegin;
    (el.querySelector('.xl-off span') as HTMLElement).textContent = S.turnOff;
    (el.querySelector('.xl-hint') as HTMLElement).textContent = S.logonHint;
    const list = el.querySelector('.xl-users') as HTMLElement;
    const visitors = D.profiles.filter((p) => p.id !== 'admin');
    const users = visitors.map((p) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'xl-user';
      b.setAttribute('role', 'listitem');
      b.innerHTML = `<span class="xl-av">${iconImg(p.pic ?? p.id, 48)}</span><span class="xl-nm"><b></b><small></small></span>`;
      (b.querySelector('b') as HTMLElement).textContent = p.label;
      (b.querySelector('small') as HTMLElement).textContent = S.profileSub[p.id] ?? '';
      b.addEventListener('click', () => pick(p.id, b));
      list.appendChild(b);
      return b;
    });
    // « Mohamed »: the administrator, behind a password (its hint gives it away). Opens with the secret folder shown.
    const admin = D.profiles.find((p) => p.id === 'admin');
    if (admin) {
      const row = document.createElement('div');
      row.className = 'xl-adm';
      row.setAttribute('role', 'listitem');
      row.innerHTML = `<button type="button" class="xl-user"><span class="xl-av">${iconImg(admin.pic ?? 'users', 48)}</span><span class="xl-nm"><b></b><small></small></span></button>
        <form class="xl-pw" hidden><input type="password" autocomplete="off" spellcheck="false"><button type="submit" class="xl-go"></button><button type="button" class="xl-q">?</button></form><p class="xl-pw-msg" aria-live="polite"></p>`;
      const b = row.querySelector('.xl-user') as HTMLButtonElement;
      const form = row.querySelector('form') as HTMLFormElement;
      const input = row.querySelector('input') as HTMLInputElement;
      const note = row.querySelector('.xl-pw-msg') as HTMLElement;
      (b.querySelector('b') as HTMLElement).textContent = admin.label;
      (b.querySelector('small') as HTMLElement).textContent = S.profileSub.admin;
      input.setAttribute('aria-label', S.password);
      input.placeholder = S.password;
      const go = row.querySelector('.xl-go') as HTMLElement;
      go.setAttribute('aria-label', S.pwGo); go.title = S.pwGo;
      const q = row.querySelector('.xl-q') as HTMLElement;
      q.setAttribute('aria-label', S.pwHintBtn); q.title = S.pwHintBtn;
      b.addEventListener('click', () => {
        users.forEach((u) => u.classList.remove('picked'));
        row.classList.add('open');
        b.classList.add('picked');
        form.hidden = false;
        input.focus();
      });
      q.addEventListener('click', () => { note.textContent = S.pwHint; input.focus(); });
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (input.value.trim().toLowerCase() === 'flutter') { pick('admin', b); return; }
        xsnd.error();
        note.textContent = `${S.pwWrong} ${S.pwHint}`;
        input.select();
      });
      list.appendChild(row);
      users.push(b);
    }
    root.appendChild(el);
    requestAnimationFrame(() => el.classList.add('in'));
    // The visitor chosen on the console's intro (or here last time) is preselected: one visitor for both systems.
    let last = 0;
    try { last = Math.max(0, visitors.findIndex((p) => p.id === localStorage.getItem('mmc-visitor'))); } catch {}
    users[last]?.classList.add('last');
    setTimeout(() => users[last]?.focus({ preventScroll: true }), 350);
    (el.querySelector('.xl-off') as HTMLElement).addEventListener('click', onTurnOff);
    const keys = (e: KeyboardEvent) => {
      const k = users.indexOf(document.activeElement as HTMLButtonElement);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        users[((k < 0 ? 0 : k) + (e.key === 'ArrowDown' ? 1 : -1) + users.length) % users.length].focus();
      }
    };
    el.addEventListener('keydown', keys);
    let done = false;
    async function pick(id: string, u: HTMLButtonElement) {
      if (done) return;
      done = true;
      // the visitor is shared with the console; logging on as Mohamed does not change who the visitor is
      if (id !== 'admin') try { localStorage.setItem('mmc-visitor', id); } catch {}
      xsnd.logon();
      el.classList.add('picking');
      users.forEach((b) => b.classList.toggle('picked', b === u));
      el.querySelector('.xl-adm')?.classList.toggle('chosen', id === 'admin');
      msg.textContent = S.welcome;
      msg.classList.add('big');
      (u.querySelector('small') as HTMLElement).textContent = S.loggingOn;
      await wait(calm() ? 200 : 1500);
      el.classList.add('out');
      await wait(calm() ? 50 : 500);
      el.remove();
      resolve(id);
    }
  });
}

/** The welcome-screen background with one line in the middle (« Fermeture de la session… »). */
export async function sessionScreen(root: HTMLElement, text: string, ms = 1800) {
  const el = document.createElement('div');
  el.className = 'xl xl-session in';
  el.innerHTML = `<div class="xl-top"></div><div class="xl-mid"><div class="xl-center">${brand('ss')}<p class="xl-msg"></p></div></div><div class="xl-bot"></div>`;
  (el.querySelector('.xl-msg') as HTMLElement).textContent = text;
  root.appendChild(el);
  await wait(calm() ? 300 : ms);
  return el;
}

/** Black screen, orange letters. Resolves on the next click or key. */
export function safeOffScreen(root: HTMLElement, S: Strings): Promise<void> {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = 'xoff';
    el.tabIndex = -1;
    el.innerHTML = `<p></p><small></small>`;
    (el.querySelector('p') as HTMLElement).textContent = S.safeOff;
    (el.querySelector('small') as HTMLElement).textContent = S.clickToRestart;
    root.appendChild(el);
    el.focus({ preventScroll: true });
    const go = () => { removeEventListener('keydown', go); el.remove(); resolve(); };
    setTimeout(() => { el.addEventListener('pointerdown', go); addEventListener('keydown', go); }, 600);
  });
}
