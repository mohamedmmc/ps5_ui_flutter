// The boot manager, shared by every system: the running system powers off, a BIOS screen counts the real numbers of
// the portfolio and finds one disk per system (with its year), then a multi-boot menu (in the manner of a 2000s PC),
// in the order of time, starts the chosen system.
import './bootmgr.css';
import { sfx, tone, unlock } from '../scripts/sound';
import { SYSTEMS, bootInto, pageLang, stat, studioHome, type SystemId } from './registry';

const TXT = {
  fr: {
    bios: 'MMC Modular BIOS v26.12',
    copy: 'Copyright (C) 2026, Mohamed Melek Chtourou',
    cpu: 'Processeur principal : Développeur full-stack & game dev',
    mem: 'Test mémoire : ',
    projects: 'Détection des projets',
    dlc: (n: number) => `dont ${n} DLC`,
    keyboard: 'Détection du clavier',
    mouse: 'Détection de la souris',
    found: 'OK',
    disk: (n: number, l: string) => `Disque ${n} (${l}:)`,
    unformatted: 'non formaté',
    current: '(en cours)',
    soonTag: '(bientôt)',
    studio: 'MMC Studio, l’accueil du portfolio en 3D',
    setup: 'Appuyez sur SUPPR pour entrer dans le SETUP, F8 pour le menu de démarrage',
    choose: 'Choisissez le système d’exploitation à démarrer :',
    help1: 'Utilisez les touches de direction HAUT et BAS pour mettre en surbrillance votre choix.',
    help2: 'Appuyez sur ENTRÉE pour choisir (ou touchez une ligne).',
    touch: 'Touchez le système à démarrer.',
    touchEsc: 'Touchez le système en cours pour y revenir.',
    count: 'Nombre de secondes avant le démarrage du système sélectionné : ',
    soon: 'Ce système n’est pas encore installé. Choisissez-en un autre.',
    esc: 'Échap : revenir au système en cours',
    legal: 'Hommage fan-made. Windows est une marque de Microsoft Corporation, macOS d’Apple Inc. Aucune affiliation.',
  },
  en: {
    bios: 'MMC Modular BIOS v26.12',
    copy: 'Copyright (C) 2026, Mohamed Melek Chtourou',
    cpu: 'Main processor: Full-stack & game developer',
    mem: 'Memory test: ',
    projects: 'Detecting projects',
    dlc: (n: number) => `incl. ${n} DLC`,
    keyboard: 'Detecting keyboard',
    mouse: 'Detecting mouse',
    found: 'OK',
    disk: (n: number, l: string) => `Disk ${n} (${l}:)`,
    unformatted: 'not formatted',
    current: '(current)',
    soonTag: '(coming soon)',
    studio: 'MMC Studio, the home of the portfolio in 3D',
    setup: 'Press DEL to enter SETUP, F8 for the boot menu',
    choose: 'Please select the operating system to start:',
    help1: 'Use the up and down arrow keys to move the highlight to your choice.',
    help2: 'Press ENTER to choose (or tap a line).',
    touch: 'Tap the system to start.',
    touchEsc: 'Tap the running system to go back to it.',
    count: 'Seconds until highlighted choice will be started automatically: ',
    soon: 'This system is not installed yet. Please choose another one.',
    esc: 'Esc: back to the running system',
    legal: 'Fan-made tribute. Windows is a trademark of Microsoft Corporation, macOS of Apple Inc. No affiliation.',
  },
};

type Stats = { projects: number; dlc: number; users: string };

/** The drive letter of each system (as in Windows' « Poste de travail ») and its short name on the BIOS screen. */
const DRIVE: Record<string, string> = { xp: 'C', vista: 'V', seven: 'S', eleven: 'W', mac: 'M', console: 'P' };
const SHORT = (s: (typeof SYSTEMS)[number]) => s.name.en.replace(/^Microsoft /, '').replace(/ MMC Edition$/, '');

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');

let running = false;

/**
 * Run the boot manager. `from` is the system being left (its line is not the default choice).
 * `skipShutdown`: the caller already played its own shutdown (XP's « Arrêt de Windows en cours… »).
 * `onCancel`: Escape on the menu goes back to the running system without rebooting.
 */
