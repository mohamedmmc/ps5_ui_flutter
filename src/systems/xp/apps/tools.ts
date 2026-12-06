// Three tools everyone ran in 2004: Nero Burning ROM (burn the « OST MMC 2026 » compilation: burn progress,
// buffer level, « Gravure terminée avec succès », Tada, the tray opening), the Disk Defragmenter (the coloured
// columns sorting themselves), and Windows Update (search, install, « Redémarrer maintenant ? »).
import { iconImg } from '../icons';
import { xsnd } from '../sounds';
import type { Ctx } from '../types';
import { esc, fmtTime } from '../util';
import type { WM } from '../wm';

const TRACKS = [
  { title: 'The Meowing Drop', from: 'OIIA Swing', dur: 194 },
  { title: 'Warm Resolving Chord', from: 'The Landlord', dur: 184 },
  { title: 'The Final Toll', from: 'Nightfarer Ledger', dur: 214 },
];

// ------------------------------------------------------------------ Nero
export function openNero(wm: WM, ctx: Ctx) {
  const fr = ctx.D.lang === 'fr';
  const T = fr
    ? { title: 'Nero Burning ROM - [OST MMC 2026]', comp: 'Compilation CD audio', track: 'Piste', name: 'Titre', artist: 'Artiste', length: 'Durée', burn: 'Graver', total: 'Total', burning: 'Gravure en cours…', overall: 'Progression totale', buffer: 'Niveau du tampon', speed: 'Vitesse', elapsed: 'Temps écoulé', done: 'Gravure terminée avec succès à 48x (7 200 Ko/s)', listen: 'Écouter le CD dans Winamp', close: 'OK', log: ['Préparation de la gravure…', 'Écriture du Lead-In…', 'Gravure de la piste 1 (The Meowing Drop)…', 'Gravure de la piste 2 (Warm Resolving Chord)…', 'Gravure de la piste 3 (The Final Toll)…', 'Écriture du Lead-Out…', 'Finalisation du disque…', 'Éjection du disque…'] }
    : { title: 'Nero Burning ROM - [MMC OST 2026]', comp: 'Audio CD compilation', track: 'Track', name: 'Title', artist: 'Artist', length: 'Length', burn: 'Burn', total: 'Total', burning: 'Burning…', overall: 'Overall progress', buffer: 'Buffer level', speed: 'Speed', elapsed: 'Elapsed', done: 'Burn process completed successfully at 48x (7,200 KB/s)', listen: 'Play the CD in Winamp', close: 'OK', log: ['Preparing to burn…', 'Writing Lead-In…', 'Burning track 1 (The Meowing Drop)…', 'Burning track 2 (Warm Resolving Chord)…', 'Burning track 3 (The Final Toll)…', 'Writing Lead-Out…', 'Finalizing the disc…', 'Ejecting the disc…'] };
  const total = TRACKS.reduce((s, t) => s + t.dur, 0);
  return wm.open({
    id: 'nero',
    title: T.title,
    icon: 'nero',
    width: 700,
    height: 460,
    cls: 'xw-app xw-nero',
    build: (body) => {
      body.innerHTML = `
        <div class="xw-menu">${(fr ? ['Fichier', 'Édition', 'Affichage', 'Graveur', 'Options', '?'] : ['File', 'Edit', 'View', 'Recorder', 'Extras', 'Help']).map((m) => `<span>${m}</span>`).join('')}</div>
        <div class="xw-tools"><button type="button" class="xtb xnero-burn" data-x="burn">${iconImg('nero', 26)}<span>${esc(T.burn)}</span></button><i class="xtb-sep"></i><span class="xnero-drive">${iconImg('cd', 20)} D: MMC-RW 48x</span></div>
        <div class="xnero"><div class="xnero-side"><p>${iconImg('cd', 32)}<b>${esc(T.comp)}</b></p><p class="xnero-cd">OST MMC 2026</p></div>
          <table class="xlv"><thead><tr><th>${esc(T.track)}</th><th>${esc(T.name)}</th><th>${esc(T.artist)}</th><th>${esc(T.length)}</th></tr></thead><tbody>${TRACKS.map((t, i) => `<tr><td>${i + 1}</td><td>${iconImg('music', 16)} ${esc(t.title)}</td><td>${esc(t.from)} OST</td><td>${fmtTime(t.dur)}</td></tr>`).join('')}</tbody></table></div>
        <div class="xnero-cap"><div class="xnero-cap-bar"><i style="width:${(total / 4800) * 100}%"></i><b style="left:${(74 / 80) * 100}%"></b></div><div class="xnero-cap-l"><span>0 min</span><span>${esc(T.total)} : ${fmtTime(total)}</span><span>80 min</span></div></div>`;
      body.querySelector('[data-x="burn"]')!.addEventListener('click', () => burn());
    },
  });

  function burn() {
    wm.open({
      id: 'nero-burn',
      title: T.burning,
      icon: 'nero',
      width: 460,
      height: 400,
      resizable: false,
      cls: 'xw-app xw-nero-burn',
      build: (body, w) => {
        body.innerHTML = `<div class="xnb"><ul class="xnb-log"></ul>
          <div class="xnb-row"><span>${esc(T.overall)}</span><div class="xprog xnb-p"><i data-p></i></div></div>
          <div class="xnb-row"><span>${esc(T.buffer)}</span><div class="xprog xnb-b"><i data-b></i></div></div>
          <p class="xnb-meta"><span>${esc(T.speed)} : 48x (7 200 Ko/s)</span><span>${esc(T.elapsed)} : <b data-t>0:00</b></span></p>
          <div class="xnb-done" hidden><p>${iconImg('info', 32)} <b>${esc(T.done)}</b></p><div class="xsp-btns"><button type="button" class="xbtn" data-x="listen">${esc(T.listen)}</button><button type="button" class="xbtn" data-x="ok">${esc(T.close)}</button></div></div>
          <div class="xnb-tray"><i></i></div></div>`;
        const log = body.querySelector('.xnb-log') as HTMLElement;
        const p = body.querySelector('[data-p]') as HTMLElement;
        const b = body.querySelector('[data-b]') as HTMLElement;
        const tEl = body.querySelector('[data-t]') as HTMLElement;
        const start = performance.now();
        const dur = 14000;
        let step = -1;
        const tick = () => {
          if (!w.el.isConnected) return;
          const k = Math.min(1, (performance.now() - start) / dur);
          p.style.width = `${k * 100}%`;
          b.style.width = `${88 + Math.random() * 12}%`;
          tEl.textContent = fmtTime(((performance.now() - start) / 1000) * 3);
          const s = Math.min(T.log.length - 1, Math.floor(k * (T.log.length - 1)));
          if (s !== step) { step = s; log.insertAdjacentHTML('beforeend', `<li>${new Date().toLocaleTimeString(ctx.D.lang)}  ${esc(T.log[s])}</li>`); log.scrollTop = log.scrollHeight; if (Math.random() < 0.6) xsnd.disk(3); }
          if (k < 1) { requestAnimationFrame(tick); return; }
          b.style.width = '0%';
          xsnd.tada();
          (body.querySelector('.xnb-tray') as HTMLElement).classList.add('out');
          (body.querySelector('.xnb-done') as HTMLElement).hidden = false;
        };
        requestAnimationFrame(tick);
        body.addEventListener('click', (e) => {
          const x = (e.target as HTMLElement).closest<HTMLElement>('[data-x]')?.dataset.x;
          if (x === 'listen') { w.close(); ctx.open('winamp'); }
          else if (x === 'ok') w.close();
        });
      },
    });
  }
}

