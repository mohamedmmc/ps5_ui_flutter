// Windows Explorer: « Mes projets » (the 26 projects shown in groups, one per shelf of the console's Library, the
// visitor's shelf first), « Mes documents », « Mes images », « Poste de travail ». Thumbnails, Tiles or Details view
// (sortable columns), « Afficher par groupes », back / forward / up, the task pane (one click on a project previews
// it there, with its tasks) and the status bar.
import { PROFILE_SHELF } from '../desktop';
import { iconImg } from '../icons';
import { popup, type MenuItem } from '../menu';
import { pane, paneLink } from './project';
import { SYSTEMS, yearOf } from '../../registry';
import { userRoot, V } from '../win';
import type { Ctx, XProject } from '../types';
import type { WM, Win } from '../wm';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

type View = 'film' | 'thumbs' | 'tiles' | 'details';
type Col = 'name' | 'type' | 'info' | 'state' | 'year';
type Item = {
  key: string; name: string; icon: string; type: string; info: string; year?: number; target: string; folder?: boolean;
  /** Projects: cover, group (shelf) and state, for Thumbnails, groups and Details. */
  slug?: string; thumb?: string; logo?: boolean; tall?: boolean; group?: string; state?: string; big?: string;
};
type Folder = { id: string; title: string; icon: string; address: string; parent: string | null; items: Item[]; tasks?: { icon: string; label: string; target: string }[]; view?: View; groups?: boolean };

const groupOf = (ctx: Ctx, p: XProject) => ctx.D.shelves.find((s) => s.id === p.shelf)?.group ?? '';
const asItem = (ctx: Ctx, p: XProject): Item => ({
  key: p.slug, slug: p.slug, name: p.name, icon: p.icon, type: groupOf(ctx, p), info: p.category, year: p.year, target: `project:${p.slug}`,
  thumb: p.thumb, logo: p.coverLogo, tall: p.coverTall, group: groupOf(ctx, p), state: p.state, big: p.cover || p.card,
});
const shelfItems = (ctx: Ctx, id: string) => (ctx.D.shelves.find((s) => s.id === id)?.slugs ?? []).map((s) => ctx.bySlug(s)).filter((p): p is XProject => !!p).map((p) => asItem(ctx, p));

