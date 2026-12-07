// What every version's look panel shares, whatever it looks like (XP's Display Properties, Vista's and 7's
// Personalization, 11's Settings): the wallpapers offered, the screen savers, the screen resolution and its
// « keep these settings? », the colour swatches, and the screen-saver dialog of Vista, 7 and 11.
import { msgbox } from '../dialogs';
import type { LookPage } from '../edition';
import { flagSvg, iconImg } from '../icons';
import { getSet, setSet, type Settings } from '../settings';
import type { Ctx } from '../types';
import { esc } from '../util';
import { defaultWall, wallpaperThumb, WALLPAPERS } from '../wallpaper';
import { ED, era, tr, V, WALL_KEY } from '../win';
import type { WM } from '../wm';

export type { LookPage };
const F = (ctx: Ctx) => ctx.D.lang === 'fr';

// ------------------------------------------------------------------ wallpapers
export type WallOption = { id: string; label: string; thumb: string; group: 'windows' | 'projects' | 'mine' };

/** The version's wallpapers, the projects' animated ones, and the visitor's Paint drawing if there is one. */
export function wallOptions(ctx: Ctx): WallOption[] {
  const fr = F(ctx);
  let paint = '';
  try { paint = localStorage.getItem('mmc-xp-paint') || ''; } catch {}
  return [
    ...Object.keys(WALLPAPERS).map((id) => ({ id, label: WALLPAPERS[id].label[ctx.D.lang], thumb: wallpaperThumb(id), group: 'windows' as const })),
    ...ctx.D.wallpapers.map((w) => ({ id: w.id, label: `${w.title} (${fr ? 'animé' : 'animated'})`, thumb: `#000 url(${w.thumb || w.poster}) center / cover no-repeat`, group: 'projects' as const })),
    ...(paint ? [{ id: 'paint', label: fr ? 'Mon dessin (Paint)' : 'My drawing (Paint)', thumb: `#fff url(${paint}) center / contain no-repeat`, group: 'mine' as const }] : []),
  ];
}
/** The desktop's wallpaper, if it is still one of the choices (an older visit may have kept an id that left). */
export function currentWall(ctx: Ctx) {
  let id = '';
  try { id = localStorage.getItem(WALL_KEY) || ''; } catch {}
  return id && wallOptions(ctx).some((o) => o.id === id) ? id : defaultWall();
}
export const wallThumb = (ctx: Ctx, id: string) => wallOptions(ctx).find((o) => o.id === id)?.thumb ?? wallpaperThumb(null);

