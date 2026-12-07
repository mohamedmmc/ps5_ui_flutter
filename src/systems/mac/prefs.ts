// System Preferences in the manner of Big Sur (the visitor's card on top, the grid of panes under it), About This Mac
// (with the fan-made notice), and the two doors out of 2021: Parallels Desktop (Windows in a virtual machine) and
// PS Remote Play (join the console, in 2026).
import { isMuted, setMuted, setVolume } from '../../scripts/sound';
import { macSnd } from './sounds';
import { SYSTEMS, type SystemId } from '../registry';
import { micon } from './icons';
import { tbBtn } from './apps';
import { BIGSUR } from './wall';
import { calm, coarse, esc, gly, wheelSign, type MCtx } from './types';

const ACCENTS = [['multi', '#007aff'], ['blue', '#007aff'], ['purple', '#a550a7'], ['pink', '#f74f9e'], ['red', '#ff5257'], ['orange', '#f7821b'], ['yellow', '#ffc600'], ['green', '#62ba46'], ['graphite', '#8c8c8c']];
export const accentOf = (id: string | null) => (ACCENTS.find((a) => a[0] === id) ?? ACCENTS[0])[1];

export function openPrefs(c: MCtx, start = '') {
  const { S, D } = c;
  const had = c.wm.get('prefs');
  if (had) { had.body.dispatchEvent(new CustomEvent('px-go', { detail: start })); c.wm.restore(had); return had; }
  const PANES = [
    { id: 'general', icon: 'general', label: S.paneGeneral, row: 1 },
    { id: 'desktop', icon: 'wall', label: S.paneDesktop, row: 1 },
    { id: 'dock', icon: 'dock', label: S.paneDock, row: 1 },
    { id: 'mission', icon: 'missioncontrol', label: S.paneMission, row: 1 },
    { id: 'spotlight', icon: 'spotlightIcon', label: S.paneSpotlight, row: 1 },
    { id: 'lang', icon: 'globe', label: S.paneLang, row: 1 },
    { id: 'notif', icon: 'notif', label: S.paneNotif, row: 1 },
    { id: 'access', icon: 'access', label: S.paneAccess, row: 2 },
    { id: 'tm', icon: 'timemachine', label: S.paneTM, row: 2 },
    { id: 'sound', icon: 'sound', label: S.paneSound, row: 2 },
    { id: 'mouse', icon: 'mouse', label: S.paneMouse, row: 2 },
    { id: 'disk', icon: 'hd', label: S.paneDisk, row: 2 },
  ];
  return c.wm.open({
    id: 'prefs', title: S.prefs, icon: 'prefs', app: S.prefs, appId: 'prefs', width: 700, height: 560, minW: 420, cls: 'bw-prefs', unified: true,
    build: (body, win) => {
      body.innerHTML = `<header class="tb" data-drag><span class="tb-g">${tbBtn('back', S.back, 'data-nav="-1"')}${tbBtn('fwd', S.forward, 'data-nav="1"')}${tbBtn('grid', S.showAll, 'data-pane=""')}</span><h2 class="bw-title tb-title"></h2><label class="tb-search">${gly('search')}<input type="search" placeholder="${esc(S.search)}" aria-label="${esc(S.search)}"></label></header><div class="px-body"></div>`;
      const box = body.querySelector('.px-body') as HTMLElement;
      const search = body.querySelector('.tb-search input') as HTMLInputElement;
      const hist: string[] = [];
      let pos = -1;
      const check = (k: string, label: string, on: boolean, sub = '') => `<label class="px-check"><input type="checkbox" data-k="${k}"${on ? ' checked' : ''}><span>${esc(label)}${sub ? `<small>${esc(sub)}</small>` : ''}</span></label>`;
      const show = (id: string, push = true) => {
        if (push) { hist.splice(pos + 1); hist.push(id); pos = hist.length - 1; }
        const pane = PANES.find((x) => x.id === id);
        win.setTitle(pane ? pane.label : S.prefs);
        win.opts.path = id === 'desktop' ? D.paths.media : undefined;
        (body.querySelector('[data-nav="-1"]') as HTMLButtonElement).disabled = pos <= 0;
        (body.querySelector('[data-nav="1"]') as HTMLButtonElement).disabled = pos >= hist.length - 1;
        box.className = `px-body${pane ? ` px-${id}` : ''}`;
        if (!pane) {
          box.innerHTML = `<button type="button" class="px-me" data-open="profile"><img src="${esc(D.person.photo)}" alt="" width="64" height="64"><span><b>${esc(D.person.name)}</b><small>${esc(S.appleId)}</small></span></button>
            ${[1, 2].map((r) => `<div class="px-grid">${PANES.filter((x) => x.row === r).map((x) => `<button type="button" class="px-pane" data-pane="${x.id}">${micon(x.icon, 40)}<span>${esc(x.label)}</span></button>`).join('')}</div>`).join('')}`;
          return;
        }
        if (id === 'general') {
          const ap = c.pref('appearance') || 'light', ac = c.pref('accent') || 'multi';
          box.innerHTML = `<div class="px-form"><p class="px-lbl">${esc(S.appearance)}</p><div class="px-looks" role="radiogroup">${[['light', S.light], ['dark', S.dark], ['auto', S.auto]].map(([v, l]) => `<button type="button" role="radio" aria-checked="${ap === v}" class="px-look${ap === v ? ' on' : ''}" data-look="${v}"><span class="px-lk px-lk-${v}"><i></i><i></i></span><small>${esc(l)}</small></button>`).join('')}</div>
            <p class="px-lbl">${esc(S.accent)}</p><div class="px-dots" role="radiogroup">${ACCENTS.map(([k, col]) => `<button type="button" role="radio" aria-checked="${ac === k}" aria-label="${k}" class="px-dot${ac === k ? ' on' : ''}${k === 'multi' ? ' multi' : ''}" data-accent="${k}" style="--c:${col}"></button>`).join('')}</div></div>`;
        } else if (id === 'desktop') {
          const cur = c.wall();
          const tile = (wid: string, img: string, title: string) => `<button type="button" class="px-wall${cur === wid ? ' on' : ''}" data-wall="${esc(wid)}" title="${esc(title)}"><span style="background-image:url('${esc(img)}')"></span><small>${esc(title)}</small></button>`;
          box.innerHTML = `<div class="px-cur"><span class="px-prev" style="background-image:url('${esc(cur === 'bigsur-night' ? BIGSUR.night : BIGSUR.day)}')"></span><b>${esc(cur === 'bigsur' ? S.wallDynamic : cur === 'bigsur-night' ? S.wallBigSurNight : D.wallpapers.find((w) => w.id === cur)?.title ?? S.wallBigSur)}</b></div>
            <p class="px-lbl">${esc(S.wallsApple)}</p><div class="px-walls">${tile('bigsur', BIGSUR.day, `${S.wallBigSur} · ${S.wallDynamic}`)}${tile('bigsur-night', BIGSUR.night, S.wallBigSurNight)}</div>
            <p class="px-lbl">${esc(S.wallsMine)}</p><div class="px-walls">${D.wallpapers.map((w) => tile(w.id, w.thumb || w.poster, w.title)).join('')}</div>`;
        } else if (id === 'dock') {
          const size = Number(c.pref('dock-size') || 54);
          box.innerHTML = `<div class="px-form"><label class="px-range"><span>${esc(S.dockSize)}</span><small>${esc(S.small)}</small><input type="range" min="36" max="72" value="${size}" data-k="dock-size" aria-label="${esc(S.dockSize)}"><small>${esc(S.large)}</small></label>
            ${check('dock-mag', S.dockMag, c.pref('dock-mag') !== '0')}${check('dock-hide', S.dockAutohide, c.pref('dock-hide') === '1')}${check('dock-dots', S.dockRunning, c.pref('dock-dots') !== '0')}</div>`;
        } else if (id === 'mission') {
          box.innerHTML = `<div class="px-form px-center">${micon('missioncontrol', 72)}<p>${esc(S.mcHint)}</p><p class="px-sub">${esc(S.mcKeys)}</p><button type="button" class="mbtn mbtn-blue" data-open="missioncontrol">${esc(S.missionControl)}</button></div>`;
        } else if (id === 'spotlight') {
          box.innerHTML = `<div class="px-form px-center">${micon('spotlightIcon', 72)}<p>${esc(S.slHintPane)}</p><p class="px-sub">${esc(S.slKeys)}</p><button type="button" class="mbtn mbtn-blue" data-open="spotlight">${esc(S.spotlight)}</button></div>`;
        } else if (id === 'lang') {
          box.innerHTML = `<div class="px-form"><p class="px-lbl">${esc(S.langTitle)}</p><div class="px-list" role="radiogroup"><label><input type="radio" name="ml" value="fr"${D.lang === 'fr' ? ' checked' : ''}> Français</label><label><input type="radio" name="ml" value="en"${D.lang === 'en' ? ' checked' : ''}> English</label></div><p class="px-lbl">${esc(S.regionTitle)}</p><p>${esc(S.region)}</p></div>`;
        } else if (id === 'notif') {
          box.innerHTML = `<div class="px-form px-center">${micon('notif', 72)}<p>${esc(S.notifNone)}</p><p class="px-sub">${esc(S.notifWhy)}</p></div>`;
        } else if (id === 'access') {
          box.innerHTML = `<div class="px-form">${check('calm', S.reduceMotion, calm(), S.reduceMotionSub)}</div>`;
        } else if (id === 'tm') {
          box.innerHTML = `<div class="px-form px-center">${micon('timemachine', 88)}<p><b>${esc(S.timeMachine)}</b></p><p class="px-sub">${esc(S.tmDisk)}<br>${esc(S.tmBackup)}</p><button type="button" class="mbtn mbtn-blue" data-open="timemachine">${esc(S.tmEnter)}</button></div>`;
        } else if (id === 'sound') {
          box.innerHTML = `<div class="px-form"><label class="px-range"><span>${esc(S.volume)}</span><input type="range" min="0" max="100" value="${Number(c.pref('vol') ?? 100)}" data-k="vol" aria-label="${esc(S.volume)}"></label>${check('mute', S.mute, isMuted())}${check('chime', S.startupSound, c.pref('chime') !== '0')}</div>`;
        } else if (id === 'mouse') {
          box.innerHTML = `<div class="px-form"><p class="px-lbl">${esc(S.mouseTitle)}</p>${check('natural', S.mouseNatural, wheelSign() < 0)}<p class="px-sub"><button type="button" class="mbtn" data-open="project:mousecraft">MouseCraft</button></p></div>`;
        } else if (id === 'disk') {
          box.innerHTML = `<p class="px-p">${esc(S.diskTitle)}</p><div class="px-disks" role="radiogroup">${SYSTEMS.filter((s) => !s.soon).map((s) => `<button type="button" role="radio" class="px-disk${s.id === 'mac' ? ' on' : ''}" aria-checked="${s.id === 'mac'}" data-disk="${s.id}">${micon('hd', 64)}<b>${esc(s.name[D.lang])}</b><small>${s.year}</small></button>`).join('')}</div><p class="px-p px-sel">${esc(S.diskSame)}</p><div class="px-foot"><button type="button" class="mbtn mbtn-blue" data-a="restart" disabled>${esc(S.diskRestart)}</button></div>`;
        }
      };
      body.addEventListener('px-go', (e) => show((e as CustomEvent).detail));
      let disk: SystemId = 'mac';
      body.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        const pane = t.closest<HTMLElement>('[data-pane]');
        if (pane) { show(pane.dataset.pane!); return; }
        const nv = t.closest<HTMLElement>('[data-nav]')?.dataset.nav;
        if (nv) { const n = pos + Number(nv); if (n >= 0 && n < hist.length) { pos = n; show(hist[pos], false); } return; }
        const op = t.closest<HTMLElement>('[data-open]')?.dataset.open;
        if (op) { c.open(op); return; }
        const look = t.closest<HTMLElement>('[data-look]')?.dataset.look;
        if (look) { c.setPref('appearance', look); show('general', false); return; }
        const ac = t.closest<HTMLElement>('[data-accent]')?.dataset.accent;
        if (ac) { c.setPref('accent', ac); show('general', false); return; }
        const w = t.closest<HTMLElement>('[data-wall]')?.dataset.wall;
        if (w) { c.setWall(w); show('desktop', false); return; }
        const d = t.closest<HTMLElement>('[data-disk]');
        if (d) {
          disk = d.dataset.disk as SystemId;
          box.querySelectorAll<HTMLElement>('[data-disk]').forEach((b) => { b.classList.toggle('on', b === d); b.setAttribute('aria-checked', String(b === d)); });
          const sys = SYSTEMS.find((s) => s.id === disk)!;
          (box.querySelector('.px-sel') as HTMLElement).textContent = disk === 'mac' ? S.diskSame : S.diskSel(sys.name[D.lang], sys.year);
          (box.querySelector('[data-a="restart"]') as HTMLButtonElement).disabled = disk === 'mac';
          return;
        }
        if (t.closest('[data-a="restart"]') && disk !== 'mac') c.travel(disk);
      });
      body.addEventListener('change', (e) => {
        const t = e.target as HTMLInputElement;
        if (t.name === 'ml' && t.value !== D.lang) {
          const alt = document.querySelector<HTMLLinkElement>(`link[rel="alternate"][hreflang="${t.value}"]`);
          location.href = alt ? new URL(alt.href).pathname : D.paths.other;
          return;
        }
        const k = t.dataset.k;
        if (k === 'mute') setMuted(t.checked);
        else if (k === 'chime') c.setPref('chime', t.checked ? '1' : '0');
        else if (k === 'calm') {
          document.documentElement.classList.toggle('calm', t.checked);
          try { localStorage.setItem('mmc-calm', t.checked ? '1' : '0'); } catch {}
        } else if (k === 'natural') c.setPref('mc', t.checked ? 'invert' : 'normal');
        else if (k === 'dock-mag' || k === 'dock-dots' || k === 'dock-hide') c.setPref(k, t.checked ? '1' : '0');
      });
      // the output volume answers with the Mac's pop when it is let go (« Play feedback when volume is changed »)
      body.addEventListener('change', (e) => { if ((e.target as HTMLInputElement).dataset.k === 'vol' && !isMuted()) macSnd.volume(); });
      body.addEventListener('input', (e) => {
        const t = e.target as HTMLInputElement;
        if (t.dataset.k === 'vol') { setVolume(Number(t.value) / 100); c.setPref('vol', t.value); }
        else if (t.dataset.k === 'dock-size') c.setPref('dock-size', t.value);
        else if (t.type === 'search') {
          const q = t.value.trim().toLowerCase();
          if (box.className !== 'px-body') show('', false);
          box.querySelectorAll<HTMLElement>('.px-pane').forEach((b) => b.classList.toggle('hit', !!q && (b.textContent || '').toLowerCase().includes(q)));
          box.classList.toggle('searching', !!q);
        }
      });
      search.addEventListener('keydown', (e) => { if (e.key === 'Enter') (box.querySelector('.px-pane.hit') as HTMLElement | null)?.click(); });
      show(start);
    },
  });
}

