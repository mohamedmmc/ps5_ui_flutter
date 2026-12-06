// Boot Camp, on every Windows of this computer: the door to macOS. The Mac's disk (Macintosh HD) holds the other
// system; « Redémarrer sous macOS » (the desktop icon, the Boot Camp icon of the notification area, its Control Panel)
// restarts the computer on it, as Apple's Boot Camp control panel did. And « Restauration du système » (Accessories ›
// System Tools), whose restore points are the other systems of the computer and the start of each of Mohamed's
// projects: « Restaurer » goes through the time tunnel. Fan-made tribute: Boot Camp and macOS are trademarks of
// Apple Inc.; nothing is installed, nothing is restored.
import { iconImg } from '../icons';
import { msgbox } from '../dialogs';
import type { MenuItem } from '../menu';
import { getSet } from '../settings';
import type { Ctx, XProject } from '../types';
import { esc, WIN_YEAR } from '../util';
import { SYS_NAME, V, WIN } from '../win';
import type { WM, Win } from '../wm';
import { SYSTEMS, yearOf, type SystemId } from '../../registry';
import { sheet } from './settings';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');
/** The Mac's full name and year come from the registry (the Mac's own line). */
const macName = (lang: 'fr' | 'en') => SYSTEMS.find((s) => s.id === 'mac')?.name[lang] ?? 'macOS';

/** « Voulez-vous vraiment redémarrer sous macOS ? »: OK restarts, this version's « Redémarrage… », then the Mac boots. */
export async function askBootCamp(ctx: Ctx) {
  const fr = ctx.D.lang === 'fr';
  const r = await msgbox(ctx.wm(), ctx.S, {
    title: 'Boot Camp',
    icon: 'question',
    text: fr
      ? `Voulez-vous vraiment redémarrer l’ordinateur sous macOS ?\n\n${macName('fr')} (${yearOf('mac')}) est installé sur Macintosh HD. Vous pourrez revenir sur ${V.name} par le menu de démarrage.`
      : `Are you sure you want to restart the computer in macOS?\n\n${macName('en')} (${yearOf('mac')}) is installed on Macintosh HD. You can come back to ${V.name} from the boot menu.`,
    buttons: [ctx.S.ok, ctx.S.cancel],
  });
  if (r === 0) ctx.open('restartto:mac');
}

const aboutText = (fr: boolean) => fr
  ? `Boot Camp, édition MMC\n\nCet ordinateur démarre ${V.name} et macOS. Hommage fan-made, non affilié à Apple ni à Microsoft ; Boot Camp et macOS sont des marques d’Apple Inc.`
  : `Boot Camp, MMC edition\n\nThis computer starts ${V.name} and macOS. Fan-made tribute, not affiliated with Apple or Microsoft; Boot Camp and macOS are trademarks of Apple Inc.`;

/** The menu of Boot Camp's icon in the notification area. */
export function bootCampMenu(ctx: Ctx): MenuItem[] {
  const fr = ctx.D.lang === 'fr';
  return [
    { label: fr ? 'Redémarrer sous macOS…' : 'Restart in macOS…', bold: true, action: () => askBootCamp(ctx) },
    { label: fr ? 'Panneau de configuration Boot Camp…' : 'Boot Camp Control Panel…', action: () => ctx.open('bootcampcp') },
    { sep: true },
    { label: fr ? 'À propos de Boot Camp' : 'About Boot Camp', action: () => { msgbox(ctx.wm(), ctx.S, { title: 'Boot Camp', icon: 'info', text: aboutText(fr) }); } },
  ];
}

