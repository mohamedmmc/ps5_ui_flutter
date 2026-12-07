// The programs of macOS Big Sur, édition MMC: the Finder (a translucent sidebar, the unified toolbar, the icon, list and
// gallery views of the projects), Quick Look (space bar: the trailer or the CV), a window per project, Preview (the CV,
// the screenshots), Mail (a message from Mohamed, and a reply), Contacts (the profile).
import { tone } from '../../scripts/sound';
import { micon } from './icons';
import { calm, coarse, esc, gly, phone, sdSrc, trailerOf, wheelSign, type MCtx, type MenuItem } from './types';
import type { XProject } from '../xp/types';

type Item = { key: string; name: string; icon: string; kind: string; year?: number | string; state?: string; target: string; cover?: string; p?: XProject };

/** Big Sur's tags: the shelves of the Library, each a colour dot. */
const TAG = ['#ff453a', '#ff9f0a', '#ffd60a', '#30d158', '#0a84ff', '#bf5af2', '#8e8e93'];
/** A toolbar button with a symbol (unified toolbars). */
export const tbBtn = (g: string, label: string, attrs = '', text = false) => `<button type="button" class="tb-b${text ? ' tb-t' : ''}" ${attrs} aria-label="${esc(label)}" title="${esc(label)}">${gly(g)}${text ? `<span>${esc(label)}</span>` : ''}</button>`;

