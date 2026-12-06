// The Control Panel (classic view, or the categories) and its applets. Every setting really changes the system
// and is kept between visits (settings.ts): Display (themes, wallpaper, screen saver, appearance, resolution with
// the 15-second « keep these settings? »), Mouse, Sounds, Date and Time, Taskbar and Start Menu, Folder Options,
// Add or Remove Programs, User Accounts, Network Connections, and the Task Manager.
import { isMuted, setMuted, setVolume } from '../../../scripts/sound';
import { msgbox } from '../dialogs';
import { flagSvg, iconImg } from '../icons';
import { real } from '../real';
import { getSet, setSet, type Settings } from '../settings';
import { xsnd } from '../sounds';
import type { Ctx } from '../types';
import { esc, tabs, wireTabs, winDate, WIN_YEAR } from '../util';
import { defaultWall, wallpaperThumb, WALLPAPERS } from '../wallpaper';
import { V, WALL_KEY } from '../win';
import type { Win, WM } from '../wm';
import { pane, paneLink } from './project';

const fr = (ctx: Ctx) => ctx.D.lang === 'fr';
const sheetBtns = (ok: string, cancel: string, apply?: string) =>
  `<div class="xsheet-btns"><button type="button" class="xbtn" data-a="ok">${esc(ok)}</button><button type="button" class="xbtn" data-a="cancel">${esc(cancel)}</button>${apply ? `<button type="button" class="xbtn" data-a="apply">${esc(apply)}</button>` : ''}</div>`;
export const check = (key: string, label: string, on: boolean) => `<label class="xchk"><input type="checkbox" data-k="${key}"${on ? ' checked' : ''}> ${esc(label)}</label>`;

/** A property sheet: tabs, OK / Cancel / Apply. `collect` returns the settings to save. */
export function sheet(wm: WM, ctx: Ctx, o: { id: string; title: string; icon: string; tabs: string[]; panes: string[]; width?: number; height?: number; collect?: (body: HTMLElement) => Partial<Settings> | void; init?: (body: HTMLElement, win: Win) => void }) {
  const F = fr(ctx);
  return wm.open({
    id: o.id,
    title: o.title,
    icon: o.icon,
    width: o.width ?? 420,
    height: o.height ?? 500,
    resizable: false,
    cls: 'xw-sheet',
    build: (body, win) => {
      body.innerHTML = `<div class="xsheet">${tabs(o.tabs, o.panes)}</div>${sheetBtns('OK', F ? 'Annuler' : 'Cancel', o.collect ? (F ? 'Appliquer' : 'Apply') : undefined)}`;
      wireTabs(body);
      o.init?.(body, win);
      // « Appliquer » stays greyed until something in the sheet changes, as on XP
      const apply = body.querySelector<HTMLButtonElement>('[data-a="apply"]');
      if (apply) apply.disabled = true;
      const dirty = () => { if (apply) apply.disabled = false; };
      body.addEventListener('input', dirty);
      body.addEventListener('change', dirty);
      body.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        const a = t.closest<HTMLElement>('[data-a]')?.dataset.a;
        if (!a) { if (t.closest('.xsheet') && !t.closest('[role="tab"]') && t.closest('button, li, [data-k], [data-w], [data-v]')) dirty(); return; }
        if (a === 'ok' || a === 'apply') { const p = o.collect?.(body); if (p) setSet(p); }
        if (a === 'apply' && apply) apply.disabled = true;
        if (a !== 'apply') win.close();
      });
    },
  });
}

// ------------------------------------------------------------------ Control Panel
export function openControl(wm: WM, ctx: Ctx) {
  const { S } = ctx;
  const F = fr(ctx);
  const applets: [string, string, string][] = F
    ? [
        ['appearance', 'Affichage', 'display'], ['mouse', 'Souris', 'mouse'], ['sound', 'Sons et périphériques audio', 'sounds'],
        ['clock', 'Date et heure', 'datetime'], ['taskbarProps', 'Barre des tâches et menu Démarrer', 'taskbarprops'], ['folderOpts', 'Options des dossiers', 'folderopts'],
        ['addremove', 'Ajout/Suppression de programmes', 'addremove'], ['users', 'Comptes d’utilisateurs', 'users'], ['netconn', 'Connexions réseau', 'netconn'],
        ['sysinfo', 'Système', 'sysprops'], ['region', 'Options régionales et linguistiques', 'lang'], ['update', 'Windows Update', 'update'],
        ['switchOs', 'Changer de système', 'switchos'],
      ]
    : [
        ['appearance', 'Display', 'display'], ['mouse', 'Mouse', 'mouse'], ['sound', 'Sounds and Audio Devices', 'sounds'],
        ['clock', 'Date and Time', 'datetime'], ['taskbarProps', 'Taskbar and Start Menu', 'taskbarprops'], ['folderOpts', 'Folder Options', 'folderopts'],
        ['addremove', 'Add or Remove Programs', 'addremove'], ['users', 'User Accounts', 'users'], ['netconn', 'Network Connections', 'netconn'],
        ['sysinfo', 'System', 'sysprops'], ['region', 'Regional and Language Options', 'lang'], ['update', 'Windows Update', 'update'],
        ['switchOs', 'Switch system', 'switchos'],
      ];
  const cats: [string, string, string][] = F
    ? [['appearance', 'Apparence et thèmes', 'display'], ['sound', 'Sons, voix et périphériques audio', 'sounds'], ['region', 'Options régionales, de date, d’heure et de langue', 'datetime'], ['users', 'Comptes d’utilisateurs', 'users'], ['perf', 'Performances et maintenance', 'sysprops'], ['addremove', 'Ajouter ou supprimer des programmes', 'addremove'], ['netconn', 'Connexions réseau et Internet', 'netconn'], ['switchOs', 'Changer de système', 'switchos']]
    : [['appearance', 'Appearance and Themes', 'display'], ['sound', 'Sounds, Speech, and Audio Devices', 'sounds'], ['region', 'Date, Time, Language, and Regional Options', 'datetime'], ['users', 'User Accounts', 'users'], ['perf', 'Performance and Maintenance', 'sysprops'], ['addremove', 'Add or Remove Programs', 'addremove'], ['netconn', 'Network and Internet Connections', 'netconn'], ['switchOs', 'Switch system', 'switchos']];
  let classic = true;
  return wm.open({
    id: 'control',
    title: S.controlPanel,
    icon: 'control',
    width: 760,
    height: 520,
    cls: 'xw-app',
    build: (body) => {
      const paint = () => {
        body.innerHTML = `<div class="xw-menu">${[S.file, S.edit, S.view, S.favorites, S.tools, S.helpMenu].map((m) => `<span>${esc(m)}</span>`).join('')}</div>
          <div class="xw-split">
            <aside class="xtp">${pane(S.controlPanel, paneLink('control', classic ? (F ? 'Basculer vers l’affichage des catégories' : 'Switch to Category View') : (F ? 'Basculer vers l’affichage classique' : 'Switch to Classic View'), 'data-x="toggle"'))}${pane(F ? 'Voir aussi' : 'See Also', paneLink('update', 'Windows Update', 'data-t="update"') + paneLink('help', S.help, 'data-t="help"'))}</aside>
            ${classic
              ? `<div class="xw-doc xcp-classic">${applets.map(([i, l, t]) => `<button type="button" class="xcp-a" data-t="${t}">${iconImg(i, 32)}<span>${esc(l)}</span></button>`).join('')}</div>`
              : `<div class="xw-doc xcp"><h2>${esc(F ? 'Choisissez une catégorie' : 'Pick a category')}</h2><div class="xcp-grid">${cats.map(([i, l, t]) => `<button type="button" class="xcp-c" data-t="${t}">${iconImg(i, 40)}<span>${esc(l)}</span></button>`).join('')}</div></div>`}
          </div>
          <div class="xw-status"><span>${S.items(classic ? applets.length : cats.length)}</span></div>`;
      };
      paint();
      body.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        if (t.closest('[data-x="toggle"]')) { classic = !classic; paint(); return; }
        const target = t.closest<HTMLElement>('[data-t]')?.dataset.t;
        if (target) ctx.open(target);
      });
    },
  });
}

