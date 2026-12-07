// The Start menus after XP. Vista and 7: the orb's menu, programs on white at the left (« Tous les programmes »
// unfold in place, as a tree), the search box below them, the places on glass at the right under the user's picture
// (which becomes the icon of the place the pointer is on), the power buttons at the foot. Windows 11: centred above
// the taskbar, the search box on top, « Épinglé », « Nos recommandations » (the projects opened last), the user and
// the power button below. Typing anywhere in an open menu searches the programs, the projects and the places.
import { iconImg } from './icons';
import { closeMenus, popup, type MenuItem } from './menu';
import { programsMenu } from './programs';
import { getSet, onSet } from './settings';
import { xsnd } from './sounds';
import { recentProjects, type StartHooks, type StartMenu } from './start';
import type { Ctx, XProject } from './types';
import { esc } from './util';
import { ED, MSG_ICON, tr, V } from './win';

type Leaf = { label: string; sub?: string; icon: string; t?: string; act?: () => void };

const POWER = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.6v6.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" fill="none"/><path d="M4.6 3.9a5.3 5.3 0 1 0 6.8 0" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" fill="none"/></svg>';
const LOCK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 7V5.2a3 3 0 0 1 6 0V7" stroke="currentColor" stroke-width="1.6" fill="none"/><rect x="3.5" y="7" width="9" height="7" rx="1.2" fill="currentColor"/></svg>';
const LENS = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="6.6" cy="6.6" r="4.6" stroke="currentColor" stroke-width="1.6" fill="none"/><path d="M10 10l4.4 4.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