// ------------------------------------------------------------------ screen savers
/** The screen savers, under the names of the running version. */
export function savers(ctx: Ctx): [Settings['saver'], string][] {
  const fr = F(ctx);
  return [
    ['none', fr ? '(Aucun)' : '(None)'],
    ['pipes', fr ? 'Tuyaux 3D' : '3D Pipes'],
    ['stars', fr ? 'Vol dans l’espace' : 'Starfield'],
    ['mystify', 'Mystify'],
    ['text3d', fr ? 'Texte 3D' : '3D Text'],
    ['slides', tr(era({ xp: { fr: 'Diaporama Mes images', en: 'My Pictures Slideshow' }, vista: { fr: 'Photos', en: 'Photos' } }), fr)],
    ['xp', V.name],
  ];
}
export const saverPreview = () => `<div class="xdp-mon"><div class="xdp-scr xdp-saver">${flagSvg('dsv', 'xdp-saver-flag')}</div><div class="xdp-base"></div></div>`;
export const saverFields = (ctx: Ctx) => {
  const fr = F(ctx);
  const s = getSet();
  return `<fieldset class="xfs"><legend>${fr ? 'Écran de veille' : 'Screen saver'}</legend>
    <div class="xfield"><select data-k="saver" aria-label="${fr ? 'Écran de veille' : 'Screen saver'}">${savers(ctx).map(([v, l]) => `<option value="${v}"${s.saver === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select><button type="button" class="xbtn" data-x="preview">${fr ? 'Aperçu' : 'Preview'}</button></div>
    <div class="xfield">${fr ? 'Délai :' : 'Wait:'} <input type="number" min="1" max="30" value="${s.saverWait}" data-k="saverWait" style="width:52px"> ${fr ? 'minutes' : 'minutes'}</div>
    <div class="xfield">${fr ? 'Texte :' : 'Text:'} <input type="text" maxlength="24" value="${esc(s.saverText)}" data-k="saverText"></div>
  </fieldset>`;
};
export const previewSaver = (ctx: Ctx, body: HTMLElement) => {
  const v = (body.querySelector('[data-k="saver"]') as HTMLSelectElement).value;
  import('./screensavers').then((m) => m.screensaver(ctx, v));
};
export const collectSaver = (body: HTMLElement): Partial<Settings> => {
  const val = (k: string) => (body.querySelector(`[data-k="${k}"]`) as HTMLInputElement | HTMLSelectElement).value;
  return {
    saver: val('saver') as Settings['saver'],
    saverWait: Math.max(1, Math.min(30, Number(val('saverWait')) || 3)),
    saverText: val('saverText').slice(0, 24) || `MMC ${ED.short}`,
  };
};

/** Vista's, 7's and 11's « Screen Saver Settings »: one tab, the monitor, the saver, the wait, the 3D text. */
export async function openSaver(wm: WM, ctx: Ctx) {
  const fr = F(ctx);
  const { sheet } = await import('./settings');
  return sheet(wm, ctx, {
    id: 'saver', title: fr ? 'Paramètres de l’écran de veille' : 'Screen Saver Settings', icon: 'appearance', width: 420, height: 470,
    tabs: [fr ? 'Écran de veille' : 'Screen Saver'],
    panes: [`${saverPreview()}${saverFields(ctx)}<p class="xsp-p"><button type="button" class="xlink" data-x="power">${fr ? 'Modifier les paramètres d’alimentation' : 'Change power settings'}</button></p>`],
    init: (body) => body.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      if (t.closest('[data-x="preview"]')) previewSaver(ctx, body);
      if (t.closest('[data-x="power"]')) msgbox(wm, ctx.S, { title: fr ? 'Options d’alimentation' : 'Power Options', text: fr ? 'Ce PC est toujours branché : il ne se met jamais en veille pendant votre visite.' : 'This PC is always plugged in: it never sleeps while you visit.', icon: 'info' });
    }),
    collect: (body) => collectSaver(body),
  });
}

// ------------------------------------------------------------------ resolution
export const RES: Settings['res'][] = ['800', '1024', '1280'];
export const RES_LABEL: Record<Settings['res'], string> = { '800': '800 × 600', '1024': '1024 × 768', '1280': '1280 × 1024' };

/** The monitor changes mode: the screen goes black, then « Keep these settings? » with a 15-second countdown. */
export async function changeMode(ctx: Ctx, patch: Partial<Settings>) {
  const fr = F(ctx);
  const before: Partial<Settings> = { res: getSet().res, depth: getSet().depth };
  const black = () => new Promise<void>((r) => {
    const b = document.createElement('div');
    b.className = 'xp-modeblack';
    ctx.root.appendChild(b);
    setTimeout(() => { b.remove(); r(); }, 900);
  });
  await black();
  setSet(patch);
  const wm = ctx.wm();
  let left = 15;
  wm.open({
    id: 'mode-confirm',
    title: era({ xp: fr ? 'Paramètres du moniteur' : 'Monitor Settings', vista: fr ? 'Paramètres d’affichage' : 'Display Settings' }),
    icon: 'appearance',
    dialog: true,
    width: 380,
    build: (body, w) => {
      body.classList.add('xmb-body');
      body.innerHTML = `<div class="xmb">${iconImg('question', 32)}<p>${esc(fr ? 'Voulez-vous conserver ces paramètres d’affichage ?' : 'Do you want to keep these display settings?')}<br><br><span data-left></span></p></div><div class="xmb-btns"><button type="button" class="xbtn" data-k="yes">${era({ xp: fr ? 'Oui' : 'Yes', vista: fr ? 'Conserver les modifications' : 'Keep changes' })}</button><button type="button" class="xbtn" data-k="no">${era({ xp: fr ? 'Non' : 'No', vista: fr ? 'Rétablir' : 'Revert' })}</button></div>`;
      const span = body.querySelector('[data-left]') as HTMLElement;
      const paint = () => { span.textContent = fr ? `Rétablissement des paramètres précédents dans ${left} secondes` : `Reverting to previous display settings in ${left} seconds`; };
      paint();
      const t = setInterval(() => { left--; paint(); if (left <= 0) { clearInterval(t); revert(); } }, 1000);
      const revert = async () => { clearInterval(t); w.close(); await black(); setSet(before); };
      body.addEventListener('click', (e) => {
        const k = (e.target as HTMLElement).closest<HTMLElement>('[data-k]')?.dataset.k;
        if (k === 'yes') { clearInterval(t); w.close(); }
        else if (k === 'no') revert();
      });
      w.opts.onClose = () => clearInterval(t);
    },
  });
}
export const resFields = (ctx: Ctx) => {
  const fr = F(ctx);
  const s = getSet();
  return `<fieldset class="xfs"><legend>${fr ? 'Résolution' : 'Resolution'}</legend><div class="xfield">${fr ? 'Faible' : 'Low'} <input type="range" min="0" max="2" step="1" value="${RES.indexOf(s.res)}" data-k="res" aria-label="${fr ? 'Résolution' : 'Resolution'}"> ${fr ? 'Élevée' : 'High'}</div><p class="xdp-reslabel" data-reslabel>${RES_LABEL[s.res]} pixels</p></fieldset>
    <fieldset class="xfs"><legend>${fr ? 'Couleurs' : 'Colors'}</legend><select data-k="depth" aria-label="${fr ? 'Couleurs' : 'Colors'}"><option value="16"${s.depth === '16' ? ' selected' : ''}>${fr ? 'Moyenne (16 bits)' : 'Medium (16 bit)'}</option><option value="32"${s.depth === '32' ? ' selected' : ''}>${fr ? 'Optimale (32 bits)' : 'Highest (32 bit)'}</option></select><div class="xdp-depth"></div></fieldset>`;
};
export const wireRes = (body: HTMLElement, on: (r: Settings['res']) => void) => {
  const r = body.querySelector('[data-k="res"]') as HTMLInputElement;
  r.addEventListener('input', () => { const v = RES[Number(r.value)]; (body.querySelector('[data-reslabel]') as HTMLElement).textContent = `${RES_LABEL[v]} pixels`; on(v); });
};

/** Vista's « Display Settings » and 7's « Screen Resolution »: the monitor, the resolution, the colours. */
export async function openResolution(wm: WM, ctx: Ctx) {
  const fr = F(ctx);
  const { sheet } = await import('./settings');
  let res = getSet().res;
  return sheet(wm, ctx, {
    id: 'resolution', icon: 'appearance', width: 430, height: 470,
    title: tr(era({ xp: { fr: 'Paramètres d’affichage', en: 'Display Settings' }, seven: { fr: 'Résolution d’écran', en: 'Screen Resolution' } }), fr),
    tabs: [fr ? 'Moniteur' : 'Monitor'],
    panes: [`<div class="xdp-mon"><div class="xdp-scr" data-scr><b class="xdp-one">1</b></div><div class="xdp-base"></div></div><p class="xsp-p">${fr ? '1. Moniteur générique Plug-and-Play sur carte MMC Graphics' : '1. Generic PnP Monitor on MMC Graphics'}</p>${resFields(ctx)}`],
    init: (body) => {
      const scr = body.querySelector<HTMLElement>('[data-scr]');
      if (scr) scr.style.background = wallThumb(ctx, currentWall(ctx));
      wireRes(body, (r) => { res = r; });
    },
    collect: (body) => {
      const depth = (body.querySelector('[data-k="depth"]') as HTMLSelectElement).value as Settings['depth'];
      if (res !== getSet().res || depth !== getSet().depth) setTimeout(() => changeMode(ctx, { res, depth }), 50);
    },
  });
}

// ------------------------------------------------------------------ colours
/** The edition's colour swatches; `sel` is the chosen one. */
export const swatches = (ctx: Ctx, sel: string, cls = 'lk-sw') =>
  `<div class="${cls}s" role="radiogroup">${ED.appearance.colors.map((c) => `<button type="button" class="${cls}" role="radio" data-c="${c.id}" aria-checked="${c.id === sel}" title="${esc(tr(c.label, F(ctx)))}" aria-label="${esc(tr(c.label, F(ctx)))}" style="--c:${c.color}"></button>`).join('')}</div>`;
export const pickSwatch = (root: HTMLElement, id: string) => root.querySelectorAll<HTMLElement>('[data-c]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.c === id)));

