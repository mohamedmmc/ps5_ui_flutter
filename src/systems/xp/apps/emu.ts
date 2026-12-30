// « ePS5e »: an emulator in the manner of the 2000s PlayStation emulators, except this one runs a console from the
// future. Launch the ISO and the screen boots in 1995 (low-poly, 240p, wobbly vertices), then the camera dives into
// it and flies through the time tunnel (src/systems/tunnel.ts) until it lands, in the dark, on the console: its own
// intro for MMC_CONSOLE.ISO, or the title screen of the game whose ISO was opened (Fichier › Ouvrir une ISO…, the
// project's « Lancer dans ePS5e », « Ouvrir avec › ePS5e »). Everything here is drawn and synthesised for the site.
import { noise, tone } from '../../../scripts/sound';
import { bootInto } from '../../registry';
import { timeTunnel } from '../../tunnel';
import { popup } from '../menu';
import { iconImg } from '../icons';
import { calm } from '../screens';
import { getSet } from '../settings';
import type { Ctx, XProject } from '../types';
import { esc } from '../util';
import type { WM } from '../wm';

/** The open emulator window's « Lancer l'ISO », so the desktop's « Clique-moi » can press it. */
let runIso: (() => void) | null = null;

/** The open emulator window's « charger cette ISO », so a project's « Lancer dans ePS5e » reuses the window. */
let loadIso: ((p: XProject | undefined) => void) | null = null;

/** One ISO per project: « hang-on-kitty » → HANG_ON_KITTY.ISO. */
export const isoName = (p?: XProject) => (p ? `${p.slug.replace(/[^a-z0-9]+/gi, '_').toUpperCase()}.ISO` : 'MMC_CONSOLE.ISO');

/**
 * `auto`: opened from the desktop's « Clique-moi » or a project's « Lancer dans ePS5e », the ISO launches by itself
 * once the window is up. `slug`: the project whose ISO is in the drive (none: the console itself).
 */
