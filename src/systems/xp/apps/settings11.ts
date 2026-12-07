// Windows 11's Settings: the account card and the categories on the left, a page of cards on the right. System,
// Bluetooth & devices, Network, Personalisation (the wallpaper, the taskbar on the left), Apps, Accounts, Time &
// language (the year: the time tunnel), Gaming (ePS5e), Accessibility, Privacy, and Windows Update (the upgrade
// door). Personalisation › Colours (light or dark, the accent colour, transparency) and System › Display (scale,
// resolution) are the edition's look (edition.ts, looks.ts). Older applets (Sound, Mouse…) open from their cards.
import type { LookPage } from '../edition';
import { iconImg } from '../icons';
import { getLook, setLook, swatch } from '../looks';
import { getSet, onSet, setSet, type Settings } from '../settings';
import type { Ctx } from '../types';
import { esc } from '../util';
import { wallpaperThumb, WALLPAPERS } from '../wallpaper';
import { ED, tr, V, WALL_KEY, winDate } from '../win';
import type { WM, Win } from '../wm';
import { changeMode, openSaver, pickSwatch, RES, RES_LABEL, swatches } from './display';
import { update11 } from './upgrade';

/** 11's look panel: Settings, on the page asked for; the screen saver is still the old dialog, as on the real one. */
export function openLook(wm: WM, ctx: Ctx, page: LookPage) {
  if (page === 'saver') return openSaver(wm, ctx);
  return openSettings(wm, ctx, page === 'wincolor' ? 'colors' : page === 'resolution' ? 'display' : 'personal');
}

/** A page of Settings; `parent` puts it under another (« Personnalisation › Couleurs »), out of the list. */
type Page = { id: string; icon: string; fr: string; en: string; parent?: string };
const PAGES: Page[] = [
  { id: 'system', icon: 'computer', fr: 'Système', en: 'System' },
  { id: 'devices', icon: 'mouse', fr: 'Bluetooth et appareils', en: 'Bluetooth & devices' },
  { id: 'network', icon: 'wifi', fr: 'Réseau et Internet', en: 'Network & internet' },
  { id: 'personal', icon: 'appearance', fr: 'Personnalisation', en: 'Personalisation' },
  { id: 'apps', icon: 'addremove', fr: 'Applications', en: 'Apps' },
  { id: 'accounts', icon: 'users', fr: 'Comptes', en: 'Accounts' },
  { id: 'time', icon: 'clock', fr: 'Heure et langue', en: 'Time & language' },
  { id: 'gaming', icon: 'gamepad', fr: 'Jeux', en: 'Gaming' },
  { id: 'access', icon: 'keyboard', fr: 'Accessibilité', en: 'Accessibility' },
  { id: 'privacy', icon: 'shield', fr: 'Confidentialité et sécurité', en: 'Privacy & security' },
  { id: 'update', icon: 'update', fr: 'Windows Update', en: 'Windows Update' },
  { id: 'colors', icon: 'appearance', fr: 'Couleurs', en: 'Colours', parent: 'personal' },
  { id: 'display', icon: 'computer', fr: 'Affichage', en: 'Display', parent: 'system' },
];

