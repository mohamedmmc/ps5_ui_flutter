// « LimeWire », the 2006 P2P client, as a parody: searching « CV » finds every version of Mohamed's résumé,
// downloads crawl at 3 Ko/s, the film stalls at 99 % « en attente de sources », and the too-good-to-be-true
// The_Landlord_crack.exe plays its keygen music, freezes the screen and ends in a blue screen.
// Names are homage. From 7 on it is µTorrent (2.0 on 7, 3.5 on 11): the same network, a torrent client's window.
import { tone } from '../../../scripts/sound';
import { iconImg } from '../icons';
import { getSet } from '../settings';
import { xsnd } from '../sounds';
import type { Ctx } from '../types';
import { esc, menubar } from '../util';
import { V } from '../win';
import type { Win, WM } from '../wm';

type Kind = 'audio' | 'video' | 'doc' | 'prog';
type Hit = { name: string; kind: Kind; size: number; sources: number; stars: number; run: string; pace: number; stall?: boolean; slug?: string };
type Dl = { hit: Hit; done: number; state: 'conn' | 'dl' | 'stall' | 'done'; row: HTMLElement; t0: number };

const ICON: Record<Kind, string> = { audio: 'winamp', video: 'video', doc: 'pdf', prog: 'app' };

export function openP2p(wm: WM, ctx: Ctx) {
  const { D } = ctx;
  const fr = D.lang === 'fr';
  const T = fr
    ? { search: 'Rechercher', monitor: 'Moniteur', library: 'Bibliothèque', conns: 'Connexions', query: 'Mots-clés', types: ['Tous types', 'Audio', 'Vidéo', 'Documents', 'Programmes'], go: 'Rechercher', searching: 'Recherche en cours…', results: (n: number) => `${n} résultats`, cols: ['Qualité', 'Nom', 'Type', 'Taille', 'Sources'], dl: 'Télécharger', downloads: 'Téléchargements', dcols: ['Nom', 'Taille', 'Statut', 'Progression', 'Vitesse'], launch: 'Lancer', cancel: 'Annuler', clear: 'Effacer terminés', conn: 'Connexion…', from: (n: number) => `Téléchargement de ${n} hôte${n > 1 ? 's' : ''}`, done: 'Terminé', stall: 'En attente de sources', status: 'Connexion : tortue · 3 hôtes · Partage : 0 fichier', empty: 'Aucun téléchargement. Double-cliquez sur un résultat.', libEmpty: 'Rien encore. Les fichiers terminés arrivent ici.', incoming: 'Requêtes entrantes', none: 'Aucun résultat. Essayez « CV ».', types2: { audio: 'Audio', video: 'Vidéo', doc: 'Document', prog: 'Programme' } as Record<Kind, string>, hostCols: ['Hôte', 'Type', 'Fichiers', 'Connecté depuis'], dlTitle: 'Téléchargement d’un fichier suspect', dlText: 'Ce fichier vient d’un inconnu, fait 666 Ko et se télécharge à une vitesse curieusement rapide. Le lancer quand même ?', yes: 'Oui', no: 'Non', project: 'Voir le projet' }
    : { search: 'Search', monitor: 'Monitor', library: 'Library', conns: 'Connections', query: 'Keywords', types: ['All Types', 'Audio', 'Video', 'Documents', 'Programs'], go: 'Search', searching: 'Searching…', results: (n: number) => `${n} results`, cols: ['Quality', 'Name', 'Type', 'Size', 'Sources'], dl: 'Download', downloads: 'Downloads', dcols: ['Name', 'Size', 'Status', 'Progress', 'Speed'], launch: 'Launch', cancel: 'Cancel', clear: 'Clear Completed', conn: 'Connecting…', from: (n: number) => `Downloading from ${n} host${n > 1 ? 's' : ''}`, done: 'Complete', stall: 'Awaiting Sources', status: 'Connection: turtle · 3 hosts · Sharing 0 files', empty: 'No downloads yet. Double-click a result.', libEmpty: 'Nothing yet. Completed files land here.', incoming: 'Incoming Searches', none: 'No results. Try “CV”.', types2: { audio: 'Audio', video: 'Video', doc: 'Document', prog: 'Program' } as Record<Kind, string>, hostCols: ['Host', 'Type', 'Files', 'Connected for'], dlTitle: 'Suspicious download', dlText: 'This file comes from a stranger, weighs 666 KB and downloaded suspiciously fast. Run it anyway?', yes: 'Yes', no: 'No', project: 'See the project' };
  // µTorrent (7, 11): its words over LimeWire's
  const ut = V.fb;
  if (ut) Object.assign(T, fr
    ? { cols: ['Nom', 'Taille', 'Seeds', 'Peers', 'Note'], dl: 'Télécharger le torrent', dcols: ['Nom', 'Taille', 'Statut', 'Terminé', 'Vit. réception'], launch: 'Ouvrir', cancel: 'Supprimer', clear: 'Supprimer les terminés', conn: 'Connexion aux pairs', done: 'Partage', stall: 'Téléchargement : aucun seed', status: 'DHT : 327 nœuds', empty: 'Aucun torrent. Double-cliquez sur un résultat.', none: 'Aucun torrent trouvé. Essayez « CV ».' }
    : { cols: ['Name', 'Size', 'Seeds', 'Peers', 'Rating'], dl: 'Download torrent', dcols: ['Name', 'Size', 'Status', 'Done', 'Down Speed'], launch: 'Open', cancel: 'Remove', clear: 'Remove finished', conn: 'Connecting to peers', done: 'Seeding', stall: 'Downloading: no seeds', status: 'DHT: 327 nodes', empty: 'No torrents. Double-click a result.', none: 'No torrents found. Try “CV”.' });
  const unit = fr ? 'Ko' : ut ? 'kB' : 'KB';
  const size = (ko: number) => (ko >= 1024 ? `${(ko / 1024).toLocaleString(D.lang, { maximumFractionDigits: 1 })} ${fr ? 'Mo' : 'MB'}` : `${ko.toLocaleString(D.lang)} ${unit}`);

  // ---------- the catalogue the « network » answers with ----------
  const cvHits = (): Hit[] => [
    { name: 'CV_Mohamed_FINAL.pdf', kind: 'doc', size: 182, sources: 12, stars: 3, run: 'cv', pace: 7 },
    { name: 'CV_Mohamed_FINAL_vraiment_final.pdf', kind: 'doc', size: 183, sources: 47, stars: 4, run: 'cv', pace: 8 },
    { name: fr ? 'CV_Mohamed_FINAL_v3_(corrigé)_OK_imprimer_CELUI-LA.doc' : 'CV_Mohamed_FINAL_v3_(fixed)_OK_print_THIS_ONE.doc', kind: 'doc', size: 96, sources: 5, stars: 2, run: 'wordpad', pace: 6 },
    { name: 'CV_Mohamed_ATS_sans_photo.pdf', kind: 'doc', size: 74, sources: 3, stars: 3, run: 'cvAts', pace: 6 },
    { name: 'The_Landlord_crack.exe', kind: 'prog', size: 666, sources: 999, stars: 4, run: 'crack', pace: 3, slug: 'the-landlord' },
    { name: 'OIIA_Swing_OST_-_The_Meowing_Drop_(REAL).mp3', kind: 'audio', size: 3482, sources: 64, stars: 4, run: 'winamp', pace: 11, slug: 'oiia-swing' },
    { name: 'Mohamed_portfolio_FULL_1080p_DVDRiP.avi', kind: 'video', size: 715_776, sources: 2, stars: 1, run: '', pace: 14, stall: true },
  ];
  const search = (raw: string, type: number): Hit[] => {
    const q = raw.trim().toLowerCase();
    if (!q) return [];
    let out: Hit[] = [];
    if (/cv|resume|résumé|mohamed|mmc|landlord|crack|oiia|portfolio/.test(q)) out = cvHits().filter((h) => q.split(/\s+/).some((w) => w.length > 1 && h.name.toLowerCase().includes(w)) || /cv|mohamed|mmc/.test(q));
    for (const p of D.projects) {
      if (!p.name.toLowerCase().includes(q) && !p.slug.includes(q.replace(/\s+/g, '-'))) continue;
      const base = p.name.replace(/[^\p{L}\p{N}]+/gu, '_');
      out.push({ name: `${base}_setup_FULL.exe`, kind: 'prog', size: 2048 + (p.name.length * 211) % 9000, sources: 30 + p.name.length, stars: 4, run: `project:${p.slug}`, pace: 6, slug: p.slug });
      out.push({ name: `${base}_crack.exe`, kind: 'prog', size: 666, sources: 999, stars: 4, run: 'crack', pace: 3, slug: p.slug });
    }
    if (!out.length) {
      const base = raw.trim().replace(/\s+/g, '_');
      out = [
        { name: `${base}_(VRAI)_pas_un_virus.mp3.exe`, kind: 'prog', size: 666, sources: 999, stars: 4, run: 'crack', pace: 3 },
        { name: `${base}_DVDRiP_FR.avi`, kind: 'video', size: 699_392, sources: 1, stars: 1, run: '', pace: 12, stall: true },
      ];
    }
    const want: (Kind | null)[] = [null, 'audio', 'video', 'doc', 'prog'];
    return out.filter((h) => !want[type] || h.kind === want[type]);
  };

  let tuneStop = () => {};

  // µTorrent's window: toolbar with the search box, the categories on the left, the torrents and the results
  const utBody = () => {
    const tools = [['＋', fr ? 'Ajouter un torrent' : 'Add Torrent'], ['🔗', fr ? 'Ajouter depuis une URL' : 'Add Torrent from URL'], ['✦', fr ? 'Créer un torrent' : 'Create New Torrent'], ['|', ''], ['✖', fr ? 'Supprimer' : 'Remove'], ['|', ''], ['▶', fr ? 'Démarrer' : 'Start'], ['❚❚', fr ? 'Pause' : 'Pause'], ['■', fr ? 'Arrêter' : 'Stop'], ['|', ''], ['▲', fr ? 'Monter' : 'Move Up'], ['▼', fr ? 'Descendre' : 'Move Down']];
    const cats = fr ? ['Téléchargement', 'Partage', 'Terminés', 'Actifs', 'Inactifs'] : ['Downloading', 'Seeding', 'Completed', 'Active', 'Inactive'];
    return `${menubar(fr ? ['Fichier', 'Options', 'Aide'] : ['File', 'Options', 'Help'])}
      <div class="ut-tb">${tools.map(([g, l]) => (g === '|' ? '<i class="ut-sep"></i>' : `<button type="button" class="ut-b" title="${esc(l)}" aria-label="${esc(l)}" tabindex="-1">${g}</button>`)).join('')}
        <span class="ut-s"><input class="xinput lw-q" value="CV Mohamed" spellcheck="false" aria-label="${esc(T.query)}"><button type="button" class="ut-b lw-go" title="${esc(T.go)}" aria-label="${esc(T.go)}">🔍</button></span></div>
      <input type="radio" name="lw-type" value="0" checked hidden>
      <div class="ut-main">
        <aside class="ut-side"><ul><li class="on">${fr ? 'Torrents' : 'Torrents'}</li>${cats.map((c) => `<li class="sub">${esc(c)}</li>`).join('')}</ul><ul><li>${fr ? 'Étiquettes' : 'Labels'}</li></ul><ul><li>${fr ? 'Flux (0)' : 'Feeds (0)'}</li></ul></aside>
        <div class="ut-right">
          <section class="lw-res">
            <div class="lw-res-h"><b>${fr ? 'Recherche' : 'Search'}</b><span class="lw-count"></span><span class="lw-pulse" hidden></span></div>
            <div class="lw-table"><table><thead><tr>${T.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody class="lw-hits"></tbody></table></div>
            <div class="lw-bar"><button type="button" class="xbtn lw-dl" disabled>${esc(T.dl)}</button></div>
          </section>
          <section class="lw-dls">
            <div class="lw-table"><table><thead><tr>${T.dcols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody class="lw-dlrows"><tr class="lw-empty"><td colspan="5">${esc(T.empty)}</td></tr></tbody></table></div>
            <div class="lw-bar"><button type="button" class="xbtn lw-run" disabled>${esc(T.launch)}</button><button type="button" class="xbtn lw-proj" hidden>${esc(T.project)}</button><button type="button" class="xbtn lw-cancel" disabled>${esc(T.cancel)}</button><button type="button" class="xbtn lw-clear">${esc(T.clear)}</button></div>
          </section>
        </div>
      </div>
      <div hidden><ul class="lw-mon"></ul><ul class="lw-lib"><li class="lw-empty"></li></ul></div>
      <footer class="xw-status lw-status ut-status"><span>${esc(T.status)}</span><span>${fr ? 'R : 312,4 Ko/s' : 'D: 312.4 kB/s'}</span><span>${fr ? 'E : 4,1 Ko/s' : 'U: 4.1 kB/s'}</span></footer>`;
  };

  return wm.open({
    id: ut ? 'utorrent' : 'limewire',
    title: ut ? (V.eleven ? 'µTorrent 3.5.5' : 'µTorrent 2.0.4') : 'LimeWire',
    icon: ut ? 'utorrent' : 'limewire',
    width: 800,
    height: 560,
    cls: ut ? 'xw-lw xw-ut' : 'xw-lw',
    onClose: () => tuneStop(),
    build: (body, win) => {
      if (ut) body.innerHTML = utBody();
      else body.innerHTML = `${menubar(fr ? ['Fichier', 'Affichage', 'Navigation', 'Outils', 'Aide'] : ['File', 'View', 'Navigation', 'Tools', 'Help'])}
        <nav class="lw-tabs" role="tablist">${[T.search, T.monitor, T.library, T.conns].map((l, i) => `<button type="button" role="tab" data-tab="${i}" aria-selected="${i === 0}">${iconImg(['search', 'netconn', 'folder', 'globe'][i], 16)}${esc(l)}</button>`).join('')}<span class="lw-logo">LimeWire<small>PRO 4.12</small></span></nav>
        <div class="lw-pane" data-pane="0">
          <div class="lw-search">
            <aside class="lw-side">
              <b>${esc(T.search)}</b>
              <label class="lw-l">${esc(T.query)}</label>
              <input class="xinput lw-q" value="CV Mohamed" spellcheck="false" aria-label="${esc(T.query)}">
              <div class="lw-types">${T.types.map((t, i) => `<label><input type="radio" name="lw-type" value="${i}"${i ? '' : ' checked'}> ${esc(t)}</label>`).join('')}</div>
              <button type="button" class="xbtn lw-go">${esc(T.go)}</button>
            </aside>
            <section class="lw-res">
              <div class="lw-res-h"><span class="lw-count"></span><span class="lw-pulse" hidden></span></div>
              <div class="lw-table"><table><thead><tr>${T.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody class="lw-hits"></tbody></table></div>
              <div class="lw-bar"><button type="button" class="xbtn lw-dl" disabled>${esc(T.dl)}</button></div>
            </section>
          </div>
          <section class="lw-dls">
            <div class="lw-res-h"><b>${esc(T.downloads)}</b></div>
            <div class="lw-table"><table><thead><tr>${T.dcols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody class="lw-dlrows"><tr class="lw-empty"><td colspan="5">${esc(T.empty)}</td></tr></tbody></table></div>
            <div class="lw-bar"><button type="button" class="xbtn lw-run" disabled>${esc(T.launch)}</button><button type="button" class="xbtn lw-proj" hidden>${esc(T.project)}</button><button type="button" class="xbtn lw-cancel" disabled>${esc(T.cancel)}</button><button type="button" class="xbtn lw-clear">${esc(T.clear)}</button></div>
          </section>
        </div>
        <div class="lw-pane" data-pane="1" hidden><div class="lw-res-h"><b>${esc(T.incoming)}</b></div><ul class="lw-mon"></ul></div>
        <div class="lw-pane" data-pane="2" hidden><ul class="lw-lib"><li class="lw-empty">${esc(T.libEmpty)}</li></ul></div>
        <div class="lw-pane" data-pane="3" hidden><div class="lw-table"><table><thead><tr>${T.hostCols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${[['24.86.112.7:6346', 'Ultrapeer', '1 204', '2:14:09'], ['82.65.3.190:6348', 'Leaf', '37', '0:41:52'], ['196.203.71.4:6346', 'Ultrapeer', '8 712', '0:03:17']].map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>
        <footer class="xw-status lw-status"><svg class="lw-turtle" viewBox="0 0 24 14" aria-hidden="true"><ellipse cx="11" cy="8" rx="7" ry="5" fill="#4f9a2a" stroke="#2c5e14"/><path d="M6 8h10M9 4l-1 8M13 4l1 8" stroke="#2c5e14" stroke-width=".8"/><circle cx="20" cy="8" r="2.4" fill="#8cc63f" stroke="#2c5e14"/><path d="M6 12l-1 2M15 12l1 2" stroke="#2c5e14" stroke-width="1.6"/></svg>${esc(T.status)}</footer>`;

      const $ = <E extends HTMLElement>(s: string) => body.querySelector(s) as E;
      const hitsEl = $<HTMLElement>('.lw-hits');
      const dlRows = $<HTMLElement>('.lw-dlrows');
      const count = $<HTMLElement>('.lw-count');
      const pulse = $<HTMLElement>('.lw-pulse');
      const dlBtn = $<HTMLButtonElement>('.lw-dl');
      const runBtn = $<HTMLButtonElement>('.lw-run');
      const cancelBtn = $<HTMLButtonElement>('.lw-cancel');
      const projBtn = $<HTMLButtonElement>('.lw-proj');
      projBtn.addEventListener('click', () => { const sl = dlPicked?.hit.slug; if (sl) ctx.open(`project:${sl}`); });
      let hits: Hit[] = [];
      let picked = -1;
      const dls: Dl[] = [];
      let dlPicked: Dl | null = null;
      let searchTimer = 0;

      // tabs
      body.querySelector('.lw-tabs')?.addEventListener('click', (e) => {
        const b = (e.target as HTMLElement).closest<HTMLElement>('[data-tab]');
        if (!b) return;
        body.querySelectorAll('[data-tab]').forEach((t) => t.setAttribute('aria-selected', String(t === b)));
        body.querySelectorAll<HTMLElement>('[data-pane]').forEach((p) => (p.hidden = p.dataset.pane !== b.dataset.tab));
      });

      // results come in a few at a time, like they did
      const runSearch = () => {
        clearInterval(searchTimer);
        const q = $<HTMLInputElement>('.lw-q').value;
        const type = Number((body.querySelector('input[name="lw-type"]:checked') as HTMLInputElement).value);
        const all = search(q, type);
        hits = [];
        picked = -1;
        dlBtn.disabled = true;
        hitsEl.innerHTML = '';
        count.textContent = T.searching;
        pulse.hidden = false;
        if (!all.length) { setTimeout(() => { count.textContent = T.none; pulse.hidden = true; }, 900); return; }
        let k = 0;
        searchTimer = window.setInterval(() => {
          if (k >= all.length) { clearInterval(searchTimer); pulse.hidden = true; count.textContent = T.results(all.length); return; }
          hits.push(all[k]);
          const h = all[k];
          const tr = document.createElement('tr');
          tr.dataset.i = String(k);
          tr.innerHTML = ut
            ? `<td>${iconImg(ICON[h.kind], 16)}${esc(h.name)}</td><td>${size(h.size)}</td><td>${h.sources.toLocaleString(D.lang)}</td><td>${Math.ceil(h.sources / 3).toLocaleString(D.lang)}</td><td><span class="lw-stars" style="--s:${h.stars}"></span></td>`
            : `<td><span class="lw-stars" style="--s:${h.stars}"></span></td><td>${iconImg(ICON[h.kind], 16)}${esc(h.name)}</td><td>${esc(T.types2[h.kind])}</td><td>${size(h.size)}</td><td>${h.sources.toLocaleString(D.lang)}</td>`;
          hitsEl.appendChild(tr);
          count.textContent = `${T.searching} ${T.results(k + 1)}`;
          k++;
        }, 260 + Math.random() * 200);
      };
      $<HTMLElement>('.lw-go').addEventListener('click', runSearch);
      $<HTMLInputElement>('.lw-q').addEventListener('keydown', (e) => { if (e.key === 'Enter') runSearch(); });
      body.querySelectorAll('input[name="lw-type"]').forEach((r) => r.addEventListener('change', runSearch));

      const pick = (i: number) => {
        picked = i;
        hitsEl.querySelectorAll('tr').forEach((r) => r.classList.toggle('on', r.dataset.i === String(i)));
        dlBtn.disabled = i < 0;
      };
      hitsEl.addEventListener('click', (e) => { const r = (e.target as HTMLElement).closest<HTMLElement>('tr'); if (r) pick(Number(r.dataset.i)); });
      hitsEl.addEventListener('dblclick', (e) => { const r = (e.target as HTMLElement).closest<HTMLElement>('tr'); if (r) { pick(Number(r.dataset.i)); download(); } });
      dlBtn.addEventListener('click', () => download());

      // ---------- downloads ----------
      const pickDl = (d: Dl | null) => {
        dlPicked = d;
        dls.forEach((x) => x.row.classList.toggle('on', x === d));
        runBtn.disabled = !d || d.state !== 'done';
        // a finished file that comes from a project leads back to it
        const p = d?.state === 'done' && d.hit.slug ? ctx.bySlug(d.hit.slug) : undefined;
        projBtn.hidden = !p;
        if (p) projBtn.textContent = `${T.project} : ${p.name}`;
        cancelBtn.disabled = !d || d.state === 'done';
      };
      const paint = (d: Dl) => {
        const pct = Math.floor(d.done * 100);
        const speed = d.state === 'dl' ? (d.hit.run === 'crack' ? 451.2 + Math.random() * 40 : 2.4 + Math.random() * 1.4) * (ut ? 40 : 1) : 0;
        const status = d.state === 'conn' ? T.conn : d.state === 'dl' ? ut ? (fr ? 'Téléchargement' : 'Downloading') : T.from(Math.min(d.hit.sources, d.hit.run === 'crack' ? 999 : 1 + Math.floor(Math.random() * 2))) : d.state === 'stall' ? `${T.stall} (99 %)` : T.done;
        const c = d.row.children;
        (c[2] as HTMLElement).textContent = status;
        (c[3].firstElementChild as HTMLElement).style.setProperty('--p', `${pct}%`);
        (c[3].firstElementChild as HTMLElement).dataset.p = ut ? `${(d.done * 100).toLocaleString(D.lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %` : `${pct} %`;
        (c[4] as HTMLElement).textContent = speed ? `${speed.toLocaleString(D.lang, { maximumFractionDigits: 1 })} ${unit}/s` : '';
        d.row.classList.toggle('stall', d.state === 'stall');
        d.row.classList.toggle('done', d.state === 'done');
      };
      const download = () => {
        const h = hits[picked];
        if (!h || dls.some((d) => d.hit.name === h.name)) return;
        body.querySelector('.lw-dlrows .lw-empty')?.remove();
        const row = document.createElement('tr');
        row.innerHTML = `<td>${iconImg(ICON[h.kind], 16)}${esc(h.name)}</td><td>${size(h.size)}</td><td></td><td><span class="lw-prog"></span></td><td></td>`;
        dlRows.appendChild(row);
        const d: Dl = { hit: h, done: 0, state: 'conn', row, t0: performance.now() };
        dls.push(d);
        row.addEventListener('click', () => pickDl(d));
        row.addEventListener('dblclick', () => { pickDl(d); launch(d); });
        paint(d);
        pickDl(d);
      };
      const tick = window.setInterval(() => {
        if (!body.isConnected) { clearInterval(tick); return; }
        for (const d of dls) {
          if (d.state === 'done') continue;
          const age = (performance.now() - d.t0) / 1000;
          if (d.state === 'conn' && age > 1.2) d.state = 'dl';
          if (d.state === 'dl') {
            // irregular progress, as a single slow host would give
            d.done = Math.min(1, d.done + (0.4 + Math.random()) * 0.5 / (d.hit.pace * 2));
            if (d.hit.stall && d.done >= 0.99) { d.done = 0.99; d.state = 'stall'; }
            else if (d.done >= 1) { d.state = 'done'; xsnd.ding(); addLib(d); if (dlPicked === d) pickDl(d); }
          }
          paint(d);
        }
      }, 500);
      cancelBtn.addEventListener('click', () => {
        const d = dlPicked;
        if (!d || d.state === 'done') return;
        d.row.remove();
        dls.splice(dls.indexOf(d), 1);
        pickDl(null);
      });
      $<HTMLElement>('.lw-clear').addEventListener('click', () => {
        for (const d of dls.filter((x) => x.state === 'done')) { d.row.remove(); dls.splice(dls.indexOf(d), 1); }
        pickDl(null);
      });
      runBtn.addEventListener('click', () => dlPicked && launch(dlPicked));

      const lib = $<HTMLElement>('.lw-lib');
      const addLib = (d: Dl) => {
        lib.querySelector('.lw-empty')?.remove();
        const li = document.createElement('li');
        li.innerHTML = `${iconImg(ICON[d.hit.kind], 32)}<span>${esc(d.hit.name)}<small>${size(d.hit.size)}</small></span>`;
        li.addEventListener('dblclick', () => launch(d));
        lib.appendChild(li);
      };

      const launch = async (d: Dl) => {
        if (d.state !== 'done') return;
        const run = d.hit.run;
        if (run !== 'crack') { ctx.open(run); return; }
        const { msgbox } = await import('../dialogs');
        const ok = await msgbox(wm, ctx.S, { title: T.dlTitle, text: T.dlText, icon: 'warn', buttons: [T.yes, T.no] });
        if (ok === 0) crack(win, d.hit.name);
      };

      // the monitor: what everyone else is looking for, scrolling by
      const queries = fr
        ? ['sonnerie nokia', 'msn plus live', 'fond ecran ferrari', 'cv exemple gratuit', 'codes couleur skyblog', 'tektonik compil 2007', 'pilote carte son', 'jeu flash gratuit', 'the landlord crack', 'emoticones msn animées', 'lettre de motivation', 'mohamed developpeur flutter']
        : ['nokia ringtone', 'msn plus live', 'ferrari wallpaper', 'free resume template', 'myspace layouts', 'dance hits 2007', 'sound card driver', 'free flash games', 'the landlord crack', 'animated msn emoticons', 'cover letter', 'mohamed flutter developer'];
      const mon = $<HTMLElement>('.lw-mon');
      const monTick = window.setInterval(() => {
        if (!body.isConnected) { clearInterval(monTick); return; }
        const li = document.createElement('li');
        li.textContent = queries[Math.floor(Math.random() * queries.length)];
        mon.prepend(li);
        while (mon.children.length > 14) mon.lastElementChild!.remove();
      }, 1100);

      runSearch();
    },
  });

  // ---------- The_Landlord_crack.exe ----------
  function crack(lw: Win, name: string) {
    const serial = 'MMC-R3CRU7-M3-N0W-2026';
    const sound = getSet().sounds !== 'none';
    let tune = 0;
    // a keygen without a chiptune is not a keygen
    const play = () => {
      if (!sound) return;
      const notes = [523.3, 659.3, 784, 1046.5, 784, 659.3, 587.3, 698.5, 880, 1174.7, 880, 698.5];
      let k = 0;
      tune = window.setInterval(() => { tone(notes[k++ % notes.length], 0.11, { vol: 0.035, type: 'square' }); if (k % 6 === 0) tone(130.8, 0.2, { vol: 0.04, type: 'triangle' }); }, 125);
    };
    tuneStop = () => clearInterval(tune);
    const kg = wm.open({
      id: 'keygen',
      title: name,
      icon: 'app',
      width: 360,
      height: 300,
      resizable: false,
      cls: 'xw-kg',
      onClose: () => clearInterval(tune),
      build: (body) => {
        body.innerHTML = `<div class="kg"><div class="kg-logo">-=[ TH3 L4NDL0RD ]=-<small>keygen by MMC/CR3W · 2006</small></div>
          <div class="kg-scroll"><span>${esc(fr ? 'greetz to : les recruteurs · les testeurs · ceux qui lisent les commentaires dans le code · maman · ** respect **' : 'greetz to: recruiters · testers · people who read code comments · mom · ** respect **')}</span></div>
          <label class="kg-l">Serial</label><output class="kg-out">????-????-????</output>
          <div class="kg-btns"><button type="button" class="kg-b" data-gen>GENERATE</button><button type="button" class="kg-b" data-x>EXIT</button></div></div>`;
        const out = body.querySelector('.kg-out') as HTMLElement;
        body.querySelector('[data-x]')!.addEventListener('click', () => kg.close());
        body.querySelector('[data-gen]')!.addEventListener('click', () => {
          let n = 0;
          const roll = window.setInterval(() => {
            out.textContent = Array.from({ length: 4 }, () => Math.random().toString(36).slice(2, 6).toUpperCase()).join('-');
            if (++n > 12) { clearInterval(roll); out.textContent = serial; meltdown(lw, kg); }
          }, 70);
        }, { once: true });
      },
    });
    play();
  }

  /** Everything stops answering, the error boxes pile up in a cascade, then the blue screen. */
  function meltdown(lw: Win, kg: Win) {
    setTimeout(() => {
      wm.hang(5200, kg);
      wm.hang(5200, lw);
      const texts = fr
        ? ['L’instruction à « 0x0042f1c0 » emploie l’adresse mémoire « 0x00000000 ». La mémoire ne peut pas être « read ».', 'Le programme a effectué une opération non conforme et va être arrêté.', 'Mémoire virtuelle insuffisante. Windows augmente la taille du fichier d’échange.', 'Erreur fatale : le crack était un virus. Qui l’eût cru ?', 'Windows ne peut pas afficher plus d’erreurs que ça.']
        : ['The instruction at “0x0042f1c0” referenced memory at “0x00000000”. The memory could not be “read”.', 'This program has performed an illegal operation and will be shut down.', 'Your system is low on virtual memory. Windows is increasing the size of your paging file.', 'Fatal error: the crack was a virus. Who knew?', 'Windows cannot display any more errors than this.'];
      texts.forEach((text, i) => setTimeout(() => {
        const w = wm.open({
          id: `crackerr-${i}`,
          title: i % 2 ? 'Windows' : 'The_Landlord_crack.exe',
          icon: 'error',
          dialog: true,
          width: 380,
          build: (body) => {
            body.classList.add('xmb-body');
            body.innerHTML = `<div class="xmb">${iconImg('error', 32)}<p>${esc(text)}</p></div><div class="xmb-btns"><button type="button" class="xbtn">OK</button></div>`;
          },
        });
        w.el.style.left = `${parseFloat(w.el.style.left) - 120 + i * 34}px`;
        w.el.style.top = `${parseFloat(w.el.style.top) - 90 + i * 30}px`;
        xsnd.error();
      }, 600 + i * 520));
      setTimeout(async () => {
        tuneStop();
        for (let i = 0; i < texts.length; i++) wm.list().find((w) => w.id === `crackerr-${i}`)?.close();
        kg.close();
        (await import('./extras')).bsod(ctx);
      }, 600 + texts.length * 520 + 1800);
    }, 900);
  }
}