export function openEmu(wm: WM, ctx: Ctx, { auto = false, slug }: { auto?: boolean; slug?: string } = {}) {
  const fr = ctx.D.lang === 'fr';
  const T = fr
    ? { menu: ['Fichier', 'Lancer', 'Config', 'Options', 'Aide'], sub: 'Émulateur de consoles du futur pour Windows', run: 'Lancer l’ISO', cfg: 'Configurer…', loading: (n: string) => `Lecture de ${n}…`, openIso: 'Ouvrir une ISO…', isoTitle: 'Ouvrir une ISO', isoLook: 'Regarder dans :', isoFolder: 'D:\\ISO', isoOpen: 'Ouvrir', isoCancel: 'Annuler', isoType: 'Fichiers de type :', isoTypes: 'Images disque (*.iso)', close: 'Fermer', console: 'La console (MMC Console)', disc: 'disque', tunnel: 'Voyage de 1995 à 2026, vers la console', ready: 'Prêt', bios: 'BIOS', gpu: 'GPU', spu: 'SPU', cd: 'CD-ROM', pad: 'Manette', cfgTitle: 'Configuration des plugins', cfgText: 'Tous les plugins sont déjà réglés au maximum.\n\nGPU : MMC Hardware Renderer · 4K · 120 Hz\nSPU : MMC Audio 3D\nCD-ROM : lecteur virtuel (une ISO par projet)\nBIOS : MMC-BIOS-2026.bin ✓\n\nLe futur ne se configure pas : il se lance.', hint: 'Fichier › Lancer l’ISO, ou F5' }
    : { menu: ['File', 'Run', 'Config', 'Options', 'Help'], sub: 'Emulator for consoles from the future, for Windows', run: 'Run ISO', cfg: 'Configure…', loading: (n: string) => `Reading ${n}…`, openIso: 'Open ISO…', isoTitle: 'Open ISO', isoLook: 'Look in:', isoFolder: 'D:\\ISO', isoOpen: 'Open', isoCancel: 'Cancel', isoType: 'Files of type:', isoTypes: 'Disc images (*.iso)', close: 'Close', console: 'The console (MMC Console)', disc: 'disc', tunnel: 'Travelling from 1995 to 2026, to the console', ready: 'Ready', bios: 'BIOS', gpu: 'GPU', spu: 'SPU', cd: 'CD-ROM', pad: 'Pad', cfgTitle: 'Plugin configuration', cfgText: 'Every plugin is already set to the maximum.\n\nGPU: MMC Hardware Renderer · 4K · 120 Hz\nSPU: MMC Audio 3D\nCD-ROM: virtual drive (one ISO per project)\nBIOS: MMC-BIOS-2026.bin ✓\n\nThe future isn’t configured: it’s launched.', hint: 'File › Run ISO, or F5' };
  const sound = () => getSet().sounds !== 'none';
  let iso: XProject | undefined = slug ? ctx.bySlug(slug) : undefined;
  // the window is already open: it takes the new ISO (and launches it when asked)
  if (wm.list().some((x) => x.id === 'emu') && loadIso) {
    loadIso(iso);
    const w0 = wm.list().find((x) => x.id === 'emu')!;
    w0.focus();
    if (auto) setTimeout(() => runIso?.(), calm() ? 100 : 600);
    return w0;
  }

  const w = wm.open({
    id: 'emu',
    title: 'ePS5e v1.0.0',
    icon: 'emu',
    width: 560,
    height: 480,
    minWidth: 360,
    cls: 'xw-emu',
    build: (body, win) => {
      body.innerHTML = `<div class="xw-menu"><span data-menu="emu-file">${esc(T.menu[0])}</span>${T.menu.slice(1).map((m) => `<span>${esc(m)}</span>`).join('')}</div>
        <div class="emu">
          <div class="emu-screen">
            <div class="emu-splash">
              <div class="emu-cd" aria-hidden="true"><img alt="" hidden></div>
              <p class="emu-logo">ePS5e</p>
              <p class="emu-sub">${esc(T.sub)}</p>
              <p class="emu-iso"></p>
            </div>
          </div>
          <div class="emu-bar">
            <button type="button" class="xbtn emu-run">▶ ${esc(T.run)}</button>
            <button type="button" class="xbtn emu-cfg">${esc(T.cfg)}</button>
            <span class="emu-hint">${esc(T.hint)}</span>
          </div>
          <ul class="emu-plugins">
            <li><b>${T.bios}</b> MMC-BIOS-2026.bin <i>✓</i></li>
            <li><b>${T.gpu}</b> MMC Hardware Renderer 4K <i>✓</i></li>
            <li><b>${T.spu}</b> MMC Audio 3D <i>✓</i></li>
            <li><b>${T.cd}</b> <span class="emu-cdname"></span> <i>✓</i></li>
            <li><b>${T.pad}</b> ${fr ? 'Clavier, souris, manette USB' : 'Keyboard, mouse, USB pad'} <i>✓</i></li>
          </ul>
        </div>
        <div class="xw-status"><span class="emu-st">${esc(T.ready)}</span><span class="emu-path"></span></div>`;
      const run = body.querySelector('.emu-run') as HTMLButtonElement;
      const st = body.querySelector('.emu-st') as HTMLElement;
      const screen = body.querySelector('.emu-screen') as HTMLElement;
      const splash = body.querySelector('.emu-splash') as HTMLElement;
      // the ISO in the drive: its name on the splash, the plugins and the status bar, the game's icon on the disc
      const show = (p: XProject | undefined) => {
        iso = p;
        const n = isoName(p);
        (body.querySelector('.emu-iso') as HTMLElement).textContent = `${n} · NTSC-U/C · 1 ${T.disc}${p ? ` · ${p.name}` : ''}`;
        (body.querySelector('.emu-cdname') as HTMLElement).textContent = n;
        (body.querySelector('.emu-path') as HTMLElement).innerHTML = `${iconImg('cd', 16)} D:\\${esc(n)}`;
        const im = body.querySelector('.emu-cd img') as HTMLImageElement;
        im.hidden = !p;
        if (p) im.src = p.icon;
        win.setTitle(p ? `ePS5e v1.0.0 - [${n}]` : 'ePS5e v1.0.0');
      };
      show(iso);
      loadIso = (p) => {
        if (started) return;
        show(p);
        splash.animate([{ opacity: 0.3 }, { opacity: 1 }], { duration: 250 });
        st.textContent = T.ready;
      };
      body.querySelector('.emu-cfg')!.addEventListener('click', async () => {
        const { msgbox } = await import('../dialogs');
        msgbox(wm, ctx.S, { title: T.cfgTitle, text: T.cfgText, icon: 'info' });
      });
      let started = false;
      const go = () => {
        if (started) return;
        started = true;
        run.disabled = true;
        st.textContent = T.loading(isoName(iso));
        screen.classList.add('reading');
        if (sound()) for (let i = 0; i < 6; i++) noise(0.03, { vol: 0.05, freq: 3000, q: 2, delay: i * 0.11 });
        setTimeout(() => boot(screen, () => dive(screen)), calm() ? 0 : 700);
      };
      runIso = go;
      win.opts.onClose = () => { runIso = null; loadIso = null; };
      // Fichier: open another ISO, run it, close
      body.querySelector('[data-menu="emu-file"]')!.addEventListener('click', (e) => {
        e.stopPropagation();
        const m = e.currentTarget as HTMLElement;
        const r = m.getBoundingClientRect();
        m.classList.add('open');
        popup([
          { label: T.openIso, icon: 'cd', bold: true, disabled: started, action: () => pickIso() },
          { label: `${T.run}   F5`, disabled: started, action: go },
          { sep: true },
          { label: T.close, action: () => win.close() },
        ], r.left, r.bottom, ctx.root, { onClose: () => m.classList.remove('open') });
      });
      run.addEventListener('click', go);
      win.el.addEventListener('keydown', (e) => {
        if (e.key === 'F5') { e.preventDefault(); go(); }
        else if ((e.key === 'o' || e.key === 'O') && (e.ctrlKey || e.metaKey)) { e.preventDefault(); if (!started) pickIso(); }
      });
    },
  });
  // also when the window was already open (from the Start menu): the same window launches
  if (auto) setTimeout(() => runIso?.(), calm() ? 100 : 900);
  return w;

  // ---------- Fichier › Ouvrir une ISO… : one disc image per project, and the console's own ----------
  function pickIso() {
    const all: (XProject | undefined)[] = [undefined, ...ctx.D.projects];
    wm.open({
      id: 'emu:iso',
      title: T.isoTitle,
      icon: 'cd',
      width: 460,
      height: 400,
      dialog: true,
      cls: 'xw-isodlg',
      build: (body, win) => {
        body.innerHTML = `<div class="iso-dlg">
          <p class="iso-look">${esc(T.isoLook)} <span>${iconImg('cd', 16)} ${esc(T.isoFolder)}</span></p>
          <ul class="iso-list" role="listbox" aria-label="${esc(T.isoTitle)}">${all.map((p, i) => `<li><button type="button" role="option" class="iso-i" data-i="${i}" aria-selected="${p === iso}">${p ? `<img src="${esc(p.icon)}" alt="" width="20" height="20">` : iconImg('cd', 20)}<b>${esc(isoName(p))}</b><small>${esc(p ? p.name : T.console)}</small></button></li>`).join('')}</ul>
          <p class="iso-type">${esc(T.isoType)} <span>${esc(T.isoTypes)}</span></p>
          <div class="iso-btns"><button type="button" class="xbtn" data-a="ok">${esc(T.isoOpen)}</button><button type="button" class="xbtn" data-a="cancel">${esc(T.isoCancel)}</button></div>
        </div>`;
        let pick = Math.max(0, all.indexOf(iso));
        const opts = [...body.querySelectorAll<HTMLButtonElement>('.iso-i')];
        const mark = (i: number) => { pick = i; opts.forEach((b, k) => { b.classList.toggle('sel', k === i); b.setAttribute('aria-selected', String(k === i)); }); };
        const ok = () => { win.close(); loadIso?.(all[pick]); };
        mark(pick);
        setTimeout(() => opts[pick]?.focus({ preventScroll: false }), 0);
        body.addEventListener('click', (e) => {
          const t = e.target as HTMLElement;
          const b = t.closest<HTMLElement>('.iso-i');
          if (b) { mark(Number(b.dataset.i)); if (matchMedia('(hover: none)').matches) ok(); return; }
          const a = t.closest<HTMLElement>('[data-a]')?.dataset.a;
          if (a === 'ok') ok();
          else if (a === 'cancel') win.close();
        });
        body.addEventListener('dblclick', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('.iso-i'); if (b) { mark(Number(b.dataset.i)); ok(); } });
        body.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); mark((pick + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length); opts[pick].focus(); }
          else if (e.key === 'Enter') { e.preventDefault(); ok(); }
          else if (e.key === 'Escape') { e.preventDefault(); win.close(); }
        });
      },
    });
  }

  // ---------- 1995: the boot, inside the emulator's screen ----------
  function boot(screen: HTMLElement, done: () => void) {
    if (calm()) { done(); return; }
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 224;
    cv.className = 'emu-boot';
    screen.replaceChildren(cv);
    const g = cv.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    if (sound()) {
      tone(55, 1.4, { type: 'triangle', vol: 0.12, attack: 0.5, glide: 2 });
      tone(110, 1.6, { type: 'sine', vol: 0.06, attack: 0.6, glide: 2 });
      [659.3, 830.6, 987.8, 1318.5].forEach((f, i) => tone(f, 1.8, { type: 'triangle', vol: 0.035, attack: 0.02, delay: 1.25 + i * 0.07 }));
      tone(1975.5, 1.2, { vol: 0.02, delay: 1.6 });
    }
    const t0 = performance.now();
    const DUR = 2700;
    const frame = (now: number) => {
      const t = (now - t0) / 1000;
      g.fillStyle = '#000';
      g.fillRect(0, 0, 256, 224);
      // the opening light
      if (t < 0.9) {
        const k = Math.sin(Math.min(1, t / 0.9) * Math.PI);
        g.fillStyle = `rgba(255,255,255,${k})`;
        const r = 10 + k * 120;
        g.beginPath(); g.ellipse(128, 100, r, r * 0.55, 0, 0, Math.PI * 2); g.fill();
      }
      // a low-poly ring spinning in, vertices snapped to the pixel grid like the hardware of the time
      if (t > 0.5) {
        const p = Math.min(1, (t - 0.5) / 1.2);
        const ease = 1 - Math.pow(1 - p, 3);
        const a = (1 - ease) * Math.PI * 2.5;
        const S = 8;
        const R1 = 38, R2 = 28;
        const proj = (ang: number, r: number) => {
          const x = Math.cos(ang) * r, y = Math.sin(ang) * r;
          const z = x * Math.sin(a);
          const f = 220 / (220 + z);
          return [Math.round(128 + x * Math.cos(a) * f), Math.round(96 + y * f)];
        };
        for (let i = 0; i < S; i++) {
          const a1 = (i / S) * Math.PI * 2, a2 = ((i + 1) / S) * Math.PI * 2;
          const q = [proj(a1, R1), proj(a2, R1), proj(a2, R2), proj(a1, R2)];
          const shade = 0.55 + 0.45 * Math.abs(Math.cos(a)) * (0.7 + 0.3 * Math.cos(a1 - 1));
          const c = Math.round(255 * shade);
          g.fillStyle = `rgb(${c},${c},${Math.min(255, c + 30)})`;
          g.beginPath(); q.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
        }
      }
      if (t > 1.5) {
        const k = Math.min(1, (t - 1.5) / 0.5);
        g.globalAlpha = k;
        g.fillStyle = '#fff';
        g.textAlign = 'center';
        g.font = 'bold 20px "Courier New", monospace';
        g.fillText('M M C', 128, 160);
        g.font = '8px "Courier New", monospace';
        g.fillStyle = '#b9c2ff';
        g.fillText('E N T E R T A I N M E N T', 128, 176);
        g.globalAlpha = 1;
      }
      if (now - t0 < DUR) requestAnimationFrame(frame);
      else done();
    };
    requestAnimationFrame(frame);
  }

  // ---------- the dive: into the screen, through the time tunnel, out on the console ----------
  function dive(screen: HTMLElement) {
    // MMC_CONSOLE.ISO wakes the console's own intro; a game's ISO lands on its title screen (no intro, the studio splash)
    const leave = () => (iso ? bootInto('console', { path: iso.href, resume: true, launch: true }) : bootInto('console'));
    timeTunnel({
      from: 1995,
      to: 2026,
      origin: screen.getBoundingClientRect(),
      behind: [...ctx.root.querySelectorAll('.xp-desk, .xp-taskbar')],
      icon: iso?.icon,
      sound: sound(),
      label: T.tunnel,
    }).then(leave);
  }
}
