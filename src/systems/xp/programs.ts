// « Tous les programmes », shared by every Start menu (XP's cascade, Vista's and 7's tree, 11's « Toutes les
// applications »): the projects by shelf, the accessories, the games, the programs of the era, and each version's own.
import { PROFILE_SHELF } from './desktop';
import type { MenuItem } from './menu';
import type { Ctx, XProject } from './types';
import { MSG_ICON, P2P, V, YT_URL } from './win';

const projItem = (ctx: Ctx, p: XProject): MenuItem => ({ label: p.name, icon: p.icon, action: () => ctx.open(`project:${p.slug}`) });

export function programsMenu(ctx: Ctx): MenuItem[] {
  const { S, D } = ctx;
  const fr = D.lang === 'fr';
  // « Projets »: one folder per shelf (the logon account's shelf first), then « Archives » in the order of the years
  const first = PROFILE_SHELF[ctx.profile];
  const shelfMenu = (id: string) => (D.shelves.find((s) => s.id === id)?.slugs ?? []).map((s) => ctx.bySlug(s)).filter((p): p is XProject => !!p).map((p) => projItem(ctx, p));
  const shelves = D.shelves.filter((s) => s.id !== 'classics').sort((a, b) => Number(b.id === first) - Number(a.id === first));
  const tour = V.xp ? (fr ? 'Visite guidée de MMC XP' : 'Tour MMC XP') : (fr ? 'Visite guidée' : 'Guided tour');
  return [
    { label: S.projects, icon: 'folder', sub: shelves.map((sh) => ({ label: sh.group, icon: 'folder', sub: shelfMenu(sh.id) })) },
    { label: S.archives, icon: 'folder', sub: shelfMenu('classics') },
    { sep: true },
    { label: S.accessories, icon: 'folder', sub: [
      { label: fr ? 'Outils système' : 'System Tools', icon: 'folder', sub: [
        { label: fr ? 'Défragmenteur de disque' : 'Disk Defragmenter', icon: 'defrag', action: () => ctx.open('defrag') },
        { label: fr ? 'Gestionnaire des tâches' : 'Task Manager', icon: 'perf', action: () => ctx.open('taskmgr') },
        { label: fr ? 'Informations système' : 'System Information', icon: 'sysinfo', action: () => ctx.open('sysprops') },
        { label: fr ? 'Restauration du système' : 'System Restore', icon: 'sysrestore', action: () => ctx.open('sysrestore') },
      ] },
      { sep: true },
      { label: fr ? 'Calculatrice' : 'Calculator', icon: 'calc', action: () => ctx.open('calc') },
      { label: S.cmd, icon: 'cmd', action: () => ctx.open('cmd') },
      { label: S.notepad, icon: 'notepad', action: () => ctx.open('notepad') },
      { label: 'Paint', icon: 'paint', action: () => ctx.open('paint') },
      { label: 'WordPad', icon: 'wordpad', action: () => ctx.open('wordpad') },
      { label: fr ? (V.eleven ? 'Explorateur de fichiers' : 'Explorateur Windows') : (V.eleven ? 'File Explorer' : 'Windows Explorer'), icon: 'explorer', action: () => ctx.open('folder:projects') },
      { label: tour, icon: 'tour', action: () => ctx.open('tour') },
    ] },
    { label: 'Boot Camp', icon: 'folder', sub: [
      { label: fr ? 'Redémarrer sous macOS' : 'Restart in macOS', icon: 'bootcamp', action: () => ctx.open('bootcamp') },
      { label: fr ? 'Panneau de configuration Boot Camp' : 'Boot Camp Control Panel', icon: 'bootcamp', action: () => ctx.open('bootcampcp') },
    ] },
    { label: S.games, icon: 'folder', sub: [
      { label: S.minesweeper, icon: 'mine', action: () => ctx.open('minesweeper') },
      { label: S.solitaire, icon: 'cards', action: () => ctx.open('solitaire') },
      { label: fr ? 'Flipper MMC' : 'MMC Pinball', icon: 'pinball', action: () => ctx.open('pinball') },
      { label: 'ePS5e', icon: 'emu', action: () => ctx.open('emu') },
    ] },
    { sep: true },
    { label: S.ie, icon: 'ie', action: () => ctx.open('ie') },
    { label: S.wmp, icon: 'wmp', action: () => ctx.open('wmp') },
    { label: S.msn, icon: MSG_ICON, action: () => ctx.open('msn') },
    ...(V.fb ? [{ label: 'YouTube', icon: 'youtube', action: () => ctx.open(`ie:${YT_URL}`) }] : []),
    { label: S.winamp, icon: 'winamp', action: () => ctx.open('winamp') },
    { label: 'Outlook Express', icon: 'outlook', action: () => ctx.open('outlook') },
    { label: 'Nero Burning ROM', icon: 'nero', action: () => ctx.open('nero') },
    { label: P2P.name, icon: P2P.icon, action: () => ctx.open('p2p') },
    ...(V.vista ? [{ label: fr ? 'Volet Windows' : 'Windows Sidebar', icon: 'flip', action: () => ctx.open('gadgets') }] : []),
    ...(V.eleven ? [{ label: fr ? 'Paramètres' : 'Settings', icon: 'settings', action: () => ctx.open('settings') }] : []),
    ...(V.aero ? [{ label: 'Windows Anytime Upgrade', icon: 'anytime', action: () => ctx.open('anytime') }] : []),
    { label: 'Windows Update', icon: 'update', action: () => ctx.open('update') },
    { sep: true },
    { label: S.about, icon: 'computer', action: () => ctx.open('about') },
  ];
}