export function openSettings(wm: WM, ctx: Ctx, start = '') {
  const page = PAGES.some((p) => p.id === start) ? start : 'system';
  const had = wm.get('settings') as (Win & { go?: (p: string) => void }) | undefined;
  if (had) { had.go?.(page); wm.focus(had); return had; }
  const { D, S } = ctx;
  const fr = D.lang === 'fr';
  const L = (p: Page) => (fr ? p.fr : p.en);
  const prof = D.profiles.find((p) => p.id === ctx.profile) ?? D.profiles[0];
  const card = (icon: string, title: string, sub: string, attrs = '', right = '›') =>
    `<button type="button" class="s11-card s11-link" ${attrs}>${iconImg(icon, 24)}<span><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span><i>${right}</i></button>`;
  const toggle = (key: keyof Settings, title: string, sub: string, on: boolean) =>
    sw(`data-k="${key}"`, title, sub, on);
  const sw = (attrs: string, title: string, sub: string, on: boolean) =>
    `<label class="s11-card s11-tg"><span><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span><em>${on ? (fr ? 'Activé' : 'On') : (fr ? 'Désactivé' : 'Off')}</em><input type="checkbox" role="switch" ${attrs}${on ? ' checked' : ''}></label>`;

  const pages: Record<string, () => string> = {
    system: () => `<div class="s11-hero"><span class="s11-pc" style="background:${esc(ctxWall())}"></span><div><b>MMC-PC</b><small>${esc(V.name)} · ${esc(S.edition)}</small><button type="button" class="s11-btn" data-open="sysprops">${fr ? 'Renommer' : 'Rename'}</button></div><div class="s11-hero-r">${iconImg('update', 24)}<span><b>Windows Update</b><small>${fr ? 'Une mise à jour est disponible' : 'An update is available'}</small></span></div></div>
      ${card('appearance', fr ? 'Affichage' : 'Display', fr ? 'Écrans, luminosité, résolution' : 'Monitors, brightness, resolution', 'data-go="display"')}
      ${card('sound', fr ? 'Son' : 'Sound', fr ? 'Niveaux de volume, sortie, entrée' : 'Volume levels, output, input', 'data-open="sounds"')}
      ${card('info', fr ? 'Notifications' : 'Notifications', fr ? 'Désactivées : ce PC ne vous interrompt jamais' : 'Off: this PC never interrupts you', 'data-none', '')}
      ${card('power', fr ? 'Alimentation' : 'Power', fr ? 'Branché · Mode d’alimentation : équilibré' : 'Plugged in · Power mode: balanced', 'data-none', '')}
      ${card('drive', fr ? 'Stockage' : 'Storage', fr ? `C: · ${D.projects.length} projets` : `C: · ${D.projects.length} projects`, 'data-open="computer"')}
      ${card('sysinfo', fr ? 'Informations système' : 'About', fr ? 'Caractéristiques de l’appareil, Renommer le PC, spécifications Windows' : 'Device specifications, rename PC, Windows specifications', 'data-open="sysprops"')}
      ${card('hackintosh', 'Hackintosh', fr ? `Redémarrer sous macOS · ${ED.mac.version}` : `Restart in macOS · ${ED.mac.version}`, 'data-open="hackintosh"')}`,
    devices: () => `${card('mouse', fr ? 'Souris' : 'Mouse', fr ? 'Boutons, vitesse du pointeur, défilement' : 'Buttons, pointer speed, scrolling', 'data-open="mouse"')}
      ${card('gamepad', fr ? 'Manettes' : 'Game controllers', navigator.getGamepads?.().some(Boolean) ? (fr ? 'Connectée' : 'Connected') : (fr ? 'Branchez une manette : ePS5e la reconnaît' : 'Plug a controller in: ePS5e recognises it'), 'data-open="emu"')}
      ${card('keyboard', fr ? 'Clavier' : 'Keyboard', fr ? 'Windows+Tab, Windows+flèches, Alt+Tab (en plein écran)' : 'Windows+Tab, Windows+arrows, Alt+Tab (in full screen)', 'data-none', '')}`,
    network: () => `${card(navigator.onLine ? 'wifi' : 'wifiOff', 'Wi-Fi', navigator.onLine ? (fr ? 'Connecté, sécurisé · MMC_WIFI' : 'Connected, secured · MMC_WIFI') : (fr ? 'Non connecté' : 'Not connected'), 'data-open="netconn"')}
      ${card('globe', fr ? 'Propriétés' : 'Properties', 'mohamedmelekchtourou.com', 'data-open="ie"')}`,
    personal: () => {
      let cur = '';
      try { cur = localStorage.getItem(WALL_KEY) || ''; } catch {}
      const walls = Object.entries(WALLPAPERS).map(([id, w]) => `<button type="button" class="s11-wall${id === cur ? ' on' : ''}" data-wall="${esc(id)}" title="${esc(w.label[D.lang])}" aria-label="${esc(w.label[D.lang])}" style="background:${esc(wallpaperThumb(id))}"></button>`).join('')
        + D.wallpapers.map((w) => `<button type="button" class="s11-wall${w.id === cur ? ' on' : ''}" data-wall="${esc(w.id)}" title="${esc(w.title)}" aria-label="${esc(w.title)}" style="background:#000 url(${esc(w.thumb || w.poster)}) center / cover"></button>`).join('');
      return `<div class="s11-hero s11-hero-w"><span class="s11-pc" style="background:${esc(ctxWall())}"></span><div><b>${fr ? 'Arrière-plan' : 'Background'}</b><small>${fr ? 'Choisissez une image, ou un fond animé des projets' : 'Pick a picture, or an animated wallpaper of the projects'}</small></div></div>
        <div class="s11-card s11-walls">${walls}</div>
        ${card('appearance', fr ? 'Couleurs' : 'Colours', fr ? 'Couleur d’accentuation, effets de transparence, mode de couleur' : 'Accent colour, transparency effects, colour theme', 'data-go="colors"')}
        ${toggle('tbLeft', fr ? 'Alignement de la barre des tâches : à gauche' : 'Taskbar alignment: left', fr ? 'Les icônes au bord, comme avant' : 'The icons at the edge, as before', getSet().tbLeft)}
        ${card('desktopIcon', fr ? 'Écran de veille' : 'Screen saver', fr ? 'Paramètres de l’écran de veille' : 'Screen saver settings', 'data-open="saver"')}`;
    },
    colors: () => {
      const k = getLook();
      const A = ED.appearance;
      return `<div class="s11-hero s11-hero-w"><span class="s11-pc s11-pc-mode" data-mode="${k.style}" style="background:${esc(ctxWall())};--acc-p:${esc(swatch(k.color).color)}"><i></i></span><div><b>${fr ? 'Couleurs' : 'Colours'}</b><small>${fr ? 'Le mode de Windows, sa couleur d’accentuation, sa transparence' : 'Windows’ mode, accent colour and transparency'}</small></div></div>
        <label class="s11-card s11-field"><span><b>${fr ? 'Choisir votre mode' : 'Choose your mode'}</b><small>${fr ? 'Changez les couleurs qui s’affichent dans Windows' : 'Change the colours that appear in Windows'}</small></span><select class="s11-in" data-look="style">${A.styles.map((x) => `<option value="${x.id}"${x.id === k.style ? ' selected' : ''}>${esc(tr(x.label, fr))}</option>`).join('')}</select></label>
        ${sw('data-look="glass"', fr ? 'Effets de transparence' : 'Transparency effects', fr ? 'Les fenêtres et les surfaces apparaissent translucides' : 'Windows and surfaces appear translucent', k.glass)}
        <div class="s11-card s11-acc-c"><span><b>${fr ? 'Couleur d’accentuation' : 'Accent colour'}</b><small>${fr ? 'Couleurs Windows' : 'Windows colours'}</small></span>${swatches(ctx, k.color, 's11-sw')}</div>`;
    },
    display: () => {
      const r = getSet().res;
      const scale: Record<Settings['res'], string> = { '800': '125 %', '1024': '100 %', '1280': '82 %' };
      return `<div class="s11-hero"><span class="s11-pc" style="background:${esc(ctxWall())}"><b class="s11-one">1</b></span><div><b>${fr ? 'Écran 1' : 'Display 1'}</b><small>${fr ? 'Moniteur générique · MMC Graphics' : 'Generic monitor · MMC Graphics'}</small></div></div>
        <div class="s11-card s11-field"><span><b>${fr ? 'Échelle' : 'Scale'}</b><small>${fr ? 'Modifier la taille du texte, des applications et d’autres éléments' : 'Change the size of text, apps and other items'}</small></span><select class="s11-in" data-res>${RES.map((v) => `<option value="${v}"${v === r ? ' selected' : ''}>${scale[v]}${v === '1024' ? (fr ? ' (recommandé)' : ' (Recommended)') : ''}</option>`).join('')}</select></div>
        <div class="s11-card s11-field"><span><b>${fr ? 'Résolution d’affichage' : 'Display resolution'}</b><small>${fr ? 'Ajuster la résolution en fonction de l’écran connecté' : 'Adjust the resolution to fit your connected display'}</small></span><select class="s11-in" data-mode-res>${RES.map((v) => `<option value="${v}"${v === r ? ' selected' : ''}>${RES_LABEL[v]}${v === '1024' ? (fr ? ' (recommandé)' : ' (Recommended)') : ''}</option>`).join('')}</select></div>
        ${card('desktopIcon', fr ? 'Écran de veille' : 'Screen saver', fr ? 'Paramètres de l’écran de veille' : 'Screen saver settings', 'data-open="saver"')}`;
    },
    apps: () => [['ie', 'Microsoft Edge'], ['emu', 'ePS5e'], ['msn', S.msn], ['wmp', S.wmp], ['winamp', S.winamp], ['outlook', 'Outlook Express'], ['paint', 'Paint'], ['p2p', 'µTorrent'], ['pinball', fr ? 'Flipper MMC' : 'MMC Pinball'], ['minesweeper', S.minesweeper], ['solitaire', S.solitaire]]
      .map(([t, n]) => card(t === 'p2p' ? 'utorrent' : t === 'msn' ? 'facebook' : t === 'minesweeper' ? 'mine' : t === 'solitaire' ? 'cards' : t, n, fr ? 'Ouvrir' : 'Open', `data-open="${t}"`)).join('')
      + card('addremove', fr ? 'Programmes et fonctionnalités' : 'Programs and Features', fr ? 'L’ancien Panneau de configuration' : 'The old Control Panel', 'data-open="addremove"'),
    accounts: () => `<div class="s11-hero"><span class="s11-av">${iconImg(getSet().userPic || (prof.pic ?? prof.id), 64)}</span><div><b>${esc(getSet().userName || prof.label)}</b><small>${fr ? 'Compte local · Administrateur' : 'Local account · Administrator'}</small></div></div>
      <label class="s11-card s11-field"><span><b>${fr ? 'Votre nom' : 'Your name'}</b><small>${fr ? 'Affiché dans le menu Démarrer' : 'Shown in Start'}</small></span><input class="s11-in" data-name value="${esc(getSet().userName || prof.label)}" maxlength="24"></label>
      ${card('users', fr ? 'Votre image' : 'Your picture', fr ? 'Choisir une image de compte' : 'Pick an account picture', 'data-open="users"')}
      ${card('logoff', fr ? 'Options de connexion' : 'Sign-in options', fr ? 'Mohamed : mot de passe (l’indice est sur l’écran de connexion)' : 'Mohamed: password (the hint is on the sign-in screen)', 'data-none', '')}`,
    time: () => `<div class="s11-hero"><span class="s11-time" data-now></span><div><b data-date></b><small>${esc(Intl.DateTimeFormat().resolvedOptions().timeZone)}</small></div></div>
      ${toggle('clock', fr ? 'Afficher l’heure dans la barre des tâches' : 'Show time in the taskbar', '', getSet().clock)}
      <div class="s11-card s11-field"><span><b>${fr ? 'Année' : 'Year'}</b><small>${fr ? `${V.name} vit en ${V.year}. Changez l’année : l’ordinateur voyage dans le temps.` : `${V.name} lives in ${V.year}. Change the year: the computer travels in time.`}</small></span><input class="s11-in s11-year" type="number" min="1995" max="2026" value="${V.year}" aria-label="${fr ? 'Année' : 'Year'}"><button type="button" class="s11-btn s11-acc" data-x="travel">${fr ? 'Modifier' : 'Change'}</button></div>
      ${card('region', fr ? 'Langue' : 'Language', fr ? 'Français · Passer en anglais' : 'English · Switch to French', 'data-open="lang"')}`,
    gaming: () => `${card('emu', 'ePS5e', fr ? 'Lancer la console PS5 dans une fenêtre' : 'Launch the PS5 console in a window', 'data-open="emu:auto"')}
      ${card('pinball', fr ? 'Flipper MMC' : 'MMC Pinball', fr ? 'Le flipper de la table MMC' : 'The MMC table', 'data-open="pinball"')}
      ${card('gamepad', fr ? 'Mode Jeu' : 'Game Mode', fr ? 'Activé · le PC se concentre sur le jeu' : 'On · the PC focuses on the game', 'data-none', '')}`,
    access: () => `<div class="s11-card s11-field"><span><b>${fr ? 'Taille du texte et des éléments' : 'Text and item size'}</b><small>${fr ? 'La résolution émulée de l’écran' : 'The emulated screen resolution'}</small></span><select class="s11-in" data-res><option value="800"${getSet().res === '800' ? ' selected' : ''}>125 %</option><option value="1024"${getSet().res === '1024' ? ' selected' : ''}>100 %</option><option value="1280"${getSet().res === '1280' ? ' selected' : ''}>82 %</option></select></div>
      ${card('mouse', fr ? 'Pointeur de la souris' : 'Mouse pointer', fr ? 'Taille, style' : 'Size, style', 'data-open="mouse"')}
      ${card('sound', fr ? 'Audio' : 'Audio', fr ? 'Sons du système' : 'System sounds', 'data-open="sounds"')}`,
    privacy: () => `<div class="s11-hero">${iconImg('shield', 48)}<div><b>${fr ? 'Sécurité Windows' : 'Windows Security'}</b><small>${fr ? 'Votre appareil est protégé.' : 'Your device is protected.'}</small></div></div>
      ${card('info', fr ? 'Suivi et publicité' : 'Tracking and ads', fr ? 'Aucun : ce portfolio ne vous suit pas' : 'None: this portfolio does not track you', 'data-none', '')}
      ${card('sysrestore', fr ? 'Restauration du système' : 'System Restore', fr ? 'Les points de restauration de l’ordinateur' : 'The computer’s restore points', 'data-open="sysrestore"')}`,
    update: () => '',
  };
  function ctxWall() { let id = ''; try { id = localStorage.getItem(WALL_KEY) || ''; } catch {} return WALLPAPERS[id] ? wallpaperThumb(id) : wallpaperThumb(null); }

  return wm.open({
    id: 'settings',
    title: fr ? 'Paramètres' : 'Settings',
    icon: 'settings',
    width: 860,
    height: 600,
    minWidth: 420,
    cls: 'xw-app xw-s11',
    build: (body, win) => {
      body.innerHTML = `<div class="s11"><nav class="s11-nav"><div class="s11-user"><span class="s11-av">${iconImg(getSet().userPic || (prof.pic ?? prof.id), 56)}</span><span><b>${esc(getSet().userName || prof.label)}</b><small>${fr ? 'Compte local' : 'Local account'}</small></span></div><input class="s11-search" type="search" placeholder="${fr ? 'Rechercher un paramètre' : 'Find a setting'}" aria-label="${fr ? 'Rechercher un paramètre' : 'Find a setting'}"><div class="s11-list" role="tablist">${PAGES.filter((p) => !p.parent).map((p) => `<button type="button" role="tab" data-p="${p.id}">${iconImg(p.icon, 16)}<span>${esc(L(p))}</span></button>`).join('')}</div></nav><main class="s11-main"><h1></h1><div class="s11-page"></div></main></div>`;
      const main = body.querySelector('.s11-page') as HTMLElement;
      const h1 = body.querySelector('.s11-main h1') as HTMLElement;
      let timer = 0;
      const go = (id: string) => {
        const p = PAGES.find((x) => x.id === id) ?? PAGES[0];
        clearInterval(timer);
        const top = p.parent ?? p.id;
        body.querySelectorAll<HTMLElement>('[data-p]').forEach((b) => { b.classList.toggle('on', b.dataset.p === top); b.setAttribute('aria-selected', String(b.dataset.p === top)); });
        const up = PAGES.find((x) => x.id === p.parent);
        h1.innerHTML = up ? `<button type="button" class="s11-up" data-go="${up.id}">${esc(L(up))}</button><i>›</i>${esc(L(p))}` : esc(L(p));
        main.innerHTML = pages[p.id]();
        main.scrollTop = 0;
        if (p.id === 'update') update11(main, ctx);
        if (p.id === 'time') {
          const tick = () => { const d = winDate(); (main.querySelector('[data-now]') as HTMLElement).textContent = d.toLocaleTimeString(D.lang, { hour: '2-digit', minute: '2-digit' }); (main.querySelector('[data-date]') as HTMLElement).textContent = d.toLocaleDateString(D.lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); };
          tick();
          timer = window.setInterval(tick, 5000);
        }
      };
      (win as Win & { go?: (p: string) => void }).go = go;
      win.opts.onClose = () => clearInterval(timer);
      body.querySelector('.s11-list')!.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-p]'); if (b) go(b.dataset.p!); });
      const search = body.querySelector('.s11-search') as HTMLInputElement;
      search.addEventListener('input', () => {
        const q = search.value.trim().toLowerCase();
        body.querySelectorAll<HTMLElement>('[data-p]').forEach((b) => { b.hidden = !!q && !b.textContent!.toLowerCase().includes(q); });
      });
      body.querySelector('.s11-main')!.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        const g = t.closest<HTMLElement>('[data-go]');
        if (g) { go(g.dataset.go!); return; }
        const c = t.closest<HTMLElement>('[data-c]')?.dataset.c;
        if (c) { setLook({ color: c }); pickSwatch(main, c); paintMode(); return; }
        const o = t.closest<HTMLElement>('[data-open]');
        if (o) { ctx.open(o.dataset.open!); return; }
        const w = t.closest<HTMLElement>('[data-wall]');
        if (w) { ctx.setWallpaper(w.dataset.wall!); main.querySelectorAll('.s11-wall').forEach((x) => x.classList.toggle('on', x === w)); main.querySelectorAll<HTMLElement>('.s11-pc').forEach((pc) => { pc.style.background = ctxWall(); }); return; }
        if (t.closest('[data-x="travel"]')) {
          const y = Math.round(Number((main.querySelector('.s11-year') as HTMLInputElement).value));
          if (Number.isFinite(y) && y !== V.year) import('./timetravel').then((m) => m.travelToYear(ctx, y, win.el.getBoundingClientRect()));
        }
      });
      main.addEventListener('change', (e) => {
        const t = e.target as HTMLInputElement;
        const onOff = () => { const em = t.parentElement?.querySelector('em'); if (em) em.textContent = t.checked ? (fr ? 'Activé' : 'On') : (fr ? 'Désactivé' : 'Off'); };
        if (t.dataset.k) { setSet({ [t.dataset.k]: t.checked } as Partial<Settings>); onOff(); }
        else if (t.dataset.look === 'glass') { setLook({ glass: t.checked }); onOff(); }
        else if (t.dataset.look === 'style') { setLook({ style: t.value }); paintMode(); }
        else if ('res' in t.dataset) { setSet({ res: t.value as Settings['res'] }); main.querySelectorAll<HTMLSelectElement>('[data-res], [data-mode-res]').forEach((x) => { x.value = t.value; }); }
        else if ('modeRes' in t.dataset) { const v = t.value as Settings['res']; t.value = getSet().res; changeMode(ctx, { res: v }); }
        else if ('name' in t.dataset && t.value.trim()) setSet({ userName: t.value.trim().slice(0, 24) });
      });
      // the preview of the Colours page follows the mode and the accent
      const paintMode = () => { const pc = main.querySelector<HTMLElement>('.s11-pc-mode'); if (pc) { const k = getLook(); pc.dataset.mode = k.style; pc.style.setProperty('--acc-p', swatch(k.color).color); } };
      const off = onSet((_, ch) => {
        if ('userName' in ch || 'userPic' in ch) (body.querySelector('.s11-user b') as HTMLElement).textContent = getSet().userName || prof.label;
        if ('res' in ch) main.querySelectorAll<HTMLSelectElement>('[data-res], [data-mode-res]').forEach((x) => { x.value = getSet().res; });
      });
      const close0 = win.opts.onClose;
      win.opts.onClose = () => { close0?.(); off(); };
      go(page);
      requestAnimationFrame(() => (body.querySelector('.s11-list .on') as HTMLElement | null)?.focus({ preventScroll: true }));
    },
  });
}
