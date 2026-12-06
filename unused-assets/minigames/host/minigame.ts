// Mini-game host: full-screen overlay with a title bar, the game, then a result screen (best score, replay).
// A first win earns the visitor a player trophy. Each game is loaded only when opened.
import type { MiniGame, MiniGameResult, MountMiniGame } from './games/types';
import { sfx, unlock } from './sound';
import { modal, reduced } from './ui';
import { trophyToast } from './trophies';

// Only delivered, tested games are listed here (a game being written must never break the site's build).
// Keep in sync with `ready` in src/data/minigames.ts.
const modules: Record<string, () => Promise<{ default: MountMiniGame }>> = {
  'cyber-cv': () => import('./games/cyber-cv'),
  'guess-the-flag': () => import('./games/guess-the-flag'),
  'the-landlord': () => import('./games/the-landlord'),
};
const KEY = 'mmc-mg';
type Saved = Record<string, { best: number; won: boolean }>;
const read = (): Saved => {
  try { const v = JSON.parse(localStorage.getItem(KEY) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; }
};
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export const hasMiniGame = (slug: string) => !!modules[slug];

type UI = { mgBest: string; mgWin: string; mgOver: string; mgAgain: string; mgBack: string; mgTrophy: string; mgTrophyText: string; mgLoading: string; quit: string };

export async function openMiniGame(o: { slug: string; title: string; lang: 'fr' | 'en'; accent: string; ui: UI }) {
  const load = modules[o.slug];
  if (!load || document.querySelector('.mg')) return;
  const ui = o.ui;
  const el = document.createElement('div');
  el.className = 'mg';
  el.style.setProperty('--accent', o.accent);
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', o.title);
  const best = () => read()[o.slug]?.best ?? 0;
  el.innerHTML = `<header class="mg-bar"><b>${esc(o.title)}</b><span class="mg-best" data-mg-best>${best() ? `${esc(ui.mgBest)} · ${best()}` : ''}</span><button class="tool" type="button" data-mg-close aria-label="${esc(ui.quit)}" title="${esc(ui.quit)}"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></button></header>
    <div class="mg-root"><p class="mg-loading">${esc(ui.mgLoading)}</p></div>
    <div class="mg-res" hidden></div>`;
  document.body.appendChild(el);
  document.documentElement.classList.add('mg-on');
  const release = modal(el);
  const root = el.querySelector('.mg-root') as HTMLElement;
  const res = el.querySelector('.mg-res') as HTMLElement;
  unlock(); sfx.open();
  requestAnimationFrame(() => el.classList.add('on'));

  let game: MiniGame | null = null;
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    try { game?.destroy(); } catch {}
    game = null;
    sfx.back();
    el.classList.remove('on');
    setTimeout(() => { el.remove(); document.documentElement.classList.remove('mg-on'); release(); }, reduced() ? 0 : 260);
  };

  const showResult = (r: MiniGameResult) => {
    const saved = read();
    const prev = saved[o.slug] ?? { best: 0, won: false };
    const firstWin = r.won && !prev.won;
    saved[o.slug] = { best: Math.max(prev.best, r.score), won: prev.won || r.won };
    try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch {}
    const bestEl = el.querySelector('[data-mg-best]');
    if (bestEl) bestEl.textContent = `${ui.mgBest} · ${saved[o.slug].best}`;
    res.innerHTML = `<div class="mg-card${r.won ? ' won' : ''}"><small>${esc(o.title)}</small><h2>${esc(r.won ? ui.mgWin : ui.mgOver)}</h2><p class="mg-label">${esc(r.label)}</p>
      <p class="mg-score"><b>${r.score}</b><span>${esc(ui.mgBest)} · ${saved[o.slug].best}</span></p>
      <div class="mg-actions"><button class="btn-play" type="button" data-mg-again>${esc(ui.mgAgain)}</button><button class="btn-more" type="button" data-mg-back>${esc(ui.mgBack)}</button></div></div>`;
    res.hidden = false;
    requestAnimationFrame(() => res.classList.add('on'));
    r.won ? sfx.ok() : sfx.back();
    (res.querySelector('[data-mg-again]') as HTMLElement).focus({ preventScroll: true });
    res.querySelector('[data-mg-again]')!.addEventListener('click', start);
    res.querySelector('[data-mg-back]')!.addEventListener('click', close);
    if (firstWin) setTimeout(() => trophyToast({ tier: 'bronze', label: ui.mgTrophy, name: o.title, text: ui.mgTrophyText }), 500);
  };

  async function start() {
    try { game?.destroy(); } catch {}
    game = null;
    res.hidden = true; res.classList.remove('on'); res.innerHTML = '';
    root.innerHTML = '';
    let ended = false;
    try {
      const mod = await load();
      if (closed) return;
      game = mod.default({
        lang: o.lang, root, accent: o.accent, reduced: reduced(),
        onEnd: (r) => { if (ended || closed) return; ended = true; showResult(r); },
      });
    } catch {
      root.innerHTML = '';
      close();
    }
  }

  el.querySelector('[data-mg-close]')!.addEventListener('click', close);
  // The game never handles Escape: here it quits (a controller's B arrives as Escape).
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    e.stopPropagation();
  });
  await start();
}
