// The menu bars of every window (Fichier, Édition, Affichage, Favoris, Outils, ?…) open real menus, as on XP.
// Programs that have their own menus (Paint, Internet Explorer's Favoris / Outils, Démineur, Calculatrice) mark
// those entries as buttons or with data-menu and keep them; every plain entry gets one of the menus below.
// A menu name this file does not know lists the window's own buttons, so it is never empty.
import { popup, type MenuItem } from './menu';
import type { Ctx } from './types';
import type { Win } from './wm';

export function initMenubars(root: HTMLElement, ctx: Ctx) {
  const fr = ctx.D.lang === 'fr';
  const P = ctx.D.person;
  const L = fr
    ? { print: 'Imprimer…', close: 'Fermer', undo: 'Annuler', cut: 'Couper', copy: 'Copier', paste: 'Coller', all: 'Sélectionner tout', status: 'Barre d’état', refresh: 'Actualiser', max: 'Agrandir la fenêtre', projects: 'Mes projets', sky: 'Le Skyblog de MMC', folderOpts: 'Options des dossiers…', control: 'Panneau de configuration', update: 'Windows Update', helpTopics: 'Aide et support', about: 'À propos de Windows', wrap: 'Retour automatique à la ligne', font: 'Police…', newMsg: 'Nouveau message' }
    : { print: 'Print…', close: 'Close', undo: 'Undo', cut: 'Cut', copy: 'Copy', paste: 'Paste', all: 'Select All', status: 'Status Bar', refresh: 'Refresh', max: 'Maximize Window', projects: 'My Projects', sky: 'MMC’s Skyblog', folderOpts: 'Folder Options…', control: 'Control Panel', update: 'Windows Update', helpTopics: 'Help and Support', about: 'About Windows', wrap: 'Word Wrap', font: 'Font…', newMsg: 'New Message' };

  /** The window's own visible buttons, as menu entries (used for « Action », « Message », « Graveur »…). */
  const mirror = (w: Win): MenuItem[] =>
    [...w.body.querySelectorAll<HTMLButtonElement>('.xw-tools button, .xbtn, .xtb, [data-tab], .lw-tabs button')]
      .filter((b) => b.offsetParent !== null && (b.textContent || '').trim())
      .filter((b, i, a) => a.findIndex((x) => x.textContent!.trim() === b.textContent!.trim()) === i)
      .slice(0, 10)
      .map((b) => ({ label: b.textContent!.trim().replace(/\s+/g, ' '), disabled: b.disabled, action: () => b.click() }));

  const selectAll = (w: Win) => {
    const field = w.body.querySelector<HTMLTextAreaElement | HTMLInputElement>('textarea, input[type="text"], input:not([type])');
    if (field) { field.focus(); field.select(); return; }
    const s = getSelection();
    s?.selectAllChildren(w.body.querySelector('.xw-doc, .xe-view, .xw-body > :not(.xw-menu):not(.xw-tools)') ?? w.body);
  };

  const menuFor = (name: string, w: Win): MenuItem[] => {
    const n = name.toLowerCase().replace(/[?]/, 'help');
    const status = w.body.querySelector<HTMLElement>('.xw-status');
    const area = w.body.querySelector<HTMLTextAreaElement>('textarea');
    if (/^(fichier|file)$/.test(n)) return [{ label: L.print, disabled: true }, { sep: true }, { label: L.close, action: () => w.close() }];
    if (/^(édition|edit)$/.test(n)) return [{ label: L.undo, disabled: true }, { sep: true }, { label: L.cut, disabled: true }, { label: L.copy, disabled: true }, { label: L.paste, disabled: true }, { sep: true }, { label: L.all, action: () => selectAll(w) }];
    if (/^(affichage|view)$/.test(n))
      return [
        ...(status ? [{ label: `${status.hidden ? '' : '✓ '}${L.status}`, action: () => { status.hidden = !status.hidden; } }] : []),
        { label: L.refresh, action: () => w.body.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 220 }) },
        { sep: true },
        { label: L.max, action: () => (w.el.querySelector('.xw-max') as HTMLElement | null)?.click(), disabled: !w.el.querySelector('.xw-max') },
      ];
    if (/^(favoris|favorites)$/.test(n))
      return [
        { label: L.projects, icon: 'projects', action: () => ctx.open('folder:projects') },
        { sep: true },
        { label: 'LinkedIn', icon: 'globe', action: () => ctx.open(`url:${P.linkedin}`) },
        { label: 'GitHub', icon: 'globe', action: () => ctx.open(`url:${P.github}`) },
        { label: L.sky, icon: 'ie', action: () => ctx.open('ie:http://mmc-le-bogoss-du-code.skyblog.com/') },
      ];
    if (/^(outils|tools)$/.test(n)) return [{ label: L.folderOpts, icon: 'folderOpts', action: () => ctx.open('folderopts') }, { label: L.control, icon: 'control', action: () => ctx.open('control') }, { sep: true }, { label: L.update, icon: 'update', action: () => ctx.open('update') }];
    if (/^(format)$/.test(n) && area) return [{ label: `${area.wrap === 'off' ? '' : '✓ '}${L.wrap}`, action: () => { area.wrap = area.wrap === 'off' ? 'soft' : 'off'; } }, { label: L.font, disabled: true }];
    if (/^(help|aide)$/.test(n)) return [{ label: L.helpTopics, icon: 'help', action: () => ctx.open('help') }, { sep: true }, { label: L.about, icon: 'computer', action: () => ctx.open('about') }];
    const own = mirror(w);
    return own.length ? own : [{ label: L.close, action: () => w.close() }];
  };

  root.addEventListener('click', (e) => {
    const sp = (e.target as HTMLElement).closest<HTMLElement>('.xw-menu > span:not([data-menu])');
    if (!sp || !sp.textContent?.trim()) return;
    const w = ctx.wm().list().find((x) => x.el.contains(sp));
    if (!w) return;
    e.stopPropagation();
    const r = sp.getBoundingClientRect();
    sp.classList.add('open');
    popup(menuFor(sp.textContent.trim(), w), r.left, r.bottom, root, { onClose: () => sp.classList.remove('open') });
  });
}