/** « Panneau de configuration Boot Camp »: Startup Disk (this Windows or Macintosh HD), then Restart. */
export function openBootCampPanel(wm: WM, ctx: Ctx) {
  const fr = ctx.D.lang === 'fr';
  const T = fr
    ? { title: 'Panneau de configuration Boot Camp', tabs: ['Disque de démarrage', 'À propos'], pick: 'Sélectionnez le système à utiliser pour démarrer cet ordinateur :', restart: 'Redémarrer…', note: 'Pour changer de système une seule fois, choisissez-le dans le menu de démarrage (Échap pendant le démarrage).' }
    : { title: 'Boot Camp Control Panel', tabs: ['Startup Disk', 'About'], pick: 'Select the system you want to use to start up your computer:', restart: 'Restart…', note: 'To switch systems just once, pick one in the boot menu (Esc during start-up).' };
  const disks = [
    { id: 'mac', icon: 'driveMac', label: 'Macintosh HD', sub: `${macName(ctx.D.lang)} · ${yearOf('mac')}` },
    { id: WIN, icon: 'drive', label: `${V.name} (C:)`, sub: `${ctx.S.edition} · ${V.year}` },
  ];
  return sheet(wm, ctx, {
    id: 'bootcampcp', title: T.title, icon: 'bootcamp', tabs: T.tabs, width: 440, height: 390,
    panes: [
      `<div class="xbc"><p>${esc(T.pick)}</p><ul class="xbc-disks" role="listbox" aria-label="${esc(T.tabs[0])}">${disks.map((d, i) => `<li role="option" tabindex="0" data-id="${d.id}"${i === 1 ? ' class="on" aria-selected="true"' : ''}>${iconImg(d.icon, 48)}<b>${esc(d.label)}</b><small>${esc(d.sub)}</small></li>`).join('')}</ul><div class="xbc-row"><button type="button" class="xbtn" data-x="restart">${esc(T.restart)}</button></div><p class="xbc-note">${esc(T.note)}</p></div>`,
      `<div class="xbc xbc-about">${iconImg('bootcamp', 48)}<p>${esc(aboutText(fr))}</p></div>`,
    ],
    init: (body) => {
      let pick: string = WIN;
      const list = body.querySelector('.xbc-disks') as HTMLElement;
      const choose = (li: HTMLElement) => { pick = li.dataset.id!; list.querySelectorAll('li').forEach((x) => { x.classList.toggle('on', x === li); x.setAttribute('aria-selected', String(x === li)); }); };
      list.addEventListener('click', (e) => { const li = (e.target as HTMLElement).closest<HTMLElement>('li'); if (li) choose(li); });
      list.addEventListener('dblclick', (e) => { const li = (e.target as HTMLElement).closest<HTMLElement>('li'); if (li?.dataset.id === 'mac') askBootCamp(ctx); });
      list.addEventListener('keydown', (e) => { const li = (e.target as HTMLElement).closest<HTMLElement>('li'); if (li && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); choose(li); } });
      body.querySelector('[data-x="restart"]')!.addEventListener('click', async () => {
        if (pick === 'mac') { askBootCamp(ctx); return; }
        const r = await msgbox(wm, ctx.S, { title: 'Boot Camp', icon: 'question', text: fr ? `Voulez-vous vraiment redémarrer l’ordinateur sous ${V.name} ?` : `Are you sure you want to restart the computer in ${V.name}?`, buttons: [ctx.S.ok, ctx.S.cancel] });
        if (r === 0) ctx.open(`restartto:${WIN}`);
      });
    },
  });
}

// ------------------------------------------------------------------ System Restore
type Point = { id: string; year: number; month: number; label: string; kind: 'sys' | 'project'; sys?: SystemId; p?: XProject };

