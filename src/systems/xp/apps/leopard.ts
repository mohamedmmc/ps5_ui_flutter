// Two doors from 2005 to the future. The « Pack Leopard » (Setup.exe on the desktop): an InstallShield wizard
// (welcome, a fan-made licence, Macintosh HD (M:), the copy of the projects), then the XP desktop turns into
// Leopard's and the computer restarts on Mac OS X. « Restauration du système » (Accessories › System Tools): the
// restore points lie in the future (each project's start, Mac OS X in 2007); « Restaurer » goes through the tunnel.
// Fan-made tribute: Mac OS X is a trademark of Apple Inc.; nothing is installed, nothing is restored.
import { iconImg } from '../icons';
import { msgbox } from '../dialogs';
import { getSet } from '../settings';
import { xsnd } from '../sounds';
import type { Ctx, XProject } from '../types';
import { esc, XP_YEAR } from '../util';
import type { WM, Win } from '../wm';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

// ------------------------------------------------------------------ Pack Leopard
export function openLeopardSetup(wm: WM, ctx: Ctx) {
  const { D, S } = ctx;
  const fr = D.lang === 'fr';
  const T = fr
    ? {
      title: 'Pack Leopard - InstallShield Wizard', back: '< Précédent', next: 'Suivant >', cancel: 'Annuler', finish: 'Terminer', install: 'Installer',
      h0: 'Bienvenue dans l’assistant InstallShield du Pack Leopard',
      p0: ['Cet assistant installe Mac OS X Leopard, édition MMC (2007), sur le disque M: de cet ordinateur.', 'Vos projets y seront copiés, et l’ordinateur redémarrera sur le Mac.', 'Hommage fan-made : rien n’est réellement installé, vos fichiers restent où ils sont. Mac OS X est une marque d’Apple Inc.'],
      h1: 'Contrat de licence', s1: 'Veuillez lire attentivement le contrat de licence suivant.',
      lic: ['CONTRAT DE LICENCE DU PACK LEOPARD (ÉDITION MMC)', '1. Ce logiciel est un hommage, redessiné à la main pour un portfolio. Il ne contient aucun fichier d’Apple Inc. ni de Microsoft.', '2. Vous pouvez l’installer autant de fois que vous le souhaitez, sur cet ordinateur comme sur votre téléphone.', '3. En l’installant, vous acceptez de traverser le temps de 2005 à 2007, et de croiser des fenêtres translucides.', '4. Aucune donnée n’est collectée. Le seul cookie est celui qui se souvient de la langue.', '5. Ce contrat n’engage que la bonne humeur de son auteur, Mohamed Melek Chtourou.'],
      accept: 'J’accepte les termes du contrat de licence', refuse: 'Je n’accepte pas les termes du contrat de licence',
      h2: 'Dossier de destination', s2: 'Cliquez sur Installer pour copier les fichiers sur ce disque.',
      dest: 'Installer le Pack Leopard sur :', change: 'Modifier…', need: 'Espace requis : 26 applications, 1 Aurora', free: 'Espace disponible : 2007 Mo',
      type: 'Type d’installation : Complète (Dock, Cover Flow, Time Machine, Front Row)',
      h3: 'Installation du Pack Leopard', s3: 'Patientez pendant la copie des fichiers.', copying: 'Copie de', status: ['Préparation du disque M:…', 'Formatage en Mac OS étendu (HFS+)…', 'Copie des projets…', 'Installation de l’Aurora…', 'Configuration du Dock…', 'Finalisation…'],
      h4: 'Installation terminée', p4: 'Le Pack Leopard a été installé sur Macintosh HD (M:).', restartNow: 'Oui, redémarrer maintenant sur Mac OS X', restartLater: 'Non, je redémarrerai plus tard',
      quit: 'Voulez-vous vraiment quitter l’installation du Pack Leopard ?', yes: 'Oui', no: 'Non',
    }
    : {
      title: 'Leopard Pack - InstallShield Wizard', back: '< Back', next: 'Next >', cancel: 'Cancel', finish: 'Finish', install: 'Install',
      h0: 'Welcome to the InstallShield Wizard for the Leopard Pack',
      p0: ['This wizard installs Mac OS X Leopard, MMC edition (2007), on drive M: of this computer.', 'Your projects will be copied to it, and the computer will restart on the Mac.', 'Fan-made tribute: nothing is really installed, your files stay where they are. Mac OS X is a trademark of Apple Inc.'],
      h1: 'License Agreement', s1: 'Please read the following license agreement carefully.',
      lic: ['LEOPARD PACK LICENSE AGREEMENT (MMC EDITION)', '1. This software is a tribute, redrawn by hand for a portfolio. It contains no file from Apple Inc. or Microsoft.', '2. You may install it as many times as you like, on this computer as on your phone.', '3. By installing it, you agree to travel through time from 2005 to 2007, and to meet translucent windows.', '4. No data is collected. The only cookie is the one that remembers the language.', '5. This agreement only binds the good mood of its author, Mohamed Melek Chtourou.'],
      accept: 'I accept the terms in the license agreement', refuse: 'I do not accept the terms in the license agreement',
      h2: 'Destination Folder', s2: 'Click Install to copy the files to this drive.',
      dest: 'Install the Leopard Pack to:', change: 'Change…', need: 'Space required: 26 applications, 1 Aurora', free: 'Space available: 2007 MB',
      type: 'Setup type: Complete (Dock, Cover Flow, Time Machine, Front Row)',
      h3: 'Installing the Leopard Pack', s3: 'Please wait while the files are copied.', copying: 'Copying', status: ['Preparing drive M:…', 'Formatting as Mac OS Extended (HFS+)…', 'Copying the projects…', 'Installing the Aurora…', 'Setting up the Dock…', 'Finishing…'],
      h4: 'Installation Complete', p4: 'The Leopard Pack has been installed on Macintosh HD (M:).', restartNow: 'Yes, restart now on Mac OS X', restartLater: 'No, I will restart later',
      quit: 'Are you sure you want to cancel the Leopard Pack installation?', yes: 'Yes', no: 'No',
    };
  let step = 0, accepted = false, busy = false;
  return wm.open({
    id: 'leopard',
    title: T.title,
    icon: 'leopard',
    width: 520,
    height: 392,
    resizable: false,
    cls: 'xw-app xw-is',
    build: (body, win) => {
      body.innerHTML = `<div class="xis"><div class="xis-page"></div><div class="xis-foot"><span>InstallShield</span><div><button type="button" class="xbtn" data-x="back">${esc(T.back)}</button><button type="button" class="xbtn" data-x="next">${esc(T.next)}</button><button type="button" class="xbtn" data-x="cancel">${esc(T.cancel)}</button></div></div></div>`;
      const page = body.querySelector('.xis-page') as HTMLElement;
      const bBack = body.querySelector('[data-x="back"]') as HTMLButtonElement;
      const bNext = body.querySelector('[data-x="next"]') as HTMLButtonElement;
      const bCancel = body.querySelector('[data-x="cancel"]') as HTMLButtonElement;
      const art = `<div class="xis-art" aria-hidden="true"><b>X</b><span>Leopard</span><small>${fr ? 'Édition MMC' : 'MMC Edition'}</small></div>`;
      const head = (h: string, s: string) => `<header class="xis-head"><div><b>${esc(h)}</b><span>${esc(s)}</span></div>${iconImg('leopard', 40)}</header>`;
      const render = () => {
        bBack.disabled = step === 0 || step >= 3;
        bNext.textContent = step === 2 ? T.install : step === 4 ? T.finish : T.next;
        bNext.disabled = (step === 1 && !accepted) || step === 3;
        bCancel.disabled = step >= 3;
        page.className = `xis-page s${step}`;
        if (step === 0) page.innerHTML = `${art}<div class="xis-main"><h3>${esc(T.h0)}</h3>${T.p0.map((p) => `<p>${esc(p)}</p>`).join('')}</div>`;
        else if (step === 1) {
          page.innerHTML = `${head(T.h1, T.s1)}<div class="xis-body"><div class="xis-lic" tabindex="0">${T.lic.map((l, i) => (i ? `<p>${esc(l)}</p>` : `<p><b>${esc(l)}</b></p>`)).join('')}</div>
            <label><input type="radio" name="xis-lic" value="1"${accepted ? ' checked' : ''}> ${esc(T.accept)}</label><label><input type="radio" name="xis-lic" value="0"${accepted ? '' : ' checked'}> ${esc(T.refuse)}</label></div>`;
          page.querySelectorAll<HTMLInputElement>('input[name="xis-lic"]').forEach((r) => r.addEventListener('change', () => { accepted = r.value === '1' && r.checked; bNext.disabled = !accepted; }));
        } else if (step === 2) {
          page.innerHTML = `${head(T.h2, T.s2)}<div class="xis-body"><p>${esc(T.dest)}</p><div class="xis-dest">${iconImg('driveMac', 32)}<div><b>M:\\ Macintosh HD</b><small>Mac OS ${fr ? 'étendu' : 'Extended'} (HFS+)</small></div><button type="button" class="xbtn" disabled>${esc(T.change)}</button></div><p class="xis-meta">${esc(T.need)}<br>${esc(T.free)}</p><p class="xis-meta">${esc(T.type)}</p></div>`;
        } else if (step === 3) {
          page.innerHTML = `${head(T.h3, T.s3)}<div class="xis-body"><p class="xis-st"></p><div class="xprog xis-p"><i></i></div><p class="xis-file"></p></div>`;
          copy(win);
        } else {
          page.innerHTML = `${art}<div class="xis-main"><h3>${esc(T.h4)}</h3><p>${esc(T.p4)}</p><label><input type="radio" name="xis-rs" value="1" checked> ${esc(T.restartNow)}</label><label><input type="radio" name="xis-rs" value="0"> ${esc(T.restartLater)}</label></div>`;
        }
        (step === 1 ? page.querySelector<HTMLElement>('input:checked') : bNext.disabled ? bCancel : bNext)?.focus({ preventScroll: true });
      };
      const copy = async (w: Win) => {
        busy = true;
        const st = page.querySelector('.xis-st') as HTMLElement;
        const bar = page.querySelector('.xis-p i') as HTMLElement;
        const file = page.querySelector('.xis-file') as HTMLElement;
        const files = D.projects.map((p) => `M:\\Applications\\${p.name}.app`);
        const dur = calm() ? 1600 : 6400;
        const t0 = performance.now();
        await new Promise<void>((done) => {
          const tick = () => {
            if (!w.el.isConnected) return done();
            const k = Math.min(1, (performance.now() - t0) / dur);
            bar.style.width = `${k * 100}%`;
            st.textContent = T.status[Math.min(T.status.length - 1, Math.floor(k * T.status.length))];
            const f = files[Math.min(files.length - 1, Math.floor(k * files.length))];
            if (file.dataset.f !== f) { file.dataset.f = f; file.textContent = `${T.copying} ${f}`; if (Math.random() < 0.5) xsnd.disk(2); }
            if (k < 1) requestAnimationFrame(tick); else done();
          };
          requestAnimationFrame(tick);
        });
        busy = false;
        if (!w.el.isConnected) return;
        xsnd.tada();
        step = 4;
        render();
      };
      body.querySelector('.xis-foot')!.addEventListener('click', async (e) => {
        const x = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-x]');
        if (!x || x.disabled || busy) return;
        if (x.dataset.x === 'back') { step--; render(); return; }
        if (x.dataset.x === 'cancel') {
          if (step === 0 || (await msgbox(wm, S, { title: T.title, text: T.quit, icon: 'question', buttons: [T.yes, T.no] })) === 0) win.close();
          return;
        }
        if (step < 4) { step++; render(); return; }
        const now = (page.querySelector('input[name="xis-rs"]:checked') as HTMLInputElement | null)?.value === '1';
        win.close();
        if (now) transform(ctx);
      });
      render();
    },
  });
}