// ------------------------------------------------------------------ Display
const RES: Settings['res'][] = ['800', '1024', '1280'];
const RES_LABEL: Record<Settings['res'], string> = { '800': '800 × 600', '1024': '1024 × 768', '1280': '1280 × 1024' };

/** The monitor changes mode: the screen goes black, then « Keep these settings? » with a 15-second countdown. */
async function changeMode(ctx: Ctx, patch: Partial<Settings>) {
  const F = fr(ctx);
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
  const win = wm.open({
    id: 'mode-confirm',
    title: F ? 'Paramètres du moniteur' : 'Monitor Settings',
    icon: 'appearance',
    dialog: true,
    width: 380,
    build: (body, w) => {
      body.classList.add('xmb-body');
      body.innerHTML = `<div class="xmb">${iconImg('question', 32)}<p>${esc(F ? 'Votre bureau a été reconfiguré. Voulez-vous conserver ces paramètres ?' : 'Your desktop has been reconfigured. Do you want to keep these settings?')}<br><br><span data-left></span></p></div><div class="xmb-btns"><button type="button" class="xbtn" data-k="yes">${F ? 'Oui' : 'Yes'}</button><button type="button" class="xbtn" data-k="no">${F ? 'Non' : 'No'}</button></div>`;
      const span = body.querySelector('[data-left]') as HTMLElement;
      const paint = () => { span.textContent = F ? `Rétablissement des paramètres précédents dans ${left} secondes` : `Reverting in ${left} seconds`; };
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
  void win;
}

export function openDisplay(wm: WM, ctx: Ctx) {
  const F = fr(ctx);
  const s = getSet();
  const T = F
    ? { title: 'Propriétés de Affichage', tabs: ['Thèmes', 'Bureau', 'Écran de veille', 'Apparence', 'Paramètres'], theme: 'Un thème est un arrière-plan avec un ensemble de sons, d’icônes et d’autres éléments pour personnaliser votre ordinateur.', themeName: `${V.name} (Édition MMC)`, bg: 'Arrière-plan :', animated: 'animé', mine: 'Mon dessin (Paint)', saver: 'Écran de veille', wait: 'Délai :', minutes: 'minutes', preview: 'Aperçu', settings: 'Paramètres', text: 'Texte :', style: 'Fenêtres et boutons :', styleXp: 'Style Windows XP', styleClassic: 'Style Windows classique', scheme: 'Jeu de couleurs :', blue: 'Par défaut (bleu)', olive: 'Vert olive', silver: 'Argent', effects: 'Effets…', smooth: 'Utiliser la méthode suivante pour lisser les bords des polices écran : ClearType', res: 'Résolution de l’écran', less: 'Moins', more: 'Plus', depth: 'Qualité couleur', d16: 'Moyenne (16 bits)', d32: 'Optimale (32 bits)', pixels: 'pixels', none: '(Aucun)' }
    : { title: 'Display Properties', tabs: ['Themes', 'Desktop', 'Screen Saver', 'Appearance', 'Settings'], theme: 'A theme is a background plus a set of sounds, icons, and other elements to help you personalize your computer.', themeName: `${V.name} (MMC Edition)`, bg: 'Background:', animated: 'animated', mine: 'My drawing (Paint)', saver: 'Screen saver', wait: 'Wait:', minutes: 'minutes', preview: 'Preview', settings: 'Settings', text: 'Text:', style: 'Windows and buttons:', styleXp: 'Windows XP style', styleClassic: 'Windows Classic style', scheme: 'Color scheme:', blue: 'Default (blue)', olive: 'Olive Green', silver: 'Silver', effects: 'Effects…', smooth: 'Use the following method to smooth edges of screen fonts: ClearType', res: 'Screen resolution', less: 'Less', more: 'More', depth: 'Color quality', d16: 'Medium (16 bit)', d32: 'Highest (32 bit)', pixels: 'pixels', none: '(None)' };
  const savers: [Settings['saver'], string][] = F
    ? [['none', T.none], ['pipes', 'Tuyaux 3D'], ['stars', 'Vol dans l’espace'], ['mystify', 'Mystify'], ['text3d', 'Texte 3D'], ['slides', 'Diaporama Mes images'], ['xp', V.name]]
    : [['none', T.none], ['pipes', '3D Pipes'], ['stars', 'Starfield'], ['mystify', 'Mystify'], ['text3d', '3D Text'], ['slides', 'My Pictures Slideshow'], ['xp', V.name]];
  let wall = defaultWall();
  try { wall = localStorage.getItem(WALL_KEY) || defaultWall(); } catch {}
  let hasPaint = false;
  try { hasPaint = !!localStorage.getItem('mmc-xp-paint'); } catch {}
  const options = [
    ...Object.entries(WALLPAPERS).map(([id, w]) => ({ id, label: w.label[ctx.D.lang] })),
    ...ctx.D.wallpapers.map((w) => ({ id: w.id, label: `${w.title} (${T.animated})` })),
    ...(hasPaint ? [{ id: 'paint', label: T.mine }] : []),
  ];
  const thumb = (id: string) => {
    const v = ctx.D.wallpapers.find((w) => w.id === id);
    if (v) return `#000 url(${v.thumb}) center / cover no-repeat`;
    if (id === 'paint') { try { return `#fff url(${localStorage.getItem('mmc-xp-paint')}) center / contain no-repeat`; } catch { return '#fff'; } }
    return wallpaperThumb(id);
  };
  const mon = (inner = '') => `<div class="xdp-mon"><div class="xdp-scr" data-scr>${inner}</div><div class="xdp-base"></div></div>`;
  let pick = wall;
  let res = s.res;
  return sheet(wm, ctx, {
    id: 'display', title: T.title, icon: 'appearance', tabs: T.tabs, width: 430, height: 540,
    panes: [
      `<p class="xsp-p">${esc(T.theme)}</p><label class="xfield">${esc(T.tabs[0])} : <select disabled><option>${esc(T.themeName)}</option></select></label>${mon()}`,
      `${mon()}<label class="xfield-l">${esc(T.bg)}</label><ul class="xlist" role="listbox">${options.map((o) => `<li role="option" tabindex="0" data-wall="${o.id}"${o.id === wall ? ' class="sel" aria-selected="true"' : ''}>${iconImg('image', 16)}${esc(o.label)}</li>`).join('')}</ul>`,
      `<div class="xdp-mon"><div class="xdp-scr xdp-saver">${flagSvg('dsv', 'xdp-saver-flag')}</div><div class="xdp-base"></div></div>
       <fieldset class="xfs"><legend>${esc(T.saver)}</legend>
         <div class="xfield"><select data-k="saver">${savers.map(([v, l]) => `<option value="${v}"${s.saver === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select><button type="button" class="xbtn" data-x="preview">${esc(T.preview)}</button></div>
         <div class="xfield">${esc(T.wait)} <input type="number" min="1" max="30" value="${s.saverWait}" data-k="saverWait" style="width:52px"> ${esc(T.minutes)}</div>
         <div class="xfield">${esc(T.text)} <input type="text" maxlength="24" value="${esc(s.saverText)}" data-k="saverText"></div>
       </fieldset>`,
      `${mon(`<div class="xdp-win"><i></i><b></b></div>`)}
       <label class="xfield">${esc(T.style)} <select data-k="style"><option value="xp"${s.theme !== 'classic' ? ' selected' : ''}>${esc(T.styleXp)}</option><option value="classic"${s.theme === 'classic' ? ' selected' : ''}>${esc(T.styleClassic)}</option></select></label>
       <label class="xfield">${esc(T.scheme)} <select data-k="scheme"${s.theme === 'classic' ? ' disabled' : ''}><option value="blue"${s.theme === 'blue' ? ' selected' : ''}>${esc(T.blue)}</option><option value="olive"${s.theme === 'olive' ? ' selected' : ''}>${esc(T.olive)}</option><option value="silver"${s.theme === 'silver' ? ' selected' : ''}>${esc(T.silver)}</option></select></label>
       ${check('smooth', T.smooth, s.smooth === 'cleartype')}`,
      `${mon()}<div class="xdp-res"><fieldset class="xfs"><legend>${esc(T.res)}</legend><div class="xfield">${esc(T.less)} <input type="range" min="0" max="2" step="1" value="${RES.indexOf(s.res)}" data-k="res"> ${esc(T.more)}</div><p class="xdp-reslabel" data-reslabel>${RES_LABEL[s.res]} ${esc(T.pixels)}</p></fieldset>
       <fieldset class="xfs"><legend>${esc(T.depth)}</legend><select data-k="depth"><option value="16"${s.depth === '16' ? ' selected' : ''}>${esc(T.d16)}</option><option value="32"${s.depth === '32' ? ' selected' : ''}>${esc(T.d32)}</option></select><div class="xdp-depth"></div></fieldset></div>`,
    ],
    init: (body) => {
      const paint = () => body.querySelectorAll<HTMLElement>('[data-scr]').forEach((x) => { x.style.background = thumb(pick); });
      paint();
      body.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        const li = t.closest<HTMLElement>('[data-wall]');
        if (li) { pick = li.dataset.wall!; body.querySelectorAll('[data-wall]').forEach((x) => { x.classList.toggle('sel', x === li); x.setAttribute('aria-selected', String(x === li)); }); paint(); }
        if (t.closest('[data-x="preview"]')) {
          const v = (body.querySelector('[data-k="saver"]') as HTMLSelectElement).value;
          import('./screensavers').then((m) => m.screensaver(ctx, v));
        }
      });
      const style = body.querySelector('[data-k="style"]') as HTMLSelectElement;
      const scheme = body.querySelector('[data-k="scheme"]') as HTMLSelectElement;
      style.addEventListener('change', () => { scheme.disabled = style.value === 'classic'; });
      const r = body.querySelector('[data-k="res"]') as HTMLInputElement;
      r.addEventListener('input', () => { res = RES[Number(r.value)]; (body.querySelector('[data-reslabel]') as HTMLElement).textContent = `${RES_LABEL[res]} ${T.pixels}`; });
    },
    collect: (body) => {
      const val = (k: string) => (body.querySelector(`[data-k="${k}"]`) as HTMLInputElement | HTMLSelectElement).value;
      const style = val('style');
      const theme = (style === 'classic' ? 'classic' : val('scheme')) as Settings['theme'];
      ctx.setWallpaper(pick);
      const depth = val('depth') as Settings['depth'];
      const patch: Partial<Settings> = {
        theme,
        saver: val('saver') as Settings['saver'],
        saverWait: Math.max(1, Math.min(30, Number(val('saverWait')) || 3)),
        saverText: val('saverText').slice(0, 24) || 'MMC XP',
        smooth: (body.querySelector('[data-k="smooth"]') as HTMLInputElement).checked ? 'cleartype' : 'pixel',
      };
      if (res !== getSet().res || depth !== getSet().depth) setTimeout(() => changeMode(ctx, { res, depth }), 50);
      return patch;
    },
  });
}

// ------------------------------------------------------------------ Mouse
export function openMouse(wm: WM, ctx: Ctx) {
  const F = fr(ctx);
  const s = getSet();
  const T = F
    ? { title: 'Propriétés de Souris', tabs: ['Boutons', 'Pointeurs', 'Options du pointeur'], speed: 'Vitesse du double-clic', slow: 'Lente', fast: 'Rapide', test: 'Double-cliquez sur le dossier pour tester votre paramètre. Si le dossier ne s’ouvre ou ne se ferme pas, essayez un paramètre plus lent.', scheme: 'Modèle :', xp: 'Windows par défaut (modèle système)', large: 'Windows standard (grand)', system: 'Aucun (pointeurs du navigateur)', trails: 'Afficher les traînées du pointeur', short: 'Courtes', long: 'Longues', ctrl: 'Afficher l’emplacement du pointeur lorsque j’appuie sur CTRL', vis: 'Visibilité' }
    : { title: 'Mouse Properties', tabs: ['Buttons', 'Pointers', 'Pointer Options'], speed: 'Double-click speed', slow: 'Slow', fast: 'Fast', test: 'Double-click the folder to test your setting. If the folder does not open or close, try using a slower setting.', scheme: 'Scheme:', xp: 'Windows Default (system scheme)', large: 'Windows Standard (large)', system: 'None (browser pointers)', trails: 'Display pointer trails', short: 'Short', long: 'Long', ctrl: 'Show location of pointer when I press the CTRL key', vis: 'Visibility' };
  return sheet(wm, ctx, {
    id: 'mouse', title: T.title, icon: 'mouse', tabs: T.tabs,
    panes: [
      `<fieldset class="xfs"><legend>${esc(T.speed)}</legend><p class="xsp-p">${esc(T.test)}</p><div class="xmouse-test"><button type="button" class="xmouse-folder" data-test>${iconImg('folder', 32)}</button><div class="xfield">${esc(T.slow)} <input type="range" min="200" max="900" step="50" value="${1100 - s.dblclick}" data-k="dbl"> ${esc(T.fast)}</div></div></fieldset>`,
      `<label class="xfield">${esc(T.scheme)} <select data-k="cursors"><option value="xp"${s.cursors === 'xp' ? ' selected' : ''}>${esc(T.xp)}</option><option value="large"${s.cursors === 'large' ? ' selected' : ''}>${esc(T.large)}</option><option value="system"${s.cursors === 'system' ? ' selected' : ''}>${esc(T.system)}</option></select></label><div class="xmouse-cur"></div>`,
      `<fieldset class="xfs"><legend>${esc(T.vis)}</legend>${check('trailsOn', T.trails, s.trails > 0)}<div class="xfield">${esc(T.short)} <input type="range" min="2" max="8" value="${s.trails || 5}" data-k="trails"> ${esc(T.long)}</div>${check('ctrl', T.ctrl, s.ctrlLocate)}</fieldset>`,
    ],
    init: (body) => {
      // the test folder: opens and closes on a double-click at the chosen speed
      const f = body.querySelector('[data-test]') as HTMLElement;
      let last = 0;
      f.addEventListener('click', () => {
        const limit = 1100 - Number((body.querySelector('[data-k="dbl"]') as HTMLInputElement).value);
        const now = performance.now();
        if (now - last < limit) { f.classList.toggle('open'); f.innerHTML = iconImg(f.classList.contains('open') ? 'docs' : 'folder', 32); last = 0; }
        else last = now;
      });
    },
    collect: (body) => {
      const q = (k: string) => body.querySelector(`[data-k="${k}"]`) as HTMLInputElement;
      return {
        dblclick: 1100 - Number(q('dbl').value),
        cursors: (body.querySelector('[data-k="cursors"]') as HTMLSelectElement).value as Settings['cursors'],
        trails: q('trailsOn').checked ? Number(q('trails').value) : 0,
        ctrlLocate: q('ctrl').checked,
      };
    },
  });
}

// ------------------------------------------------------------------ Sounds
export function openSounds(wm: WM, ctx: Ctx) {
  const F = fr(ctx);
  const s = getSet();
  const T = F
    ? { title: 'Propriétés de Sons et périphériques audio', tabs: ['Volume', 'Sons'], vol: 'Volume du périphérique', low: 'Faible', high: 'Élevé', mute: 'Muet', scheme: 'Modèle de sons :', def: 'Windows par défaut', none: 'Aucun son', events: 'Événements du programme :', play: 'Tester' }
    : { title: 'Sounds and Audio Devices Properties', tabs: ['Volume', 'Sounds'], vol: 'Device volume', low: 'Low', high: 'High', mute: 'Mute', scheme: 'Sound scheme:', def: 'Windows Default', none: 'No Sounds', events: 'Program events:', play: 'Play' };
  const events: [string, keyof typeof xsnd][] = F
    ? [['Démarrer Windows', 'startup'], ['Quitter Windows', 'shutdown'], ['Ouverture de session', 'logon'], ['Arrêt critique', 'error'], ['Exclamation', 'exclamation'], ['Astérisque', 'ding'], ['Notification', 'notify'], ['Nouveau courrier', 'mail'], ['Vider la Corbeille', 'crumple'], ['Connexion d’un périphérique', 'usbIn'], ['Déconnexion d’un périphérique', 'usbOut'], ['Tâche terminée (Tada)', 'tada']]
    : [['Start Windows', 'startup'], ['Exit Windows', 'shutdown'], ['Windows Logon', 'logon'], ['Critical Stop', 'error'], ['Exclamation', 'exclamation'], ['Asterisk', 'ding'], ['Notify', 'notify'], ['New Mail Notification', 'mail'], ['Empty Recycle Bin', 'crumple'], ['Device Connect', 'usbIn'], ['Device Disconnect', 'usbOut'], ['Task completed (Tada)', 'tada']];
  return sheet(wm, ctx, {
    id: 'sounds', title: T.title, icon: 'sound', tabs: T.tabs,
    panes: [
      `<div class="xpr-head">${iconImg('sound', 32)}<b>MMC Audio (Web Audio)</b></div><fieldset class="xfs"><legend>${esc(T.vol)}</legend><div class="xfield">${esc(T.low)} <input type="range" min="0" max="100" value="${s.volume}" data-k="volume"> ${esc(T.high)}</div>${check('mute', T.mute, isMuted())}</fieldset>`,
      `<label class="xfield">${esc(T.scheme)} <select data-k="sounds"><option value="default"${s.sounds === 'default' ? ' selected' : ''}>${esc(T.def)}</option><option value="none"${s.sounds === 'none' ? ' selected' : ''}>${esc(T.none)}</option></select></label><label class="xfield-l">${esc(T.events)}</label><ul class="xlist xsnd-list">${events.map(([l, k]) => `<li><span>${iconImg('sound', 16)}${esc(l)}</span><button type="button" class="xbtn xbtn-s" data-play="${k}">▶ ${esc(T.play)}</button></li>`).join('')}</ul>`,
    ],
    init: (body) => {
      body.addEventListener('click', (e) => {
        const k = (e.target as HTMLElement).closest<HTMLElement>('[data-play]')?.dataset.play as keyof typeof xsnd | undefined;
        if (k) (xsnd[k] as () => void)();
      });
      (body.querySelector('[data-k="volume"]') as HTMLInputElement).addEventListener('input', (e) => setVolume(Number((e.target as HTMLInputElement).value) / 100));
    },
    collect: (body) => {
      const vol = Number((body.querySelector('[data-k="volume"]') as HTMLInputElement).value);
      setVolume(vol / 100);
      setMuted((body.querySelector('[data-k="mute"]') as HTMLInputElement).checked);
      return { volume: vol, sounds: (body.querySelector('[data-k="sounds"]') as HTMLSelectElement).value as Settings['sounds'] };
    },
  });
}

// ------------------------------------------------------------------ Date and Time
// Each Windows lives in its year (XP 2005…). The year is the one field that can be changed: OK travels through the
// time tunnel, on the same page, to the Windows of that year (Vista 2007, 7 2009, 11 2021…) or to the console (2026).
export function openDateTime(wm: WM, ctx: Ctx) {
  const F = fr(ctx);
  const lang = ctx.D.lang;
  const T = F
    ? { title: 'Propriétés de Date et heure', tabs: ['Date et heure', 'Fuseau horaire', 'Temps Internet'], date: 'Date', time: 'Heure', zone: 'Fuseau horaire', dst: 'Ajuster l’horloge pour l’observation automatique de l’heure d’été', sync: 'Synchroniser automatiquement avec un serveur de temps Internet', server: 'Serveur :', now: 'Mettre à jour', synced: 'L’heure a été synchronisée avec time.mohamedmelekchtourou.com le', year: 'Année', hint: `Changez l’année puis OK : ${V.name} voyage dans le temps.` }
    : { title: 'Date and Time Properties', tabs: ['Date & Time', 'Time Zone', 'Internet Time'], date: 'Date', time: 'Time', zone: 'Time zone', dst: 'Automatically adjust clock for daylight saving changes', sync: 'Automatically synchronize with an Internet time server', server: 'Server:', now: 'Update Now', synced: 'The time has been successfully synchronized with time.mohamedmelekchtourou.com on', year: 'Year', hint: `Change the year, then OK: ${V.name} travels in time.` };
  const now = winDate();
  const month = new Intl.DateTimeFormat(lang, { month: 'long' }).format(now);
  const wd = [...Array(7)].map((_, i) => new Intl.DateTimeFormat(lang, { weekday: 'narrow' }).format(new Date(2024, 0, 1 + i)));
  // the month's grid in a given year (it changes with the year: the weekdays move)
  const grid = (y: number) => {
    const first = new Date(y, now.getMonth(), 1);
    const days = new Date(y, now.getMonth() + 1, 0).getDate();
    const offset = (first.getDay() + 6) % 7;
    return `${wd.map((d) => `<b>${d}</b>`).join('')}${'<i></i>'.repeat(offset)}${[...Array(days)].map((_, i) => `<span${i + 1 === now.getDate() ? ' class="on"' : ''}>${i + 1}</span>`).join('')}`;
  };
  const cal = `<div class="xcal"><div class="xcal-h"><select disabled><option>${esc(month)}</option></select><input type="number" data-year value="${WIN_YEAR}" min="1995" max="2026" step="1" aria-label="${esc(T.year)}"></div><div class="xcal-g">${grid(WIN_YEAR)}</div><p class="xdt-hint">${esc(T.hint)}</p></div>`;
  const yearOf = (body: HTMLElement) => {
    const v = Math.round(Number((body.querySelector('[data-year]') as HTMLInputElement).value));
    return Number.isFinite(v) ? Math.min(2026, Math.max(1995, v)) : WIN_YEAR;
  };
  const clock = `<div class="xclock"><div class="xclock-f">${[...Array(12)].map((_, i) => `<i style="transform:rotate(${i * 30}deg)"></i>`).join('')}<b class="h"></b><b class="m"></b><b class="s"></b></div><div class="xclock-d" data-digital></div></div>`;
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  // the visitor's real zone, as Windows wrote it: « (GMT+01:00) … » on XP, « (UTC+01:00) … » from Vista on
  const off = -new Date().getTimezoneOffset();
  const hhmm = `${off < 0 ? '-' : '+'}${String(Math.floor(Math.abs(off) / 60)).padStart(2, '0')}:${String(Math.abs(off) % 60).padStart(2, '0')}`;
  const zoneName = new Intl.DateTimeFormat(lang, { timeZone: tz, timeZoneName: 'long' }).formatToParts(new Date()).find((p) => p.type === 'timeZoneName')?.value ?? tz;
  const zoneLabel = `(${V.id === 'xp' ? 'GMT' : 'UTC'}${off ? hhmm : ''}) ${tz.split('/').pop()!.replace(/_/g, ' ')} · ${zoneName.charAt(0).toUpperCase()}${zoneName.slice(1)}`;
  // daylight saving: the box is greyed out where the zone has none, as in Windows
  const y0 = new Date().getFullYear();
  const dst = new Date(y0, 0, 1).getTimezoneOffset() !== new Date(y0, 6, 1).getTimezoneOffset();
  // the zone's band on the map (NASA's world map, equirectangular, 180° W on the left)
  const band = ((off / 60) * 15 + 180) / 360 * 100;
  return sheet(wm, ctx, {
    id: 'datetime', title: T.title, icon: 'clock', tabs: T.tabs, width: 440, height: 430,
    panes: [
      `<div class="xdt"><fieldset class="xfs"><legend>${esc(T.date)}</legend>${cal}</fieldset><fieldset class="xfs"><legend>${esc(T.time)}</legend>${clock}</fieldset></div>`,
      `<select class="xtz-sel" disabled aria-label="${esc(T.zone)}"><option>${esc(zoneLabel)}</option></select><div class="xtz-map" role="img" aria-label="${esc(zoneLabel)}"><i style="left:${band.toFixed(2)}%"></i></div><label class="xchk${dst ? '' : ' off'}"><input type="checkbox"${dst ? ' checked' : ' disabled'}> ${esc(T.dst)}</label>`,
      `${check('ntp', T.sync, true)}<div class="xfield">${esc(T.server)} <select disabled><option>time.mohamedmelekchtourou.com</option></select><button type="button" class="xbtn" data-x="sync">${esc(T.now)}</button></div><p class="xsp-p" data-synced></p>`,
    ],
    init: (body, win) => {
      const tick = () => {
        const d = new Date();
        const h = (d.getHours() % 12) * 30 + d.getMinutes() / 2, m = d.getMinutes() * 6, sec = d.getSeconds() * 6;
        (body.querySelector('.xclock .h') as HTMLElement).style.transform = `rotate(${h}deg)`;
        (body.querySelector('.xclock .m') as HTMLElement).style.transform = `rotate(${m}deg)`;
        (body.querySelector('.xclock .s') as HTMLElement).style.transform = `rotate(${sec}deg)`;
        (body.querySelector('[data-digital]') as HTMLElement).textContent = d.toLocaleTimeString(lang);
      };
      tick();
      const t = setInterval(tick, 1000);
      win.opts.onClose = () => clearInterval(t);
      body.addEventListener('click', (e) => {
        if ((e.target as HTMLElement).closest('[data-x="sync"]')) (body.querySelector('[data-synced]') as HTMLElement).textContent = `${T.synced} ${winDate().toLocaleString(lang)}.`;
      });
      body.querySelector('[data-year]')!.addEventListener('input', () => { (body.querySelector('.xcal-g') as HTMLElement).innerHTML = grid(yearOf(body)); });
    },
    // OK (or Appliquer) with another year: the trip
    collect: (body) => {
      const y = yearOf(body);
      if (y === WIN_YEAR) return;
      setTimeout(() => travel(y), 0);
    },
  });

  function travel(y: number) {
    import('./timetravel').then((m) => m.travelToYear(ctx, y, ctx.root.querySelector('.xp-clock')?.getBoundingClientRect()));
  }
}

// ------------------------------------------------------------------ Taskbar and Start Menu
export function openTaskbarProps(wm: WM, ctx: Ctx) {
  const F = fr(ctx);
  const s = getSet();
  const T = F
    ? { title: 'Propriétés de la Barre des tâches et du menu Démarrer', tabs: ['Barre des tâches', 'Menu Démarrer'], look: 'Apparence de la barre des tâches', lock: 'Verrouiller la barre des tâches', hide: 'Masquer automatiquement la barre des tâches', top: 'Conserver la barre des tâches au-dessus des autres fenêtres', group: 'Grouper les boutons similaires de la barre des tâches', ql: 'Afficher la barre de lancement rapide', area: 'Zone de notification', clock: 'Afficher l’horloge', xp: 'Menu Démarrer', xpSub: 'Sélectionnez ce style de menu pour un accès facile à Internet, à la messagerie et à vos programmes favoris.', classic: 'Menu Démarrer classique', classicSub: 'Sélectionnez cette option pour utiliser le style de menu des versions précédentes de Windows.' }
    : { title: 'Taskbar and Start Menu Properties', tabs: ['Taskbar', 'Start Menu'], look: 'Taskbar appearance', lock: 'Lock the taskbar', hide: 'Auto-hide the taskbar', top: 'Keep the taskbar on top of other windows', group: 'Group similar taskbar buttons', ql: 'Show Quick Launch', area: 'Notification area', clock: 'Show the clock', xp: 'Start menu', xpSub: 'Select this menu style for easy access to the Internet, e-mail, and your favorite programs.', classic: 'Classic Start menu', classicSub: 'Select this option to use the menu style from earlier versions of Windows.' };
  return sheet(wm, ctx, {
    id: 'taskbarprops', title: T.title, icon: 'taskbarProps', tabs: T.tabs, width: 440, height: 480,
    panes: [
      `<fieldset class="xfs"><legend>${esc(T.look)}</legend><div class="xtbp-preview"><i class="st"></i><i class="t1"></i><i class="t2"></i><i class="tr"></i></div>${check('lock', T.lock, false)}${check('autohide', T.hide, s.autohide)}${check('top', T.top, true)}${check('group', T.group, s.group)}${check('quickLaunch', T.ql, s.quickLaunch)}</fieldset><fieldset class="xfs"><legend>${esc(T.area)}</legend>${check('clock', T.clock, s.clock)}</fieldset>`,
      `<label class="xradio"><input type="radio" name="sm" value="xp"${s.startStyle === 'xp' ? ' checked' : ''}> <b>${esc(T.xp)}</b><small>${esc(T.xpSub)}</small></label><label class="xradio"><input type="radio" name="sm" value="classic"${s.startStyle === 'classic' ? ' checked' : ''}> <b>${esc(T.classic)}</b><small>${esc(T.classicSub)}</small></label>`,
    ],
    collect: (body) => {
      const c = (k: string) => (body.querySelector(`[data-k="${k}"]`) as HTMLInputElement).checked;
      return { autohide: c('autohide'), group: c('group'), quickLaunch: c('quickLaunch'), clock: c('clock'), startStyle: ((body.querySelector('input[name="sm"]:checked') as HTMLInputElement)?.value ?? 'xp') as Settings['startStyle'] };
    },
  });
}

// ------------------------------------------------------------------ Folder Options
export function openFolderOpts(wm: WM, ctx: Ctx) {
  const F = fr(ctx);
  const s = getSet();
  const T = F
    ? { title: 'Options des dossiers', tabs: ['Général', 'Affichage', 'Types de fichiers'], click: 'Cliquer sur les éléments de la manière suivante', one: 'Ouvrir les éléments par simple clic (pointer pour sélectionner)', two: 'Ouvrir les éléments par double-clic (un clic pour sélectionner)', adv: 'Paramètres avancés :', hidden: 'Afficher les fichiers et dossiers cachés', ext: 'Masquer les extensions des fichiers dont le type est connu', types: 'Types de fichiers enregistrés :' }
    : { title: 'Folder Options', tabs: ['General', 'View', 'File Types'], click: 'Click items as follows', one: 'Single-click to open an item (point to select)', two: 'Double-click to open an item (single-click to select)', adv: 'Advanced settings:', hidden: 'Show hidden files and folders', ext: 'Hide extensions for known file types', types: 'Registered file types:' };
  return sheet(wm, ctx, {
    id: 'folderopts', title: T.title, icon: 'folderOpts', tabs: T.tabs,
    panes: [
      `<fieldset class="xfs"><legend>${esc(T.click)}</legend><label class="xradio"><input type="radio" name="clk" value="1"${s.singleClick ? ' checked' : ''}> ${esc(T.one)}</label><label class="xradio"><input type="radio" name="clk" value="2"${!s.singleClick ? ' checked' : ''}> ${esc(T.two)}</label></fieldset>`,
      `<p class="xsp-p">${esc(T.adv)}</p><div class="xlist xadv">${check('hidden', T.hidden, s.hidden)}${check('hideExt', T.ext, s.hideExt)}</div>`,
      `<p class="xsp-p">${esc(T.types)}</p><table class="xlv"><thead><tr><th>Extensions</th><th>${F ? 'Type de fichier' : 'File Type'}</th></tr></thead><tbody><tr><td>EXE</td><td>${F ? 'Projet' : 'Project'}</td></tr><tr><td>MP3</td><td>Winamp</td></tr><tr><td>MP4</td><td>${F ? 'Lecteur Windows Media' : 'Windows Media Player'}</td></tr><tr><td>PDF</td><td>CV</td></tr><tr><td>TXT</td><td>${F ? 'Bloc-notes' : 'Notepad'}</td></tr></tbody></table>`,
    ],
    collect: (body) => ({
      singleClick: (body.querySelector('input[name="clk"]:checked') as HTMLInputElement)?.value === '1',
      hidden: (body.querySelector('[data-k="hidden"]') as HTMLInputElement).checked,
      hideExt: (body.querySelector('[data-k="hideExt"]') as HTMLInputElement).checked,
    }),
  });
}

// ------------------------------------------------------------------ Add or Remove Programs
export function openAddRemove(wm: WM, ctx: Ctx) {
  const { D, S } = ctx;
  const F = fr(ctx);
  const T = F
    ? { title: 'Ajout/Suppression de programmes', change: 'Modifier ou supprimer des programmes', add: 'Ajouter de nouveaux programmes', comp: 'Ajouter ou supprimer des composants Windows', installed: 'Programmes actuellement installés :', sort: 'Trier par :', name: 'Nom', size: 'Taille', used: 'Utilisé', often: 'fréquemment', last: 'Dernière utilisation le', open: 'Modifier', remove: 'Supprimer', no: (n: string) => `Impossible de supprimer « ${n} » : ce programme fait partie de l’histoire de Mohamed. Windows ne peut pas désinstaller des souvenirs.` }
    : { title: 'Add or Remove Programs', change: 'Change or Remove Programs', add: 'Add New Programs', comp: 'Add/Remove Windows Components', installed: 'Currently installed programs:', sort: 'Sort by:', name: 'Name', size: 'Size', used: 'Used', often: 'frequently', last: 'Last Used On', open: 'Change', remove: 'Remove', no: (n: string) => `Cannot remove “${n}”: this program is part of Mohamed’s history. Windows cannot uninstall memories.` };
  const list = [...D.projects].sort((a, b) => a.name.localeCompare(b.name));
  const size = (p: (typeof list)[number]) => `${(p.gallery.length * 1.37 + p.tech.length * 0.41 + 2).toFixed(2)} ${F ? 'Mo' : 'MB'}`;
  return wm.open({
    id: 'addremove',
    title: T.title,
    icon: 'addremove',
    width: 720,
    height: 520,
    cls: 'xw-app',
    build: (body) => {
      body.innerHTML = `<div class="xar">
        <nav class="xar-nav"><button type="button" class="on">${iconImg('addremove', 32)}<span>${esc(T.change)}</span></button><button type="button" data-x="add">${iconImg('cd', 32)}<span>${esc(T.add)}</span></button><button type="button" data-x="comp">${iconImg('computer', 32)}<span>${esc(T.comp)}</span></button></nav>
        <div class="xar-main"><div class="xar-top"><b>${esc(T.installed)}</b><span>${esc(T.sort)} <select disabled><option>${esc(T.name)}</option></select></span></div>
        <ul class="xar-list">${list.map((p) => `<li tabindex="0" data-slug="${p.slug}"><div class="xar-row"><img src="${p.icon}" width="16" height="16" alt=""><b>${esc(p.name)}</b><span>${esc(T.size)} <em>${size(p)}</em></span></div><div class="xar-more"><p>${esc(T.used)} <em>${esc(T.often)}</em></p><p>${esc(T.last)} <em>${new Date().toLocaleDateString(D.lang)}</em></p><div><button type="button" class="xbtn" data-open="${p.slug}">${esc(T.open)}</button><button type="button" class="xbtn" data-rm="${esc(p.name)}">${esc(T.remove)}</button></div></div></li>`).join('')}</ul></div></div>`;
      body.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        const op = t.closest<HTMLElement>('[data-open]')?.dataset.open;
        if (op) { ctx.open(`project:${op}`); return; }
        const rm = t.closest<HTMLElement>('[data-rm]')?.dataset.rm;
        if (rm) { xsnd.exclamation(); msgbox(wm, S, { title: T.title, text: T.no(rm), icon: 'warn' }); return; }
        const x = t.closest<HTMLElement>('[data-x]')?.dataset.x;
        if (x === 'add') { ctx.open('update'); return; }
        if (x === 'comp') { ctx.open('control'); return; }
        const li = t.closest<HTMLElement>('li[data-slug]');
        if (li) body.querySelectorAll('li[data-slug]').forEach((x) => x.classList.toggle('sel', x === li));
      });
    },
  });
}

// ------------------------------------------------------------------ User Accounts
export function openUsers(wm: WM, ctx: Ctx) {
  const { D } = ctx;
  const F = fr(ctx);
  const prof = D.profiles.find((p) => p.id === ctx.profile) ?? D.profiles[0];
  // the version's real account pictures, all of them, as Windows offered them; else the drawn ones
  // (« pic:<name> »: the choice follows the visitor to another version, which shows its own picture of that name)
  const realPics = Object.keys(real()?.pics ?? {}).filter((k) => k !== 'default' && k !== 'guest').map((k) => `pic:${k}`);
  const pics = realPics.length ? realPics : ['recruiter', 'client', 'dev', 'player', 'avChess', 'avGuitar', 'avCat', 'avRocket'];
  const T = F
    ? { title: 'Comptes d’utilisateurs', pick: 'Choisir une tâche…', name: 'Changer mon nom', pic: 'Changer mon image', saveName: 'Changer le nom', savePic: 'Changer l’image', admin: 'Administrateur de l’ordinateur', hint: `Le nouveau nom apparaîtra dans le menu Démarrer et sur ${V.fb ? 'Facebook' : 'MSN'}.` }
    : { title: 'User Accounts', pick: 'Pick a task…', name: 'Change my name', pic: 'Change my picture', saveName: 'Change Name', savePic: 'Change Picture', admin: 'Computer administrator', hint: `The new name will appear in the Start menu and on ${V.fb ? 'Facebook' : 'MSN'}.` };
  return wm.open({
    id: 'users',
    title: T.title,
    icon: 'users',
    width: 640,
    height: 480,
    cls: 'xw-app',
    build: (body) => {
      const s = getSet();
      body.innerHTML = `<div class="xua"><div class="xua-head">${iconImg(s.userPic || (prof.pic ?? prof.id), 48)}<div><b data-name>${esc(s.userName || prof.label)}</b><small>${esc(T.admin)}</small></div></div>
        <h2>${esc(T.pick)}</h2>
        <section><h3>${iconImg('users', 16)}${esc(T.name)}</h3><div class="xfield"><input type="text" maxlength="40" class="xinput" value="${esc(s.userName || prof.label)}" data-k="name"><button type="button" class="xbtn" data-x="name">${esc(T.saveName)}</button></div><p class="xsp-p">${esc(T.hint)}</p></section>
        <section><h3>${iconImg('image', 16)}${esc(T.pic)}</h3><div class="xua-pics">${pics.map((p) => `<button type="button" data-pic="${p}" class="${(s.userPic || prof.id) === p ? 'on' : ''}">${iconImg(p, 48)}</button>`).join('')}</div></section></div>`;
      body.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        const pic = t.closest<HTMLElement>('[data-pic]')?.dataset.pic;
        if (pic) { setSet({ userPic: pic }); body.querySelectorAll('[data-pic]').forEach((b) => b.classList.toggle('on', (b as HTMLElement).dataset.pic === pic)); (body.querySelector('.xua-head img') as HTMLImageElement).outerHTML = iconImg(pic, 48); xsnd.click(); return; }
        if (t.closest('[data-x="name"]')) {
          const v = (body.querySelector('[data-k="name"]') as HTMLInputElement).value.trim();
          setSet({ userName: v });
          (body.querySelector('[data-name]') as HTMLElement).textContent = v || prof.label;
          xsnd.click();
        }
      });
    },
  });
}

// ------------------------------------------------------------------ Network Connections
export function openNetConn(wm: WM, ctx: Ctx) {
  const { S } = ctx;
  const F = fr(ctx);
  const on = navigator.onLine;
  const nets: [string, number, boolean, string][] = [
    ['MMC_WIFI', 5, true, F ? (on ? 'Connecté' : 'Non connecté') : on ? 'Connected' : 'Not connected'],
    ['Voisins_du_3e', 4, true, F ? 'Réseau sans fil sécurisé (WEP)' : 'Security-enabled wireless network (WEP)'],
    ['Cafe_de_la_Marsa', 3, false, F ? 'Réseau sans fil non sécurisé' : 'Unsecured wireless network'],
    ['WIFI_GRATUIT_PAS_UN_PIEGE', 2, false, F ? 'Réseau sans fil non sécurisé' : 'Unsecured wireless network'],
    ['Station_Meteo_Ariana', 1, true, F ? 'Réseau sans fil sécurisé (WPA)' : 'Security-enabled wireless network (WPA)'],
  ];
  const T = F
    ? { title: 'Connexion réseau sans fil', pick: 'Choisir un réseau sans fil', hint: 'Cliquez sur un élément de la liste ci-dessous pour vous connecter à un réseau sans fil à portée ou pour obtenir plus d’informations.', refresh: 'Actualiser la liste des réseaux', connect: 'Connecter', tasks: 'Tâches réseau', key: 'Le réseau « {n} » nécessite une clé réseau (également appelée clé WEP ou clé WPA). Connexion impossible.', trap: 'Connexion à « WIFI_GRATUIT_PAS_UN_PIEGE »… Vous auriez dû lire le nom.', ok: 'Vous êtes déjà connecté à ce réseau.' }
    : { title: 'Wireless Network Connection', pick: 'Choose a wireless network', hint: 'Click an item in the list below to connect to a wireless network in range or to get more information.', refresh: 'Refresh network list', connect: 'Connect', tasks: 'Network Tasks', key: 'The network “{n}” requires a network key (also called a WEP key or WPA key). Cannot connect.', trap: 'Connecting to “WIFI_GRATUIT_PAS_UN_PIEGE”… You should have read the name.', ok: 'You are already connected to this network.' };
  return wm.open({
    id: 'netconn',
    title: T.title,
    icon: 'wifi',
    width: 640,
    height: 470,
    cls: 'xw-app',
    build: (body, win) => {
      body.innerHTML = `<div class="xw-split"><aside class="xtp">${pane(T.tasks, paneLink('restart', T.refresh, 'data-x="refresh"') + paneLink('netconn', F ? 'Connexions réseau' : 'Network Connections', 'data-x="refresh"'))}</aside>
        <div class="xw-doc xnet"><h2>${esc(T.pick)}</h2><p>${esc(T.hint)}</p><ul class="xnet-list">${nets.map(([n, bars, lock, st], i) => `<li tabindex="0" data-i="${i}" class="${i === 0 ? 'sel' : ''}">${iconImg('wifi', 32)}<div><b>${esc(n)}</b><small>${lock ? '🔒 ' : ''}${esc(st)}</small></div><span class="xnet-bars">${[1, 2, 3, 4, 5].map((k) => `<i class="${k <= bars ? 'on' : ''}" style="height:${k * 4}px"></i>`).join('')}</span></li>`).join('')}</ul><div class="xnet-btns"><button type="button" class="xbtn" data-x="connect">${esc(T.connect)}</button></div></div></div>`;
      let sel = 0;
      body.addEventListener('click', async (e) => {
        const t = e.target as HTMLElement;
        const li = t.closest<HTMLElement>('li[data-i]');
        if (li) { sel = Number(li.dataset.i); body.querySelectorAll('li[data-i]').forEach((x) => x.classList.toggle('sel', x === li)); return; }
        const x = t.closest<HTMLElement>('[data-x]')?.dataset.x;
        if (x === 'refresh') { const l = body.querySelector('.xnet-list') as HTMLElement; l.style.opacity = '.3'; setTimeout(() => (l.style.opacity = ''), 700); }
        if (x === 'connect') {
          if (sel === 0) { msgbox(wm, S, { title: T.title, text: T.ok, icon: 'info' }); return; }
          if (sel === 3) { ctx.wm().hang(3500, win); setTimeout(() => msgbox(wm, S, { title: T.title, text: T.trap, icon: 'warn' }), 3600); return; }
          msgbox(wm, S, { title: T.title, text: T.key.replace('{n}', nets[sel][0]), icon: 'warn' });
        }
      });
    },
  });
}

// ------------------------------------------------------------------ Task Manager
export function openTaskMgr(wm: WM, ctx: Ctx) {
  const F = fr(ctx);
  const T = F
    ? { title: 'Gestionnaire des tâches de Windows', tabs: ['Applications', 'Processus', 'Performances'], task: 'Tâche', status: 'État', running: 'En cours d’exécution', end: 'Fin de tâche', sw: 'Basculer vers', image: 'Nom de l’image', user: 'Nom d’utilisateur', cpu: 'Proc', mem: 'Util. mémoire', cpuUse: 'Utilisation du processeur', hist: 'Historique de l’utilisation du processeur', procs: 'Processus' }
    : { title: 'Windows Task Manager', tabs: ['Applications', 'Processes', 'Performance'], task: 'Task', status: 'Status', running: 'Running', end: 'End Task', sw: 'Switch To', image: 'Image Name', user: 'User Name', cpu: 'CPU', mem: 'Mem Usage', cpuUse: 'CPU Usage', hist: 'CPU Usage History', procs: 'Processes' };
  return wm.open({
    id: 'taskmgr',
    title: T.title,
    icon: 'perf',
    width: 440,
    height: 480,
    cls: 'xw-sheet xw-taskmgr',
    build: (body, win) => {
      body.innerHTML = `<div class="xsheet">${tabs(T.tabs, [
        `<table class="xlv xtm-apps"><thead><tr><th>${esc(T.task)}</th><th>${esc(T.status)}</th></tr></thead><tbody></tbody></table><div class="xsp-btns"><button type="button" class="xbtn" data-x="end">${esc(T.end)}</button><button type="button" class="xbtn" data-x="sw">${esc(T.sw)}</button></div>`,
        `<table class="xlv xtm-procs"><thead><tr><th>${esc(T.image)}</th><th>${esc(T.user)}</th><th>${esc(T.cpu)}</th><th>${esc(T.mem)}</th></tr></thead><tbody></tbody></table>`,
        `<div class="xtm-perf"><fieldset class="xfs"><legend>${esc(T.cpuUse)}</legend><div class="xtm-bar"><i data-bar></i><b data-pct></b></div></fieldset><fieldset class="xfs xtm-hist"><legend>${esc(T.hist)}</legend><canvas width="300" height="110"></canvas></fieldset></div>`,
      ])}</div>`;
      wireTabs(body);
      let selId = '';
      const apps = body.querySelector('.xtm-apps tbody') as HTMLElement;
      const procs = body.querySelector('.xtm-procs tbody') as HTMLElement;
      const paint = () => {
        const list = wm.list().filter((w) => !w.opts.dialog && w.id !== 'taskmgr');
        apps.innerHTML = list.map((w) => `<tr tabindex="0" data-id="${esc(w.id)}" class="${w.id === selId ? 'sel' : ''}"><td>${iconImg(w.opts.icon, 16)} ${esc(w.opts.title)}</td><td>${esc(T.running)}</td></tr>`).join('');
        const base: [string, number][] = [['System Idle Process', 0], ['explorer.exe', 18200], ['msnmsgr.exe', 9400], ['winamp.exe', 7600], ['portfolio.exe', 146000], ['svchost.exe', 4100], ['csrss.exe', 3200], ['taskmgr.exe', 4800]];
        procs.innerHTML = base.map(([n, m]) => `<tr><td>${n}</td><td>${n.startsWith('System') || n.startsWith('csrss') || n.startsWith('svchost') ? 'SYSTEM' : 'Mohamed'}</td><td>${String(Math.floor(Math.random() * (n === 'portfolio.exe' ? 30 : 4))).padStart(2, '0')}</td><td>${m.toLocaleString(ctx.D.lang)} Ko</td></tr>`).join('');
      };
      const cv = body.querySelector('canvas') as HTMLCanvasElement;
      const g = cv.getContext('2d')!;
      const hist: number[] = [];
      const perf = () => {
        const v = 6 + Math.random() * 18 + (wm.list().length * 3);
        hist.push(Math.min(100, v));
        if (hist.length > 60) hist.shift();
        (body.querySelector('[data-bar]') as HTMLElement).style.height = `${Math.min(100, v)}%`;
        (body.querySelector('[data-pct]') as HTMLElement).textContent = `${Math.round(v)} %`;
        g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height);
        g.strokeStyle = '#008040'; g.lineWidth = 1;
        for (let x = 0; x < cv.width; x += 12) { g.beginPath(); g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, cv.height); g.stroke(); }
        for (let y = 0; y < cv.height; y += 12) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(cv.width, y + 0.5); g.stroke(); }
        g.strokeStyle = '#00ff00'; g.lineWidth = 1.5; g.beginPath();
        hist.forEach((h, i) => { const x = cv.width - (hist.length - 1 - i) * 5, y = cv.height - (h / 100) * cv.height; if (i) g.lineTo(x, y); else g.moveTo(x, y); });
        g.stroke();
      };
      paint(); perf();
      const t = setInterval(() => { paint(); perf(); }, 1000);
      win.opts.onClose = () => clearInterval(t);
      body.addEventListener('click', (e) => {
        const t2 = e.target as HTMLElement;
        const row = t2.closest<HTMLElement>('tr[data-id]');
        if (row) { selId = row.dataset.id!; paint(); return; }
        const x = t2.closest<HTMLElement>('[data-x]')?.dataset.x;
        const w = selId ? wm.get(selId) : undefined;
        if (!w) return;
        if (x === 'end') {
          // « Fin de tâche »: XP first says the program is not responding, then closes it
          wm.hang(1600, w);
          setTimeout(() => { w.close(); selId = ''; paint(); }, 1700);
        } else if (x === 'sw') w.focus();
      });
    },
  });
}