// ------------------------------------------------------------------ About This Mac
export function openAbout(c: MCtx) {
  const { S, D } = c;
  let users = '146 000';
  try { users = JSON.parse(document.getElementById('os-stats')?.textContent || '{}').users || users; } catch {}
  return c.wm.open({
    id: 'about', title: S.about, icon: 'finder', app: S.finder, appId: 'finder', width: 600, height: 380, panel: true, cls: 'bw-about', unified: true,
    build: (body) => {
      const tabs = [S.overview, S.displays, S.storage, S.support];
      body.innerHTML = `<header class="tb" data-drag><span class="ab-tabs" role="tablist">${tabs.map((t, i) => `<button type="button" role="tab" data-tab="${i}"${i === 0 ? ' class="on" aria-selected="true"' : ''}>${esc(t)}</button>`).join('')}</span></header><div class="ab-body"></div><p class="ab-legal">${esc(S.legal)}</p>`;
      const box = body.querySelector('.ab-body') as HTMLElement;
      const counts = D.shelves.map((s, i) => ({ label: s.group, n: s.slugs.length, c: ['#ff9f0a', '#0a84ff', '#30d158', '#bf5af2', '#ff453a', '#ffd60a'][i % 6] }));
      const total = counts.reduce((a, b) => a + b.n, 0) || 1;
      const tab = (i: number) => {
        body.querySelectorAll<HTMLElement>('[data-tab]').forEach((b) => { const on = Number(b.dataset.tab) === i; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
        if (i === 0) box.innerHTML = `<div class="ab-ov"><span class="ab-disc" style="background-image:url('${BIGSUR.day}')"></span><div><h3><b>macOS</b> Big Sur</h3><p class="ab-v">${esc(S.aboutVersion)}</p><dl><dt></dt><dd><b>${esc(S.model)}</b></dd><dt>${esc(S.cpu)}</dt><dd>${esc(S.cpuVal)}</dd><dt>${esc(S.mem)}</dt><dd>${esc(S.memVal(users))}</dd><dt>${esc(S.disk)}</dt><dd>${esc(S.hd)}</dd><dt>${esc(S.gpu)}</dt><dd>${esc(S.gpuVal(D.projects.length))}</dd></dl><p class="ab-btns"><button type="button" class="mbtn" data-open="profile">${esc(S.report)}</button><button type="button" class="mbtn" data-open="prefs">${esc(S.update)}</button></p></div></div>`;
        else if (i === 1) box.innerHTML = `<div class="ab-disp"><span class="ab-screen" style="background-image:url('${BIGSUR.day}')"></span><b>${esc(D.lang === 'fr' ? 'Écran Retina intégré' : 'Built-in Retina Display')}</b><small>${screen.width * devicePixelRatio} × ${screen.height * devicePixelRatio}</small></div>`;
        else if (i === 2) box.innerHTML = `<div class="ab-sto">${micon('hd', 64)}<div><b>${esc(S.hd)}</b><small>${esc(S.items(D.projects.length))} · ${esc(S.projects)}</small><div class="ab-bar">${counts.map((x) => `<i style="flex:${x.n};background:${x.c}" title="${esc(x.label)}"></i>`).join('')}<i style="flex:${Math.round(total * 0.4)}"></i></div><p class="ab-keys">${counts.map((x) => `<span><i style="background:${x.c}"></i>${esc(x.label)} (${x.n})</span>`).join('')}</p></div></div>`;
        else box.innerHTML = `<div class="ab-sup"><button type="button" class="mbtn" data-open="profile">${esc(S.help)}</button><button type="button" class="mbtn" data-open="compose">${esc(S.contact)}</button><button type="button" class="mbtn" data-open="preview:cv">${esc(S.cv)}</button></div>`;
      };
      tab(0);
      body.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        const i = t.closest<HTMLElement>('[data-tab]')?.dataset.tab;
        if (i) { tab(Number(i)); return; }
        const op = t.closest<HTMLElement>('[data-open]')?.dataset.open;
        if (op) c.open(op);
      });
    },
  });
}