function folderOf(ctx: Ctx, id: string): Folder | null {
  const { S, D } = ctx;
  const root = userRoot(D.lang === 'fr');
  if (id === 'projects') {
    // every project at once, grouped by shelf; the shelf of the logon account comes first
    const first = PROFILE_SHELF[ctx.profile];
    const order = [...D.shelves].sort((a, b) => Number(b.id === first) - Number(a.id === first));
    const items = order.flatMap((sh) => shelfItems(ctx, sh.id));
    return { id, title: S.myProjects, icon: 'projects', address: `${root}\\${S.myProjects}`, parent: null, items, view: 'thumbs', groups: true };
  }
  if (id === 'computer') {
    const fr = D.lang === 'fr';
    return {
      id, title: S.myComputer, icon: 'computer', address: S.myComputer, parent: null,
      tasks: [
        { icon: 'sysinfo', label: fr ? 'Afficher les informations système' : 'View system information', target: 'sysprops' },
        { icon: 'addremove', label: fr ? 'Ajouter ou supprimer des programmes' : 'Add or remove programs', target: 'addremove' },
        { icon: 'control', label: fr ? 'Modifier un paramètre' : 'Change a setting', target: 'control' },
        { icon: 'switchOs', label: fr ? 'Changer de système' : 'Switch system', target: 'switchos' },
        { icon: 'hackintosh', label: fr ? 'Redémarrer sous macOS' : 'Restart in macOS', target: 'hackintosh' },
      ],
      items: [
        { key: 'c', name: `${V.name} (C:)`, icon: 'drive', type: fr ? 'Disque local' : 'Local Disk', info: `${S.myProjects} · ${D.projects.length}`, target: 'folder:projects', folder: true },
        { key: 'p', name: 'MMC Console (P:)', icon: 'driveConsole', type: fr ? 'Disque local · autre système' : 'Local Disk · other system', info: fr ? 'Redémarrer dessus' : 'Restart into it', target: 'drive:p' },
        { key: 'm', name: 'Macintosh HD (M:)', icon: 'driveMac', type: fr ? 'Disque local · autre système' : 'Local Disk · other system', info: `APFS · macOS · ${yearOf('mac')}`, target: 'drive:m' },
        { key: 'd', name: fr ? 'Lecteur CD (D:) · Bandes originales' : 'CD Drive (D:) · Soundtracks', icon: 'cd', type: fr ? 'Lecteur CD' : 'CD Drive', info: 'Winamp', target: 'winamp' },
        { key: 'docs', name: S.myDocuments, icon: 'docs', type: S.folderType, info: '', target: 'folder:docs', folder: true },
      ],
    };
  }
  if (id === 'secret') {
    const fr = D.lang === 'fr';
    return {
      id, title: fr ? 'Dossier secret' : 'Secret folder', icon: 'folder', address: `${root}\\${fr ? 'Bureau' : 'Desktop'}\\${fr ? 'Dossier secret' : 'Secret folder'}`, parent: null,
      items: [
        { key: 'next', name: fr ? 'prochain-systeme.txt' : 'next-system.txt', icon: 'txt', type: fr ? 'Document texte' : 'Text Document', info: '1 Ko', target: 'note:next' },
        { key: 'credits', name: fr ? 'credits.txt' : 'credits.txt', icon: 'txt', type: fr ? 'Document texte' : 'Text Document', info: '1 Ko', target: 'note:credits' },
      ],
    };
  }
  // one shelf as its own folder (Start › Programmes › Archives, a project window's « Suite The Landlord »)
  if (id === 'archives') {
    return { id, title: S.archives, icon: 'folder', address: `${root}\\${S.myProjects}\\${S.archives}`, parent: 'projects', items: shelfItems(ctx, 'classics'), view: 'thumbs' };
  }
  if (id.startsWith('dlc:') || id.startsWith('shelf:')) {
    const main = id.startsWith('dlc:') ? ctx.bySlug(id.slice(4)) : undefined;
    const sh = D.shelves.find((s) => s.id === (main ? main.shelf : id.slice(6)));
    if (!sh) return null;
    return { id, title: sh.group, icon: 'folder', address: `${root}\\${S.myProjects}\\${sh.group}`, parent: 'projects', items: shelfItems(ctx, sh.id), view: 'thumbs' };
  }
  if (id === 'docs') {
    return {
      id, title: S.myDocuments, icon: 'docs', address: `${root}\\${S.myDocuments}`, parent: null,
      items: [
        { key: 'projects', name: S.myProjects, icon: 'projects', type: S.folderType, info: S.items(D.projects.length), target: 'folder:projects', folder: true },
        { key: 'pictures', name: S.myPictures, icon: 'pictures', type: S.folderType, info: '', target: 'folder:pictures', folder: true },
        { key: 'music', name: S.myMusic, icon: 'music', type: S.folderType, info: 'Winamp', target: 'winamp', folder: true },
        { key: 'readme', name: S.readme, icon: 'txt', type: 'Document texte', info: '1 Ko', target: 'readme' },
        { key: 'cv', name: S.cv, icon: 'pdf', type: 'Adobe Acrobat Document', info: 'PDF', target: 'cv' },
        { key: 'cvats', name: S.cvAts, icon: 'pdf', type: 'Adobe Acrobat Document', info: 'PDF', target: 'cvAts' },
        { key: 'cvdoc', name: 'CV.doc', icon: 'wordpad', type: D.lang === 'fr' ? 'Document WordPad' : 'WordPad Document', info: '96 Ko', target: 'wordpad' },
      ],
    };
  }
  if (id === 'pictures') {
    const items: Item[] = D.projects
      .filter((p) => p.gallery.length)
      .map((p) => ({ key: p.slug, name: p.name, icon: 'pictures', type: S.folderType, info: S.items(p.gallery.length), target: `viewer:${p.slug}:0`, folder: true }));
    return { id, title: S.myPictures, icon: 'pictures', address: `${root}\\${S.myDocuments}\\${S.myPictures}`, parent: 'docs', items };
  }
  return null;
}

