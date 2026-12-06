// « Visionneuse d'images et de télécopies Windows »: a project's screenshots one by one, previous / next,
// best fit or actual size, slide show, and the filmstrip of every picture below.
import { iconImg } from '../icons';
import type { Ctx, XProject } from '../types';
import type { WM } from '../wm';

export function openViewer(wm: WM, ctx: Ctx, p: XProject, start = 0) {
  const fr = ctx.D.lang === 'fr';
  const appName = fr ? 'Visionneuse d’images et de télécopies Windows' : 'Windows Picture and Fax Viewer';
  let i = Math.min(Math.max(0, start), p.gallery.length - 1);
  let fit = true;
  let show = 0;
  const existing = wm.get(`viewer:${p.slug}`) as (ReturnType<typeof wm.open> & { goTo?: (k: number) => void }) | undefined;
  if (existing) { existing.goTo?.(i); wm.focus(existing); return existing; }
  const win = wm.open({
    id: `viewer:${p.slug}`,
    title: `${p.name} - ${appName}`,
    icon: 'image',
    width: 820,
    height: 600,
    minWidth: 320,
    cls: 'xw-viewer',
    onClose: () => clearInterval(show),
    build: (body, w) => {
      body.innerHTML = `
        <div class="xv-stage"><img alt="" decoding="async"></div>
        <div class="xv-strip"${p.gallery.length > 1 ? '' : ' hidden'}>${p.gallery.map((g, k) => `<button type="button" data-k="${k}" title="${k + 1}"><img src="${g.src}" srcset="${g.srcset}" sizes="120px" alt="" loading="lazy" decoding="async"></button>`).join('')}</div>
        <div class="xv-bar">
          <button type="button" class="xv-b" data-a="prev" title="${fr ? 'Image précédente' : 'Previous Image'}">${iconImg('back', 22)}</button>
          <button type="button" class="xv-b" data-a="next" title="${fr ? 'Image suivante' : 'Next Image'}">${iconImg('fwd', 22)}</button>
          <i class="xv-sep"></i>
          <button type="button" class="xv-b xv-t" data-a="fit" title="${fr ? 'Ajuster / taille réelle' : 'Best Fit / Actual Size'}">1:1</button>
          <button type="button" class="xv-b xv-t" data-a="show" title="${fr ? 'Démarrer le diaporama' : 'Start Slide Show'}">▶</button>
          <button type="button" class="xv-b xv-t on" data-a="strip" title="${fr ? 'Pellicule' : 'Filmstrip'}" aria-pressed="true">▤</button>
          <span class="xv-n"></span>
        </div>`;
      const img = body.querySelector('img') as HTMLImageElement;
      const stage = body.querySelector('.xv-stage') as HTMLElement;
      const n = body.querySelector('.xv-n') as HTMLElement;
      const paint = () => {
        const g = p.gallery[i];
        img.srcset = g.srcset;
        img.sizes = fit ? '(max-width: 700px) 100vw, 820px' : `${g.w}px`;
        img.src = g.src;
        img.width = g.w;
        img.height = g.h;
        stage.classList.toggle('fit', fit);
        n.textContent = `${i + 1} / ${p.gallery.length}`;
        body.querySelectorAll('.xv-strip button').forEach((b, k) => b.classList.toggle('on', k === i));
        body.querySelector('.xv-strip .on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
        w.setTitle(`${p.name} (${i + 1}) - ${appName}`);
      };
      const step = (d: number) => { i = (i + d + p.gallery.length) % p.gallery.length; paint(); };
      (w as typeof w & { goTo?: (k: number) => void }).goTo = (k: number) => { i = k; paint(); };
      body.addEventListener('click', (e) => {
        const k = (e.target as HTMLElement).closest<HTMLElement>('.xv-strip [data-k]')?.dataset.k;
        if (k) { i = Number(k); paint(); return; }
        const a = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
        if (a === 'strip') {
          const strip = body.querySelector('.xv-strip') as HTMLElement;
          const btn = body.querySelector('[data-a="strip"]') as HTMLElement;
          strip.hidden = !strip.hidden || p.gallery.length < 2;
          btn.classList.toggle('on', !strip.hidden);
          btn.setAttribute('aria-pressed', String(!strip.hidden));
          return;
        }
        if (a === 'prev') step(-1);
        else if (a === 'next') step(1);
        else if (a === 'fit') { fit = !fit; paint(); }
        else if (a === 'show') {
          // the slide show answers at once: next picture now, the button turns into « Arrêter »
          const b = body.querySelector<HTMLElement>('[data-a="show"]')!;
          if (show) { clearInterval(show); show = 0; }
          else { step(1); show = window.setInterval(() => step(1), 3000); }
          b.textContent = show ? '■' : '▶';
          b.title = show ? (fr ? 'Arrêter le diaporama' : 'Stop Slide Show') : (fr ? 'Démarrer le diaporama' : 'Start Slide Show');
          b.classList.toggle('on', !!show);
        }
      });
      w.el.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      });
      paint();
    },
  });
  return win;
}
