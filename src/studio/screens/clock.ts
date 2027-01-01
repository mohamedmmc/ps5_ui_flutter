// The time in Tunis, on the locked Mac and under the desk.
import { $, D } from '../core/dom';

const locale = D.lang === 'fr' ? 'fr-FR' : 'en-GB', timeZone = 'Africa/Tunis';
export const dateHere = () => new Intl.DateTimeFormat(locale, { timeZone, weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
export const timeHere = () => new Intl.DateTimeFormat(locale, { timeZone, hour: '2-digit', minute: '2-digit' }).format(new Date());
const watching: (() => void)[] = [() => ($('#clock').textContent = timeHere())];
export function onMinute(show: () => void) { watching.push(show); show(); }
export function initClock() {
  const all = () => watching.forEach((f) => f());
  all();
  setInterval(all, 10000);
}
