// Full-screen moments: the boot screen, the welcome (log-on) screen, « Fermeture de la session… »,
// « Arrêt de Windows en cours… » and the safe-to-turn-off screen. XP's own, and each later version's shape of them:
// Vista's green bar and glass tiles, 7's four lights and blue welcome, 11's dots, lock screen and centred sign-in.
import { iconImg } from './icons';
import { xsnd } from './sounds';
import type { Strings } from './strings';
import { theme } from './theme';
import type { XData } from './types';
import { V } from './win';
import { stat } from '../registry';

export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');

// XP's real logo (the flag over « Microsoft Windows xp », as on its boot and Welcome screens), and the edition under it
const xpBrand = (_id: string, sub = '') =>
  `<div class="xp-brand xp-brand-real"><img class="xp-brand-img" src="/win/xp/pics/logo.png" alt="Microsoft Windows XP" draggable="false">${sub ? `<em>${sub}</em>` : ''}</div>`;
/** The version's logo (XP's flag and wordmark, Vista's, 7's, 11's squares). */
export const brand = (id: string, S: Strings, sub = true) => theme()?.brand(id, S) ?? xpBrand(id, sub ? S.edition : '');
/** The « please wait » of the version: Vista and 7 turn a blue ring, 11 chases five dots. */
export const spinner = () => (V.eleven ? `<span class="w-dots" aria-hidden="true">${'<i></i>'.repeat(5)}</span>` : V.modern ? '<span class="w-ring" aria-hidden="true"></span>' : '');