// ------------------------------------------------------------------ Disk Defragmenter
export function openDefrag(wm: WM, ctx: Ctx) {
  const fr = ctx.D.lang === 'fr';
  const T = fr
    ? { title: 'Défragmenteur de disque', vol: 'Volume', state: 'État de la session', fs: 'Système de fichiers', cap: 'Capacité', free: 'Espace libre', pct: '% d’espace libre', before: 'Utilisation estimée du disque avant défragmentation :', after: 'Utilisation estimée du disque après défragmentation :', analyze: 'Analyser', defrag: 'Défragmenter', pause: 'Suspendre', stop: 'Arrêter', report: 'Afficher le rapport', legend: ['Fichiers fragmentés', 'Fichiers contigus', 'Fichiers non déplaçables', 'Espace libre'], analyzing: 'Analyse en cours…', analyzed: 'Analysé', defragging: 'Défragmentation', moving: 'Déplacement de', done: 'Défragmentation terminée', doneMsg: 'La défragmentation de Disque local (C:) est terminée. Les projets sont rangés.' }
    : { title: 'Disk Defragmenter', vol: 'Volume', state: 'Session Status', fs: 'File System', cap: 'Capacity', free: 'Free Space', pct: '% Free Space', before: 'Estimated disk usage before defragmentation:', after: 'Estimated disk usage after defragmentation:', analyze: 'Analyze', defrag: 'Defragment', pause: 'Pause', stop: 'Stop', report: 'View Report', legend: ['Fragmented files', 'Contiguous files', 'Unmovable files', 'Free space'], analyzing: 'Analyzing…', analyzed: 'Analyzed', defragging: 'Defragmenting', moving: 'Moving', done: 'Defragmentation complete', doneMsg: 'Defragmentation of Local Disk (C:) is complete. The projects are sorted.' };
  const N = 180;
  const files = ctx.D.projects.flatMap((p) => [`C:\\Projets\\${p.slug}\\${p.slug}.exe`, ...p.gallery.slice(0, 2).map((_, i) => `C:\\Projets\\${p.slug}\\capture${i + 1}.webp`)]);
  return wm.open({
    id: 'defrag',
    title: T.title,
    icon: 'defrag',
    width: 640,
    height: 470,
    cls: 'xw-app xw-defrag',
    build: (body, w) => {
      body.innerHTML = `
        <div class="xw-menu">${(fr ? ['Fichier', 'Action', 'Affichage', '?'] : ['File', 'Action', 'View', 'Help']).map((m) => `<span>${m}</span>`).join('')}</div>
        <div class="xdf">
          <table class="xlv"><thead><tr><th>${T.vol}</th><th>${T.state}</th><th>${T.fs}</th><th>${T.cap}</th><th>${T.free}</th><th>${T.pct}</th></tr></thead><tbody><tr class="sel"><td>${iconImg('drive', 16)} ${fr ? 'Disque local' : 'Local Disk'} (C:)</td><td data-state></td><td>NTFS</td><td>146 Go</td><td>71 Go</td><td>48 %</td></tr></tbody></table>
          <p>${esc(T.before)}</p><div class="xdf-band" data-before></div>
          <p>${esc(T.after)}</p><div class="xdf-band" data-after></div>
          <div class="xdf-btns"><button type="button" class="xbtn" data-x="analyze">${esc(T.analyze)}</button><button type="button" class="xbtn" data-x="defrag">${esc(T.defrag)}</button><button type="button" class="xbtn" disabled>${esc(T.pause)}</button><button type="button" class="xbtn" data-x="stop">${esc(T.stop)}</button><button type="button" class="xbtn" disabled>${esc(T.report)}</button></div>
          <div class="xdf-legend">${T.legend.map((l, i) => `<span><i class="df${i}"></i>${esc(l)}</span>`).join('')}</div>
        </div>
        <div class="xw-status"><span data-st></span></div>`;
      const before = body.querySelector('[data-before]') as HTMLElement;
      const after = body.querySelector('[data-after]') as HTMLElement;
      const st = body.querySelector('[data-st]') as HTMLElement;
      const state = body.querySelector('[data-state]') as HTMLElement;
      // 0 fragmented, 1 contiguous, 2 unmovable, 3 free
      const disk = Array.from({ length: N }, (_, i) => (i % 37 === 5 ? 2 : Math.random() < 0.34 ? 0 : Math.random() < 0.6 ? 1 : 3));
      const cols = (band: HTMLElement, arr: number[]) => { band.innerHTML = arr.map((c) => `<i class="df${c}"></i>`).join(''); };
      let timer = 0;
      const stop = () => { clearInterval(timer); timer = 0; };
      w.opts.onClose = stop;
      const analyze = (then?: () => void) => {
        stop();
        state.textContent = T.analyzing;
        let k = 0;
        timer = window.setInterval(() => {
          k += 6;
          cols(before, disk.slice(0, k).concat(Array(Math.max(0, N - k)).fill(3)));
          if (Math.random() < 0.5) xsnd.disk(2);
          if (k >= N) { stop(); state.textContent = T.analyzed; then?.(); }
        }, 50);
      };
      const defrag = () => {
        stop();
        const target = [...disk].sort((a, b) => (a === 2 || b === 2 ? 0 : (a === 3 ? 1 : 0) - (b === 3 ? 1 : 0))).map((c) => (c === 0 ? 1 : c));
        const work = [...disk];
        let i = 0;
        timer = window.setInterval(() => {
          for (let s = 0; s < 3 && i < N; s++, i++) work[i] = target[i];
          cols(after, work);
          const pct = Math.round((i / N) * 100);
          state.textContent = `${T.defragging} ${pct} %`;
          st.textContent = `${T.moving} ${files[i % files.length]}`;
          if (Math.random() < 0.7) xsnd.disk(2);
          if (i >= N) { stop(); state.textContent = T.done; st.textContent = ''; xsnd.tada(); import('../dialogs').then((d) => d.msgbox(wm, ctx.S, { title: T.title, text: T.doneMsg, icon: 'info' })); }
        }, 70);
      };
      cols(before, Array(N).fill(3));
      cols(after, Array(N).fill(3));
      body.addEventListener('click', (e) => {
        const x = (e.target as HTMLElement).closest<HTMLElement>('[data-x]')?.dataset.x;
        if (x === 'analyze') analyze();
        else if (x === 'defrag') { cols(after, [...disk]); if (before.querySelector('.df0')) defrag(); else analyze(defrag); }
        else if (x === 'stop') { stop(); state.textContent = ''; }
      });
    },
  });
}