// ------------------------------------------------------------------ Finder
let finders = 0;
export function openFinder(c: MCtx, start = 'projects', fresh = false) {
  const { S, D } = c;
  const had = c.wm.byDepth().find((w) => w.opts.appId === 'finder' && w.id.startsWith('finder'));
  if (had && !fresh) { had.body.dispatchEvent(new CustomEvent('mf-go', { detail: start })); c.wm.restore(had); return had; }
  const id = finders++ ? `finder-${finders}` : 'finder';
  return c.wm.open({
    id, title: S.projects, icon: 'finder', app: S.finder, appId: 'finder', width: 940, height: 600, minW: 480, minH: 300, cls: 'bw-finder', unified: true,
    build: (body, win) => {
      const side = (place: string, g: string, label: string, extra = '') => `<button type="button" data-place="${esc(place)}">${gly(g)}<span>${esc(label)}</span>${extra}</button>`;
      body.innerHTML = `
        <nav class="mf-side side" data-drag aria-label="${esc(S.finder)}">
          <p>${esc(S.favorites)}</p>
          ${side('recents', 'recents', S.recents)}${side('projects', 'ring', S.projects)}${side('apps', 'apps', S.applications)}${side('desktop', 'desktop', S.desktop)}${side('docs', 'doc', S.documents)}
          <p>${esc(S.locations)}</p>
          ${side('hd', 'hd', S.hd)}
          <p>${esc(S.tags)}</p>
          ${D.shelves.map((s, i) => `<button type="button" data-place="shelf:${esc(s.id)}"><i class="mf-tag" style="--c:${TAG[i % TAG.length]}"></i><span>${esc(s.group)}</span></button>`).join('')}
        </nav>
        <div class="mf-main">
          <header class="tb" data-drag>
            <span class="tb-g">${tbBtn('back', S.back, 'data-nav="-1" disabled')}${tbBtn('fwd', S.forward, 'data-nav="1" disabled')}</span>
            <h2 class="bw-title tb-title"></h2>
            <span class="tb-seg" role="group">${tbBtn('grid', S.asIcons, 'data-view="icons"')}${tbBtn('list', S.asList, 'data-view="list"')}${tbBtn('gallery', S.asGallery, 'data-view="gallery"')}</span>
            <label class="tb-search">${gly('search')}<input type="search" placeholder="${esc(S.search)}" aria-label="${esc(S.search)}"></label>
          </header>
          <div class="mf-view" tabindex="-1"></div>
          <footer class="mf-status"></footer>
        </div>`;
      const view = body.querySelector('.mf-view') as HTMLElement;
      const status = body.querySelector('.mf-status') as HTMLElement;
      const search = body.querySelector('.tb-search input') as HTMLInputElement;
      const hist: string[] = [];
      // the selection: `sel` is the item the keys move from (and the gallery shows), `picked` every selected one
      let pos = -1, place = '', sel = 0, anchor = 0;
      let picked = new Set<number>([0]);
      let mode: 'icons' | 'list' | 'gallery' = 'icons';
      let items: Item[] = [];

      const projItem = (p: XProject): Item => ({ key: p.slug, name: p.name, icon: p.icon, kind: p.category, year: p.year, state: p.state, target: `project:${p.slug}`, cover: p.cover || p.card, p });
      const ordered = () => {
        const seen = new Set<string>(), out: XProject[] = [];
        for (const s of D.shelves) for (const slug of s.slugs) { const p = c.bySlug(slug); if (p && !seen.has(slug)) { seen.add(slug); out.push(p); } }
        for (const p of D.projects) if (!seen.has(p.slug)) out.push(p);
        return out;
      };
      const app = (key: string, name: string, icon: string, target: string): Item => ({ key, name, icon, kind: S.app, target });
      const itemsOf = (pl: string): { title: string; list: Item[] } => {
        if (pl === 'projects') return { title: S.projects, list: ordered().map(projItem) };
        if (pl === 'recents') return { title: S.recents, list: c.recent().map((s) => c.bySlug(s)!).filter(Boolean).map(projItem) };
        if (pl.startsWith('shelf:')) {
          const s = D.shelves.find((x) => x.id === pl.slice(6));
          return { title: s?.group ?? S.projects, list: (s?.slugs ?? []).map((x) => c.bySlug(x)).filter((x): x is XProject => !!x).map(projItem) };
        }
        if (pl === 'hd') return { title: S.hd, list: [
          { key: 'apps', name: S.applications, icon: 'appsFolder', kind: S.folder, target: 'finder:apps' },
          { key: 'projects', name: S.projects, icon: 'projects', kind: S.folder, target: 'finder:projects' },
          { key: 'docs', name: S.documents, icon: 'docsFolder', kind: S.folder, target: 'finder:docs' },
          { key: 'desktop', name: S.desktop, icon: 'desktopFolder', kind: S.folder, target: 'finder:desktop' },
        ] };
        if (pl === 'docs') return { title: S.documents, list: [
          { key: 'cv', name: S.cv, icon: 'pdf', kind: 'PDF', target: 'preview:cv', year: 2026 },
          { key: 'cvAts', name: S.cvAts, icon: 'pdf', kind: 'PDF', target: 'preview:cvAts', year: 2026 },
        ] };
        if (pl === 'desktop') return { title: S.desktop, list: [
          { key: 'projects', name: S.projects, icon: 'projects', kind: S.folder, target: 'finder:projects' },
          { key: 'cv', name: S.cv, icon: 'pdf', kind: 'PDF', target: 'preview:cv', year: 2026 },
          app('parallels', S.parallels, 'parallels', 'parallels'),
          app('remoteplay', S.remotePlay, 'remoteplay', 'remoteplay'),
        ] };
        if (pl === 'apps') return { title: S.applications, list: [
          app('contacts', S.contacts, 'contacts', 'profile'), app('launchpad', S.launchpad, 'launchpad', 'launchpad'), app('mail', S.mail, 'mail', 'mail'),
          app('mc', S.missionControl, 'missioncontrol', 'missioncontrol'), app('parallels', S.parallels, 'parallels', 'parallels'), app('photos', S.photos, 'photos', 'photos'),
          app('prefs', S.prefs, 'prefs', 'prefs'), app('preview', S.preview, 'preview', 'preview:cv'), app('remoteplay', S.remotePlay, 'remoteplay', 'remoteplay'),
          app('tm', S.timeMachine, 'timemachine', 'timemachine'), app('tv', S.tv, 'tv', 'tv'),
          { key: 'utils', name: S.utilities, icon: 'folder', kind: S.folder, target: 'finder:utils' },
        ].sort((x, y) => x.name.localeCompare(y.name, D.lang)) };
        if (pl === 'utils') return { title: S.utilities, list: [
          app('terminal', S.terminal, 'terminal', 'terminal'),
        ] };
        return { title: S.trash, list: [] };
      };

      function go(pl: string, push = true) {
        if (push) { hist.splice(pos + 1); hist.push(pl); pos = hist.length - 1; }
        place = pl;
        sel = anchor = 0;
        picked = new Set([0]);
        search.value = '';
        const isProj = pl === 'projects' || pl === 'recents' || pl.startsWith('shelf:');
        mode = isProj && !phone() ? 'gallery' : 'icons';
        render();
      }
      body.addEventListener('mf-go', (e) => go(((e as CustomEvent).detail as string) || 'projects'));

      function render() {
        const src = itemsOf(place);
        const q = search.value.trim().toLowerCase();
        items = q ? src.list.filter((it) => `${it.name} ${it.kind} ${it.p?.tech.join(' ') ?? ''} ${it.p?.genre ?? ''}`.toLowerCase().includes(q)) : src.list;
        sel = Math.min(sel, Math.max(0, items.length - 1));
        picked = new Set([...picked].filter((i) => i < items.length));
        win.setTitle(src.title);
        win.opts.path = place === 'projects' ? D.paths.library : undefined;
        body.querySelectorAll<HTMLElement>('[data-place]').forEach((b) => b.classList.toggle('on', b.dataset.place === place));
        body.querySelectorAll<HTMLElement>('[data-view]').forEach((b) => b.classList.toggle('on', b.dataset.view === mode));
        (body.querySelector('[data-nav="-1"]') as HTMLButtonElement).disabled = pos <= 0;
        (body.querySelector('[data-nav="1"]') as HTMLButtonElement).disabled = pos >= hist.length - 1;
        if (place === 'trash') { view.innerHTML = `<p class="mf-empty">${esc(S.emptyTrash)}</p>`; return; }
        if (place === 'recents' && !items.length && !q) { view.innerHTML = `<p class="mf-empty">${esc(S.noRecents)}</p>`; return; }
        if (!items.length) { view.innerHTML = `<p class="mf-empty">${esc(S.noMatch)}</p>`; return; }
        if (mode === 'icons') view.innerHTML = `<div class="mf-icons">${items.map((it, i) => `<button type="button" class="mf-it" data-i="${i}">${micon(it.icon, 64)}<span>${esc(it.name)}</span></button>`).join('')}</div>`;
        else if (mode === 'list') {
          const st = items.some((x) => x.state);
          view.innerHTML = `<table class="mf-list"><thead><tr><th>${esc(S.name)}</th><th>${esc(S.kind)}</th><th>${esc(S.year)}</th>${st ? `<th>${esc(S.state)}</th>` : ''}</tr></thead><tbody>${items.map((it, i) => `<tr class="mf-it" data-i="${i}"><td>${micon(it.icon, 18)}<span>${esc(it.name)}</span></td><td>${esc(it.kind)}</td><td>${esc(it.year ?? '—')}</td>${st ? `<td>${esc(it.state ?? '')}</td>` : ''}</tr>`).join('')}</tbody></table>`;
        } else {
          view.innerHTML = `<div class="mg"><div class="mg-top"><figure class="mg-stage"><img class="mg-big" alt="" draggable="false"></figure><aside class="mg-info"></aside></div><div class="mg-strip">${items.map((it, i) => `<button type="button" class="mf-it mg-th" data-i="${i}" aria-label="${esc(it.name)}"><img src="${esc(it.cover || it.icon)}" alt="" loading="lazy" draggable="false"></button>`).join('')}</div></div>`;
          galleryWire();
        }
        paintSel();
      }

      function paintSel(scroll = true) {
        view.querySelectorAll<HTMLElement>('.mf-it').forEach((x) => x.classList.toggle('sel', picked.has(Number(x.dataset.i))));
        if (scroll) view.querySelector<HTMLElement>(`.mf-it[data-i="${sel}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        status.textContent = picked.size && items.length > 1 ? S.selOf(picked.size, items.length) : S.items(items.length);
        const mg = view.querySelector('.mg');
        if (!mg) return;
        const it = items[sel];
        if (!it) return;
        const big = mg.querySelector('.mg-big') as HTMLImageElement;
        big.src = it.cover || it.icon;
        const p = it.p;
        (mg.querySelector('.mg-info') as HTMLElement).innerHTML = `${micon(it.icon, 56)}<h3>${esc(it.name)}</h3><p class="mg-kind">${esc([it.kind, it.year].filter(Boolean).join(' · '))}</p>${p ? `<p class="mg-tag">${esc(p.tagline)}</p><dl>${[[S.role, p.role], [S.period, p.period], [S.status, p.state || p.status], [S.tech, p.tech.slice(0, 4).join(', ')]].filter((x) => x[1]).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}<p class="mg-acts"><button type="button" class="mbtn mbtn-blue" data-act="open">${esc(S.open)}</button>${p ? `<button type="button" class="mbtn" data-act="ql">${esc(S.quickLook)}</button>` : ''}</p>`;
      }
      /** One item alone, as a plain click or the arrows do; `extend` (Shift) selects from the anchor to it. */
      const select = (i: number, extend = false) => {
        if (!items.length) return;
        const n = Math.max(0, Math.min(items.length - 1, i));
        if (n === sel && !extend && picked.size === 1 && picked.has(n)) return;
        sel = n;
        if (extend) picked = new Set(Array.from({ length: Math.abs(n - anchor) + 1 }, (_, k) => Math.min(n, anchor) + k));
        else { anchor = n; picked = new Set([n]); }
        paintSel();
      };
      /** A click with its keys: Cmd/Ctrl adds or takes one out, Shift selects a run, alone it selects that one. */
      const pick = (i: number, e: MouseEvent) => {
        if (e.metaKey || e.ctrlKey) {
          const next = new Set(picked);
          if (next.has(i) && next.size > 1) next.delete(i); else next.add(i);
          picked = next; sel = anchor = i; paintSel(false);
        } else select(i, e.shiftKey);
      };
      const chosen = () => (picked.size ? [...picked].sort((a, b) => a - b) : []);
      /** Open: one item in place (a folder in this window); several each in their own window. */
      const openIt = (i?: number) => {
        const list = i !== undefined ? [i] : chosen();
        if (list.length === 1) { const it = items[list[0]]; if (!it) return; if (it.target.startsWith('finder:')) go(it.target.slice(7)); else c.open(it.target); return; }
        list.slice(0, 8).forEach((k) => { const it = items[k]; if (it) c.open(it.target.startsWith('finder:') ? `newfinder:${it.target.slice(7)}` : it.target); });
      };
      const look = (i = sel) => { const it = items[i]; if (it?.p) c.open(`ql:${it.p.slug}`); else if (it?.target.startsWith('preview:cv')) c.open(`ql:${it.target === 'preview:cvAts' ? 'cvAts' : 'cv'}`); };

      function galleryWire() {
        const strip = view.querySelector('.mg-strip') as HTMLElement;
        let acc = 0;
        view.querySelector('.mg-stage')!.addEventListener('wheel', (e) => { const w = e as WheelEvent; w.preventDefault(); acc += (Math.abs(w.deltaX) > Math.abs(w.deltaY) ? w.deltaX : w.deltaY) * wheelSign(); if (Math.abs(acc) > 40) { select(sel + Math.sign(acc)); acc = 0; } }, { passive: false });
        // a finger drags the big picture along
        let x0: number | null = null;
        const stage = view.querySelector('.mg-stage') as HTMLElement;
        stage.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
        stage.addEventListener('pointerup', (e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 40) select(sel + (e.clientX < x0 ? 1 : -1)); x0 = null; });
        stage.addEventListener('dblclick', () => openIt());
        strip.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); strip.scrollLeft += e.deltaY; } }, { passive: false });
      }

      body.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        const pl = t.closest<HTMLElement>('[data-place]')?.dataset.place;
        if (pl) { go(pl); return; }
        const v = t.closest<HTMLElement>('[data-view]')?.dataset.view as typeof mode | undefined;
        if (v) { mode = v; render(); return; }
        const nv = t.closest<HTMLElement>('[data-nav]')?.dataset.nav;
        if (nv) { const n = pos + Number(nv); if (n >= 0 && n < hist.length) { pos = n; go(hist[pos], false); } return; }
        const act = t.closest<HTMLElement>('[data-act]')?.dataset.act;
        if (act === 'open') { openIt(); return; }
        if (act === 'ql') { look(); return; }
        const it = t.closest<HTMLElement>('.mf-it');
        if (it) { const i = Number(it.dataset.i); if (coarse() && !it.classList.contains('mg-th')) { select(i); openIt(i); } else pick(i, e); }
      });
      body.addEventListener('dblclick', (e) => { const it = (e.target as HTMLElement).closest<HTMLElement>('.mf-it'); if (it && !coarse()) openIt(picked.size > 1 && picked.has(Number(it.dataset.i)) ? undefined : Number(it.dataset.i)); });
      // the rubber band (icons and list): from the empty space, every item it touches is selected (Cmd/Shift add to the selection)
      view.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || e.pointerType !== 'mouse' || mode === 'gallery' || (e.target as HTMLElement).closest('.mf-it, th')) return;
        e.preventDefault();
        view.focus({ preventScroll: true });
        const box = view.getBoundingClientRect();
        const at = (ev: PointerEvent) => [ev.clientX - box.left + view.scrollLeft, ev.clientY - box.top + view.scrollTop];
        const [x0, y0] = at(e);
        const base = e.metaKey || e.ctrlKey || e.shiftKey ? new Set(picked) : new Set<number>();
        picked = new Set(base);
        paintSel(false);
        let band: HTMLElement | null = null;
        const move = (m: PointerEvent) => {
          const [x1, y1] = at(m);
          if (!band) { if (Math.hypot(x1 - x0, y1 - y0) < 4) return; band = document.createElement('div'); band.className = 'mf-band'; view.appendChild(band); }
          const l = Math.min(x0, x1), t = Math.min(y0, y1), w = Math.abs(x1 - x0), h = Math.abs(y1 - y0);
          band.style.cssText = `left:${l}px;top:${t}px;width:${w}px;height:${h}px`;
          const next = new Set(base);
          view.querySelectorAll<HTMLElement>('.mf-it').forEach((it) => {
            const r = it.getBoundingClientRect(), rl = r.left - box.left + view.scrollLeft, rt = r.top - box.top + view.scrollTop;
            if (rl < l + w && rl + r.width > l && rt < t + h && rt + r.height > t) next.add(Number(it.dataset.i));
          });
          picked = next;
          if (next.size) sel = anchor = Math.max(...next);
          paintSel(false);
        };
        const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); band?.remove(); };
        addEventListener('pointermove', move);
        addEventListener('pointerup', up);
        addEventListener('pointercancel', up);
      });
      body.addEventListener('contextmenu', (e) => {
        const it = (e.target as HTMLElement).closest<HTMLElement>('.mf-it');
        if (!it) return;
        e.preventDefault();
        const i = Number(it.dataset.i);
        // a right-click on the selection keeps it; elsewhere it selects that item alone
        if (!picked.has(i)) select(i);
        const x = items[i], many = picked.size > 1;
        const m: MenuItem[] = [{ label: many ? S.openN(picked.size) : S.open, action: () => openIt() }, { sep: true }, { label: S.getInfo, action: () => openIt(i) }, { label: S.quickLook, disabled: !x.p && !x.target.startsWith('preview:cv'), action: () => look(i) }];
        if (x.p && !many) m.push({ sep: true }, { label: S.copyLink, action: () => navigator.clipboard?.writeText(new URL(x.p!.href, location.href).href).catch(() => {}) });
        m.push({ sep: true }, { label: S.moveToTrash, disabled: true });
        c.menu(m, e.clientX, e.clientY);
      });
      search.addEventListener('input', () => { sel = 0; render(); });
      win.el.addEventListener('keydown', (e) => {
        if ((e.target as HTMLElement).closest('input')) { if (e.key === 'Enter') openIt(); return; }
        const cols = mode === 'icons' ? Math.max(1, Math.floor(view.clientWidth / 108)) : 1;
        const horiz = mode !== 'list';
        const ext = e.shiftKey;
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'a') { e.preventDefault(); picked = new Set(items.map((_, i) => i)); paintSel(false); }
        else if (e.key === 'ArrowRight' && horiz) { e.preventDefault(); select(sel + 1, ext); }
        else if (e.key === 'ArrowLeft' && horiz) { e.preventDefault(); select(sel - 1, ext); }
        else if (e.key === 'ArrowDown' && !(e.metaKey || e.ctrlKey)) { e.preventDefault(); select(sel + (mode === 'gallery' ? 1 : cols), ext); }
        else if (e.key === 'ArrowUp' && !(e.metaKey || e.ctrlKey)) { e.preventDefault(); select(sel - (mode === 'gallery' ? 1 : cols), ext); }
        else if (e.key === 'Escape' && picked.size) { picked = new Set(); paintSel(false); }
        else if (e.key === 'Enter' || ((e.metaKey || e.ctrlKey) && (e.key === 'o' || e.key === 'ArrowDown'))) { e.preventDefault(); openIt(); }
        else if (e.key === ' ' || ((e.metaKey || e.ctrlKey) && e.key === 'y')) { e.preventDefault(); look(); }
      });
      // the menus ask the window in front: « Présentation » and « Coup d’œil »
      win.el.addEventListener('mac-view', (e) => { mode = (e as CustomEvent).detail; render(); });
      win.el.addEventListener('mac-ql', () => look());
      go(start);
      setTimeout(() => view.focus({ preventScroll: true }), 50);
    },
  });
}

