// The header and the corners of the page: the « fun » mode, the sounds, the full screen.
import { $, $$, icon, notice, t } from '../core/dom';
import { enter } from '../core/route';
import { toggleSound } from '../core/sound';
import { resize } from '../scene/stage';
import type { SystemId } from '../../systems/registry';
import { menu } from './menu';

export function initHeader() {
  // The systems are links to their own pages, so they open in a new tab too; a plain click walks into the screen.
  const m = menu($('#funBtn'), $('#fun'));
  $$<HTMLAnchorElement>('#fun a').forEach((a) => (a.onclick = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    m.close();
    enter({ v: 'system', id: a.dataset.system as SystemId });
  }));
  $$('[data-sound]').forEach((b) => (b.onclick = toggleSound));

  const full = $('#full');
  full.onclick = async () => {
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); } catch { notice(t.fullNone); }
  };
  full.hidden = !document.fullscreenEnabled;
  document.addEventListener('fullscreenchange', () => {
    const on = !!document.fullscreenElement;
    full.innerHTML = icon(on ? 'small' : 'big');
    full.title = on ? t.fullLeave : t.full;
    full.setAttribute('aria-label', full.title);
    resize();
  });
}
