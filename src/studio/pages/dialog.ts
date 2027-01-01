// The window every page of the studio opens in: the projects, a project, about, contact, help.
import { $, focusOn, panel } from '../core/dom';
import { here, up } from '../core/route';
import { tone } from '../core/sound';
import { hideTip } from '../scene/hotspots';
import { invalidate } from '../scene/stage';
import { visiting } from '../screens/portal';
import { closeMenus } from '../ui/menu';
import { focusIcon, inDock } from '../ui/dock';

const body = $('#inside');
let leave: (() => void) | null = null;
/** What has to stop when this page goes away, whatever replaces it. */
export const onLeave = (f: () => void) => { leave = f; };
function end() { const f = leave; leave = null; f?.(); }

/** Shows a page in the window, in place of the one that was there. */
export function show(kind: string, html: string) {
  end();
  closeMenus();
  hideTip();
  panel.removeAttribute('aria-label');
  body.innerHTML = html;
  panel.className = kind;
  body.scrollTop = 0;
  if (!panel.open) { panel.showModal(); tone(527); } else if (kind !== 'project') focusOn($('#exit'));
}
export function initDialog() {
  $('#exit').onclick = () => up('desk');
  panel.onclick = (e) => {
    if (e.target !== panel || !e.detail) return;
    const b = panel.getBoundingClientRect();
    if (e.clientX < b.x || e.clientX > b.right || e.clientY < b.y || e.clientY > b.bottom) up('desk');
  };
  // Android's Back button asks the dialog to close: that is one level up, like everywhere else.
  panel.addEventListener('cancel', (e) => { if (e.target === panel) { e.preventDefault(); up(); } });
  panel.addEventListener('close', () => {
    if (panel.open) return;
    end();
    body.replaceChildren();
    tone(291);
    invalidate();
    if (!['desk', 'system', 'wallpapers'].includes(here().v)) up('desk');
    const at = document.activeElement as HTMLElement | null;
    if (!visiting() && (at === document.body || inDock().includes(Number(at?.dataset.icon)))) focusIcon();
  });
}