// ------------------------------------------------------------------ Quick Look
let qlOpen: HTMLElement | null = null;
export function quickLook(c: MCtx, what: { p: XProject } | { cv: 'cv' | 'ats' }) {
  const { S, D } = c;
  qlOpen?.remove();
  const el = document.createElement('div');
  el.className = 'mql';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  const p = 'p' in what ? what.p : null;
  const cv = 'cv' in what ? what.cv : 'cv';
  const title = p ? p.name : cv === 'ats' ? S.cvAts : S.cv;
  el.setAttribute('aria-label', `${S.quickLook} · ${title}`);
  let content = '', openLabel = '';
  if (p) {
    const v = trailerOf(p);
    openLabel = S.qlOpen(p.name);
    content = v
      ? `<video class="mql-v" src="${esc(sdSrc(v.src))}" poster="${esc(v.poster)}" controls playsinline preload="metadata"></video>`
      : `<div class="mql-pics"><p>${esc(S.noVideo)}</p>${p.gallery.slice(0, 6).map((g) => `<img src="${esc(g.src)}" srcset="${esc(g.srcset)}" sizes="320px" alt="" loading="lazy">`).join('')}</div>`;
  } else {
    const url = cv === 'ats' ? D.person.cvAts : D.person.cv;
    openLabel = S.qlOpen(S.preview);
    content = phone() || coarse()
      ? `<div class="mql-doc">${micon('pdf', 96)}<p>${esc(S.pdfPhone)}</p><a class="mbtn mbtn-blue" href="${esc(url)}" target="_blank" rel="noopener">${esc(S.pdfOpen)}</a></div>`
      : `<iframe class="mql-pdf" src="${esc(url)}#view=FitH&toolbar=0" title="${esc(title)}"></iframe>`;
  }
  el.innerHTML = `<div class="mql-panel"><header class="mql-bar"><button type="button" class="mql-x" aria-label="${esc(S.closeBtn)}">${gly('close')}</button><b>${esc(title)}</b><button type="button" class="mql-open">${esc(openLabel)}</button></header><div class="mql-body">${content}</div></div>`;
  c.root.appendChild(el);
  qlOpen = el;
  const panel = el.querySelector('.mql-panel') as HTMLElement;
  if (!calm()) panel.animate([{ opacity: 0, transform: 'scale(0.7)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1.08)' });
  const close = () => {
    removeEventListener('keydown', keys, true);
    const done = () => { el.remove(); if (qlOpen === el) qlOpen = null; };
    if (calm()) done(); else panel.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.75)' }], { duration: 170, easing: 'ease-in' }).finished.then(done, done);
  };
  const keys = (e: KeyboardEvent) => { if (e.key === 'Escape' || (e.key === ' ' && !(e.target as HTMLElement).closest('video'))) { e.preventDefault(); e.stopPropagation(); close(); } };
  addEventListener('keydown', keys, true);
  el.addEventListener('click', (e) => { if (e.target === el) close(); });
  el.querySelector('.mql-x')!.addEventListener('click', close);
  el.querySelector('.mql-open')!.addEventListener('click', () => { close(); c.open(p ? `project:${p.slug}` : `preview:${'cv' in what && what.cv === 'ats' ? 'cvAts' : 'cv'}`); });
  (el.querySelector('.mql-x') as HTMLElement).focus();
}

