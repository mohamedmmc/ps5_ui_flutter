// A tiny shared state between XP programs: what Winamp is playing right now (MSN shows it as « Écoute : … »).
let now = '';
export const nowPlaying = () => now;
export function setNowPlaying(title: string) {
  now = title;
  dispatchEvent(new CustomEvent('xp-nowplaying', { detail: title }));
}
