// Small helpers shared by the XP programs.
export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** A decorative menu bar (Fichier, Édition…). */
export const menubar = (items: string[]) => `<div class="xw-menu">${items.map((m) => `<span>${esc(m)}</span>`).join('')}</div>`;

/** XP property-sheet tabs. `panes` are HTML strings; returns markup, then call `wireTabs(root)`. */
export const tabs = (labels: string[], panes: string[]) =>
  `<div class="xtabs" role="tablist">${labels.map((l, i) => `<button type="button" role="tab" class="xtab${i === 0 ? ' on' : ''}" data-tab="${i}" aria-selected="${i === 0}">${esc(l)}</button>`).join('')}</div>
   <div class="xtab-panes">${panes.map((p, i) => `<div class="xtab-pane" data-pane="${i}"${i === 0 ? '' : ' hidden'}>${p}</div>`).join('')}</div>`;

export function wireTabs(root: HTMLElement, onChange?: (i: number) => void) {
  root.querySelectorAll<HTMLElement>('[data-tab]').forEach((t) =>
    t.addEventListener('click', () => {
      const i = Number(t.dataset.tab);
      root.querySelectorAll<HTMLElement>('[data-tab]').forEach((x) => { x.classList.toggle('on', x === t); x.setAttribute('aria-selected', String(x === t)); });
      root.querySelectorAll<HTMLElement>('[data-pane]').forEach((p) => (p.hidden = Number(p.dataset.pane) !== i));
      onChange?.(i);
    }),
  );
}

export const fmtTime = (s: number) => {
  if (!isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60), r = Math.floor(s % 60);
  return `${m}:${String(r).padStart(2, '0')}`;
};

/** Find a project by a loose name: « oiia », « landlord manager », « dar3d »… */
export function findProject<T extends { slug: string; name: string }>(list: T[], q: string): T | undefined {
  const n = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const k = n(q);
  if (!k) return undefined;
  return list.find((p) => n(p.slug) === k || n(p.name) === k) ?? list.find((p) => n(p.slug).includes(k) || n(p.name).includes(k));
}

/** Windows XP lives in 2005: the real day and time, that year (the system's year in registry.ts). */
export const XP_YEAR = 2005;
export function xpDate(d = new Date()) { const x = new Date(d); x.setFullYear(XP_YEAR); return x; }