/** `prefer` picks the highlighted entry (a crash reboots into the same system); by default it is the other one. */
export async function runBootManager(from: SystemId, { skipShutdown = false, onCancel, prefer }: { skipShutdown?: boolean; onCancel?: () => void; prefer?: SystemId } = {}) {
  if (running) return;
  running = true;
  const lang = pageLang();
  const t = TXT[lang];
  const stats: Stats = JSON.parse(document.getElementById('os-stats')?.textContent || '{}');
  unlock();
  // While the boot manager is up, no key reaches the system behind it (Escape would open the console's quick menu).
  const swallow = (e: KeyboardEvent) => { if (e.key !== 'Tab') e.stopPropagation(); };
  addEventListener('keydown', swallow, true);

  // The overlay lives on <html>, outside <body>, so the power-off effect can squeeze the whole page without it.
  const root = document.createElement('div');
  root.id = 'bootmgr';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', t.choose);
  root.tabIndex = -1;
  document.documentElement.appendChild(root);
  const body = document.body;
  const prevBg = document.documentElement.style.background;
  document.documentElement.style.background = '#000';
  body.inert = true;

  // ---------- 1. power off ----------
  let squeeze: Animation | null = null;
  if (!skipShutdown) {
    // the console logs out with the PS5's own sound; the others go dark with a screen's thump
    if (from === 'console') sfx.logout();
    else {
      tone(140, 0.5, { vol: 0.12, glide: 0.35, type: 'triangle' });
      tone(2400, 0.09, { vol: 0.03, delay: 0.02 });
    }
    if (calm()) {
      root.classList.add('dark');
      await wait(250);
    } else {
      // A tube TV switched off: the picture collapses to a bright line, then to a dot.
      squeeze = body.animate(
        [
          { transform: 'scale(1, 1)', filter: 'brightness(1)', opacity: 1 },
          { transform: 'scale(1, 0.006)', filter: 'brightness(5)', opacity: 1, offset: 0.55 },
          { transform: 'scale(0.002, 0.006)', filter: 'brightness(8)', opacity: 0.9, offset: 0.9 },
          { transform: 'scale(0, 0)', filter: 'brightness(8)', opacity: 0 },
        ],
        { duration: 520, easing: 'cubic-bezier(0.5, 0, 0.75, 0)', fill: 'forwards' },
      );
      body.style.transformOrigin = '50% 50vh';
      await squeeze.finished.catch(() => {});
      root.classList.add('dark');
      await wait(380);
    }
  } else {
    root.classList.add('dark');
  }

  // ---------- 2. BIOS ----------
  const restore = () => {
    removeEventListener('keydown', swallow, true);
    squeeze?.cancel();
    body.style.transformOrigin = '';
    body.inert = false;
    document.documentElement.style.background = prevBg;
    root.remove();
    running = false;
  };
  let skip = false;
  const skipBios = (e: Event) => {
    if (e instanceof KeyboardEvent && (e.key === 'Tab' || e.metaKey || e.ctrlKey || e.altKey)) return;
    skip = true;
  };
  root.addEventListener('pointerdown', skipBios);
  window.addEventListener('keydown', skipBios, true);

  const bios = document.createElement('div');
  bios.className = 'bm-bios';
  bios.innerHTML = `
    <svg class="bm-logo" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="70"/><path d="M100 54a46 46 0 1 1-46 46"/><circle class="dot" cx="100" cy="30" r="9"/></svg>
    <pre class="bm-lines"></pre>
    <p class="bm-foot"></p>`;
  root.appendChild(bios);
  root.focus({ preventScroll: true });
  const pre = bios.querySelector('.bm-lines') as HTMLElement;
  const foot = bios.querySelector('.bm-foot') as HTMLElement;
  foot.textContent = t.setup;
  const dots = (label: string, value: string) => `${label} ${'.'.repeat(Math.max(3, 30 - label.length))} ${value}`;
  const memTarget = Number((stats.users || '').replace(/\D/g, '')) || 146000;
  const lines = [
    t.bios,
    t.copy,
    '',
    t.cpu,
    `${t.mem}{mem}`,
    '',
    dots(t.projects, `${stats.projects ?? 26} (${t.dlc(stats.dlc ?? 5)})`),
    dots(t.keyboard, t.found),
    dots(t.mouse, t.found),
    '',
    // one disk per system, as Windows' « Poste de travail » shows them (C:, V:, S:, W:, M:, P:), each with its year
    ...SYSTEMS.map((s, i) => dots(t.disk(i, DRIVE[s.id] ?? '?'), `${s.year} · ${SHORT(s)}${s.soon ? ` · ${t.unformatted}` : ''}`)),
  ];
  const fast = calm();
  for (const line of lines) {
    if (line.includes('{mem}')) {
      const row = document.createElement('span');
      pre.appendChild(row);
      const steps = skip || fast ? 1 : 22;
      for (let k = 1; k <= steps; k++) {
        row.textContent = t.mem + `${Math.round((memTarget * k) / steps)}K` + (k === steps ? ` ${t.found}\n` : '');
        if (!skip && !fast) await wait(28);
      }
      if (!skip && !fast) tone(1800, 0.06, { vol: 0.03, type: 'square' });
      continue;
    }
    pre.appendChild(document.createTextNode(line + '\n'));
    if (!skip && !fast) await wait(line ? 140 : 60);
  }
  if (!skip && !fast) await wait(650);
  root.removeEventListener('pointerdown', skipBios);
  window.removeEventListener('keydown', skipBios, true);

  // ---------- 3. boot menu ----------
  bios.remove();
  const menu = document.createElement('div');
  menu.className = 'bm-menu';
  // The last line leaves the systems: the home of the site.
  const choices: { id: SystemId | 'studio'; year: number; name: string; soon?: boolean }[] = [...SYSTEMS.map((s) => ({ ...s, name: s.name[lang] })), { id: 'studio', year: 2027, name: t.studio }];
  let sel = Math.max(0, choices.findIndex((s) => (prefer ? s.id === prefer : s.id !== from) && !s.soon));
  menu.innerHTML = `
    <p class="bm-title"></p>
    <ul class="bm-list" role="listbox"></ul>
    <p class="bm-help"></p>
    <p class="bm-count" aria-live="off"></p>
    <p class="bm-msg" role="status"></p>
    <p class="bm-esc"></p>
    <p class="bm-legal"></p>`;
  (menu.querySelector('.bm-title') as HTMLElement).textContent = t.choose;
  // On a touch screen there are no arrow keys nor Escape: the help says what a finger does.
  const touch = matchMedia('(hover: none) and (pointer: coarse)').matches;
  // (The Escape line is hidden on touch screens: the help says how to go back instead.)
  (menu.querySelector('.bm-help') as HTMLElement).innerHTML = touch ? `${t.touch}<br>${t.touchEsc}` : `${t.help1}<br>${t.help2}`;
  (menu.querySelector('.bm-esc') as HTMLElement).textContent = t.esc;
  (menu.querySelector('.bm-legal') as HTMLElement).textContent = t.legal;
  const list = menu.querySelector('.bm-list') as HTMLElement;
  const count = menu.querySelector('.bm-count') as HTMLElement;
  const msg = menu.querySelector('.bm-msg') as HTMLElement;
  const items = choices.map((s, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'option');
    // the year first, like a timeline; the running system says so
    b.innerHTML = `<span class="bm-y">${s.year}</span> `;
    b.append(s.name + (s.id === from ? ` ${t.current}` : s.soon ? ` ${t.soonTag}` : ''));
    if (s.id === from) b.classList.add('cur');
    if (s.soon) b.classList.add('soon');
    b.addEventListener('click', () => { sel = i; paint(); go(); });
    li.appendChild(b);
    list.appendChild(li);
    return b;
  });
  root.appendChild(menu);
  const paint = () => items.forEach((b, i) => { b.classList.toggle('on', i === sel); b.setAttribute('aria-selected', String(i === sel)); });
  paint();
  items[sel].focus({ preventScroll: true });

  let left = 5;
  let ticking = true;
  count.textContent = t.count + left;
  const timer = setInterval(() => {
    if (!ticking) return;
    left -= 1;
    count.textContent = t.count + left;
    if (left <= 0) { clearInterval(timer); go(); }
  }, 1000);
  const stopCount = () => { if (!ticking) return; ticking = false; clearInterval(timer); count.textContent = ''; };
  // The first touch anywhere on the menu stops the countdown, so a visitor reading it is never booted away.
  root.addEventListener('pointerdown', stopCount);

  let done = false;
  /** Back to the running system without rebooting (Escape, or its own line). */
  function resume() {
    done = true;
    clearInterval(timer);
    window.removeEventListener('keydown', keys, true);
    if (onCancel) { restore(); onCancel(); }
    else if (squeeze) {
      // Power the console back on: the line opens up into the picture again.
      root.classList.add('out');
      squeeze.reverse();
      squeeze.finished.then(restore, restore);
    } else restore();
  }
  function go() {
    if (done) return;
    const s = choices[sel];
    // The running system's own line resumes it, unless it crashed and asked to be restarted (prefer).
    if (s.id === from && prefer !== from) { tone(880, 0.08, { vol: 0.05, type: 'square' }); resume(); return; }
    if (s.soon) {
      stopCount();
      msg.textContent = t.soon;
      tone(330, 0.25, { vol: 0.08, type: 'square' });
      return;
    }
    done = true;
    clearInterval(timer);
    window.removeEventListener('keydown', keys, true);
    tone(880, 0.08, { vol: 0.05, type: 'square' });
    menu.classList.add('out');
    const { id } = s;
    setTimeout(() => {
      if (id !== 'studio') { bootInto(id); return; }
      stat('switch', id);
      location.href = studioHome(lang);
    }, calm() ? 50 : 420);
  }
  function keys(e: KeyboardEvent) {
    if (done || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); e.stopPropagation();
      stopCount();
      sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + choices.length) % choices.length;
      msg.textContent = '';
      paint();
      items[sel].focus({ preventScroll: true });
      tone(1200, 0.03, { vol: 0.03, type: 'square' });
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault(); e.stopPropagation();
      go();
    } else if (e.key === 'Escape') {
      e.preventDefault(); e.stopPropagation();
      resume();
    } else if (e.key !== 'Tab') {
      e.stopPropagation();
    }
  }
  window.addEventListener('keydown', keys, true);
}