export function openSysRestore(wm: WM, ctx: Ctx) {
  const { D } = ctx;
  const fr = D.lang === 'fr';
  const Y = WIN_YEAR;
  const T = fr
    ? {
      title: 'Restauration du système', back: '< Précédent', next: 'Suivant >', cancel: 'Annuler',
      h0: 'Bienvenue dans la Restauration du système',
      p0: ['La Restauration du système ramène d’habitude un ordinateur à un état antérieur.', `Sur celui-ci, en ${Y}, les points de restauration sont dans le temps : chaque projet de Mohamed à la date où il a commencé, et chacun des autres systèmes de l’ordinateur.`, 'Choisissez une tâche, puis cliquez sur Suivant.'],
      o1: 'Restaurer mon ordinateur à une autre date', o2: 'Créer un point de restauration',
      h1: 'Sélectionner un point de restauration', p1: 'Les dates en gras ont des points de restauration. Choisissez une année, puis un point.',
      sys: (n: string) => `${n}, édition MMC`, install: (n: string) => `Installation de ${n}`, h2: 'Confirmer la sélection du point de restauration',
      p2: (l: string, y: number) => `Point sélectionné : ${l}. Cet ordinateur va traverser le temps de ${Y} à ${y}.`,
      p2b: 'Rien ne sera modifié : vous pourrez revenir quand vous voudrez, par le menu de démarrage.',
      running: 'Restauration en cours…', steps: ['Lecture du point de restauration…', 'Restauration des paramètres…', 'Ouverture du tunnel…'],
      tunnel: (n: string, y: number) => `Restauration : de ${Y} à ${y}, vers ${n}`,
    }
    : {
      title: 'System Restore', back: '< Back', next: 'Next >', cancel: 'Cancel',
      h0: 'Welcome to System Restore',
      p0: ['System Restore usually takes a computer back to an earlier state.', `On this one, in ${Y}, the restore points lie across time: each of Mohamed’s projects at the date it began, and each of the computer’s other systems.`, 'Select a task, then click Next.'],
      o1: 'Restore my computer to another time', o2: 'Create a restore point',
      h1: 'Select a Restore Point', p1: 'Bold dates have restore points. Pick a year, then a point.',
      sys: (n: string) => `${n}, MMC edition`, install: (n: string) => `Installed ${n}`, h2: 'Confirm Restore Point Selection',
      p2: (l: string, y: number) => `Selected restore point: ${l}. This computer will travel through time from ${Y} to ${y}.`,
      p2b: 'Nothing will be changed: you can come back whenever you like, from the boot menu.',
      running: 'Restoring…', steps: ['Reading the restore point…', 'Restoring the settings…', 'Opening the tunnel…'],
      tunnel: (n: string, y: number) => `Restoring: from ${Y} to ${y}, to ${n}`,
    };
  const fmt = new Intl.DateTimeFormat(D.lang, { month: 'long', year: 'numeric' });
  const points: Point[] = [
    ...SYSTEMS.filter((s) => s.id !== WIN && s.id !== 'console').map((s) => ({ id: `sys-${s.id}`, year: s.year, month: 10, label: T.sys(SYS_NAME[s.id]), kind: 'sys' as const, sys: s.id })),
    ...D.projects.map((p) => { const [y, m] = (p.started || `${p.year}-01`).split('-').map(Number); return { id: p.slug, year: y || p.year, month: m || 1, label: T.install(p.name), kind: 'project' as const, p }; }),
  ].sort((a, b) => a.year - b.year || a.month - b.month);
  const years = [...new Set(points.map((p) => p.year))];
  let step = 0, year = years.find((y) => y >= Y) ?? years[0], sel: Point | null = null;
  const iconOf = (p: Point, size: number) => iconImg(p.p ? p.p.icon : p.sys === 'mac' ? 'bootcamp' : 'computer', size);
  const yearTo = (p: Point) => (p.kind === 'sys' ? yearOf(p.sys!) : yearOf('console'));
  return wm.open({
    id: 'sysrestore',
    title: T.title,
    icon: 'sysrestore',
    width: 620,
    height: 450,
    resizable: false,
    cls: 'xw-app xw-sr',
    build: (body, win) => {
      body.innerHTML = `<div class="xsr"><div class="xsr-page"></div><div class="xsr-foot"><button type="button" class="xbtn" data-x="back">${esc(T.back)}</button><button type="button" class="xbtn" data-x="next">${esc(T.next)}</button><button type="button" class="xbtn" data-x="cancel">${esc(T.cancel)}</button></div></div>`;
      const page = body.querySelector('.xsr-page') as HTMLElement;
      const bBack = body.querySelector('[data-x="back"]') as HTMLButtonElement;
      const bNext = body.querySelector('[data-x="next"]') as HTMLButtonElement;
      const bCancel = body.querySelector('[data-x="cancel"]') as HTMLButtonElement;
      const head = (h: string) => `<h3 class="xsr-h">${iconImg('sysrestore', 32)}<span>${esc(h)}</span></h3>`;
      const render = () => {
        bBack.disabled = step === 0 || step === 3;
        bNext.disabled = (step === 1 && !sel) || step === 3;
        bCancel.disabled = step === 3;
        if (step === 0) {
          page.innerHTML = `${head(T.h0)}<div class="xsr-2"><div>${T.p0.map((p) => `<p>${esc(p)}</p>`).join('')}</div><div class="xsr-opts"><label><input type="radio" name="xsr-o" checked> ${esc(T.o1)}</label><label class="dis"><input type="radio" name="xsr-o" disabled> ${esc(T.o2)}</label></div></div>`;
        } else if (step === 1) {
          page.innerHTML = `${head(T.h1)}<p>${esc(T.p1)}</p><div class="xsr-pick"><ul class="xsr-years" role="listbox" aria-label="${fr ? 'Années' : 'Years'}">${years.map((y) => `<li role="option" tabindex="${y === year ? 0 : -1}" data-y="${y}"${y === year ? ' class="on" aria-selected="true"' : ''}><b>${y}</b></li>`).join('')}</ul><ul class="xsr-list" role="listbox" aria-label="${esc(T.h1)}"></ul></div>`;
          paintList();
          page.querySelector('.xsr-years')!.addEventListener('click', (e) => { const li = (e.target as HTMLElement).closest<HTMLElement>('[data-y]'); if (!li) return; year = Number(li.dataset.y); page.querySelectorAll('.xsr-years li').forEach((x) => { x.classList.toggle('on', x === li); x.setAttribute('aria-selected', String(x === li)); }); paintList(); });
          page.querySelector('.xsr-years')!.addEventListener('keydown', (e) => {
            const k = (e as KeyboardEvent).key;
            if (k !== 'ArrowDown' && k !== 'ArrowUp') return;
            e.preventDefault();
            const i = years.indexOf(year) + (k === 'ArrowDown' ? 1 : -1);
            const li = page.querySelector<HTMLElement>(`[data-y="${years[Math.max(0, Math.min(years.length - 1, i))]}"]`);
            li?.click(); li?.focus();
          });
          page.querySelector<HTMLElement>('.xsr-years li.on')?.scrollIntoView({ block: 'nearest' });
        } else if (step === 2 && sel) {
          page.innerHTML = `${head(T.h2)}<div class="xsr-conf">${iconOf(sel, 48)}<div><p><b>${esc(fmt.format(new Date(sel.year, sel.month - 1, 1)))}</b></p><p>${esc(T.p2(sel.label, yearTo(sel)))}</p><p class="xsr-note">${esc(T.p2b)}</p></div></div>`;
        }
        bNext.focus({ preventScroll: true });
      };
      function paintList() {
        const ul = page.querySelector('.xsr-list') as HTMLElement;
        ul.innerHTML = points.filter((p) => p.year === year).map((p) => `<li role="option" tabindex="0" data-id="${esc(p.id)}"${sel?.id === p.id ? ' class="on" aria-selected="true"' : ''}>${iconOf(p, 16)}<span>${esc(fmt.format(new Date(p.year, p.month - 1, 1)))}</span><span>${esc(p.label)}</span></li>`).join('');
        const pick = (li: HTMLElement) => { sel = points.find((p) => p.id === li.dataset.id) ?? null; ul.querySelectorAll('li').forEach((x) => { x.classList.toggle('on', x === li); x.setAttribute('aria-selected', String(x === li)); }); bNext.disabled = !sel; };
        ul.onclick = (e) => { const li = (e.target as HTMLElement).closest<HTMLElement>('li'); if (li) pick(li); };
        ul.ondblclick = (e) => { const li = (e.target as HTMLElement).closest<HTMLElement>('li'); if (li) { pick(li); step = 2; render(); } };
        ul.onkeydown = (e) => { const li = (e.target as HTMLElement).closest<HTMLElement>('li'); if (li && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(li); } };
      }
      body.querySelector('.xsr-foot')!.addEventListener('click', (e) => {
        const x = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-x]');
        if (!x || x.disabled) return;
        if (x.dataset.x === 'cancel') { win.close(); return; }
        if (x.dataset.x === 'back') { step--; render(); return; }
        if (step < 2) { step++; render(); return; }
        restore(win);
      });
      async function restore(w: Win) {
        if (!sel) return;
        step = 3;
        render();
        page.innerHTML = `${head(T.running)}<div class="xsr-run"><p class="xsr-st"></p><div class="xprog xsr-p"><i></i></div></div>`;
        const st = page.querySelector('.xsr-st') as HTMLElement;
        const bar = page.querySelector('.xsr-p i') as HTMLElement;
        const dur = calm() ? 600 : 2400;
        const t0 = performance.now();
        await new Promise<void>((done) => {
          const tick = () => {
            if (!w.el.isConnected) return done();
            const k = Math.min(1, (performance.now() - t0) / dur);
            bar.style.width = `${k * 100}%`;
            st.textContent = T.steps[Math.min(T.steps.length - 1, Math.floor(k * T.steps.length))];
            if (k < 1) requestAnimationFrame(tick); else done();
          };
          requestAnimationFrame(tick);
        });
        if (!w.el.isConnected) return;
        const target = sel;
        const to = yearTo(target);
        const name = target.kind === 'sys' ? SYS_NAME[target.sys!] : target.p!.name;
        const [{ timeTunnel, TINTS }, { bootInto }] = await Promise.all([import('../../tunnel'), import('../../registry')]);
        await timeTunnel({
          from: Y, to,
          tint: target.kind === 'sys' ? TINTS[target.sys!] : undefined,
          origin: w.el.getBoundingClientRect(),
          icon: target.p?.icon,
          behind: [...ctx.root.querySelectorAll('.xp-desk, .xp-taskbar')],
          sound: getSet().sounds !== 'none',
          label: T.tunnel(name, to),
        });
        if (target.kind === 'sys') bootInto(target.sys!, { resume: true, path: D.paths.home });
        else bootInto('console', { resume: true, path: target.p!.href, launch: true });
      }
      render();
    },
  });
}