const macName = (l: 'fr' | 'en') => SYSTEMS.find((x) => x.id === 'mac')?.name[l] ?? 'macOS';
/** P: holds the console, M: the Mac (restart into either, on the same page). */
export async function openDrive(wm: WM, ctx: Ctx, id: string) {
  const { msgbox } = await import('../dialogs');
  const fr = ctx.D.lang === 'fr';
  if (id === 'p') {
    const r = await msgbox(wm, ctx.S, {
      title: 'MMC Console (P:)',
      text: fr ? 'Ce disque contient un autre système : MMC Console, la console du portfolio.\nVoulez-vous redémarrer l’ordinateur dessus ? Vous retrouverez la même page.' : 'This disk holds another system: MMC Console, the portfolio’s console.\nDo you want to restart the computer into it? You will land on the same page.',
      icon: 'question',
      buttons: [fr ? 'Redémarrer' : 'Restart', fr ? 'Annuler' : 'Cancel'],
    });
    if (r === 0) (await import('../../registry')).bootInto('console');
    return;
  }
  if (id === 'm') {
    const r = await msgbox(wm, ctx.S, {
      title: 'Macintosh HD (M:)',
      text: fr ? `Windows ne peut pas lire ce disque : il est au format APFS.\nIl contient ${macName('fr')} (${yearOf('mac')}). Voulez-vous redémarrer l’ordinateur dessus (Boot Camp) ? Vous retrouverez la même page.` : `Windows cannot read this disk: it is in APFS format.\nIt holds ${macName('en')} (${yearOf('mac')}). Do you want to restart the computer into it (Boot Camp)? You will land on the same page.`,
      icon: 'question',
      buttons: [fr ? 'Redémarrer' : 'Restart', fr ? 'Annuler' : 'Cancel'],
    });
    if (r === 0) ctx.open('restartto:mac');
  }
}

