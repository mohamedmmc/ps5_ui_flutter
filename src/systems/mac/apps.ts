// The programs of Mac OS X Leopard, édition MMC: the Finder (Cover Flow of the 26 projects, icons, list), Quick Look
// (space bar: the trailer or the CV), a window per project, Preview (the CV, the screenshots), Mail (write to
// Mohamed), System Preferences (desktop, language, sound, startup disk), About This Mac and the System Profiler.
import { isMuted, setMuted, setVolume, tone } from '../../scripts/sound';
import { micon, appleSvg } from './icons';
import { sdSrc, wheelSign, type MCtx } from './types';
import type { XProject } from '../xp/types';

export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const phone = () => innerWidth < 700;
const coarse = () => matchMedia('(hover: none)').matches;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');
const trailerOf = (p: XProject) => p.videos.find((v) => v.src.includes('/media/trailer/')) ?? p.videos.find((v) => v.orientation === 'landscape') ?? p.videos[0];

type Item = { key: string; name: string; icon: string; kind: string; year?: number | string; state?: string; target: string; cover?: string; p?: XProject };

// ------------------------------------------------------------------ Finder
const VIEW_ICONS = {
  icons: '<svg viewBox="0 0 16 16"><path d="M2 2h5v5H2zM9 2h5v5H9zM2 9h5v5H2zM9 9h5v5H9z"/></svg>',
  list: '<svg viewBox="0 0 16 16"><path d="M2 3h12v2H2zM2 7h12v2H2zM2 11h12v2H2z"/></svg>',
  flow: '<svg viewBox="0 0 16 16"><path d="M5 3h6v7H5zM1 4l3 1v5l-3 1zM15 4l-3 1v5l3 1zM3 12h10v1H3z"/></svg>',
};