/** Black screen, the logo, the three blue blocks gliding (each version its own). Ends once `ready` resolves and the minimum time has passed. */
export async function bootScreen(root: HTMLElement, S: Strings, ready: Promise<unknown>) {
  const el = document.createElement('div');
  const T = theme();
  el.className = T ? `xb wb wb-${V.id}` : 'xb';
  el.innerHTML = T ? T.boot(S) : `${xpBrand('bt', S.edition)}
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
  const min = calm() ? 500 : V.seven ? 4600 : V.vista ? 4200 : 3600;
  while (!skip && performance.now() - t0 < min) await wait(80);
  removeEventListener('keydown', onSkip);
  el.classList.add('out');
  await wait(calm() ? 50 : 450);
  el.remove();
}

/**
 * The welcome screen: the four visitor profiles as user accounts. Resolves with the chosen profile id.
 * `onPick` runs in the visitor's click itself (the full screen can only start there).
 */
export function logonScreen(root: HTMLElement, D: XData, S: Strings, onTurnOff: () => void, onPick?: () => void): Promise<string> {
  if (V.eleven) return signIn11(root, D, S, onTurnOff, onPick);
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = V.modern ? `xl xl-m xl-${V.id}` : 'xl';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', S.toBegin);
    el.innerHTML = `
      <div class="xl-top"></div>
      <div class="xl-mid">
        <div class="xl-left">${brand('lg', S)}<p class="xl-msg"></p></div>
        <div class="xl-sep" aria-hidden="true"></div>
        <div class="xl-users" role="list"></div>
      </div>
      <div class="xl-bot">
        ${V.modern ? `<button type="button" class="xl-ease" aria-label="${D.lang === 'fr' ? 'Options d’ergonomie' : 'Ease of Access'}" title="${D.lang === 'fr' ? 'Options d’ergonomie' : 'Ease of Access'}"></button>` : ''}
        <button type="button" class="xl-off">${V.modern ? '' : iconImg('power', 26)}<span></span></button>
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
      b.innerHTML = `<span class="xl-av">${iconImg(p.pic ?? p.id, V.modern ? 96 : 48)}</span><span class="xl-nm"><b></b><small></small></span>`;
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
      row.innerHTML = `<button type="button" class="xl-user"><span class="xl-av">${iconImg(admin.pic ?? 'users', V.modern ? 96 : 48)}</span><span class="xl-nm"><b></b><small></small></span></button>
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
    const off = el.querySelector('.xl-off') as HTMLElement;
    off.addEventListener('click', onTurnOff);
    if (V.modern) { off.setAttribute('aria-label', S.turnOff); off.title = S.turnOff; }
    const keys = (e: KeyboardEvent) => {
      const k = users.indexOf(document.activeElement as HTMLButtonElement);
      // XP lists the accounts in a column; Vista and 7 in a row
      const next = V.modern ? 'ArrowRight' : 'ArrowDown', prev = V.modern ? 'ArrowLeft' : 'ArrowUp';
      if (e.key === next || e.key === prev || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        users[((k < 0 ? 0 : k) + (e.key === next || e.key === 'ArrowDown' ? 1 : -1) + users.length) % users.length].focus();
      }
    };
    el.addEventListener('keydown', keys);
    let done = false;
    async function pick(id: string, u: HTMLButtonElement) {
      if (done) return;
      done = true;
      onPick?.();
      // the visitor is shared with the console; logging on as Mohamed does not change who the visitor is
      if (id !== 'admin') try { localStorage.setItem('mmc-visitor', id); } catch {}
      stat('profile', id);
      xsnd.logon();
      el.classList.add('picking');
      users.forEach((b) => b.classList.toggle('picked', b === u));
      el.querySelector('.xl-adm')?.classList.toggle('chosen', id === 'admin');
      msg.textContent = S.welcome;
      if (V.modern) msg.insertAdjacentHTML('afterbegin', spinner());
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

/** The welcome-screen background with one line in the middle (« Fermeture de la session… »), the version's spinner beside it. */
export async function sessionScreen(root: HTMLElement, text: string, ms = 1800, S?: Strings) {
  const el = document.createElement('div');
  el.className = V.modern ? `xl xl-m xl-${V.id} xl-session in` : 'xl xl-session in';
  const logo = V.modern ? (S && !V.eleven ? `<div class="xl-sbrand">${brand('ss', S)}</div>` : '') : xpBrand('ss');
  el.innerHTML = `<div class="xl-top"></div><div class="xl-mid"><div class="xl-center">${V.modern ? '' : logo}<p class="xl-msg">${spinner()}<span class="xl-msg-t"></span></p></div></div><div class="xl-bot">${V.modern ? logo : ''}</div>`;
  // the line has its own span: the spinner before it is a span too (Vista's and 7's ring, 11's dots)
  (el.querySelector('.xl-msg-t') as HTMLElement).textContent = text;
  root.appendChild(el);
  await wait(calm() ? 300 : ms);
  return el;
}
/** Change the line of a session screen (« Fermeture de la session… » → « Arrêt de Windows en cours… »). */
export const sessionText = (el: HTMLElement, text: string) => { (el.querySelector('.xl-msg-t') as HTMLElement).textContent = text; };

/**
 * Windows 11's sign-in: the picture blurred behind, the chosen account big in the middle (« Se connecter », or the
 * password for Mohamed), the other accounts in the lower-left corner, the power button in the lower-right one.
 */
function signIn11(root: HTMLElement, D: XData, S: Strings, onTurnOff: () => void, onPick?: () => void): Promise<string> {
  return new Promise((resolve) => {
    const fr = D.lang === 'fr';
    const el = document.createElement('div');
    el.className = 'xl xl-m xl-eleven xl11';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', S.toBegin);
    el.innerHTML = `
      <div class="xl11-bg"></div>
      <div class="xl11-c">
        <span class="xl11-av"></span><b class="xl11-nm"></b><small class="xl11-sub"></small>
        <button type="button" class="xl11-go"></button>
        <form class="xl11-pw" hidden><input type="password" autocomplete="off" spellcheck="false"><button type="submit" aria-label="${S.pwGo}" title="${S.pwGo}"></button></form>
        <button type="button" class="xl11-hint" hidden>${fr ? 'Indice' : 'Hint'}</button>
        <p class="xl11-note" aria-live="polite"></p>
        <p class="xl-msg"></p>
      </div>
      <div class="xl-users" role="list" aria-label="${fr ? 'Autres utilisateurs' : 'Other users'}"></div>
      <div class="xl11-tray"><span class="xl11-net" title="${fr ? 'Réseau' : 'Network'}"></span><span class="xl11-ease" title="${fr ? 'Accessibilité' : 'Accessibility'}"></span><button type="button" class="xl-off" aria-label="${S.turnOff}" title="${S.turnOff}"></button></div>`;
    const all = [...D.profiles.filter((p) => p.id !== 'admin'), ...D.profiles.filter((p) => p.id === 'admin')];
    let cur = 0;
    try { cur = Math.max(0, all.findIndex((p) => p.id === localStorage.getItem('mmc-visitor'))); } catch {}
    const list = el.querySelector('.xl-users') as HTMLElement;
    const av = el.querySelector('.xl11-av') as HTMLElement, nm = el.querySelector('.xl11-nm') as HTMLElement, sub = el.querySelector('.xl11-sub') as HTMLElement;
    const go = el.querySelector('.xl11-go') as HTMLButtonElement, form = el.querySelector('.xl11-pw') as HTMLFormElement;
    const input = form.querySelector('input') as HTMLInputElement, hint = el.querySelector('.xl11-hint') as HTMLButtonElement, note = el.querySelector('.xl11-note') as HTMLElement;
    const msg = el.querySelector('.xl-msg') as HTMLElement;
    go.textContent = fr ? 'Se connecter' : 'Sign in';
    input.placeholder = fr ? 'Mot de passe' : 'Password';
    input.setAttribute('aria-label', S.password);
    const items = all.map((p, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'xl-user';
      b.setAttribute('role', 'listitem');
      b.innerHTML = `<span class="xl-av">${iconImg(p.pic ?? (p.id === 'admin' ? 'users' : p.id), 40)}</span><span class="xl-nm"><b></b></span>`;
      (b.querySelector('b') as HTMLElement).textContent = p.label;
      b.addEventListener('click', () => show(i, true));
      list.appendChild(b);
      return b;
    });
    function show(i: number, focus = false) {
      cur = i;
      const p = all[i];
      av.innerHTML = iconImg(p.pic ?? (p.id === 'admin' ? 'users' : p.id), 192);
      nm.textContent = p.label;
      sub.textContent = S.profileSub[p.id] ?? '';
      items.forEach((b, k) => b.classList.toggle('on', k === i));
      const admin = p.id === 'admin';
      go.hidden = admin; form.hidden = !admin; hint.hidden = !admin; note.textContent = '';
      if (focus) (admin ? input : go).focus({ preventScroll: true });
    }
    show(cur);
    root.appendChild(el);
    requestAnimationFrame(() => el.classList.add('in'));
    setTimeout(() => (all[cur].id === 'admin' ? input : go).focus({ preventScroll: true }), 300);
    go.addEventListener('click', () => pick(all[cur].id));
    hint.addEventListener('click', () => { note.textContent = S.pwHint; input.focus(); });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (input.value.trim().toLowerCase() === 'flutter') { pick('admin'); return; }
      xsnd.error();
      note.textContent = fr ? 'Le mot de passe est incorrect. Veuillez réessayer.' : 'The password is incorrect. Try again.';
      input.select();
    });
    (el.querySelector('.xl-off') as HTMLElement).addEventListener('click', onTurnOff);
    el.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      e.preventDefault();
      show((cur + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length, true);
    });
    let done = false;
    async function pick(id: string) {
      if (done) return;
      done = true;
      onPick?.();
      if (id !== 'admin') try { localStorage.setItem('mmc-visitor', id); } catch {}
      stat('profile', id);
      xsnd.logon();
      el.classList.add('picking');
      // « Bienvenue » where the button (or Mohamed's password) was, under the name
      const at = (go.hidden ? form : go) as HTMLElement;
      msg.style.top = `${at.offsetTop}px`;
      msg.innerHTML = `${spinner()}<span class="xl-msg-t"></span>`;
      (msg.querySelector('.xl-msg-t') as HTMLElement).textContent = S.welcome;
      await wait(calm() ? 200 : 1500);
      el.classList.add('out');
      await wait(calm() ? 50 : 500);
      el.remove();
      resolve(id);
    }
  });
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