/** The XP desktop turns into Leopard's: the taskbar sinks, the Aurora spreads, the menu bar and the Dock arrive. Then the Mac boots. */
async function transform(ctx: Ctx) {
  const [{ bootInto }, { MICONS, appleSvg }] = await Promise.all([import('../../registry'), import('../../mac/icons')]);
  const go = () => bootInto('mac', { path: ctx.D.paths.home });
  if (calm()) return go();
  const fr = ctx.D.lang === 'fr';
  const el = document.createElement('div');
  el.className = 'xlp';
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', fr ? 'Le bureau devient celui de Mac OS X' : 'The desktop becomes Mac OS X’s');
  el.innerHTML = `<div class="xlp-sky"></div><div class="xlp-bar"><i>${appleSvg('#111')}</i><b>Finder</b><span>${fr ? 'Fichier' : 'File'}</span><span>${fr ? 'Édition' : 'Edit'}</span><span>${fr ? 'Présentation' : 'View'}</span><span>${fr ? 'Aller' : 'Go'}</span></div><div class="xlp-dock"><div class="xlp-shelf"></div>${['finder', 'dashboard', 'mail', 'frontrow', 'timemachine', 'prefs'].map((n, i) => `<img src="${MICONS[n]}" alt="" style="--k:${i}">`).join('')}</div>`;
  ctx.root.appendChild(el);
  const sky = el.querySelector('.xlp-sky') as HTMLElement;
  ctx.root.querySelectorAll<HTMLElement>('.xp-icons, .xp-windows').forEach((n) => n.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.96)' }], { duration: 600, easing: 'ease-in', fill: 'forwards' }));
  ctx.root.querySelector<HTMLElement>('.xp-taskbar')?.animate([{ transform: 'none' }, { transform: 'translateY(110%)' }], { duration: 600, easing: 'cubic-bezier(0.5, 0, 0.75, 0)', fill: 'forwards' });
  sky.animate([{ clipPath: 'circle(0% at 50% 50%)', opacity: 0.6 }, { clipPath: 'circle(75% at 50% 50%)', opacity: 1 }], { duration: 1400, delay: 250, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'both' });
  el.querySelector<HTMLElement>('.xlp-bar')!.animate([{ transform: 'translateY(-100%)' }, { transform: 'none' }], { duration: 500, delay: 1200, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'both' });
  el.querySelector<HTMLElement>('.xlp-shelf')!.animate([{ transform: 'translateY(120%)' }, { transform: 'none' }], { duration: 520, delay: 1350, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'both' });
  el.querySelectorAll<HTMLElement>('.xlp-dock img').forEach((img, i) => img.animate([{ transform: 'translateY(140%)', opacity: 0 }, { transform: 'translateY(-14%)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: 520, delay: 1450 + i * 60, easing: 'ease-out', fill: 'both' }));
  if (getSet().sounds !== 'none') {
    const { tone } = await import('../../../scripts/sound');
    [261.6, 329.6, 392, 523.3].forEach((f, i) => tone(f, 1.4, { vol: 0.035, type: 'sine', delay: 1.2 + i * 0.12 }));
  }
  await wait(3000);
  el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' });
  await wait(420);
  go();
}

// ------------------------------------------------------------------ System Restore
type Point = { id: string; year: number; month: number; label: string; kind: 'mac' | 'project'; p?: XProject };

export function openSysRestore(wm: WM, ctx: Ctx) {
  const { D } = ctx;
  const fr = D.lang === 'fr';
  const T = fr
    ? {
      title: 'Restauration du système', back: '< Précédent', next: 'Suivant >', cancel: 'Annuler', ok: 'OK',
      h0: 'Bienvenue dans la Restauration du système',
      p0: ['La Restauration du système ramène d’habitude un ordinateur à un état antérieur.', 'Sur celui-ci, en 2005, les points de restauration sont dans le futur : chaque projet de Mohamed à la date où il a commencé, et Mac OS X Leopard en 2007.', 'Choisissez une tâche, puis cliquez sur Suivant.'],
      o1: 'Restaurer mon ordinateur à une date ultérieure', o2: 'Créer un point de restauration',
      h1: 'Sélectionner un point de restauration', p1: 'Les dates en gras ont des points de restauration. Choisissez une année, puis un point.',
      mac: 'Mac OS X Leopard, édition MMC', install: (n: string) => `Installation de ${n}`, h2: 'Confirmer la sélection du point de restauration',
      p2: (l: string, y: number) => `Point sélectionné : ${l}. Cet ordinateur va traverser le temps de 2005 à ${y}.`,
      p2b: 'Rien ne sera modifié : vous pourrez revenir en 2005 quand vous voudrez, par le menu de démarrage.',
      running: 'Restauration en cours…', steps: ['Lecture du point de restauration…', 'Restauration des paramètres…', 'Ouverture du tunnel…'],
      tunnel: (n: string, y: number) => `Restauration : de 2005 à ${y}, vers ${n}`,
    }
    : {
      title: 'System Restore', back: '< Back', next: 'Next >', cancel: 'Cancel', ok: 'OK',
      h0: 'Welcome to System Restore',
      p0: ['System Restore usually takes a computer back to an earlier state.', 'On this one, in 2005, the restore points lie in the future: each of Mohamed’s projects at the date it began, and Mac OS X Leopard in 2007.', 'Select a task, then click Next.'],
      o1: 'Restore my computer to a later time', o2: 'Create a restore point',
      h1: 'Select a Restore Point', p1: 'Bold dates have restore points. Pick a year, then a point.',
      mac: 'Mac OS X Leopard, MMC edition', install: (n: string) => `Installed ${n}`, h2: 'Confirm Restore Point Selection',
      p2: (l: string, y: number) => `Selected restore point: ${l}. This computer will travel through time from 2005 to ${y}.`,
      p2b: 'Nothing will be changed: you can come back to 2005 whenever you like, from the boot menu.',
      running: 'Restoring…', steps: ['Reading the restore point…', 'Restoring the settings…', 'Opening the tunnel…'],
      tunnel: (n: string, y: number) => `Restoring: from 2005 to ${y}, to ${n}`,
    };
  const fmt = new Intl.DateTimeFormat(D.lang, { month: 'long', year: 'numeric' });
  const points: Point[] = [
    { id: 'mac', year: 2007, month: 10, label: T.mac, kind: 'mac' },
    ...D.projects.map((p) => { const [y, m] = (p.started || `${p.year}-01`).split('-').map(Number); return { id: p.slug, year: y || p.year, month: m || 1, label: T.install(p.name), kind: 'project' as const, p }; }),
  ].sort((a, b) => a.year - b.year || a.month - b.month);
  const years = [...new Set(points.map((p) => p.year))];
  let step = 0, year = years[0], sel: Point | null = null;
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
        } else if (step === 2 && sel) {
          const y = sel.kind === 'mac' ? 2007 : 2026;
          page.innerHTML = `${head(T.h2)}<div class="xsr-conf">${sel.p ? iconImg(sel.p.icon, 48) : iconImg('leopard', 48)}<div><p><b>${esc(fmt.format(new Date(sel.year, sel.month - 1, 1)))}</b></p><p>${esc(T.p2(sel.label, y))}</p><p class="xsr-note">${esc(T.p2b)}</p></div></div>`;
        }
        bNext.focus({ preventScroll: true });
      };
      function paintList() {
        const ul = page.querySelector('.xsr-list') as HTMLElement;
        ul.innerHTML = points.filter((p) => p.year === year).map((p) => `<li role="option" tabindex="0" data-id="${esc(p.id)}"${sel?.id === p.id ? ' class="on" aria-selected="true"' : ''}>${p.p ? iconImg(p.p.icon, 16) : iconImg('leopard', 16)}<span>${esc(fmt.format(new Date(p.year, p.month - 1, 1)))}</span><span>${esc(p.label)}</span></li>`).join('');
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
        const to = target.kind === 'mac' ? 2007 : 2026;
        const name = target.kind === 'mac' ? 'Mac OS X' : target.p!.name;
        const [{ timeTunnel }, { bootInto }] = await Promise.all([import('../../tunnel'), import('../../registry')]);
        await timeTunnel({
          from: XP_YEAR, to,
          origin: w.el.getBoundingClientRect(),
          icon: target.p?.icon,
          behind: [...ctx.root.querySelectorAll('.xp-desk, .xp-taskbar')],
          sound: getSet().sounds !== 'none',
          label: T.tunnel(name, to),
        });
        if (target.kind === 'mac') bootInto('mac', { resume: true, path: D.paths.home });
        else bootInto('console', { resume: true, path: target.p!.href, launch: true });
      }
      render();
    },
  });
}