// ------------------------------------------------------------------ Windows Update
export function openUpdate(wm: WM, ctx: Ctx) {
  const fr = ctx.D.lang === 'fr';
  const T = fr
    ? { title: 'Windows Update - Microsoft Internet Explorer', head: 'Windows Update', welcome: 'Bienvenue dans Windows Update', sub: 'Maintenez votre ordinateur à jour avec les dernières mises à jour de Windows XP Édition MMC.', express: 'Rapide', exSub: 'Obtenir les mises à jour à haute priorité (recommandé)', searching: 'Recherche des dernières mises à jour pour votre ordinateur…', found: 'Mises à jour à haute priorité pour votre ordinateur', install: 'Installer les mises à jour', installing: 'Installation des mises à jour', of: 'sur', done: 'Installation terminée', restartQ: 'Vous devez redémarrer votre ordinateur pour que les nouvelles mises à jour prennent effet.\n\nVoulez-vous redémarrer maintenant ?', now: 'Redémarrer maintenant', later: 'Ne pas redémarrer', uptodate: 'Votre ordinateur est à jour. Aucune mise à jour à haute priorité n’est disponible.' }
    : { title: 'Windows Update - Microsoft Internet Explorer', head: 'Windows Update', welcome: 'Welcome to Windows Update', sub: 'Keep your computer up to date with the latest updates for Windows XP MMC Edition.', express: 'Express', exSub: 'Get high-priority updates (recommended)', searching: 'Looking for the latest updates for your computer…', found: 'High-priority updates for your computer', install: 'Install Updates', installing: 'Installing Updates', of: 'of', done: 'Installation complete', restartQ: 'You must restart your computer for the new updates to take effect.\n\nDo you want to restart now?', now: 'Restart Now', later: 'Don’t Restart', uptodate: 'Your computer is up to date. No high-priority updates are available.' };
  const updates = fr
    ? [['KB146000', 'Mise à jour de sécurité pour MMC Portfolio : 146 000 utilisateurs actifs pris en charge'], ['KB000026', 'Pilote de projets : 26 projets installés'], ['KB000005', 'Pilote ePS5e : prise en charge des consoles du futur'], ['SP3', 'Windows XP Édition MMC Service Pack 3 : Nostalgie']]
    : [['KB146000', 'Security update for MMC Portfolio: 146,000 active users supported'], ['KB000026', 'Project driver: 26 projects installed'], ['KB000005', 'ePS5e driver: support for consoles from the future'], ['SP3', 'Windows XP MMC Edition Service Pack 3: Nostalgia']];
  let done = false;
  try { done = localStorage.getItem('mmc-xp-updated') === '1'; } catch {}
  return wm.open({
    id: 'update',
    title: T.title,
    icon: 'update',
    width: 760,
    height: 520,
    cls: 'xw-app xw-update',
    build: (body) => {
      body.innerHTML = `<div class="xwu"><header class="xwu-h">${iconImg('update', 40)}<b>${esc(T.head)}</b></header><div class="xwu-cols"><nav class="xwu-nav"><p>${esc(T.express)}</p><small>${esc(T.exSub)}</small></nav><main class="xwu-main"></main></div></div>`;
      const main = body.querySelector('.xwu-main') as HTMLElement;
      if (done) { main.innerHTML = `<h1>${esc(T.welcome)}</h1><p>${esc(T.uptodate)}</p>`; return; }
      main.innerHTML = `<h1>${esc(T.welcome)}</h1><p>${esc(T.sub)}</p><p>${esc(T.searching)}</p><div class="xprog xwu-search"><i></i></div>`;
      setTimeout(() => {
        main.innerHTML = `<h1>${esc(T.found)}</h1><ul class="xwu-list">${updates.map(([kb, l]) => `<li><label class="xchk"><input type="checkbox" checked disabled> <span><b>${esc(l)}</b><small>${kb}</small></span></label></li>`).join('')}</ul><button type="button" class="xbtn xwu-go" data-x="install">${esc(T.install)}</button>`;
      }, 2600);
      body.addEventListener('click', (e) => {
        if (!(e.target as HTMLElement).closest('[data-x="install"]')) return;
        main.innerHTML = `<h1>${esc(T.installing)}</h1><p data-what></p><div class="xprog"><i data-p></i></div>`;
        let i = 0;
        const step = () => {
          if (i >= updates.length) {
            try { localStorage.setItem('mmc-xp-updated', '1'); } catch {}
            dispatchEvent(new Event('xp-updated'));
            xsnd.tada();
            import('../dialogs').then(async (d) => {
              const r = await d.msgbox(wm, ctx.S, { title: T.done, text: T.restartQ, icon: 'question', buttons: [T.now, T.later] });
              main.innerHTML = `<h1>${esc(T.done)}</h1><p>${esc(T.uptodate)}</p>`;
              if (r === 0) ctx.open('switchos');
            });
            return;
          }
          (main.querySelector('[data-what]') as HTMLElement).textContent = `${i + 1} ${T.of} ${updates.length} : ${updates[i][1]}`;
          (main.querySelector('[data-p]') as HTMLElement).style.width = `${((i + 1) / updates.length) * 100}%`;
          xsnd.disk(4);
          i++;
          setTimeout(step, 1300);
        };
        step();
      });
    },
  });
}
