// Windows Vista's Sidebar: a dark glass column on the right of the desktop, and its gadgets. The clock (Mohamed's
// time, in its year), the slideshow of the projects (a click opens the one shown), the CPU meter and the notes
// (kept between visits). Right-click: close the Sidebar; Start › All Programs › Windows Sidebar (or the Run box:
// « sidebar ») brings it back. Every gadget is drawn here.
import { popup } from '../menu';
import { getSet, setSet } from '../settings';
import type { Ctx } from '../types';
import { esc } from '../util';
import { winDate } from '../win';

const NOTE_KEY = 'mmc-vista-note';
let timers: number[] = [];

export function openSidebar(ctx: Ctx, user = false) {
  const desk = ctx.root.querySelector('.xp-desk') as HTMLElement | null;
  if (!desk) return;
  if (user && !getSet().sidebar) setSet({ sidebar: true });
  if (desk.querySelector('.wsb')) return;
  const fr = ctx.D.lang === 'fr';
  const el = document.createElement('aside');
  el.className = 'wsb';
  el.setAttribute('aria-label', fr ? 'Volet Windows' : 'Windows Sidebar');
  el.innerHTML = `
    <div class="wsb-top"><button type="button" class="wsb-add" title="${fr ? 'Ajouter des gadgets' : 'Add gadgets'}" aria-label="${fr ? 'Ajouter des gadgets' : 'Add gadgets'}">+</button><span></span><button type="button" class="wsb-x" title="${fr ? 'Fermer le volet Windows' : 'Close Windows Sidebar'}" aria-label="${fr ? 'Fermer le volet Windows' : 'Close Windows Sidebar'}"></button></div>
    <section class="wsb-g wsb-clock" aria-label="${fr ? 'Horloge' : 'Clock'}"><svg viewBox="0 0 120 120" aria-hidden="true"><defs><radialGradient id="wsbcf" cx=".45" cy=".35" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".75" stop-color="#e6ebf0"/><stop offset="1" stop-color="#aab4bf"/></radialGradient><linearGradient id="wsbcr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f6f8"/><stop offset=".5" stop-color="#8d98a4"/><stop offset="1" stop-color="#3d4650"/></linearGradient></defs>
      <circle cx="60" cy="60" r="56" fill="url(#wsbcr)"/><circle cx="60" cy="60" r="50" fill="url(#wsbcf)" stroke="#5b6672" stroke-width="1"/>
      ${[...Array(12)].map((_, i) => `<rect x="59" y="${i % 3 ? 13 : 12}" width="${i % 3 ? 2 : 3}" height="${i % 3 ? 5 : 8}" fill="#2a2f36" transform="rotate(${i * 30} 60 60)"/>`).join('')}
      <text x="60" y="84" text-anchor="middle" font-size="7" font-family="Segoe UI, sans-serif" fill="#56606b">${esc(ctx.D.person.location.split(',')[0] ?? '')}</text>
      <line class="h" x1="60" y1="62" x2="60" y2="34" stroke="#1d2228" stroke-width="4" stroke-linecap="round"/><line class="m" x1="60" y1="64" x2="60" y2="22" stroke="#1d2228" stroke-width="3" stroke-linecap="round"/><line class="s" x1="60" y1="68" x2="60" y2="18" stroke="#c8291d" stroke-width="1.2" stroke-linecap="round"/><circle cx="60" cy="60" r="3" fill="#c8291d"/></svg></section>
    <section class="wsb-g wsb-show" aria-label="${fr ? 'Diaporama' : 'Slide Show'}"><button type="button" class="wsb-pic"><img alt=""></button><div class="wsb-bar"><button type="button" data-d="-1" aria-label="${fr ? 'Précédente' : 'Previous'}">‹</button><span></span><button type="button" data-d="1" aria-label="${fr ? 'Suivante' : 'Next'}">›</button></div></section>
    <section class="wsb-g wsb-cpu" aria-label="${fr ? 'Indicateur du processeur' : 'CPU Meter'}"><svg viewBox="0 0 130 74" aria-hidden="true"><defs><radialGradient id="wsbg" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#3a4048"/><stop offset="1" stop-color="#0b0d10"/></radialGradient></defs>
      <rect x="1" y="1" width="128" height="72" rx="10" fill="#c8ced6" stroke="#59616b"/>
      <circle cx="44" cy="40" r="30" fill="url(#wsbg)" stroke="#8a929c" stroke-width="2"/><circle cx="100" cy="46" r="22" fill="url(#wsbg)" stroke="#8a929c" stroke-width="2"/>
      <path d="M22 54a26 26 0 0 1 44 0" fill="none" stroke="#3a3f46" stroke-width="3"/><path d="M84 58a19 19 0 0 1 32 0" fill="none" stroke="#3a3f46" stroke-width="3"/>
      <line class="n1" x1="44" y1="40" x2="44" y2="16" stroke="#e8372a" stroke-width="2" stroke-linecap="round"/><line class="n2" x1="100" y1="46" x2="100" y2="29" stroke="#e8372a" stroke-width="2" stroke-linecap="round"/>
      <text class="t1" x="44" y="62" text-anchor="middle" font-size="8" fill="#9fe870" font-family="Segoe UI, sans-serif"></text><text class="t2" x="100" y="64" text-anchor="middle" font-size="7" fill="#9fe870" font-family="Segoe UI, sans-serif"></text></svg></section>
    <section class="wsb-g wsb-note" aria-label="${fr ? 'Notes' : 'Notes'}"><textarea spellcheck="false" aria-label="${fr ? 'Notes' : 'Notes'}"></textarea></section>`;
  desk.insertBefore(el, desk.querySelector('.xp-windows'));
  ctx.root.classList.add('w-sb');
  dispatchEvent(new Event('resize'));

  // the clock
  const hand = (c: string) => el.querySelector(`.wsb-clock .${c}`) as SVGElement;
  const tick = () => { const d = winDate(); hand('h').setAttribute('transform', `rotate(${(d.getHours() % 12) * 30 + d.getMinutes() / 2} 60 60)`); hand('m').setAttribute('transform', `rotate(${d.getMinutes() * 6} 60 60)`); hand('s').setAttribute('transform', `rotate(${d.getSeconds() * 6} 60 60)`); };
  tick();
  // the slideshow of the projects
  const shows = ctx.D.projects.filter((p) => p.thumb || p.cover);
  let k = Math.floor(Math.random() * Math.max(1, shows.length));
  const img = el.querySelector('.wsb-pic img') as HTMLImageElement, cap = el.querySelector('.wsb-bar span') as HTMLElement;
  const show = (d = 0) => { if (!shows.length) return; k = (k + d + shows.length) % shows.length; const p = shows[k]; img.src = p.cover || p.thumb; cap.textContent = p.name; (el.querySelector('.wsb-pic') as HTMLElement).title = p.name; };
  show();
  el.querySelector('.wsb-bar')!.addEventListener('click', (e) => { const d = Number((e.target as HTMLElement).closest<HTMLElement>('[data-d]')?.dataset.d ?? 0); if (d) show(d); });
  el.querySelector('.wsb-pic')!.addEventListener('click', () => { if (shows[k]) ctx.open(`project:${shows[k].slug}`); });
  // the CPU meter: the processor and the memory, needles that breathe
  let cpu = 12, mem = 38;
  const meter = () => {
    cpu = Math.max(3, Math.min(97, cpu + (Math.random() - 0.5) * 24 + (ctx.wm()?.list().length ?? 0) * 0.8));
    mem = Math.max(20, Math.min(90, 30 + (ctx.wm()?.list().length ?? 0) * 6 + Math.random() * 4));
    (el.querySelector('.wsb-cpu .n1') as SVGElement).setAttribute('transform', `rotate(${-120 + cpu * 2.4} 44 40)`);
    (el.querySelector('.wsb-cpu .n2') as SVGElement).setAttribute('transform', `rotate(${-120 + mem * 2.4} 100 46)`);
    (el.querySelector('.wsb-cpu .t1') as SVGElement).textContent = `${Math.round(cpu)}%`;
    (el.querySelector('.wsb-cpu .t2') as SVGElement).textContent = `${Math.round(mem)}%`;
  };
  meter();
  // the notes
  const note = el.querySelector('.wsb-note textarea') as HTMLTextAreaElement;
  try { note.value = localStorage.getItem(NOTE_KEY) ?? (fr ? 'À voir :\n– The Landlord\n– Au centre du bureau :\n  Windows Update, ePS5e,\n  Hackintosh' : 'To see:\n– The Landlord\n– Middle of the desktop:\n  Windows Update, ePS5e,\n  Hackintosh'); } catch {}
  note.addEventListener('input', () => { try { localStorage.setItem(NOTE_KEY, note.value); } catch {} });

  timers.forEach(clearInterval);
  timers = [window.setInterval(tick, 1000), window.setInterval(() => show(1), 7000), window.setInterval(meter, 1500)];

  const close = () => { timers.forEach(clearInterval); timers = []; el.remove(); ctx.root.classList.remove('w-sb'); dispatchEvent(new Event('resize')); };
  el.querySelector('.wsb-x')!.addEventListener('click', () => { setSet({ sidebar: false }); close(); });
  el.querySelector('.wsb-add')!.addEventListener('click', () => ctx.open('gadgetsinfo'));
  el.addEventListener('contextmenu', (e) => {
    if ((e.target as HTMLElement).closest('textarea')) return;
    e.preventDefault();
    e.stopPropagation();
    popup([
      { label: fr ? 'Ajouter des gadgets…' : 'Add Gadgets…', action: () => ctx.open('gadgetsinfo') },
      { sep: true },
      { label: fr ? 'Propriétés' : 'Properties', disabled: true },
      { label: fr ? 'Fermer le volet Windows' : 'Close Sidebar', action: () => { setSet({ sidebar: false }); close(); } },
    ], e.clientX, e.clientY, ctx.root);
  });
  // a window the sidebar lives under: when the session ends it goes with the desktop
  new MutationObserver((_, o) => { if (!el.isConnected) { timers.forEach(clearInterval); timers = []; ctx.root.classList.remove('w-sb'); o.disconnect(); } }).observe(ctx.root, { childList: true });
  return el;
}

/** « Ajouter des gadgets »: the gallery, with the four gadgets of this Sidebar (the others are for another day). */
export async function gadgetsGallery(ctx: Ctx) {
  const { msgbox } = await import('../dialogs');
  const fr = ctx.D.lang === 'fr';
  msgbox(ctx.wm(), ctx.S, {
    title: fr ? 'Galerie de gadgets' : 'Gadget Gallery', icon: 'info',
    text: fr ? 'Les gadgets de ce volet : Horloge, Diaporama (les projets), Indicateur du processeur, Notes.\n\nLes autres gadgets en ligne ne sont plus disponibles.' : 'This Sidebar’s gadgets: Clock, Slide Show (the projects), CPU Meter, Notes.\n\nThe other online gadgets are no longer available.',
  });
}