export function openExplorer(wm: WM, ctx: Ctx, start: string) {
  const { S, D } = ctx;
  const fr = D.lang === 'fr';
  const first = folderOf(ctx, start);
  if (!first) return null;
  // one Explorer window; opening another folder navigates it
  const existing = wm.get('explorer');
  if (existing) { (existing as Win & { go?: (id: string) => void }).go?.(start); wm.focus(existing); return existing; }
  let hist: string[] = [start];
  let pos = 0;
  const phone = () => innerWidth < 700;
  // the view chosen for each folder (Explorer remembers it per folder); « Afficher par groupes » is on by default
  const views = new Map<string, View>();
  const viewOf = (f: Folder): View => views.get(f.id) ?? f.view ?? (phone() ? 'details' : 'tiles');
  let grouped = true;
  let sort: { col: Col; dir: 1 | -1 } | null = null;
  const win = wm.open({
    id: 'explorer',
    title: first.title,
    icon: first.icon,
    width: 840,
    height: 580,
    minWidth: 340,
    cls: 'xw-app',
    path: start === 'projects' ? ctx.D.paths.library : undefined,
    build: (body, w) => {
      body.innerHTML = `
        <div class="xw-menu">${[S.file, S.edit].map((m) => `<span>${esc(m)}</span>`).join('')}<span data-menu="view">${esc(S.view)}</span>${[S.favorites, S.tools, S.helpMenu].map((m) => `<span>${esc(m)}</span>`).join('')}</div>
        <div class="xw-tools">
          <button type="button" class="xtb" data-nav="back">${iconImg('back', 24)}<span>${esc(S.back)}</span></button>
          <button type="button" class="xtb" data-nav="fwd" title="${fr ? 'Suivante' : 'Forward'}" aria-label="${fr ? 'Suivante' : 'Forward'}">${iconImg('fwd', 24)}</button>
          <button type="button" class="xtb" data-nav="up" title="${fr ? 'Dossier parent' : 'Up'}" aria-label="${fr ? 'Dossier parent' : 'Up'}">${iconImg('up', 24)}</button>
          <i class="xtb-sep"></i>
          <button type="button" class="xtb xtb-drop" data-view aria-haspopup="menu">${iconImg('app', 24)}<span>${esc(S.view)}</span></button>
        </div>
        <div class="xw-addr"><span>${esc(S.address)}</span><div class="xw-addr-f"><img class="xi" width="16" height="16" alt=""><input aria-label="${esc(S.address)}" spellcheck="false"></div><button type="button" class="xw-go">${iconImg('fwd', 16)}<span>${esc(S.go)}</span></button></div>
        <div class="xw-split">
          <aside class="xtp"></aside>
          <div class="xw-doc xe" role="listbox"></div>
        </div>
        <div class="xw-status"><span class="xe-count"></span><span>${iconImg('computer', 16)} ${esc(S.myComputer)}</span></div>`;
      const list = body.querySelector('.xe') as HTMLElement;
      const side = body.querySelector('.xtp') as HTMLElement;
      const addr = body.querySelector('.xw-addr input') as HTMLInputElement;
      const addrIcon = body.querySelector('.xw-addr-f img') as HTMLImageElement;
      const count = body.querySelector('.xe-count') as HTMLElement;
      const cur = () => folderOf(ctx, hist[pos])!;
      const hasState = (f: Folder) => f.items.some((i) => i.state);

      const sorted = (items: Item[]) => {
        if (!sort) return items;
        const { col, dir } = sort;
        const val = (i: Item) => (col === 'year' ? i.year ?? 0 : (i[col] ?? '').toString().toLowerCase());
        return [...items].sort((a, b) => (val(a) < val(b) ? -dir : val(a) > val(b) ? dir : 0));
      };
      /** The items as groups (one per shelf) when « Afficher par groupes » is on, else one list. */
      const groupsOf = (f: Folder) => {
        if (!f.groups || !grouped) return [{ name: '', items: sorted(f.items) }];
        const out: { name: string; items: Item[] }[] = [];
        for (const it of f.items) {
          let g = out.find((x) => x.name === it.group);
          if (!g) out.push((g = { name: it.group ?? '', items: [] }));
          g.items.push(it);
        }
        return out.map((g) => ({ ...g, items: sorted(g.items) }));
      };
      const thumb = (it: Item) =>
        it.thumb
          ? `<span class="xe-th${it.logo ? ' logo' : ''}${it.tall ? ' tall' : ''}"><img src="${it.thumb}" alt="" loading="lazy" decoding="async"></span>`
          : `<span class="xe-th icon">${iconImg(it.icon, 48)}</span>`;
      const head = (f: Folder) => {
        const cols: [Col, string][] = [['name', S.name], ['type', S.type], ['info', S.category], ...(hasState(f) ? [['state', S.stateCol] as [Col, string]] : []), ['year', S.year]];
        return `<tr>${cols.map(([c, l]) => `<th data-sort="${c}"${sort?.col === c ? ` class="on ${sort.dir > 0 ? 'up' : 'down'}"` : ''}>${esc(l)}</th>`).join('')}</tr>`;
      };

      const render = () => {
        const f = cur();
        const view = viewOf(f);
        w.setTitle(f.title);
        addr.value = f.address;
        addrIcon.src = (iconImg(f.icon, 16).match(/src="([^"]+)"/) ?? [])[1] ?? '';
        count.textContent = S.items(f.items.length);
        (body.querySelector('[data-nav="back"]') as HTMLButtonElement).disabled = pos === 0;
        (body.querySelector('[data-nav="fwd"]') as HTMLButtonElement).disabled = pos >= hist.length - 1;
        (body.querySelector('[data-nav="up"]') as HTMLButtonElement).disabled = !f.parent;
        list.className = `xw-doc xe xe-${view}`;
        if (view === 'film') { renderFilm(f); renderSide(f, sorted(f.items)[film]); return; }
        const groups = groupsOf(f);
        const span = hasState(f) ? 5 : 4;
        if (view === 'details') {
          list.innerHTML = `<table class="xlv xe-table"><thead>${head(f)}</thead><tbody>${groups.map((g) =>
            (g.name ? `<tr class="xe-ghr"><th colspan="${span}">${esc(g.name)} <small>(${g.items.length})</small></th></tr>` : '') +
            g.items.map((it) => `<tr class="xe-i" tabindex="0" data-t="${esc(it.target)}" data-k="${esc(it.key)}"><td>${iconImg(it.icon, 16)} ${esc(it.name)}</td><td>${esc(it.type)}</td><td>${esc(it.info)}</td>${span === 5 ? `<td>${esc(it.state ?? '')}</td>` : ''}<td>${it.year ?? ''}</td></tr>`).join('')
          ).join('')}</tbody></table>`;
        } else {
          list.innerHTML = groups.map((g) =>
            (g.name ? `<div class="xe-gh" role="presentation"><b>${esc(g.name)}</b> <small>(${g.items.length})</small></div>` : '') +
            g.items.map((it) => view === 'thumbs'
              ? `<button type="button" class="xe-i" data-t="${esc(it.target)}" data-k="${esc(it.key)}">${thumb(it)}<b>${esc(it.name)}</b></button>`
              : `<button type="button" class="xe-i" data-t="${esc(it.target)}" data-k="${esc(it.key)}">${iconImg(it.icon, 48)}<span><b>${esc(it.name)}</b><small>${esc(it.info || it.type)}</small>${it.year ? `<small>${it.year}</small>` : ''}</span></button>`
            ).join('')
          ).join('');
        }
        renderSide(f);
      };

      /** « Pellicule »: the chosen item large, previous / next, and the strip of all the items below. */
      let film = 0;
      const renderFilm = (f: Folder) => {
        const items = sorted(f.items);
        film = Math.min(film, items.length - 1);
        const it = items[film];
        const big = it?.big || it?.thumb;
        list.innerHTML = `<div class="xe-film">
          <div class="xe-fbig${it?.logo ? ' logo' : ''}">${big ? `<img src="${big}" alt="${esc(it.name)}" decoding="async">` : (it ? iconImg(it.icon, 96) : '')}</div>
          <div class="xe-fbar"><button type="button" class="xtb" data-film="-1" title="${esc(S.back)}">${iconImg('back', 22)}</button><b>${esc(it?.name ?? '')}</b><button type="button" class="xtb" data-film="1">${iconImg('fwd', 22)}</button></div>
          <div class="xe-fstrip">${items.map((x, k) => `<button type="button" class="xe-i${k === film ? ' sel' : ''}" data-t="${esc(x.target)}" data-k="${esc(x.key)}" data-fi="${k}" title="${esc(x.name)}">${thumb(x)}</button>`).join('')}</div>
        </div>`;
        list.querySelector('.xe-fstrip .sel')?.scrollIntoView({ block: 'nearest', inline: 'center' });
      };

      /** The blue pane: the folder's tasks, other places, and the selected item (a project: its cover and tasks). */
      const renderSide = (f: Folder, sel?: Item) => {
        const p = sel?.slug ? ctx.bySlug(sel.slug) : undefined;
        const site = p?.links.find((l) => l.kind !== 'github') ?? p?.links[0];
        const trailer = p?.videos.find((v) => v.src.includes('/media/trailer/')) ?? p?.videos.find((v) => v.orientation === 'landscape');
        const preview = p
          ? `<div class="xe-pv">${sel!.thumb ? thumb(sel!) : ''}<b>${esc(p.name)}</b><span>${esc(p.category)}</span>${p.metric ? `<span class="xe-pv-m"><b>${esc(p.metric.value)}</b> ${esc(p.metric.label)}</span>` : ''}<span>${esc(S.platforms)} : ${esc(p.platforms.join(', '))}</span><span>${esc(S.stateCol)} : ${esc(p.state)}</span></div>`
          : sel
            ? `<p class="xe-det"><b>${esc(sel.name)}</b><br>${esc(sel.type)}${sel.info ? `<br>${esc(sel.info)}` : ''}${sel.year ? `<br>${S.year} : ${sel.year}` : ''}</p>`
            : `<p class="xe-det">${esc(S.selectHint)}</p>`;
        side.innerHTML =
          (f.tasks ? pane(D.lang === 'fr' ? 'Tâches système' : 'System Tasks', f.tasks.map((t) => paneLink(t.icon, t.label, `data-open="${esc(t.target)}"`)).join('')) : '') +
          (p ? pane(S.projectTasks, [
            paneLink(p.icon, S.openIt, `data-open="project:${p.slug}"`),
            site ? paneLink(site.kind === 'github' ? 'cmd' : 'globe', site.kind === 'github' ? site.label : S.openSite, `data-open="url:${esc(site.url)}"`) : '',
            trailer ? paneLink('wmp', S.playTrailer, `data-open="wmp:${p.slug}"`) : '',
            p.gallery.length ? paneLink('pictures', S.viewShots(p.gallery.length), `data-open="viewer:${p.slug}:0"`) : '',
          ].join('')) : '') +
          pane(S.otherPlaces, [
            paneLink('desktopIcon', S.desktop, 'data-open="desktop"'),
            f.id !== 'docs' ? paneLink('docs', S.myDocuments, 'data-folder="docs"') : '',
            f.id !== 'projects' ? paneLink('projects', S.myProjects, 'data-folder="projects"') : '',
            f.id !== 'computer' ? paneLink('computer', S.myComputer, 'data-folder="computer"') : '',
          ].join('')) +
          pane(S.details, preview);
      };

      const go = (id: string) => {
        if (!folderOf(ctx, id)) return;
        hist = hist.slice(0, pos + 1).concat(id);
        pos = hist.length - 1;
        sort = null;
        film = 0;
        render();
      };
      (w as Win & { go?: (id: string) => void }).go = go;

      /** « Affichage »: the views as on XP, then « Afficher par groupes » (folders that have groups). */
      const viewMenu = (x: number, y: number, onClose?: () => void) => {
        const f = cur();
        const v = viewOf(f);
        const set = (nv: View) => () => { views.set(f.id, nv); render(); };
        const items: MenuItem[] = [
          { label: `${v === 'film' ? '● ' : ''}${S.filmstrip}`, action: set('film') },
          { label: `${v === 'thumbs' ? '● ' : ''}${S.thumbs}`, action: set('thumbs') },
          { label: `${v === 'tiles' ? '● ' : ''}${S.tiles}`, action: set('tiles') },
          { label: `${v === 'details' ? '● ' : ''}${S.details}`, action: set('details') },
          { sep: true },
          { label: `${f.groups && grouped ? '✓ ' : ''}${S.showGroups}`, disabled: !f.groups, action: () => { grouped = !grouped; render(); } },
        ];
        popup(items, x, y, ctx.root, { onClose });
      };

      body.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        const nav = t.closest<HTMLButtonElement>('[data-nav]');
        if (nav && !nav.disabled) {
          const n = nav.dataset.nav;
          if (n === 'back' && pos > 0) pos--;
          else if (n === 'fwd' && pos < hist.length - 1) pos++;
          else if (n === 'up') { const pa = cur().parent; if (pa) { go(pa); return; } }
          render();
          return;
        }
        const vb = t.closest<HTMLElement>('[data-view], .xw-menu > [data-menu="view"]');
        if (vb) {
          e.stopPropagation();
          const r = vb.getBoundingClientRect();
          vb.classList.add('open');
          viewMenu(r.left, r.bottom, () => vb.classList.remove('open'));
          return;
        }
        const th = t.closest<HTMLElement>('th[data-sort]');
        if (th) {
          const col = th.dataset.sort as Col;
          sort = sort?.col === col ? { col, dir: sort.dir === 1 ? -1 : 1 } : { col, dir: 1 };
          render();
          return;
        }
        if (t.closest('.xw-go')) { goAddress(); return; }
        const fs = t.closest<HTMLElement>('[data-film]');
        if (fs) { const n = cur().items.length; film = (film + Number(fs.dataset.film) + n) % n; render(); return; }
        const fi = t.closest<HTMLElement>('[data-fi]');
        if (fi && viewOf(cur()) === 'film') { film = Number(fi.dataset.fi); render(); return; }
        // the big picture opens what it shows
        if (t.closest('.xe-fbig')) { const it = sorted(cur().items)[film]; if (it) openItem(it.target); return; }
        const fo = t.closest<HTMLElement>('[data-folder]')?.dataset.folder;
        if (fo) { go(fo); return; }
        const op = t.closest<HTMLElement>('[data-open]')?.dataset.open;
        if (op) { ctx.open(op); return; }
        const it = t.closest<HTMLElement>('.xe-i');
        if (it) {
          list.querySelectorAll('.xe-i.sel').forEach((x) => x.classList.remove('sel'));
          it.classList.add('sel');
          const f = cur();
          renderSide(f, f.items.find((x) => x.key === it.dataset.k));
          if (matchMedia('(hover: none)').matches) openItem(it.dataset.t!);
        }
      });
      body.addEventListener('dblclick', (e) => {
        const it = (e.target as HTMLElement).closest<HTMLElement>('.xe-i');
        if (it && !matchMedia('(hover: none)').matches) openItem(it.dataset.t!);
      });
      // right-click on a project: Ouvrir, and « Ouvrir avec › ePS5e » (its ISO, then the tunnel to the console)
      body.addEventListener('contextmenu', (e) => {
        const it = (e.target as HTMLElement).closest<HTMLElement>('.xe-i');
        const target = it?.dataset.t ?? '';
        const p = target.startsWith('project:') ? ctx.bySlug(target.slice(8)) : undefined;
        if (!it || !p) return;
        e.preventDefault();
        list.querySelectorAll('.xe-i.sel').forEach((x) => x.classList.remove('sel'));
        it.classList.add('sel');
        const site = p.links.find((l) => l.kind === 'website')?.url;
        popup([
          { label: D.lang === "fr" ? "Ouvrir" : "Open", bold: true, action: () => openItem(target) },
          { label: S.openWith, sub: [
            { label: 'ePS5e', icon: 'emu', action: () => ctx.open(`emu:${p.slug}`) },
            ...(site ? [{ label: 'Internet Explorer', icon: 'ie', action: () => ctx.open(`ie:${site}`) }] : []),
          ] },
          ...(p.gallery.length ? [{ sep: true }, { label: S.viewShots(p.gallery.length), icon: 'pictures', action: () => ctx.open(`viewer:${p.slug}:0`) }] : []),
        ], e.clientX, e.clientY, ctx.root);
      });
      body.addEventListener('keydown', (e) => {
        const it = (e.target as HTMLElement).closest<HTMLElement>('.xe-i');
        if (it && e.key === 'Enter') { e.preventDefault(); openItem(it.dataset.t!); }
        if (e.key === 'Backspace' && pos > 0 && !(e.target as HTMLElement).closest('input')) { pos--; render(); }
        if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && viewOf(cur()) === 'film' && !(e.target as HTMLElement).closest('input')) {
          e.preventDefault();
          const n = cur().items.length;
          film = (film + (e.key === 'ArrowRight' ? 1 : -1) + n) % n;
          render();
          (list.querySelector('.xe-fstrip .sel') as HTMLElement | null)?.focus({ preventScroll: true });
        }
      });
      // the address bar: type a folder, a program, a project or a web address, then OK (or Entrée)
      const goAddress = async () => {
        const v = addr.value.trim();
        const f = cur();
        if (!v || v === f.address) { render(); list.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 200 }); return; }
        const byName = ['projects', 'docs', 'pictures', 'computer', 'archives'].find((id) => { const x = folderOf(ctx, id); return x && (x.title.toLowerCase() === v.toLowerCase() || x.address.toLowerCase() === v.toLowerCase()); });
        if (byName) { go(byName); return; }
        const { resolveCommand } = await import('./control');
        const target = resolveCommand(ctx, v);
        if (target) { addr.value = f.address; openItem(target); return; }
        const { msgbox } = await import('../dialogs');
        msgbox(wm, S, { title: f.title, text: D.lang === 'fr' ? `Windows ne trouve pas « ${v} ». Vérifiez l’orthographe et réessayez.` : `Windows cannot find '${v}'. Check the spelling and try again.`, icon: 'error' });
        addr.value = f.address;
      };
      addr.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); goAddress(); } });
      const openItem = (target: string) => {
        if (target.startsWith('folder:')) go(target.slice(7));
        else ctx.open(target);
      };
      render();
    },
  });
  return win;
}