// ------------------------------------------------------------------ Parallels Desktop: Windows in a window
/** The virtual machines: every other system of the site that is a PC (Windows), not the console. */
export const vmsOf = () => SYSTEMS.filter((s) => s.id !== 'mac' && s.id !== 'console' && !s.soon);

export function openParallels(c: MCtx, pick = '') {
  const { S, D } = c;
  const had = c.wm.get('parallels');
  if (had) { if (pick) had.body.dispatchEvent(new CustomEvent('pd-pick', { detail: pick })); c.wm.restore(had); return had; }
  const vms = vmsOf();
  return c.wm.open({
    id: 'parallels', title: S.pdTitle, icon: 'parallels', app: S.parallels, appId: 'parallels', width: 430, height: 330, minW: 320, minH: 240, cls: 'bw-pd', unified: true,
    build: (body, win) => {
      body.innerHTML = `<header class="tb" data-drag><h2 class="bw-title tb-title"></h2><span class="tb-g">${`<button type="button" class="tb-b" disabled aria-label="${esc(S.pdNew)}" title="${esc(S.pdNew)}">${gly('plus')}</button>`}</span></header>
        <div class="pd" role="listbox" aria-label="${esc(S.pdTitle)}">${vms.map((s, i) => `<div class="pd-vm${i ? '' : ' sel'}" role="option" tabindex="${i ? -1 : 0}" aria-selected="${!i}" data-vm="${s.id}"><span class="pd-shot pd-shot-${s.id}" aria-hidden="true"><i></i></span><span class="pd-txt"><b>${esc(s.name[D.lang])}</b><small><span class="pd-st">${esc(S.pdStopped)}</span> · ${s.year}</small></span><button type="button" class="pd-go" data-go="${s.id}" aria-label="${esc(`${S.pdStart} · ${s.name[D.lang]}`)}" title="${esc(S.pdStart)}">${gly('play')}</button></div>`).join('')}</div>
        <p class="pd-hint">${esc(S.pdHint(coarse()))} ${esc(S.pdSub)}</p>`;
      const rows = () => [...body.querySelectorAll<HTMLElement>('.pd-vm')];
      let going = false;
      const pickVm = (id: string) => rows().forEach((r) => { const on = r.dataset.vm === id; r.classList.toggle('sel', on); r.setAttribute('aria-selected', String(on)); r.tabIndex = on ? 0 : -1; if (on) r.focus({ preventScroll: true }); });
      const start = (id: string) => {
        const sys = vms.find((s) => s.id === id);
        if (!sys || going) return;
        going = true;
        pickVm(id);
        const row = rows().find((r) => r.dataset.vm === id)!;
        row.classList.add('booting');
        (row.querySelector('.pd-st') as HTMLElement).textContent = S.pdStarting;
        setTimeout(() => c.travel(sys.id), calm() ? 150 : 900);
      };
      body.addEventListener('pd-pick', (e) => pickVm((e as CustomEvent).detail as string));
      body.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        const go = t.closest<HTMLElement>('[data-go]')?.dataset.go;
        if (go) { start(go); return; }
        const r = t.closest<HTMLElement>('.pd-vm');
        if (r) { pickVm(r.dataset.vm!); if (coarse()) start(r.dataset.vm!); }
      });
      body.addEventListener('dblclick', (e) => { const r = (e.target as HTMLElement).closest<HTMLElement>('.pd-vm'); if (r && !coarse()) start(r.dataset.vm!); });
      win.el.addEventListener('keydown', (e) => {
        const r = rows(), i = r.findIndex((x) => x.classList.contains('sel'));
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = r[Math.max(0, Math.min(r.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]; if (n) pickVm(n.dataset.vm!); }
        else if (e.key === 'Enter' && i >= 0 && !(e.target as HTMLElement).closest('button')) { e.preventDefault(); start(r[i].dataset.vm!); }
      });
      if (pick) pickVm(pick);
      else setTimeout(() => rows()[0]?.focus({ preventScroll: true }), 60);
    },
  });
}

