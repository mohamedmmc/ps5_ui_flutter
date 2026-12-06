// The clock's year (Date and Time on XP, Vista and 7; Settings › Time on 11): OK travels through the time tunnel to
// the Windows of that year (registry.ts: the latest one already out), or to the console from 2026.
import { msgbox } from '../dialogs';
import { getSet } from '../settings';
import type { Ctx } from '../types';
import { SYS_NAME, V, WIN } from '../win';
import { systemForYear, WINDOWS, yearOf } from '../../registry';

export async function travelToYear(ctx: Ctx, y: number, origin?: DOMRect | null) {
  const fr = ctx.D.lang === 'fr';
  const to = systemForYear(y);
  if (!to) {
    msgbox(ctx.wm(), ctx.S, {
      title: fr ? 'Date et heure' : 'Date and Time', icon: 'info',
      text: fr
        ? `Aucun système n’est installé pour ${y}.\n\n${WINDOWS.map((w) => `${SYS_NAME[w]} arrive en ${yearOf(w)}`).join(', ')}, la console en ${yearOf('console')}.`
        : `No system is installed for ${y}.\n\n${WINDOWS.map((w) => `${SYS_NAME[w]} arrives in ${yearOf(w)}`).join(', ')}, the console in ${yearOf('console')}.`,
    });
    return;
  }
  if (to === WIN) return;
  const name = to === 'console' ? (fr ? 'la console' : 'the console') : SYS_NAME[to];
  const [{ timeTunnel, TINTS }, { bootInto }] = await Promise.all([import('../../tunnel'), import('../../registry')]);
  await timeTunnel({
    from: V.year, to: y,
    tint: TINTS[to],
    origin,
    behind: [...ctx.root.querySelectorAll('.xp-desk, .xp-taskbar')],
    sound: getSet().sounds !== 'none',
    label: fr ? `Voyage de ${V.year} à ${y}, vers ${name}` : `Travelling from ${V.year} to ${y}, to ${name}`,
  });
  bootInto(to, { resume: true });
}