// ------------------------------------------------------------------ a project
export function openProject(c: MCtx, p: XProject) {
  const { S } = c;
  c.remember(p.slug);
  const live = p.links.find((l) => l.kind === 'website');
  const liveLabel = p.liveKind === 'play' ? S.play : p.liveKind === 'site' ? S.site : S.live;
  const host = (u: string) => { try { return new URL(u).host.replace(/^www\./, ''); } catch { return u; } };
  return c.wm.open({
    id: `project:${p.slug}`, title: p.name, icon: p.icon, app: p.name, appId: `project:${p.slug}`, width: 880, height: 640, minW: 420, cls: 'bw-proj', path: p.href, unified: true,
    build: (body) => {
      const v = trailerOf(p);
      const facts = [[S.role, p.role], [S.period, p.period], [S.status, p.state || p.status], ...(p.platforms.length ? [[S.platforms, p.platforms.join(', ')]] : [])].filter((x) => x[1]);
      body.innerHTML = `
        <header class="tb" data-drag>
          <h2 class="bw-title tb-title"></h2>
          <span class="tb-g tb-right">
            ${live ? tbBtn(p.liveKind === 'play' ? 'play' : 'globe', liveLabel, `data-url="${esc(live.url)}"`, true) : ''}
            ${v ? tbBtn('film', S.trailer, 'data-a="ql"') : ''}
            ${p.gallery.length ? tbBtn('photo', `${S.shots} (${p.gallery.length})`, `data-open="shots:${esc(p.slug)}:0"`) : ''}
            ${tbBtn('ring', S.page, 'data-a="console"')}
          </span>
        </header>
        <div class="mp-doc">
          <header class="mp-head" style="--acc:${esc(p.accent)}">
            <span class="mp-icon">${micon(p.icon, 96)}</span>
            <div class="mp-id"><p class="mp-kicker">${esc(p.category)} · ${esc(p.year)}</p><h3>${esc(p.name)}</h3><p class="mp-tag">${esc(p.tagline)}</p>${live ? `<p class="mp-host">${gly('globe')}${esc(host(live.url))}</p>` : ''}</div>
            ${p.metric ? `<div class="mp-metric"><b>${esc(p.metric.value)}</b><small>${esc(p.metric.label)}</small></div>` : ''}
          </header>
          ${v ? `<button type="button" class="mp-hero" data-a="ql" aria-label="${esc(S.trailer)}"><img src="${esc(v.poster)}" alt="" loading="lazy"><span class="mp-play">${gly('play')}</span></button>` : p.card ? `<div class="mp-hero"><img src="${esc(p.card)}" alt="" loading="lazy"></div>` : ''}
          <p class="mp-sum">${esc(p.summary)}</p>
          ${p.gallery.length ? `<div class="mp-strip">${p.gallery.slice(0, 10).map((g, i) => `<button type="button" data-open="shots:${esc(p.slug)}:${i}" aria-label="${esc(S.shots)} ${i + 1}"><img src="${esc(g.src)}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}
          <div class="mp-cols">
            ${p.highlights.length ? `<section><h4>${esc(S.highlights)}</h4><ul>${p.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul></section>` : ''}
            <section><h4>${esc(S.status)}</h4><dl>${facts.map(([k, val]) => `<dt>${esc(k)}</dt><dd>${esc(val)}</dd>`).join('')}</dl></section>
          </div>
          ${p.features.length ? `<section class="mp-feat"><h4>${esc(S.features)}</h4>${p.features.map((f) => `<div><b>${esc(f.title)}</b><p>${esc(f.text)}</p></div>`).join('')}</section>` : ''}
          ${p.tech.length ? `<section><h4>${esc(S.tech)}</h4><p class="mp-chips">${p.tech.map((t) => `<span>${esc(t)}</span>`).join('')}</p></section>` : ''}
          ${p.links.length ? `<section><h4>${esc(S.links)}</h4><p class="mp-links">${p.links.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join('')}</p></section>` : ''}
          <p class="mp-foot"><button type="button" class="mbtn mbtn-blue" data-a="console">${esc(S.page)} · MMC Console</button></p>
        </div>`;
      body.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        const url = t.closest<HTMLElement>('[data-url]')?.dataset.url;
        if (url) { window.open(url, '_blank', 'noopener'); return; }
        const op = t.closest<HTMLElement>('[data-open]')?.dataset.open;
        if (op) { c.open(op); return; }
        const a = t.closest<HTMLElement>('[data-a]')?.dataset.a;
        if (a === 'ql') quickLook(c, { p });
        else if (a === 'console') c.travel('console', { path: p.href, icon: p.icon });
      });
    },
  });
}

// ------------------------------------------------------------------ Preview: the CV, the screenshots
export function openPreview(c: MCtx, what: string) {
  const { S, D } = c;
  if (what === 'cv' || what === 'cvAts') {
    const url = what === 'cvAts' ? D.person.cvAts : D.person.cv;
    const name = what === 'cvAts' ? S.cvAts : S.cv;
    return c.wm.open({
      id: `preview:${what}`, title: name, icon: 'pdf', app: S.preview, appId: 'preview', appIcon: 'preview', width: 780, height: 740, cls: 'bw-preview', unified: true,
      build: (body) => {
        body.innerHTML = `<header class="tb" data-drag><span class="tb-titles"><h2 class="bw-title tb-title"></h2><small>PDF</small></span><span class="tb-g tb-right"><a class="tb-b" href="${esc(url)}" target="_blank" rel="noopener" title="${esc(S.pdfOpen)}" aria-label="${esc(S.pdfOpen)}">${gly('share')}</a><a class="tb-b" href="${esc(url)}" download title="${esc(S.pdfSave)}" aria-label="${esc(S.pdfSave)}">${gly('download')}</a></span></header>${phone() || coarse() ? `<div class="mql-doc">${micon('pdf', 96)}<p>${esc(S.pdfPhone)}</p><a class="mbtn mbtn-blue" href="${esc(url)}" target="_blank" rel="noopener">${esc(S.pdfOpen)}</a></div>` : `<iframe class="mv-pdf" src="${esc(url)}#view=FitH" title="${esc(name)}"></iframe>`}`;
      },
    });
  }
  const [slug, n] = what.split(':');
  const p = c.bySlug(slug);
  if (!p || !p.gallery.length) return null;
  let i = Math.min(p.gallery.length - 1, Number(n) || 0);
  const had = c.wm.get(`preview:shots:${slug}`);
  if (had) { had.body.dispatchEvent(new CustomEvent('mv-go', { detail: i })); c.wm.restore(had); return had; }
  return c.wm.open({
    id: `preview:shots:${slug}`, title: `${p.name} · ${S.shots}`, icon: 'preview', app: S.preview, appId: 'preview', width: 960, height: 640, cls: 'bw-preview', unified: true,
    build: (body, win) => {
      body.innerHTML = `<header class="tb" data-drag>${tbBtn('sidebar', S.sidebar, 'data-a="side"')}<span class="tb-titles"><h2 class="bw-title tb-title"></h2><small class="mv-n"></small></span><span class="tb-g tb-right">${tbBtn('back', S.back, 'data-d="-1"')}${tbBtn('fwd', S.forward, 'data-d="1"')}</span></header><div class="mv"><nav class="mv-drawer side">${p.gallery.map((g, k) => `<button type="button" data-k="${k}" aria-label="${k + 1}"><img src="${esc(g.src)}" alt="" loading="lazy"><span>${k + 1}</span></button>`).join('')}</nav><figure class="mv-main"><img alt=""></figure></div>`;
      const img = body.querySelector('.mv-main img') as HTMLImageElement;
      const cap = body.querySelector('.mv-n') as HTMLElement;
      const show = (k: number) => {
        i = (k + p.gallery.length) % p.gallery.length;
        const g = p.gallery[i];
        img.srcset = g.srcset; img.src = g.src; img.sizes = '(max-width: 700px) 100vw, 760px';
        cap.textContent = `${i + 1} / ${p.gallery.length}`;
        body.querySelectorAll<HTMLElement>('.mv-drawer button').forEach((b) => b.classList.toggle('on', Number(b.dataset.k) === i));
        body.querySelector<HTMLElement>(`.mv-drawer [data-k="${i}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      };
      show(i);
      body.addEventListener('mv-go', (e) => show((e as CustomEvent).detail));
      body.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        const k = t.closest<HTMLElement>('[data-k]')?.dataset.k;
        if (k) show(Number(k));
        const d = t.closest<HTMLElement>('[data-d]')?.dataset.d;
        if (d) show(i + Number(d));
        if (t.closest('[data-a="side"]')) body.querySelector('.mv')!.classList.toggle('noside');
      });
      win.el.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); show(i + (e.key === 'ArrowRight' ? 1 : -1)); } });
    },
  });
}

// ------------------------------------------------------------------ Mail: the inbox, one message from Mohamed, a reply
export function openMail(c: MCtx) {
  const { S, D } = c;
  const day = new Intl.DateTimeFormat(D.lang, { day: 'numeric', month: 'long', year: 'numeric' }).format(c.now());
  return c.wm.open({
    id: 'mail', title: S.inbox, icon: 'mail', app: S.mail, appId: 'mail', width: 980, height: 600, minW: 520, cls: 'bw-mail', unified: true,
    build: (body) => {
      const lines = S.welcomeBody(D.person.name);
      body.innerHTML = `
        <nav class="mm-side side" data-drag>
          <p>${esc(S.favorites)}</p>
          <button type="button" class="on">${gly('inbox')}<span>${esc(S.inbox)}</span><i>1</i></button>
          <button type="button" data-a="compose">${gly('send')}<span>${esc(S.sent)}</span></button>
          <button type="button" data-a="compose">${gly('draft')}<span>${esc(S.drafts)}</span></button>
          <p>${esc(S.mailboxes)}</p>
          <button type="button" data-a="links">${gly('globe')}<span>LinkedIn · GitHub</span></button>
        </nav>
        <section class="mm-list">
          <header class="tb" data-drag><span class="tb-titles"><h2 class="bw-title tb-title"></h2><small>${esc(S.items(1))}</small></span><span class="tb-g tb-right">${tbBtn('compose', S.newMsg, 'data-a="compose"')}</span></header>
          <button type="button" class="mm-row on"><b>${esc(D.person.name)}</b><time>${esc(S.today)}</time><span>${esc(S.welcomeSubject)}</span><small>${esc(lines[1])}</small></button>
        </section>
        <article class="mm-read">
          <header class="tb" data-drag><span class="tb-g tb-right">${tbBtn('reply', S.reply, 'data-a="compose"')}${tbBtn('compose', S.newMsg, 'data-a="compose"')}</span></header>
          <div class="mm-msg">
            <header><img src="${esc(D.person.photo)}" alt="" width="40" height="40"><div><b>${esc(D.person.name)}</b><p>${esc(S.welcomeSubject)}</p><small>${esc(S.to)} ${D.lang === 'fr' ? 'vous' : 'you'} · ${esc(day)}</small></div></header>
            ${lines.map((l) => `<p>${esc(l)}</p>`).join('')}
            <p class="mm-links"><a href="${esc(D.person.linkedin)}" target="_blank" rel="noopener">LinkedIn</a> · <a href="${esc(D.person.github)}" target="_blank" rel="noopener">GitHub</a></p>
            <button type="button" class="mm-att" data-a="cv">${micon('pdf', 40)}<span><b>${esc(S.cv)}</b><small>${esc(S.attachment)}</small></span></button>
          </div>
        </article>`;
      body.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        const a = t.closest<HTMLElement>('[data-a]')?.dataset.a;
        if (a === 'compose') c.open('compose');
        else if (a === 'cv') c.open('preview:cv');
        else if (a === 'links') window.open(D.person.linkedin, '_blank', 'noopener');
      });
    },
  });
}

export function openCompose(c: MCtx) {
  const { S, D } = c;
  return c.wm.open({
    id: 'compose', title: S.newMsg, icon: 'mail', app: S.mail, appId: 'mail', width: 600, height: 500, minW: 380, cls: 'bw-compose', unified: true,
    build: (body, win) => {
      body.innerHTML = `
        <header class="tb" data-drag><h2 class="bw-title tb-title"></h2><span class="tb-g tb-right"><button type="button" class="tb-b tb-send" data-a="send" aria-label="${esc(S.send)}" title="${esc(S.send)}">${gly('send')}</button></span></header>
        <div class="mm-head">
          <label><span>${esc(S.to)}</span><input type="text" value="${esc(`${D.person.name} <${D.person.email}>`)}" readonly></label>
          <label><span>${esc(S.subject)}</span><input type="text" data-k="subject" value="${esc(S.subjectDefault)}"></label>
        </div>
        <textarea class="mm-text" data-k="text" aria-label="${esc(S.newMsg)}"></textarea>
        <p class="mm-hint">${esc(S.mailHint)}</p>`;
      const subj = body.querySelector('[data-k="subject"]') as HTMLInputElement;
      const text = body.querySelector('[data-k="text"]') as HTMLTextAreaElement;
      body.querySelector('[data-a="send"]')!.addEventListener('click', () => {
        // the « whoosh » of Mail, synthesised
        tone(520, 0.35, { type: 'sine', vol: 0.05, glide: 2.4 });
        location.href = `mailto:${D.person.email}?subject=${encodeURIComponent(subj.value)}&body=${encodeURIComponent(text.value)}`;
        setTimeout(() => win.close(), 300);
      });
      setTimeout(() => text.focus(), 60);
    },
  });
}

// ------------------------------------------------------------------ Contacts: the profile
export function openContacts(c: MCtx) {
  const { S, D } = c;
  return c.wm.open({
    id: 'contacts', title: D.person.name, icon: 'contacts', app: S.contacts, appId: 'contacts', width: 900, height: 620, minW: 480, cls: 'bw-contacts', path: D.paths.profile, unified: true,
    build: (body) => {
      const row = (k: string, v: string, href?: string) => `<dt>${esc(k)}</dt><dd>${href ? `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(v)}</a>` : esc(v)}</dd>`;
      body.innerHTML = `
        <nav class="mc-side side" data-drag><p>iCloud</p><button type="button" class="on">${gly('person')}<span>${esc(S.allContacts)}</span></button></nav>
        <section class="mc-list"><header class="tb" data-drag><h2 class="bw-title tb-title">${esc(S.contacts)}</h2></header><button type="button" class="mc-row on"><img src="${esc(D.person.photo)}" alt="" width="28" height="28"><b>${esc(D.person.name)}</b></button></section>
        <article class="mc-card">
          <header class="tb" data-drag></header>
          <div class="mc-doc">
            <header class="mc-head"><img src="${esc(D.person.photo)}" alt="" width="96" height="96"><div><h3>${esc(D.person.name)}</h3><p>${esc(D.person.role)}</p><p class="mc-loc">${esc(D.person.location)}</p></div></header>
            <p class="mc-acts">
              <button type="button" data-open="compose">${gly('send')}<span>${esc(S.message)}</span></button>
              <button type="button" data-open="compose">${gly('inbox')}<span>${esc(S.email)}</span></button>
              <button type="button" data-open="preview:cv">${gly('doc')}<span>CV</span></button>
            </p>
            <p class="mc-av">${esc(D.person.available)}</p>
            <dl class="mc-fields">${row(S.email, D.person.email, `mailto:${D.person.email}`)}${row('LinkedIn', D.person.linkedin.replace(/^https?:\/\/(www\.)?/, ''), D.person.linkedin)}${row('GitHub', D.person.github.replace(/^https?:\/\/(www\.)?/, ''), D.person.github)}</dl>
            <section><h4>${esc(S.bio)}</h4>${D.profile.bio.map((x) => `<p>${esc(x)}</p>`).join('')}</section>
            <section><h4>${esc(S.stats)}</h4><div class="mc-stats">${D.profile.stats.map(([v, l]) => `<div><b>${esc(v)}</b><small>${esc(l)}</small></div>`).join('')}</div></section>
            <section><h4>${esc(S.skills)}</h4><dl class="mc-fields">${D.profile.skills.map(([g, l]) => `<dt>${esc(g)}</dt><dd>${esc(l)}</dd>`).join('')}</dl></section>
            <p class="mp-foot"><button type="button" class="mbtn mbtn-blue" data-open="preview:cv">${esc(S.cv)}</button><button type="button" class="mbtn" data-open="preview:cvAts">${esc(S.cvAts)}</button></p>
          </div>
        </article>`;
      body.addEventListener('click', (e) => { const op = (e.target as HTMLElement).closest<HTMLElement>('[data-open]')?.dataset.open; if (op) c.open(op); });
    },
  });
}