/** Every program, project and place the search box can find (the tree of « Tous les programmes », flattened). */
function flatten(items: MenuItem[], out: Leaf[] = []): Leaf[] {
  for (const it of items) {
    if (it.sep) continue;
    if (it.sub) flatten(it.sub, out);
    else if (it.label && it.action) out.push({ label: it.label, icon: it.icon ?? 'app', act: it.action });
  }
  return out;
}
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function createModernStart(root: HTMLElement, ctx: Ctx, hooks: StartHooks): StartMenu {
  const { S, D } = ctx;
  const fr = D.lang === 'fr';
  const prof = D.profiles.find((p) => p.id === ctx.profile) ?? D.profiles[0];
  const userName = () => getSet().userName || prof.label;
  const userPic = () => getSet().userPic || (prof.pic ?? prof.id);
  const go = (t: string) => { xsnd.click(); close(); ctx.open(t); };

  const el = document.createElement('div');
  el.className = `xs ws ws-${V.id}${V.aero ? ' ws-aero' : ''}`;
  el.hidden = true;
  el.setAttribute('role', 'menu');
  el.setAttribute('aria-label', S.start);

  // the button rows (a program, a place, a search result)
  const row = (e: Leaf, cls: string, size: number) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.setAttribute('role', 'menuitem');
    b.dataset.ic = e.icon;
    b.innerHTML = `${iconImg(e.icon, size)}<span class="ws-lb"><b></b>${e.sub ? '<small></small>' : ''}</span>`;
    (b.querySelector('b') as HTMLElement).textContent = e.label;
    if (e.sub) (b.querySelector('small') as HTMLElement).textContent = e.sub;
    if (e.t || e.act) b.addEventListener('click', (ev) => { ev.stopPropagation(); if (e.t) go(e.t); else { xsnd.click(); close(); e.act?.(); } });
    return b;
  };

  // the places: what both the right column of Vista and 7 and the search look through
  const places: (Leaf | 'sep')[] = [
    { label: S.myDocuments, icon: 'docs', t: 'folder:docs' },
    { label: S.myPictures, icon: 'pictures', t: 'folder:pictures' },
    { label: S.myMusic, icon: 'music', t: 'winamp' },
    { label: fr ? 'Projets' : 'Projects', icon: 'projects', t: 'folder:projects' },
    ...(V.vista ? [{ label: fr ? 'Jeux' : 'Games', icon: 'gamepad', t: 'minesweeper' } as Leaf] : []),
    'sep',
    ...(V.vista ? [{ label: fr ? 'Rechercher' : 'Search', icon: 'search', t: 'search' } as Leaf] : []),
    { label: S.recentDocs, icon: 'recent', t: '' },
    { label: S.myComputer, icon: 'computer', t: 'computer' },
    ...(V.vista ? [{ label: fr ? 'Réseau' : 'Network', icon: 'netconn', t: 'netconn' } as Leaf, { label: S.connectTo, icon: 'globe', t: '' } as Leaf] : []),
    'sep',
    { label: S.controlPanel, icon: 'control', t: 'control' },
    { label: fr ? 'Programmes par défaut' : 'Default Programs', icon: 'addremove', t: 'addremove' },
    { label: fr ? 'Aide et support' : 'Help and Support', icon: 'help', t: 'help' },
    ...(V.vista ? [] : [{ label: fr ? 'Exécuter…' : 'Run…', icon: 'run', t: 'run' } as Leaf]),
  ];
  const projectLeaves = (): Leaf[] => D.projects.filter((p) => !p.parent).map((p) => ({ label: p.name, icon: p.icon, t: `project:${p.slug}` }));
  const searchable = (): Leaf[] => {
    const seen = new Set<string>();
    return [...flatten(programsMenu(ctx)), ...projectLeaves(), ...(places.filter((p) => p !== 'sep' && p.t) as Leaf[]),
      { label: fr ? 'Invite de commandes' : 'Command Prompt', icon: 'cmd', t: 'cmd' },
      { label: fr ? 'Redémarrer sous macOS (Hackintosh)' : 'Restart in macOS (Hackintosh)', icon: 'hackintosh', t: 'hackintosh' },
      ...(V.eleven ? [{ label: fr ? 'Paramètres' : 'Settings', icon: 'settings', t: 'settings' }, { label: 'Windows Update', icon: 'update', t: 'settings:update' }] : [])]
      .filter((l) => { const k = norm(l.label); if (seen.has(k)) return false; seen.add(k); return true; });
  };
  const recentLeaves = (): MenuItem[] => {
    const ps = recentProjects().map((s) => ctx.bySlug(s)).filter((p): p is XProject => !!p).slice(0, 8);
    return [
      { label: S.cv, icon: 'pdf', action: () => ctx.open('cv') },
      { label: S.cvAts, icon: 'pdf', action: () => ctx.open('cvAts') },
      ...(ps.length ? [{ sep: true } as MenuItem, ...ps.map((p) => ({ label: p.name, icon: p.icon, action: () => ctx.open(`project:${p.slug}`) }))] : []),
    ];
  };
  const connect = (): MenuItem[] => [
    { label: 'LinkedIn', icon: 'globe', action: () => ctx.open(`url:${D.person.linkedin}`) },
    { label: 'GitHub', icon: 'globe', action: () => ctx.open(`url:${D.person.github}`) },
    { label: `${S.email} · ${D.person.email}`, icon: 'outlook', action: () => ctx.open('mailto') },
  ];
  // the power menus (the arrow beside « Arrêter », 11's power button, 11's user)
  const powerItems = (): MenuItem[] => V.eleven
    ? [
      { label: fr ? 'Mettre en veille' : 'Sleep', action: () => ctx.open('shutdown:standby') },
      { label: fr ? 'Arrêter' : 'Shut down', action: () => ctx.open('shutdown:off') },
      { label: fr ? 'Redémarrer' : 'Restart', action: () => ctx.open('shutdown:restart') },
    ]
    : [
      { label: S.switchUser, action: () => ctx.open('logoff:switch') },
      { label: S.logOff, action: () => ctx.open('logoff:logoff') },
      { label: fr ? 'Verrouiller' : 'Lock', action: () => ctx.open('lock') },
      { sep: true },
      { label: fr ? 'Redémarrer' : 'Restart', action: () => ctx.open('shutdown:restart') },
      { label: fr ? 'Mettre en veille' : 'Sleep', action: () => ctx.open('shutdown:standby') },
      ...(V.vista ? [{ label: fr ? 'Arrêter' : 'Shut Down', action: () => ctx.open('shutdown:off') }] : []),
    ];
  const upMenu = (b: HTMLElement, items: MenuItem[]) => {
    const r = b.getBoundingClientRect();
    b.classList.add('on');
    popup(items, r.left, r.top - 2, root, { cls: 'xm-up xm-power', keep: [el], onClose: () => b.classList.remove('on') });
  };

  // filled by buildAero / buildEleven: back to the left column's first view, repaint the recommendations
  let resetLeft = () => {};
  let paintHome = () => {};

  // ---------- the search ----------
  let results: HTMLElement;
  let searchBox: HTMLInputElement;
  const search = (q: string) => {
    const on = q.trim().length > 0;
    el.classList.toggle('ws-searching', on);
    results.hidden = !on;
    if (!on) return;
    const k = norm(q.trim());
    const all = searchable();
    const hits = all.filter((l) => norm(l.label).startsWith(k)).concat(all.filter((l) => !norm(l.label).startsWith(k) && norm(l.label).includes(k))).slice(0, 14);
    results.innerHTML = '';
    const h = document.createElement('div');
    h.className = 'ws-rh';
    h.textContent = hits.length ? (V.eleven ? (fr ? 'Meilleur résultat' : 'Best match') : (fr ? 'Programmes' : 'Programs')) : (fr ? `Aucun élément ne correspond à votre recherche.` : 'No items match your search.');
    results.appendChild(h);
    hits.forEach((l, i) => results.appendChild(row(l, `ws-i${i === 0 ? ' first' : ''}`, V.eleven && i === 0 ? 32 : 16)));
    if (!V.eleven) {
      const web = document.createElement('button');
      web.type = 'button';
      web.className = 'ws-i ws-web';
      web.innerHTML = `${iconImg('search', 16)}<span class="ws-lb"><b></b></span>`;
      (web.querySelector('b') as HTMLElement).textContent = fr ? 'Rechercher partout' : 'Search Everywhere';
      web.addEventListener('click', (e) => { e.stopPropagation(); go(`search:${q.trim()}`); });
      results.appendChild(web);
    }
  };
  const searchUi = (ph: string) => {
    const s = document.createElement('div');
    s.className = 'ws-search';
    s.innerHTML = `<input type="search" enterkeyhint="go" autocomplete="off" spellcheck="false"><i>${LENS}</i>`;
    searchBox = s.querySelector('input') as HTMLInputElement;
    searchBox.placeholder = ph;
    searchBox.setAttribute('aria-label', ph);
    searchBox.addEventListener('input', () => search(searchBox.value));
    searchBox.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); (results.querySelector('.ws-i') as HTMLElement | null)?.click(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); (results.querySelector('.ws-i') as HTMLElement | null)?.focus(); }
    });
    return s;
  };

  if (V.aero) buildAero(); else buildEleven();

  // ---------- Vista and 7 ----------
  function buildAero() {
    el.innerHTML = `
      <div class="ws-l">
        <div class="ws-list"><div class="ws-pins"></div><div class="ws-mfu"></div></div>
        <div class="ws-tree" hidden></div>
        <div class="ws-res" hidden></div>
        <button type="button" class="ws-all"><i></i><span></span></button>
      </div>
      <div class="ws-r">
        <div class="ws-pic"><span class="ws-frame"></span></div>
        <div class="ws-places"></div>
        <div class="ws-foot"></div>
      </div>`;
    const left = el.querySelector('.ws-l') as HTMLElement;
    left.appendChild(searchUi(V.vista ? (fr ? 'Rechercher' : 'Start Search') : (fr ? 'Rechercher les programmes et fichiers' : 'Search programs and files')));
    results = el.querySelector('.ws-res') as HTMLElement;
    // pinned (Vista: Internet, e-mail, the console) and the most used
    const pins: Leaf[] = V.vista
      ? [{ label: fr ? 'Internet' : 'Internet', sub: S.ie, icon: 'ie', t: 'ie' }, { label: fr ? 'Courrier électronique' : 'E-mail', sub: 'Windows Mail', icon: 'outlook', t: 'outlook' }]
      : [{ label: 'ePS5e', sub: fr ? 'Lancer la console PS5' : 'Launch the PS5 console', icon: 'emu', t: 'emu' }];
    const mfu: Leaf[] = [
      // the welcome program first, as on the real ones (Vista's Welcome Center, 7's Getting Started)
      { label: tr(ED.welcome.name, fr), icon: ED.welcome.icon, t: 'tour' },
      ...(V.vista ? [{ label: 'ePS5e', icon: 'emu', t: 'emu' }] : []),
      { label: S.msn, icon: MSG_ICON, t: 'msn' },
      { label: S.wmp, icon: 'wmp', t: 'wmp' },
      ...(V.vista ? [{ label: fr ? 'Galerie de photos Windows' : 'Windows Photo Gallery', icon: 'pictures', t: 'folder:pictures' }, { label: fr ? 'Volet Windows' : 'Windows Sidebar', icon: 'flip', t: 'gadgets' }] : [{ label: 'Paint', icon: 'paint', t: 'paint' }]),
      { label: fr ? 'Flipper MMC' : 'MMC Pinball', icon: 'pinball', t: 'pinball' },
      { label: S.solitaire, icon: 'cards', t: 'solitaire' },
      { label: 'Windows Anytime Upgrade', icon: 'anytime', t: 'anytime' },
    ];
    pins.forEach((e) => el.querySelector('.ws-pins')!.appendChild(row(e, 'ws-i big bold', 32)));
    mfu.forEach((e) => el.querySelector('.ws-mfu')!.appendChild(row(e, 'ws-i big', 32)));

    // « Tous les programmes »: the tree, in place of the list
    const tree = el.querySelector('.ws-tree') as HTMLElement;
    const allB = el.querySelector('.ws-all') as HTMLElement;
    const allLabel = allB.querySelector('span') as HTMLElement;
    allLabel.textContent = S.allPrograms;
    const branch = (items: MenuItem[], host: HTMLElement, depth: number) => {
      for (const it of items) {
        if (it.sep) continue;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `ws-t${it.sub ? ' fold' : ''}`;
        b.style.setProperty('--d', String(depth));
        b.setAttribute('role', 'menuitem');
        b.innerHTML = `${iconImg(it.sub ? 'folder' : it.icon ?? 'app', 16)}<span></span>`;
        (b.querySelector('span') as HTMLElement).textContent = it.label ?? '';
        host.appendChild(b);
        if (it.sub) {
          const kids = document.createElement('div');
          kids.className = 'ws-kids';
          kids.hidden = true;
          host.appendChild(kids);
          b.setAttribute('aria-expanded', 'false');
          b.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!kids.childElementCount) branch(it.sub!, kids, depth + 1);
            kids.hidden = !kids.hidden;
            b.classList.toggle('open', !kids.hidden);
            b.setAttribute('aria-expanded', String(!kids.hidden));
            if (!kids.hidden) (kids.lastElementChild as HTMLElement | null)?.scrollIntoView({ block: 'nearest' });
          });
        } else b.addEventListener('click', (e) => { e.stopPropagation(); xsnd.click(); close(); it.action?.(); });
      }
    };
    const showAll = (on: boolean) => {
      if (on && !tree.childElementCount) branch(programsMenu(ctx), tree, 0);
      tree.hidden = !on;
      (el.querySelector('.ws-list') as HTMLElement).hidden = on;
      allB.classList.toggle('back', on);
      allLabel.textContent = on ? (fr ? 'Précédent' : 'Back') : S.allPrograms;
      if (on) (tree.querySelector('.ws-t') as HTMLElement | null)?.focus({ preventScroll: true });
    };
    allB.addEventListener('click', (e) => { e.stopPropagation(); showAll(tree.hidden); });
    let hoverT = 0;
    allB.addEventListener('pointerenter', () => { if (!tree.hidden) return; clearTimeout(hoverT); hoverT = window.setTimeout(() => { if (allB.matches(':hover')) showAll(true); }, 900); });
    resetLeft = () => { showAll(false); searchBox.value = ''; search(''); };

    // the places, under the user's picture (which shows the place the pointer is on)
    const pr = el.querySelector('.ws-places') as HTMLElement;
    const frame = el.querySelector('.ws-frame') as HTMLElement;
    const paintFrame = (ic?: string) => { frame.innerHTML = iconImg(ic ?? userPic(), 48); };
    paintFrame();
    const userRow = row({ label: userName(), icon: userPic(), t: 'folder:docs' }, 'ws-p ws-user bold', 16);
    pr.appendChild(userRow);
    places.forEach((p) => {
      if (p === 'sep') { pr.appendChild(document.createElement('hr')); return; }
      const sub = p.label === S.recentDocs ? recentLeaves : p.label === S.connectTo ? connect : null;
      const b = row(p, `ws-p${sub ? ' has-sub' : ''}`, 16);
      if (sub) {
        // « Éléments récents », « Connexion »: they cascade
        b.setAttribute('aria-haspopup', 'menu');
        const openSub = () => {
          if (b.classList.contains('open')) return;
          const r = b.getBoundingClientRect();
          b.classList.add('open');
          popup(sub(), r.right - 2, r.top, root, { keep: [el], onClose: () => b.classList.remove('open') });
        };
        b.addEventListener('click', (e) => { e.stopPropagation(); openSub(); (document.querySelector('.xm .xm-i') as HTMLElement | null)?.focus(); });
        b.addEventListener('pointerenter', () => setTimeout(() => { if (b.matches(':hover')) openSub(); }, 300));
      }
      b.addEventListener('pointerenter', () => { paintFrame(p.icon); if (!sub && el.querySelector('.ws-p.open')) closeMenus(); });
      pr.appendChild(b);
    });
    userRow.addEventListener('pointerenter', () => paintFrame());
    pr.addEventListener('pointerleave', () => paintFrame());
    onSet((_, ch) => {
      if (!('userName' in ch || 'userPic' in ch)) return;
      (userRow.querySelector('b') as HTMLElement).textContent = userName();
      userRow.querySelector('img')!.outerHTML = iconImg(userPic(), 16);
      paintFrame();
    });

    // the foot: Vista sleep, lock and the arrow; 7 « Arrêter » and the arrow
    const foot = el.querySelector('.ws-foot') as HTMLElement;
    if (V.vista) {
      foot.innerHTML = `<button type="button" class="ws-pw ws-sleep" title="${fr ? 'Mettre l’ordinateur en veille' : 'Put the computer to sleep'}" aria-label="${fr ? 'Mettre en veille' : 'Sleep'}">${POWER}</button><button type="button" class="ws-pw ws-lock" title="${fr ? 'Verrouiller cet ordinateur' : 'Lock this computer'}" aria-label="${fr ? 'Verrouiller' : 'Lock'}">${LOCK}</button><button type="button" class="ws-more" aria-label="${fr ? 'Autres options' : 'More options'}"></button>`;
      foot.querySelector('.ws-sleep')!.addEventListener('click', (e) => { e.stopPropagation(); go('shutdown:standby'); });
      foot.querySelector('.ws-lock')!.addEventListener('click', (e) => { e.stopPropagation(); go('lock'); });
    } else {
      foot.innerHTML = `<button type="button" class="ws-shut"><span>${esc(S.shutDown)}</span></button><button type="button" class="ws-more" aria-label="${fr ? 'Autres options d’arrêt' : 'Shut down options'}"></button>`;
      foot.querySelector('.ws-shut')!.addEventListener('click', (e) => { e.stopPropagation(); go('shutdown:off'); });
    }
    const more = foot.querySelector('.ws-more') as HTMLElement;
    more.addEventListener('click', (e) => { e.stopPropagation(); const r = more.getBoundingClientRect(); more.classList.add('on'); popup(powerItems(), r.right - 2, r.top, root, { cls: 'xm-power', keep: [el], onClose: () => more.classList.remove('on') }); });
  }

  // ---------- Windows 11 ----------
  function buildEleven() {
    el.innerHTML = `
      <div class="ws-top"></div>
      <div class="ws-home">
        <section class="ws-sec"><header><b>${fr ? 'Épinglé' : 'Pinned'}</b><button type="button" class="ws-pill ws-allb">${esc(S.allPrograms)}<i></i></button></header><div class="ws-grid"></div></section>
        <section class="ws-sec"><header><b>${esc(S.recentDocs)}</b></header><div class="ws-recs"></div></section>
      </div>
      <div class="ws-apps" hidden><header><b>${esc(S.allPrograms)}</b><button type="button" class="ws-pill ws-back"><i></i>${fr ? 'Précédent' : 'Back'}</button></header><div class="ws-alist"></div></div>
      <div class="ws-res" hidden></div>
      <div class="ws-foot"><button type="button" class="ws-user"><span class="ws-av"></span><span class="ws-un"></span></button><button type="button" class="ws-pw" title="${fr ? 'Marche/Arrêt' : 'Power'}" aria-label="${fr ? 'Marche/Arrêt' : 'Power'}">${POWER}</button></div>`;
    (el.querySelector('.ws-top') as HTMLElement).appendChild(searchUi(fr ? 'Tapez ici pour effectuer une recherche' : 'Type here to search'));
    results = el.querySelector('.ws-res') as HTMLElement;
    const pins: Leaf[] = [
      { label: 'Edge', icon: 'ie', t: 'ie' },
      { label: fr ? 'Courrier' : 'Mail', icon: 'outlook', t: 'outlook' },
      { label: fr ? 'Explorateur' : 'File Explorer', icon: 'explorer', t: 'folder:projects' },
      { label: fr ? 'Paramètres' : 'Settings', icon: 'settings', t: 'settings' },
      { label: 'ePS5e', icon: 'emu', t: 'emu' },
      { label: 'Photos', icon: 'pictures', t: 'folder:pictures' },
      { label: fr ? 'Projets' : 'Projects', icon: 'projects', t: 'folder:projects' },
      { label: 'Paint', icon: 'paint', t: 'paint' },
      { label: fr ? 'Bloc-notes' : 'Notepad', icon: 'notepad', t: 'notepad' },
      { label: fr ? 'Calculatrice' : 'Calculator', icon: 'calc', t: 'calc' },
      { label: fr ? 'Lecteur multimédia' : 'Media Player', icon: 'wmp', t: 'wmp' },
      { label: 'Solitaire', icon: 'cards', t: 'solitaire' },
      { label: fr ? 'Démineur' : 'Minesweeper', icon: 'mine', t: 'minesweeper' },
      { label: fr ? 'Flipper' : 'Pinball', icon: 'pinball', t: 'pinball' },
      { label: 'Terminal', icon: 'cmd', t: 'cmd' },
      { label: 'Facebook', icon: MSG_ICON, t: 'msn' },
      { label: 'Boot Camp', icon: 'bootcamp', t: 'bootcamp' },
      { label: tr(ED.welcome.name, fr), icon: ED.welcome.icon, t: 'tour' },
    ];
    const grid = el.querySelector('.ws-grid') as HTMLElement;
    pins.forEach((p) => {
      const b = row(p, 'ws-tile', 32);
      b.addEventListener('contextmenu', (e) => {
        e.preventDefault(); e.stopPropagation();
        popup([{ label: fr ? 'Ouvrir' : 'Open', action: () => go(p.t!) }, { label: fr ? 'Désépingler de l’écran de démarrage' : 'Unpin from Start', disabled: true }], e.clientX, e.clientY, root, { keep: [el] });
      });
      grid.appendChild(b);
    });
    // « Nos recommandations »: the projects opened last, else the newest ones
    const recs = el.querySelector('.ws-recs') as HTMLElement;
    const paintRecs = () => {
      const seen = recentProjects().map((s) => ctx.bySlug(s)).filter((p): p is XProject => !!p);
      const fill = D.projects.filter((p) => !p.parent && !p.archived && !seen.includes(p)).sort((a, b) => b.year - a.year);
      recs.innerHTML = '';
      [...seen.map((p) => ({ p, sub: fr ? 'Ouvert récemment' : 'Recently opened' })), ...fill.map((p) => ({ p, sub: `${p.category} · ${p.year}` }))].slice(0, 6)
        .forEach(({ p, sub }) => recs.appendChild(row({ label: p.name, sub, icon: p.icon, t: `project:${p.slug}` }, 'ws-rec', 32)));
    };
    paintRecs();
    paintHome = paintRecs;

    // « Toutes les applications »: alphabetical, with the letters, folders unfolding in place
    const apps = el.querySelector('.ws-apps') as HTMLElement, home = el.querySelector('.ws-home') as HTMLElement;
    const alist = el.querySelector('.ws-alist') as HTMLElement;
    const fill = () => {
      if (alist.childElementCount) return;
      const items = programsMenu(ctx).filter((i) => !i.sep && i.label).sort((a, b) => norm(a.label!).localeCompare(norm(b.label!)));
      let letter = '';
      for (const it of items) {
        const l = norm(it.label!)[0].toUpperCase();
        if (l !== letter) { letter = l; const h = document.createElement('div'); h.className = 'ws-letter'; h.textContent = /[A-Z]/.test(l) ? l : '#'; alist.appendChild(h); }
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `ws-a${it.sub ? ' fold' : ''}`;
        b.innerHTML = `${iconImg(it.sub ? 'folder' : it.icon ?? 'app', 24)}<span></span>`;
        (b.querySelector('span') as HTMLElement).textContent = it.label!;
        alist.appendChild(b);
        if (it.sub) {
          const kids = document.createElement('div');
          kids.className = 'ws-kids';
          kids.hidden = true;
          flatten(it.sub).forEach((k) => kids.appendChild(row(k, 'ws-a ws-a2', 24)));
          alist.appendChild(kids);
          b.addEventListener('click', (e) => { e.stopPropagation(); kids.hidden = !kids.hidden; b.classList.toggle('open', !kids.hidden); });
        } else b.addEventListener('click', (e) => { e.stopPropagation(); xsnd.click(); close(); it.action?.(); });
      }
    };
    const showApps = (on: boolean) => { if (on) fill(); apps.hidden = !on; home.hidden = on; if (on) alist.scrollTop = 0; };
    el.querySelector('.ws-allb')!.addEventListener('click', (e) => { e.stopPropagation(); showApps(true); });
    el.querySelector('.ws-back')!.addEventListener('click', (e) => { e.stopPropagation(); showApps(false); });
    resetLeft = () => { showApps(false); searchBox.value = ''; search(''); };

    // the user and the power button
    const user = el.querySelector('.ws-user') as HTMLElement;
    const paintUser = () => { (user.querySelector('.ws-av') as HTMLElement).innerHTML = iconImg(userPic(), 32); (user.querySelector('.ws-un') as HTMLElement).textContent = userName(); };
    paintUser();
    onSet((_, ch) => { if ('userName' in ch || 'userPic' in ch) paintUser(); });
    user.addEventListener('click', (e) => {
      e.stopPropagation();
      upMenu(user, [
        { label: fr ? 'Modifier les paramètres du compte' : 'Change account settings', icon: 'users', action: () => ctx.open('settings:accounts') },
        { label: fr ? 'Verrouiller' : 'Lock', action: () => ctx.open('lock') },
        { label: S.logOff, action: () => ctx.open('logoff:logoff') },
      ]);
    });
    const pw = el.querySelector('.ws-pw') as HTMLElement;
    pw.addEventListener('click', (e) => { e.stopPropagation(); upMenu(pw, powerItems()); });
  }

  root.appendChild(el);

  // ---------- open, close, the keys ----------
  const outside = (e: PointerEvent) => {
    const t = e.target as Node;
    if (el.contains(t) || hooks.startButton.contains(t) || (t as Element).closest?.('.xm, .wtb-search')) return;
    close();
  };
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      if (searchBox.value) { searchBox.value = ''; search(''); searchBox.focus(); return; }
      close(); hooks.startButton.focus(); return;
    }
    // typing anywhere goes to the search box, as on the real thing
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && document.activeElement !== searchBox && !(e.target as HTMLElement).matches('input, textarea')) {
      searchBox.focus();
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    if (document.activeElement === searchBox) return;
    const bs = [...el.querySelectorAll<HTMLElement>('button')].filter((b) => b.offsetParent);
    const k = bs.indexOf(document.activeElement as HTMLElement);
    e.preventDefault();
    bs[(k + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length]?.focus();
  };
  function open() {
    if (!el.hidden) return;
    resetLeft();
    paintHome();
    el.hidden = false;
    el.classList.remove('in');
    void el.offsetWidth;
    el.classList.add('in');
    hooks.onToggle(true);
    document.addEventListener('pointerdown', outside, true);
    el.addEventListener('keydown', keys);
    // the search box has the focus, as on the real thing (not on a touch screen: no keyboard popping up)
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) searchBox.focus({ preventScroll: true });
    else (el.querySelector('button') as HTMLElement | null)?.focus({ preventScroll: true });
  }
  function close() {
    if (el.hidden) return;
    closeMenus();
    el.hidden = true;
    hooks.onToggle(false);
    document.removeEventListener('pointerdown', outside, true);
    el.removeEventListener('keydown', keys);
  }
  return { el, open, close, toggle: () => (el.hidden ? open() : close()), isOpen: () => !el.hidden };
}
