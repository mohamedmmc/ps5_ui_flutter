// Each system's mark, redrawn: XP's waving flag, Vista's black orb, 7's blue orb, 11's four panes, the apple, a gamepad.
import type { SystemId } from './registry';

const FLAG = '<path d="M9 14.5C18.5 8.5 30 8 44.5 13.5L40 44C27 38.6 16.5 39 4.5 45z" fill="#f25022"/><path d="M49 15.5C61 20.5 75 21 93.5 13.5L89 45C72.5 51.5 58.5 50.5 44.8 46z" fill="#7fba00"/><path d="M4 49.5C16 43.6 27 43.3 39.4 48.5L35 80C23 74.6 12 75 -0.4 81z" fill="#00a4ef"/><path d="M44.2 50.5C57 55 71 56 88.4 49.5L84 81C67 87.5 52.6 86.5 39.8 82z" fill="#ffb900"/>';
const orb = (a: string, b: string) => `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="${a}" stroke="${b}" stroke-width="5"/><path d="M14 46a36 30 0 0 1 72 0z" fill="#fff" opacity=".28"/><g transform="translate(27 29) scale(.47)">${FLAG}</g></svg>`;
export const MARK: Record<SystemId, string> = {
  xp: `<svg viewBox="0 0 100 92" aria-hidden="true">${FLAG}</svg>`,
  vista: orb('#14202c', '#8fb8d6'),
  seven: orb('#2f6fb3', '#bfe0ff'),
  eleven: '<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="#3a9bf0"><rect x="6" y="6" width="42" height="42" rx="3"/><rect x="52" y="6" width="42" height="42" rx="3"/><rect x="6" y="52" width="42" height="42" rx="3"/><rect x="52" y="52" width="42" height="42" rx="3"/></g></svg>',
  mac: '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 27C44 23 36 20 28 21C12 23 4 36 4 52C4 72 16 94 28 96C35 97 40 93 50 93C60 93 65 97 72 96C82 94 90 80 94 70C84 65 78 56 79 46C80 38 85 32 90 29C84 22 76 20 70 21C62 21 56 24 50 27ZM50 22C49 12 56 4 66 2C67 12 60 20 50 22Z" fill="currentColor"/></svg>',
  console: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.4 5.5h9.2c3.8 0 4.4 3.5 5.2 7.9 1 6.4-1.9 6.7-4.3 4.2L15 15H9l-2.5 2.6C4 20 1.2 19.8 2.2 13.4 3 9 3.6 5.5 7.4 5.5Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M5.4 10.7h4M7.4 8.7v4M15.1 11.7h.2m2-2h.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
};
