// A video of a project. It remembers its volume from one video to the next, and from one visit to the next.
import type { Clip } from '../types';
import { depart } from '../core/motion';
import { el, esc, focusOn, icon, remember, t } from '../core/dom';

const KEY = 'studio:lecteur';
const voice = (() => { try { return { volume: 1, muted: false, ...JSON.parse(remember.get(KEY) ?? '{}') }; } catch { return { volume: 1, muted: false }; } })();

/** `instead`: what to show when the video cannot be read. `began`: it really plays. */
export function player(stage: HTMLElement, clip: Clip, play: boolean, instead: () => void, began: () => void) {
  const box = el('div', { className: 'player' });
  const video = el('video', { playsInline: true, preload: 'none', poster: clip.poster, src: clip.url, volume: voice.volume, muted: voice.muted });
  video.setAttribute('aria-label', clip.title);
  const start = el('button', { type: 'button', id: 'start', innerHTML: `${icon('play')}<span>${t.sheet.playVideo}</span>` });
  start.setAttribute('aria-label', `${t.sheet.read} · ${clip.title}`);
  const launch = () => {
    const had = document.activeElement === start;
    depart(start, { scale: 1.25 });
    start.remove();
    video.controls = true;
    if (had) focusOn(video);
    video.play().catch((e) => { if (e.name === 'NotAllowedError' && video.isConnected) { video.controls = false; box.append(start); } });
  };
  start.onclick = launch;
  video.addEventListener('playing', began, { once: true });
  box.append(video, start);
  stage.append(box);
  video.onvolumechange = () => { Object.assign(voice, { volume: video.volume, muted: video.muted }); remember.set(KEY, JSON.stringify(voice)); };
  video.onerror = () => {
    if (!video.isConnected) return;
    stage.innerHTML = `<div class="unavailable">${esc(t.sheet.noVideo)} <button type="button" class="act" id="instead">${t.sheet.seeShots}</button></div>`;
    stage.querySelector<HTMLElement>('#instead')!.onclick = instead;
  };
  if (play) launch();
}
