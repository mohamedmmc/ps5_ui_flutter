// The world stage of the Media tab: one <video> per wallpaper, stacked, only the current one shown and playing.
// Between switches nothing else runs: the browser composes the video itself. A switch hands over to the WebGL
// transitions of ./fx (loaded on demand) and back, or cross-fades when motion is reduced, when WebGL is missing,
// or when it gives up.
import type { WorldFx } from '../../data/media';
import type { Frame, Renderer } from './fx';

export type Fx = WorldFx | 'portal' | 'fade';
export interface WorldSrc { video: string; videoSmall: string; poster: string; fx: WorldFx }

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** Phones get the 1280 px clips. */
const phone = () => matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
const FADE_MS = 650;

export class Worlds {
  i: number;
  /** The world a running switch is heading to. */
  target: number | null = null;
  busy = false;
  readonly vids: HTMLVideoElement[];
  private paused = false;
  private posters: (HTMLImageElement | undefined)[] = [];
  private readonly canvas: HTMLCanvasElement;
  private fx: Promise<typeof import('./fx')> | null = null;
  private renderer: Renderer | null = null;
  private glDead = false;
  private readonly still: boolean;
  /** Called after every frame a transition draws (with its canvas), and with null when it ends: the lock screen's
      glass clock looks at what is on screen. */
  onFrame: ((canvas: HTMLCanvasElement | null) => void) | null = null;

  /** `still`: posters only, no video (Save-Data). */
  constructor(private readonly media: HTMLElement, private readonly worlds: WorldSrc[], { start = 0, still = false } = {}) {
    this.i = start;
    this.still = still;
    this.vids = worlds.map((_, k) => {
      const v = document.createElement('video');
      v.className = 'mw-vid';
      v.muted = true; v.defaultMuted = true; v.playsInline = true; v.loop = true;
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
      v.preload = 'none';
      v.tabIndex = -1;
      v.disablePictureInPicture = true;
      if (k === start) v.classList.add('on');
      media.appendChild(v);
      return v;
    });
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'mw-gl';
    this.canvas.setAttribute('aria-hidden', 'true');
    media.appendChild(this.canvas);
    this.load(start, true);
    this.play(start);
  }

  /** Gives a world its poster and, unless in still mode, its clip. */
  private load(k: number, now = false) {
    const v = this.vids[k], w = this.worlds[k];
    if (!v.poster) v.poster = w.poster;
    if (this.still) return;
    if (!v.getAttribute('src')) { v.preload = now ? 'auto' : 'metadata'; v.src = phone() ? w.videoSmall : w.video; }
    else if (now) v.preload = 'auto';
  }

  private play(k: number) {
    if (this.still || this.paused) return;
    this.load(k, true);
    this.vids[k].play().catch(() => {});
  }

  /** The video of the world on screen. */
  get video() { return this.vids[this.i]; }

  /** Stops and unloads every clip (the lock screen, once closed); they load again when shown. */
  release() {
    this.pause();
    this.vids.forEach((v) => { if (v.getAttribute('src')) { v.removeAttribute('src'); v.load(); } });
  }

  /** Starts loading a world before it is needed (hover, focus, or the next one in line). */
  prefetch(k: number) { if (k !== this.i) this.load(k); }

  /** Stops every video, e.g. when the stage is off screen, the tab hidden or the player open. */
  pause() { this.paused = true; this.vids.forEach((v) => v.pause()); }
  resume() { this.paused = false; this.play(this.busy && this.target !== null ? this.target : this.i); }

  private poster(k: number) {
    let im = this.posters[k];
    if (!im) { im = new Image(); im.decoding = 'async'; im.src = this.worlds[k].poster; this.posters[k] = im; }
    return im;
  }

  /** What to draw a world from right now: its video once it has a frame, its poster until then. */
  private frame(k: number): Frame | null {
    const v = this.vids[k];
    if (!this.still && v.readyState >= 2 && v.videoWidth) return { el: v, w: v.videoWidth, h: v.videoHeight };
    const im = this.poster(k);
    return im.complete && im.naturalWidth ? { el: im, w: im.naturalWidth, h: im.naturalHeight } : null;
  }

  private async ready(k: number) {
    if (this.frame(k)) return true;
    const im = this.poster(k);
    await Promise.race([im.decode().catch(() => {}), wait(600)]);
    return !!this.frame(k);
  }

  /** Loads the WebGL module and its renderer (once). Null when there is no usable WebGL. */
  private async gl() {
    if (this.glDead) return null;
    try {
      this.fx ??= import('./fx');
      const m = await this.fx;
      this.renderer ??= new m.Renderer(this.canvas);
      if (!this.renderer.ok) { this.glDead = true; return null; }
      return { r: this.renderer, ms: m.DURATION };
    } catch (e) {
      console.warn(e);
      this.glDead = true;
      return null;
    }
  }

  /** Gets the effects ready while the page is idle: the next world's first. */
  warm(order: Fx[]) {
    this.gl().then((g) => g?.r.warm(order.filter((f): f is Exclude<Fx, 'fade'> => f !== 'fade')));
  }

  /** Switches to world `j` with the effect `fx`; `origin` is where a portal opens (fractions of the stage). */
  async go(j: number, fx: Fx, origin: [number, number] = [0.5, 0.5], slow = 1) {
    if (this.busy || j === this.i) return false;
    this.busy = true;
    this.target = j;
    const from = this.i, A = this.vids[from], B = this.vids[j];
    this.play(j);
    // A moment for the next clip to show its first frame; its poster stands in after that.
    if (!this.still && B.readyState < 2) await Promise.race([new Promise((r) => B.addEventListener('loadeddata', r, { once: true })), wait(400)]);
    let ran = false;
    if (fx !== 'fade') {
      const g = await this.gl();
      if (g && (await this.ready(from)) && (await this.ready(j))) {
        ran = await g.r.run(fx, () => this.frame(from), () => this.frame(j), {
          origin, ms: g.ms[fx] * slow, onFirst: () => this.canvas.classList.add('on'), onDraw: () => this.onFrame?.(this.canvas),
        });
      }
    }
    if (ran) {
      B.classList.add('on');
      A.classList.remove('on');
      this.canvas.classList.remove('on');
      this.i = j;
      this.onFrame?.(null);
    } else {
      this.canvas.classList.remove('on');
      await this.fade(A, B, slow);
    }
    A.pause();
    this.i = j;
    this.target = null;
    this.busy = false;
    return true;
  }

  /** Switches at once, with no effect: the lock screen hands back the world it ended on. */
  jump(j: number) {
    if (this.busy || j === this.i) return;
    const A = this.vids[this.i], B = this.vids[j];
    this.load(j, true);
    B.classList.add('on');
    A.classList.remove('on');
    A.pause();
    this.i = j;
    this.play(j);
  }

  /** The calm switch: the next video fades in over the current one. */
  private async fade(A: HTMLVideoElement, B: HTMLVideoElement, slow: number) {
    B.style.transitionDuration = `${FADE_MS * slow}ms`;
    B.classList.add('top');
    void B.offsetWidth;
    B.classList.add('on');
    await wait(FADE_MS * slow + 40);
    A.classList.remove('on');
    B.classList.remove('top');
    B.style.transitionDuration = '';
  }
}
