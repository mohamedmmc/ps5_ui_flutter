// The page: its data, and the few helpers everything uses to read and write it.
import type { Shot, StudioData } from '../types';
import { TEXTS } from '../texts';

export const $ = <E extends HTMLElement = HTMLElement>(s: string, root: ParentNode = document) => root.querySelector(s) as E;
export const $$ = <E extends HTMLElement = HTMLElement>(s: string, root: ParentNode = document) => [...root.querySelectorAll<E>(s)];
export const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}): HTMLElementTagNameMap[K] => Object.assign(document.createElement(tag), props);
export const icon = (name: string, cls = '') => `<svg aria-hidden="true" class="${cls}"><use href="#${name}"/></svg>`;
export const esc = (s: unknown) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
export const link = (url: string, text: string, cls = 'outline', glyph = 'open') =>
  `<a class="${cls}" href="${esc(url)}"${/^https?:/.test(url) || url.endsWith('.pdf') ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(text)} ${icon(glyph)}</a>`;
export const focusOn = (e: HTMLElement | null | undefined) => e?.focus({ preventScroll: true });

/** What src/lib/studio.ts prepared, and the words of this language. */
export const D = JSON.parse($('#studio-data').textContent!) as StudioData;
export const t = TEXTS[D.lang];
/** The place of a project in the dock, or -1. */
export const placeOf = (slug: string) => D.items.findIndex((p) => p.slug === slug);

// The parts of the page that several modules share.
export const area = $('#studio'), frm = $('#frame'), panel = $<HTMLDialogElement>('#panel'), tip = $('#bubble');

// What the visitor's device and settings ask for.
export const reduced = matchMedia('(prefers-reduced-motion:reduce)'), upright = matchMedia('(max-aspect-ratio:11/10)'), coarse = matchMedia('(pointer:coarse)');
export const thrifty = () => !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
export const smooth = (): ScrollBehavior => (reduced.matches ? 'instant' : 'smooth');
export const remember = {
  get(key: string) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key: string, value: string) { try { localStorage.setItem(key, value); } catch {} },
};

/** A browser does not decode the pictures of a tab that it does not show: once the file is there, this does not wait for it. */
export async function loadPic(src: string) {
  const i = new Image();
  i.src = src;
  const there = new Promise<void>((ok, no) => {
    i.onload = () => setTimeout(ok, 400);
    i.onerror = () => no(new Error(`Image absente : ${src.slice(0, 90)}`));
  });
  await Promise.race([i.decode(), there]);
  return i;
}
/** Shows a capture at once in its middle size, then sharp. */
export function sharpen(img: HTMLImageElement, shot: Shot, still: () => boolean = () => img.isConnected) {
  img.src = shot.mid;
  img.alt = shot.title;
  if (shot.full === shot.mid) return;
  const full = new Image();
  full.onload = () => { if (still()) img.src = full.src; };
  full.src = shot.full;
}

let timer = 0;
export function notice(text: string) {
  const n = $('#notice');
  n.textContent = text;
  n.hidden = false;
  clearTimeout(timer);
  timer = window.setTimeout(() => (n.hidden = true), 1800);
}
/** The button itself says it is done: a message outside the dialog would stay behind it. */
export function copyOn(b: HTMLElement, text: string, done: string, then?: () => void) {
  const old = b.innerHTML;
  let back = 0;
  b.onclick = async () => {
    let ok = true;
    try { await navigator.clipboard.writeText(text); } catch {
      const box = el('textarea', { value: text });
      box.style.cssText = 'position:fixed;opacity:0';
      b.after(box);
      box.select();
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      box.remove();
      focusOn(b);
    }
    if (ok) then?.();
    b.innerHTML = `${icon(ok ? 'check' : 'x')} ${ok ? done : t.copyNo}`;
    b.classList.toggle('done', ok);
    clearTimeout(back);
    back = window.setTimeout(() => { b.innerHTML = old; b.classList.remove('done'); }, 2200);
  };
}
