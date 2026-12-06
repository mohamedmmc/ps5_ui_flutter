// Yellow XP tooltips: any element of the XP root with a title shows it after a short hover, near the pointer,
// instead of the browser's own tooltip.
import { zoom } from './settings';

export function initTips(root: HTMLElement) {
  const tip = document.createElement('div');
  tip.className = 'xp-tip';
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;
  root.appendChild(tip);
  let timer = 0;
  let owner: HTMLElement | null = null;
  let pos = { x: 0, y: 0 };
  const hide = () => {
    clearTimeout(timer);
    tip.hidden = true;
    if (owner?.dataset.tip) { owner.title = owner.dataset.tip; delete owner.dataset.tip; }
    owner = null;
  };
  root.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse') return;
    pos = { x: e.clientX, y: e.clientY };
    const el = (e.target as HTMLElement).closest<HTMLElement>('[title]');
    if (!el || el === owner || !el.title) return;
    hide();
    owner = el;
    el.dataset.tip = el.title;
    el.removeAttribute('title');
    timer = window.setTimeout(() => {
      if (!owner) return;
      tip.textContent = owner.dataset.tip ?? '';
      tip.hidden = false;
      const z = zoom();
      const r = root.getBoundingClientRect();
      let x = (pos.x - r.left) / z + 2, y = (pos.y - r.top) / z + 20;
      const w = tip.offsetWidth, h = tip.offsetHeight;
      if (x + w > root.clientWidth - 4) x = root.clientWidth - w - 4;
      if (y + h > root.clientHeight - 4) y = (pos.y - r.top) / z - h - 6;
      tip.style.left = `${x}px`;
      tip.style.top = `${y}px`;
      // XP tooltips fade away on their own after a few seconds
      timer = window.setTimeout(hide, 5000);
    }, 650);
  });
  root.addEventListener('pointermove', (e) => { pos = { x: e.clientX, y: e.clientY }; }, { passive: true });
  root.addEventListener('pointerout', (e) => {
    if (!owner) return;
    const to = e.relatedTarget as Node | null;
    if (to && owner.contains(to)) return;
    hide();
  });
  root.addEventListener('pointerdown', hide, true);
  addEventListener('keydown', hide, true);
}
