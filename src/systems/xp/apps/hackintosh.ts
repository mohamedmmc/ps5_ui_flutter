// The Hackintosh door: macOS on this PC. The computer restarts and the boot loader of the era lets you pick the disk:
// the Darwin/x86 boot loader of the OSx86 years (XP: text, grey on black), Chameleon (Vista and 7: the disks as icons
// on black), OpenCore (11: its text picker). Which one comes from the edition (edition.ts › mac). The Mac's disk is
// chosen after five seconds; Windows, or Escape, gives the desktop back as it was. Fan-made tribute: macOS is a
// trademark of Apple Inc.; nothing is installed.
import { APPLE, flagSvg } from '../icons';
import { xsnd } from '../sounds';
import type { Ctx } from '../types';
import { esc } from '../util';
import { ED, V } from '../win';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const apple = (cls = '') => `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true"><path d="${APPLE}" fill="currentColor"/></svg>`;

type Entry = { id: 'win' | 'mac'; name: string; part: string; fs: string };

export async function hackintosh(ctx: Ctx) {
  const fr = ctx.D.lang === 'fr';
  const entries: Entry[] = [
    { id: 'win', name: V.name, part: 'hd(0,1)', fs: 'NTFS' },
    { id: 'mac', name: 'Macintosh HD', part: 'hd(0,2)', fs: ED.mac.loader === 'opencore' ? 'APFS' : 'HFS+' },
  ];
  const M = ED.mac;
  let sel = 1;
  let left = 5;
  let ticking = true;
  const H = fr
    ? { keys: 'Choisissez un disque avec ↑ ↓ (ou ← →), puis Entrée. Échap : retour à Windows.', auto: (n: number) => `Démarrage de Macintosh HD dans ${n} s. Appuyez sur une touche pour interrompre.`, stopped: 'Démarrage automatique interrompu.' }
    : { keys: 'Pick a disk with ↑ ↓ (or ← →), then Enter. Esc: back to Windows.', auto: (n: number) => `Booting Macintosh HD in ${n} s. Press any key to interrupt.`, stopped: 'Automatic startup interrupted.' };

  xsnd.shutdown();
  const el = document.createElement('div');
  el.className = `hk hk-${M.loader}`;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', `${M.name} · ${M.version}`);
  el.tabIndex = -1;
  ctx.root.appendChild(el);
  await wait(calm() ? 150 : 900);

  const line = () => ticking ? H.auto(left) : H.stopped;
  const paint = () => {
    if (M.loader === 'darwin') {
      el.innerHTML = `<pre class="hk-t">${esc(M.version)}\n\n${esc(H.keys)}\n\n${entries.map((e, i) => `<button type="button" class="hk-e${i === sel ? ' on' : ''}" data-i="${i}">${i === sel ? '>' : ' '} ${esc(e.part)}  ${esc(e.name.padEnd(16))} (${esc(e.fs)})</button>`).join('\n')}\n\n<span class="hk-l">${esc(line())}</span>\n\nboot: <span class="hk-cur">_</span></pre>`;
    } else if (M.loader === 'chameleon') {
      el.innerHTML = `<div class="hk-c"><div class="hk-disks">${entries.map((e, i) => `<button type="button" class="hk-d${i === sel ? ' on' : ''}" data-i="${i}"><span class="hk-hd">${e.id === 'mac' ? apple('hk-logo') : flagSvg('hkf', 'hk-logo')}</span><span>${esc(e.name)}</span></button>`).join('')}</div>
        <p class="hk-l">${esc(line())}</p><p class="hk-k">${esc(H.keys)}</p><p class="hk-boot">Boot: <span class="hk-cur">_</span></p><p class="hk-v">${esc(M.version)}</p></div>`;
    } else {
      el.innerHTML = `<pre class="hk-t">${esc(M.version)} @ 2021-12-06\n\n${entries.map((e, i) => `<button type="button" class="hk-e${i === sel ? ' on' : ''}" data-i="${i}">${i + 1}. ${esc(e.name)}</button>`).join('\n')}\n3. Reset NVRAM\n\nChoose the Option: ${sel + 1}<span class="hk-cur">_</span>\n\n<span class="hk-l">${esc(line())}</span>\n${esc(H.keys)}</pre>`;
    }
  };
  paint();
  el.focus({ preventScroll: true });

  let done = false;
  const finish = async (e: Entry) => {
    if (done) return;
    done = true;
    clearInterval(timer);
    removeEventListener('keydown', key, true);
    if (e.id === 'win') { el.classList.add('out'); await wait(calm() ? 50 : 350); el.remove(); return; }
    el.innerHTML = `<div class="hk-boot-mac">${apple('hk-apple')}<i class="hk-bar"><b></b></i></div>`;
    await wait(calm() ? 200 : 1400);
    const { bootInto } = await import('../../registry');
    bootInto('mac');
  };
  const timer = window.setInterval(() => {
    if (!ticking) return;
    left--;
    if (left <= 0) { finish(entries[sel]); return; }
    paint();
  }, 1000);
  const stop = () => { if (ticking) { ticking = false; paint(); } };
  const key = (e: KeyboardEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.key === 'Escape') { finish(entries[0]); return; }
    if (e.key === 'Enter' || e.key === ' ') { finish(entries[sel]); return; }
    if (/^Arrow(Up|Left)$/.test(e.key)) sel = (sel + entries.length - 1) % entries.length;
    else if (/^Arrow(Down|Right)$/.test(e.key)) sel = (sel + 1) % entries.length;
    else if (e.key === '1' || e.key === '2') sel = Number(e.key) - 1;
    ticking = false;
    paint();
  };
  addEventListener('keydown', key, true);
  el.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-i]');
    if (b) { sel = Number(b.dataset.i); finish(entries[sel]); return; }
    stop();
  });
}