export function openFinder(c: MCtx, start = 'projects') {
  const { S, D } = c;
  const had = c.wm.get('finder');
  if (had) { had.body.dispatchEvent(new CustomEvent('mf-go', { detail: start })); c.wm.restore(had); return had; }
  return c.wm.open({
    id: 'finder', title: S.projects, icon: 'finder', app: S.finder, width: 900, height: 620, cls: 'mw-finder',
    build: (body, win) => {
      const shelfLinks = D.shelves.map((s) => `<button type="button" data-place="shelf:${esc(s.id)}">${micon('folder', 16)}<span>${esc(s.group)}</span></button>`).join('');
      body.innerHTML = `
        <div class="mf-tools">
          <span class="mf-seg"><button type="button" data-nav="-1" aria-label="${esc(S.back)}" title="${esc(S.back)}" disabled>‹</button><button type="button" data-nav="1" aria-label="${esc(S.forward)}" title="${esc(S.forward)}" disabled>›</button></span>
          <span class="mf-seg mf-views" role="group">${(['icons', 'list', 'flow'] as const).map((v) => `<button type="button" data-view="${v}" title="${esc(v === 'icons' ? S.asIcons : v === 'list' ? S.asList : S.asFlow)}" aria-label="${esc(v === 'icons' ? S.asIcons : v === 'list' ? S.asList : S.asFlow)}">${VIEW_ICONS[v]}</button>`).join('')}</span>
          <label class="mf-search"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="6.5" cy="6.5" r="4.5"/><path d="M10 10l4 4"/></svg><input type="search" placeholder="${esc(S.search)}" aria-label="${esc(S.search)}"></label>
        </div>
        <div class="mf-main">
          <nav class="mf-side" aria-label="${esc(S.finder)}">
            <p>${esc(S.devices)}</p>
            <button type="button" data-place="hd">${micon('hd', 16)}<span>${esc(S.hd)}</span></button>
            <p>${esc(S.places)}</p>
            <button type="button" data-place="projects">${micon('projects', 16)}<span>${esc(S.projects)}</span></button>
            <button type="button" data-place="docs">${micon('folder', 16)}<span>${esc(S.documents)}</span></button>
            <button type="button" data-place="apps">${micon('folder', 16)}<span>${esc(S.applications)}</span></button>
            <p>${esc(S.shelvesTitle)}</p>
            ${shelfLinks}
          </nav>
          <div class="mf-view" tabindex="-1"></div>
        </div>
        <div class="mf-status"></div>`;
      const view = body.querySelector('.mf-view') as HTMLElement;
      const status = body.querySelector('.mf-status') as HTMLElement;
      const search = body.querySelector('.mf-search input') as HTMLInputElement;
      const hist: string[] = [];
      let pos = -1;
      let place = '';
      let mode: 'icons' | 'list' | 'flow' = 'flow';
      let sel = 0;
      let items: Item[] = [];

      const projItem = (p: XProject): Item => ({ key: p.slug, name: p.name, icon: p.icon, kind: p.category, year: p.year, state: p.state, target: `project:${p.slug}`, cover: p.cover || p.card, p });
      const ordered = () => {
        const seen = new Set<string>();
        const out: XProject[] = [];
        for (const s of D.shelves) for (const slug of s.slugs) { const p = c.bySlug(slug); if (p && !seen.has(slug)) { seen.add(slug); out.push(p); } }
        for (const p of D.projects) if (!seen.has(p.slug)) out.push(p);
        return out;
      };
      const itemsOf = (pl: string): { title: string; list: Item[]; icon: string } => {
        if (pl === 'projects') return { title: S.projects, icon: 'projects', list: ordered().map(projItem) };
        if (pl.startsWith('shelf:')) {
          const s = D.shelves.find((x) => x.id === pl.slice(6));
          return { title: s?.group ?? S.projects, icon: 'folder', list: (s?.slugs ?? []).map((x) => c.bySlug(x)).filter((x): x is XProject => !!x).map(projItem) };
        }
        if (pl === 'hd') return { title: S.hd, icon: 'hd', list: [
          { key: 'apps', name: S.applications, icon: 'folder', kind: 'Dossier', target: 'finder:apps' },
          { key: 'projects', name: S.projects, icon: 'projects', kind: 'Dossier', target: 'finder:projects' },
          { key: 'docs', name: S.documents, icon: 'folder', kind: 'Dossier', target: 'finder:docs' },
        ] };
        if (pl === 'docs') return { title: S.documents, icon: 'folder', list: [
          { key: 'cv', name: S.cv, icon: 'pdf', kind: 'PDF', target: 'preview:cv', year: 2026 },
          { key: 'cvAts', name: S.cvAts, icon: 'pdf', kind: 'PDF', target: 'preview:cvAts', year: 2026 },
        ] };
        if (pl === 'apps') return { title: S.applications, icon: 'folder', list: [
          { key: 'mail', name: S.mail, icon: 'mail', kind: 'Application', target: 'mail' },
          { key: 'preview', name: S.preview, icon: 'preview', kind: 'Application', target: 'preview:cv' },
          { key: 'prefs', name: S.prefs, icon: 'prefs', kind: 'Application', target: 'prefs' },
        ] };
        return { title: S.trash, icon: 'trash', list: [] };
      };

      function go(pl: string, push = true) {
        if (push) { hist.splice(pos + 1); hist.push(pl); pos = hist.length - 1; }
        place = pl;
        sel = 0;
        search.value = '';
        const isProj = pl === 'projects' || pl.startsWith('shelf:');
        mode = isProj ? (phone() ? 'flow' : 'flow') : 'icons';
        render();
      }
      body.addEventListener('mf-go', (e) => go(((e as CustomEvent).detail as string) || 'projects'));

      function render() {
        const src = itemsOf(place);
        const q = search.value.trim().toLowerCase();
        items = q ? src.list.filter((it) => `${it.name} ${it.kind} ${it.p?.tech.join(' ') ?? ''} ${it.p?.genre ?? ''}`.toLowerCase().includes(q)) : src.list;
        sel = Math.min(sel, Math.max(0, items.length - 1));
        win.setTitle(src.title);
        win.opts.path = place === 'projects' ? D.paths.library : undefined;
        body.querySelectorAll<HTMLElement>('[data-place]').forEach((b) => b.classList.toggle('on', b.dataset.place === place));
        body.querySelectorAll<HTMLElement>('[data-view]').forEach((b) => b.classList.toggle('on', b.dataset.view === mode));
        (body.querySelector('[data-nav="-1"]') as HTMLButtonElement).disabled = pos <= 0;
        (body.querySelector('[data-nav="1"]') as HTMLButtonElement).disabled = pos >= hist.length - 1;
        status.textContent = S.items(items.length);
        if (place === 'trash') { view.innerHTML = `<p class="mf-empty">${esc(S.emptyTrash)}</p>`; return; }
        if (!items.length) { view.innerHTML = `<p class="mf-empty">${esc(S.noMatch)}</p>`; return; }
        if (mode === 'icons') view.innerHTML = `<div class="mf-icons">${items.map((it, i) => `<button type="button" class="mf-it${i === sel ? ' sel' : ''}" data-i="${i}">${micon(it.icon, 64)}<span>${esc(it.name)}</span></button>`).join('')}</div>`;
        else {
          const rows = `<table class="mf-list"><thead><tr><th>${esc(S.name)}</th><th>${esc(S.kind)}</th><th>${esc(S.year)}</th>${items.some((x) => x.state) ? `<th>${esc(S.state)}</th>` : ''}</tr></thead><tbody>${items.map((it, i) => `<tr class="mf-it${i === sel ? ' sel' : ''}" data-i="${i}" tabindex="-1"><td>${micon(it.icon, 16)} ${esc(it.name)}</td><td>${esc(it.kind)}</td><td>${esc(it.year ?? '')}</td>${items.some((x) => x.state) ? `<td>${esc(it.state ?? '')}</td>` : ''}</tr>`).join('')}</tbody></table>`;
          if (mode === 'list') view.innerHTML = rows;
          else {
            view.innerHTML = `<div class="cf" tabindex="0" aria-label="Cover Flow"><div class="cf-stage">${items.map((it, i) => `<button type="button" class="cf-i" data-i="${i}" tabindex="-1" aria-label="${esc(it.name)}"><img src="${esc(it.cover || it.icon)}" alt="" draggable="false" loading="lazy"></button>`).join('')}</div><p class="cf-cap"><b></b><small></small></p><input class="cf-bar" type="range" min="0" max="${items.length - 1}" value="${sel}" aria-label="Cover Flow"></div><div class="mf-under">${rows}</div>`;
            flowWire();
          }
        }
        paintSel();
      }

      function paintSel() {
        view.querySelectorAll<HTMLElement>('.mf-it').forEach((x) => x.classList.toggle('sel', Number(x.dataset.i) === sel));
        const row = view.querySelector<HTMLElement>(`.mf-it[data-i="${sel}"]`);
        row?.scrollIntoView({ block: 'nearest' });
        const cf = view.querySelector('.cf');
        if (!cf) return;
        const covers = [...cf.querySelectorAll<HTMLElement>('.cf-i')];
        const cw = covers[0]?.offsetWidth || 160;
        covers.forEach((el, i) => {
          const d = i - sel, a = Math.abs(d), s = Math.sign(d);
          el.style.visibility = a > 8 ? 'hidden' : '';
          el.style.zIndex = String(100 - a);
          el.style.transform = d === 0 ? 'translateX(-50%) translateZ(40px)' : `translateX(calc(-50% + ${s * (cw * 0.62 + (a - 1) * cw * 0.2)}px)) rotateY(${-s * 66}deg) translateZ(-${cw * 0.25}px)`;
          el.classList.toggle('mid', d === 0);
        });
        const it = items[sel];
        (cf.querySelector('.cf-cap b') as HTMLElement).textContent = it?.name ?? '';
        (cf.querySelector('.cf-cap small') as HTMLElement).textContent = it ? [it.kind, it.year].filter(Boolean).join(' · ') : '';
        (cf.querySelector('.cf-bar') as HTMLInputElement).value = String(sel);
      }
      const select = (i: number) => { if (!items.length) return; const n = Math.max(0, Math.min(items.length - 1, i)); if (n === sel) return; sel = n; paintSel(); if (!calm()) tone(1600, 0.02, { vol: 0.012, type: 'square' }); };
      const openIt = (i = sel) => { const it = items[i]; if (!it) return; if (it.target.startsWith('finder:')) go(it.target.slice(7)); else c.open(it.target); };

      function flowWire() {
        const cf = view.querySelector('.cf') as HTMLElement;
        const stage = cf.querySelector('.cf-stage') as HTMLElement;
        (cf.querySelector('.cf-bar') as HTMLInputElement).addEventListener('input', (e) => select(Number((e.target as HTMLInputElement).value)));
        let acc = 0;
        cf.addEventListener('wheel', (e) => { e.preventDefault(); acc += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * wheelSign(); if (Math.abs(acc) > 40) { select(sel + Math.sign(acc)); acc = 0; } }, { passive: false });
        // a finger (or the mouse) drags the covers along
        let x0 = 0, s0 = 0, dragging = false, moved = false;
        stage.addEventListener('pointerdown', (e) => { dragging = true; moved = false; x0 = e.clientX; s0 = sel; stage.setPointerCapture(e.pointerId); });
        stage.addEventListener('pointermove', (e) => { if (!dragging) return; const dx = e.clientX - x0; if (Math.abs(dx) > 8) moved = true; if (moved) select(s0 - Math.round(dx / 46)); });
        stage.addEventListener('pointerup', (e) => {
          dragging = false;
          if (moved) return;
          const b = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest<HTMLElement>('.cf-i');
          if (!b) return;
          const i = Number(b.dataset.i);
          if (i === sel) openIt(i); else select(i);
        });
        stage.addEventListener('pointercancel', () => { dragging = false; });
      }

      body.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        const pl = t.closest<HTMLElement>('[data-place]')?.dataset.place;
        if (pl) { go(pl); return; }
        const v = t.closest<HTMLElement>('[data-view]')?.dataset.view as typeof mode | undefined;
        if (v) { mode = v; render(); return; }
        const nv = t.closest<HTMLElement>('[data-nav]')?.dataset.nav;
        if (nv) { const n = pos + Number(nv); if (n >= 0 && n < hist.length) { pos = n; go(hist[pos], false); } return; }
        const it = t.closest<HTMLElement>('.mf-it');
        if (it) { select(Number(it.dataset.i)); if (coarse()) openIt(Number(it.dataset.i)); }
      });
      body.addEventListener('dblclick', (e) => { const it = (e.target as HTMLElement).closest<HTMLElement>('.mf-it'); if (it && !coarse()) openIt(Number(it.dataset.i)); });
      search.addEventListener('input', () => { sel = 0; render(); });
      win.el.addEventListener('keydown', (e) => {
        if ((e.target as HTMLElement).closest('input')) { if (e.key === 'Enter') openIt(); return; }
        const cols = mode === 'icons' ? Math.max(1, Math.floor(view.clientWidth / 104)) : 1;
        if (e.key === 'ArrowRight' || (e.key === 'ArrowDown' && mode !== 'icons')) { e.preventDefault(); select(sel + (e.key === 'ArrowRight' ? 1 : 1)); }
        else if (e.key === 'ArrowLeft' || (e.key === 'ArrowUp' && mode !== 'icons')) { e.preventDefault(); select(sel - 1); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); select(sel + cols); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); select(sel - cols); }
        else if (e.key === 'Enter' || ((e.metaKey || e.ctrlKey) && e.key === 'o')) { e.preventDefault(); openIt(); }
        else if (e.key === ' ' || ((e.metaKey || e.ctrlKey) && e.key === 'y')) { e.preventDefault(); const it = items[sel]; if (it?.p) quickLook(c, { p: it.p }); else if (it?.target.startsWith('preview:cv')) quickLook(c, { cv: it.target === 'preview:cvAts' ? 'ats' : 'cv' }); }
      });
      // the menus ask the window in front: « Présentation » and « Coup d’œil »
      win.el.addEventListener('mac-view', (e) => { mode = (e as CustomEvent).detail; render(); });
      win.el.addEventListener('mac-ql', () => { const it = items[sel]; if (it?.p) quickLook(c, { p: it.p }); });
      go(start);
      setTimeout(() => (view.querySelector('.cf') as HTMLElement | null)?.focus({ preventScroll: true }), 50);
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
  const title = p ? p.name : what.cv === 'ats' ? S.cvAts : S.cv;
  el.setAttribute('aria-label', `${S.quickLook} · ${title}`);
  let content = '';
  let openLabel = '';
  if (p) {
    const v = trailerOf(p);
    openLabel = S.qlOpen(p.name);
    content = v
      ? `<video class="mql-v" src="${esc(sdSrc(v.src))}" poster="${esc(v.poster)}" controls playsinline preload="metadata"></video>`
      : `<div class="mql-pics"><p>${esc(S.noVideo)}</p>${p.gallery.slice(0, 6).map((g) => `<img src="${esc(g.src)}" srcset="${esc(g.srcset)}" sizes="320px" alt="" loading="lazy">`).join('')}</div>`;
  } else {
    const url = what.cv === 'ats' ? D.person.cvAts : D.person.cv;
    openLabel = S.qlOpen(S.preview);
    content = phone() || coarse()
      ? `<div class="mql-doc">${micon('pdf', 96)}<p>${esc(S.pdfPhone)}</p><a class="mbtn mbtn-blue" href="${esc(url)}" target="_blank" rel="noopener">${esc(S.pdfOpen)}</a></div>`
      : `<iframe class="mql-pdf" src="${esc(url)}#view=FitH&toolbar=0" title="${esc(title)}"></iframe>`;
  }
  el.innerHTML = `<div class="mql-panel"><header class="mql-bar"><button type="button" class="mql-x" aria-label="${esc(S.close)}">×</button><b>${esc(title)}</b><button type="button" class="mql-open">${esc(openLabel)}</button></header><div class="mql-body">${content}</div></div>`;
  document.getElementById('mac')!.appendChild(el);
  qlOpen = el;
  const panel = el.querySelector('.mql-panel') as HTMLElement;
  if (!calm()) panel.animate([{ opacity: 0, transform: 'scale(0.6)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1.1)' });
  const close = () => {
    removeEventListener('keydown', keys, true);
    const done = () => { el.remove(); if (qlOpen === el) qlOpen = null; };
    if (calm()) done(); else panel.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.7)' }], { duration: 160, easing: 'ease-in' }).finished.then(done, done);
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
  const tool = (icon: string, label: string, attrs: string) => `<button type="button" class="mp-tool" ${attrs}><span class="mp-ti">${icon}</span><span>${esc(label)}</span></button>`;
  const ICON = {
    play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
    globe: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 12h18M12 3c-3 3-3 15 0 18M12 3c3 3 3 15 0 18" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    film: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 9v6l5-3z"/></svg>',
    pics: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 17l5-5 3 3 2-2 4 4z"/><circle cx="16" cy="9" r="1.6"/></svg>',
    page: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="3.6" r="1.8"/></svg>',
  };
  return c.wm.open({
    id: `project:${p.slug}`, title: p.name, icon: p.icon, app: p.name, width: 860, height: 620, cls: 'mw-proj', path: p.href,
    build: (body) => {
      const v = trailerOf(p);
      const facts = [[S.role, p.role], [S.period, p.period], [S.status, p.state || p.status], ...(p.platforms.length ? [[S.platforms, p.platforms.join(', ')]] : [])].filter((x) => x[1]);
      body.innerHTML = `
        <div class="mp-tools">
          ${live ? tool(p.liveKind === 'play' ? ICON.play : ICON.globe, liveLabel, `data-url="${esc(live.url)}"`) : ''}
          ${v ? tool(ICON.film, S.trailer, 'data-a="ql"') : ''}
          ${p.gallery.length ? tool(ICON.pics, `${S.shots} (${p.gallery.length})`, `data-open="shots:${esc(p.slug)}:0"`) : ''}
          ${tool(ICON.page, S.page, 'data-a="console"')}
        </div>
        <div class="mp-doc">
          <header class="mp-head" style="--acc:${esc(p.accent)}">
            <span class="mp-icon">${micon(p.icon, 88)}</span>
            <div class="mp-id"><p class="mp-kicker">${esc(p.category)} · ${esc(p.year)}</p><h3>${esc(p.name)}</h3><p class="mp-tag">${esc(p.tagline)}</p>${live ? `<p class="mp-host">${esc(host(live.url))}</p>` : ''}</div>
            ${p.metric ? `<div class="mp-metric"><b>${esc(p.metric.value)}</b><small>${esc(p.metric.label)}</small></div>` : ''}
          </header>
          ${v ? `<button type="button" class="mp-hero" data-a="ql" aria-label="${esc(S.trailer)}"><img src="${esc(v.poster)}" alt="" loading="lazy"><span class="mp-play">${ICON.play}</span></button>` : p.card ? `<div class="mp-hero"><img src="${esc(p.card)}" alt="" loading="lazy"></div>` : ''}
          <p class="mp-sum">${esc(p.summary)}</p>
          ${p.gallery.length ? `<div class="mp-strip">${p.gallery.slice(0, 10).map((g, i) => `<button type="button" data-open="shots:${esc(p.slug)}:${i}" aria-label="${esc(S.shots)} ${i + 1}"><img src="${esc(g.src)}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}
          <div class="mp-cols">
            ${p.highlights.length ? `<section><h4>${esc(S.highlights)}</h4><ul>${p.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul></section>` : ''}
            <section><h4>${esc(S.status)}</h4><dl>${facts.map(([k, val]) => `<dt>${esc(k)}</dt><dd>${esc(val)}</dd>`).join('')}</dl></section>
          </div>
          ${p.features.length ? `<section class="mp-feat"><h4>${esc(S.features)}</h4>${p.features.map((f) => `<div><b>${esc(f.title)}</b><p>${esc(f.text)}</p></div>`).join('')}</section>` : ''}
          ${p.tech.length ? `<section><h4>${esc(S.tech)}</h4><p class="mp-chips">${p.tech.map((t) => `<span>${esc(t)}</span>`).join('')}</p></section>` : ''}
          ${p.links.length ? `<section><h4>${esc(S.links)}</h4><p class="mp-links">${p.links.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join('')}</p></section>` : ''}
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
      id: `preview:${what}`, title: name, icon: 'pdf', app: S.preview, width: 760, height: 720, cls: 'mw-preview',
      build: (body) => {
        body.innerHTML = `<div class="mv-tools"><a class="mbtn" href="${esc(url)}" target="_blank" rel="noopener">${esc(S.pdfOpen)}</a><a class="mbtn" href="${esc(url)}" download>${esc(S.pdfSave)}</a></div>${phone() || coarse() ? `<div class="mql-doc">${micon('pdf', 96)}<p>${esc(S.pdfPhone)}</p><a class="mbtn mbtn-blue" href="${esc(url)}" target="_blank" rel="noopener">${esc(S.pdfOpen)}</a></div>` : `<iframe class="mv-pdf" src="${esc(url)}#view=FitH" title="${esc(name)}"></iframe>`}`;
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
    id: `preview:shots:${slug}`, title: `${p.name} · ${S.shots}`, icon: 'preview', app: S.preview, width: 940, height: 640, cls: 'mw-preview',
    build: (body, win) => {
      body.innerHTML = `<div class="mv"><nav class="mv-drawer">${p.gallery.map((g, k) => `<button type="button" data-k="${k}" aria-label="${k + 1}"><img src="${esc(g.src)}" alt="" loading="lazy"><span>${k + 1}</span></button>`).join('')}</nav><figure class="mv-main"><img alt=""><figcaption></figcaption><button type="button" class="mv-arrow" data-d="-1" aria-label="‹">‹</button><button type="button" class="mv-arrow" data-d="1" aria-label="›">›</button></figure></div>`;
      const img = body.querySelector('.mv-main img') as HTMLImageElement;
      const cap = body.querySelector('.mv-main figcaption') as HTMLElement;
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
      });
      win.el.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); show(i + (e.key === 'ArrowRight' ? 1 : -1)); } });
    },
  });
}

// ------------------------------------------------------------------ Mail
export function openMail(c: MCtx) {
  const { S, D } = c;
  return c.wm.open({
    id: 'mail', title: S.newMsg, icon: 'mail', app: S.mail, width: 620, height: 520, cls: 'mw-mail',
    build: (body, win) => {
      body.innerHTML = `
        <div class="mm-tools"><button type="button" class="mm-send" data-a="send"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l18-8-8 18-2-8z"/></svg><span>${esc(S.send)}</span></button></div>
        <div class="mm-head">
          <label><span>${esc(S.to)}</span><input type="text" value="${esc(`${D.person.name} <${D.person.email}>`)}" readonly></label>
          <label><span>${esc(S.subject)}</span><input type="text" data-k="subject" value="${esc(S.subjectDefault)}"></label>
        </div>
        <textarea class="mm-text" data-k="text" aria-label="${esc(S.newMsg)}"></textarea>
        <p class="mm-hint">${esc(S.mailHint)} · <a href="${esc(D.person.linkedin)}" target="_blank" rel="noopener">LinkedIn</a> · <a href="${esc(D.person.github)}" target="_blank" rel="noopener">GitHub</a></p>`;
      const subj = body.querySelector('[data-k="subject"]') as HTMLInputElement;
      const text = body.querySelector('[data-k="text"]') as HTMLTextAreaElement;
      body.querySelector('[data-a="send"]')!.addEventListener('click', () => {
        tone(880, 0.12, { type: 'sine', vol: 0.05, glide: 1.4 });
        location.href = `mailto:${D.person.email}?subject=${encodeURIComponent(subj.value)}&body=${encodeURIComponent(text.value)}`;
        setTimeout(() => win.close(), 300);
      });
      setTimeout(() => text.focus(), 60);
    },
  });
}

// ------------------------------------------------------------------ System Preferences
export function openPrefs(c: MCtx, start = '') {
  const { S, D } = c;
  const had = c.wm.get('prefs');
  if (had) { had.body.dispatchEvent(new CustomEvent('mp-go', { detail: start })); c.wm.restore(had); return had; }
  const PANES = [
    { id: 'desktop', icon: 'wall', label: S.paneDesktop, group: S.personal },
    { id: 'lang', icon: 'globe', label: S.paneLang, group: S.personal },
    { id: 'sound', icon: 'sound', label: S.paneSound, group: S.hardware },
    { id: 'disk', icon: 'disk', label: S.paneDisk, group: S.system },
  ];
  return c.wm.open({
    id: 'prefs', title: S.prefs, icon: 'prefs', app: S.prefs, width: 680, height: 540, cls: 'mw-prefs', path: D.paths.media,
    build: (body, win) => {
      body.innerHTML = `<div class="mx-tools"><button type="button" class="mbtn" data-pane="">${esc(S.showAll)}</button></div><div class="mx-body"></div>`;
      const box = body.querySelector('.mx-body') as HTMLElement;
      const show = (id: string) => {
        const pane = PANES.find((x) => x.id === id);
        win.setTitle(pane ? pane.label : S.prefs);
        if (!pane) {
          const groups = [...new Set(PANES.map((x) => x.group))];
          box.innerHTML = groups.map((g) => `<section class="mx-row"><h4>${esc(g)}</h4><div>${PANES.filter((x) => x.group === g).map((x) => `<button type="button" class="mx-pane" data-pane="${x.id}">${micon(x.icon, 48)}<span>${esc(x.label)}</span></button>`).join('')}</div></section>`).join('');
          return;
        }
        if (id === 'desktop') {
          const cur = c.wall();
          const tile = (wid: string, img: string, title: string) => `<button type="button" class="mx-wall${cur === wid ? ' on' : ''}" data-wall="${esc(wid)}" title="${esc(title)}"><span style="background-image:url('${esc(img)}')"></span><small>${esc(title)}</small></button>`;
          box.innerHTML = `<div class="mx-walls"><h4>${esc(S.wallsApple)}</h4><div class="mx-grid"><button type="button" class="mx-wall${cur === 'aurora' ? ' on' : ''}" data-wall="aurora"><span class="m-aurora"></span><small>${esc(S.wallAurora)}</small></button></div><h4>${esc(S.wallsMine)}</h4><div class="mx-grid">${D.wallpapers.map((w) => tile(w.id, w.thumb || w.poster, w.title)).join('')}</div></div>`;
        } else if (id === 'lang') {
          box.innerHTML = `<fieldset class="mx-fs"><legend>${esc(S.langTitle)}</legend><label><input type="radio" name="ml" value="fr"${D.lang === 'fr' ? ' checked' : ''}> Français</label><label><input type="radio" name="ml" value="en"${D.lang === 'en' ? ' checked' : ''}> English</label></fieldset>`;
        } else if (id === 'sound') {
          box.innerHTML = `<fieldset class="mx-fs"><legend>${esc(S.volume)}</legend><input type="range" min="0" max="100" value="${Number(localStorage.getItem('mmc-mac-vol') ?? 100)}" data-k="vol" aria-label="${esc(S.volume)}"><label><input type="checkbox" data-k="mute"${isMuted() ? ' checked' : ''}> ${esc(S.mute)}</label></fieldset>`;
        } else if (id === 'disk') {
          const disks = [
            { id: 'xp', icon: 'diskXp', name: 'Windows XP', year: 2005 },
            { id: 'mac', icon: 'diskMac', name: 'Mac OS X', year: 2007 },
            { id: 'console', icon: 'diskConsole', name: 'MMC Console', year: 2026 },
          ];
          box.innerHTML = `<p class="mx-p">${esc(S.diskTitle)}</p><div class="mx-disks" role="radiogroup">${disks.map((d) => `<button type="button" role="radio" class="mx-disk${d.id === 'mac' ? ' on' : ''}" aria-checked="${d.id === 'mac'}" data-disk="${d.id}">${micon(d.icon, 64)}<b>${esc(d.name)}</b><small>${d.year}</small></button>`).join('')}</div><p class="mx-p mx-sel">${esc(S.diskSame)}</p><div class="mx-foot"><button type="button" class="mbtn mbtn-blue" data-a="restart" disabled>${esc(S.diskRestart)}</button></div>`;
        }
      };
      body.addEventListener('mp-go', (e) => show((e as CustomEvent).detail));
      let disk = 'mac';
      body.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        const pane = t.closest<HTMLElement>('[data-pane]');
        if (pane) { show(pane.dataset.pane!); return; }
        const w = t.closest<HTMLElement>('[data-wall]')?.dataset.wall;
        if (w) { c.setWall(w); box.querySelectorAll('.mx-wall').forEach((b) => b.classList.toggle('on', (b as HTMLElement).dataset.wall === w)); return; }
        const d = t.closest<HTMLElement>('[data-disk]');
        if (d) {
          disk = d.dataset.disk!;
          box.querySelectorAll<HTMLElement>('[data-disk]').forEach((b) => { b.classList.toggle('on', b === d); b.setAttribute('aria-checked', String(b === d)); });
          const name = d.querySelector('b')!.textContent!, year = Number(d.querySelector('small')!.textContent);
          (box.querySelector('.mx-sel') as HTMLElement).textContent = disk === 'mac' ? S.diskSame : S.diskSel(name, year);
          (box.querySelector('[data-a="restart"]') as HTMLButtonElement).disabled = disk === 'mac';
          return;
        }
        if (t.closest('[data-a="restart"]') && disk !== 'mac') c.travel(disk as 'xp' | 'console');
      });
      body.addEventListener('change', (e) => {
        const t = e.target as HTMLInputElement;
        if (t.name === 'ml' && t.value !== D.lang) {
          const alt = document.querySelector<HTMLLinkElement>(`link[rel="alternate"][hreflang="${t.value}"]`);
          location.href = alt ? new URL(alt.href).pathname : D.paths.other;
        }
        if (t.dataset.k === 'mute') setMuted(t.checked);
      });
      body.addEventListener('input', (e) => {
        const t = e.target as HTMLInputElement;
        if (t.dataset.k === 'vol') { setVolume(Number(t.value) / 100); try { localStorage.setItem('mmc-mac-vol', t.value); } catch {} }
      });
      show(start);
    },
  });
}

// ------------------------------------------------------------------ About This Mac, System Profiler
export function openAbout(c: MCtx) {
  const { S } = c;
  let users = '146 000';
  try { users = JSON.parse(document.getElementById('os-stats')?.textContent || '{}').users || users; } catch {}
  return c.wm.open({
    id: 'about', title: '', icon: 'finder', app: S.finder, width: 290, height: 420, panel: true, cls: 'mw-about',
    build: (body) => {
      body.innerHTML = `<div class="ma">
        <span class="ma-apple">${appleSvg('url(#ma-g)').replace('<svg ', '<svg ').replace('<path', '<defs><linearGradient id="ma-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9dde2"/><stop offset="1" stop-color="#7d858e"/></linearGradient></defs><path')}</span>
        <h3>Mac OS X</h3><p class="ma-v">${esc(S.aboutVersion)}</p>
        <button type="button" class="mbtn" disabled>${esc(S.update)}</button>
        <dl><dt>${esc(S.cpu)}</dt><dd>${esc(S.cpuVal)}</dd><dt>${esc(S.mem)}</dt><dd>${esc(S.memVal(users))}</dd><dt>${esc(S.disk)}</dt><dd>${esc(S.hd)}</dd></dl>
        <button type="button" class="mbtn" data-a="more">${esc(S.more)}</button>
        <p class="ma-legal">${esc(S.legal)}</p></div>`;
      body.querySelector('[data-a="more"]')!.addEventListener('click', () => c.open('profile'));
    },
  });
}

export function openProfile(c: MCtx) {
  const { S, D } = c;
  return c.wm.open({
    id: 'profile', title: S.profileTitle, icon: 'hd', app: S.profileTitle, width: 760, height: 560, cls: 'mw-profile', path: D.paths.profile,
    build: (body) => {
      body.innerHTML = `<div class="mpf">
        <header><img src="${esc(D.person.photo)}" alt="" width="72" height="72"><div><h3>${esc(D.person.name)}</h3><p>${esc(D.person.role)} · ${esc(D.person.location)}</p><p class="mpf-av">${esc(D.person.available)}</p></div>
          <p class="mpf-btns"><button type="button" class="mbtn mbtn-blue" data-open="preview:cv">${esc(S.cv)}</button><button type="button" class="mbtn" data-open="mail">${esc(S.contact)}</button></p></header>
        <section><h4>${esc(S.bio)}</h4>${D.profile.bio.map((x) => `<p>${esc(x)}</p>`).join('')}</section>
        <section><h4>${esc(S.stats)}</h4><div class="mpf-stats">${D.profile.stats.map(([v, l]) => `<div><b>${esc(v)}</b><small>${esc(l)}</small></div>`).join('')}</div></section>
        <section><h4>${esc(S.skills)}</h4><dl>${D.profile.skills.map(([g, l]) => `<dt>${esc(g)}</dt><dd>${esc(l)}</dd>`).join('')}</dl></section>
      </div>`;
      body.addEventListener('click', (e) => { const op = (e.target as HTMLElement).closest<HTMLElement>('[data-open]')?.dataset.open; if (op) c.open(op); });
    },
  });
}