// ------------------------------------------------------------------ PS Remote Play: the Mac joins the console
export function openRemotePlay(c: MCtx) {
  const { S, D } = c;
  return c.wm.open({
    id: 'remoteplay', title: S.remotePlay, icon: 'remoteplay', app: S.remotePlay, appId: 'remoteplay', width: 560, height: 360, panel: true, cls: 'bw-rp', unified: true,
    build: (body, win) => {
      body.innerHTML = `<header class="tb" data-drag><h2 class="bw-title tb-title"></h2></header><div class="rp">${micon('remoteplay', 84)}<p class="rp-st" aria-live="polite">${esc(S.rpSearching)}</p><span class="rp-bar"><i></i></span><p class="rp-sub">${esc(S.rpSub)}</p><p class="al-btns"><button type="button" class="mbtn" data-a="no">${esc(S.rpCancel)}</button><button type="button" class="mbtn mbtn-blue" data-a="go">${esc(S.rpStart)}</button></p></div>`;
      const st = body.querySelector('.rp-st') as HTMLElement;
      const timers: number[] = [];
      let gone = false;
      const go = () => {
        if (gone) return;
        gone = true;
        timers.forEach(clearTimeout);
        st.textContent = S.rpFound;
        body.querySelector('.rp')!.classList.add('found');
        setTimeout(() => c.travel('console', { path: D.paths.home, launch: false, icon: undefined }), calm() ? 150 : 700);
      };
      // it looks for the console, finds it, then connects by itself (or at once with « Se connecter »)
      timers.push(window.setTimeout(() => { if (!gone) st.textContent = S.rpFound; }, calm() ? 200 : 1300));
      timers.push(window.setTimeout(go, calm() ? 400 : 2200));
      win.opts.onClose = () => { gone = true; timers.forEach(clearTimeout); };
      body.addEventListener('click', (e) => {
        const a = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
        if (a === 'no') win.close();
        else if (a === 'go') go();
      });
      setTimeout(() => (body.querySelector('[data-a="go"]') as HTMLElement).focus({ preventScroll: true }), 60);
    },
  });
}

