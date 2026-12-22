// Lecteur Windows Media (the trailers with their subtitles, the project videos, the animated wallpapers) and
// Winamp (the three trailer scores, with the classic skin: LCD time, scrolling title, spectrum, equalizer, playlist).
import { iconImg } from '../icons';
import { popup } from '../menu';
import { setNowPlaying } from '../bus';
import { soundtracks } from '../../../data/media';
import type { Ctx } from '../types';
import { esc, fmtTime } from '../util';
import type { WM } from '../wm';

type Item = { wall?: string; id: string; title: string; src: string; poster: string; slug?: string; trailer?: boolean; loop?: boolean; audio?: boolean; group: 'trailer' | 'video' | 'wall' | 'music' };
type Cue = { t0: number; t1: number; en: string; fr: string };

const isTrailer = (src: string) => src.includes('/media/trailer/');

export function openWmp(wm: WM, ctx: Ctx, slug = '') {
  const { D } = ctx;
  const fr = D.lang === 'fr';
  const T = fr
    ? { title: 'Lecteur Windows Media', now: 'En cours de lecture', lib: 'Bibliothèque', trailers: 'Bandes-annonces', videos: 'Vidéos des projets', walls: 'Fonds d’écran animés', trailer: 'bande-annonce', play: 'Lire', pause: 'Pause', stop: 'Arrêter', prev: 'Précédent', next: 'Suivant', mute: 'Muet', subs: 'Sous-titres', ready: 'Prêt', playing: 'Lecture', paused: 'Suspendu', stopped: 'Arrêté', full: 'Plein écran', music: 'Musique', viz: 'Visualisation (Barres et ondes / Ambiance)', skin: 'Mode apparence', fullMode: 'Revenir au mode complet', openProject: 'Ouvrir le projet', useWall: 'Utiliser comme fond d’écran', from: 'Extrait de' }
    : { title: 'Windows Media Player', now: 'Now Playing', lib: 'Library', trailers: 'Trailers', videos: 'Project videos', walls: 'Animated wallpapers', trailer: 'trailer', play: 'Play', pause: 'Pause', stop: 'Stop', prev: 'Previous', next: 'Next', mute: 'Mute', subs: 'Subtitles', ready: 'Ready', playing: 'Playing', paused: 'Paused', stopped: 'Stopped', full: 'Full Screen', music: 'Music', viz: 'Visualization (Bars and Waves / Ambience)', skin: 'Skin Mode', fullMode: 'Switch to Full Mode', openProject: 'Open the project', useWall: 'Set as desktop background', from: 'From' };
  const items: Item[] = [];
  for (const p of D.projects) for (const v of p.videos) {
    const tr = isTrailer(v.src);
    items.push({ id: `${p.slug}:${v.src}`, title: tr ? `${p.name} · ${T.trailer}` : `${p.name} · ${v.title}`, src: v.src, poster: v.poster, slug: p.slug, trailer: tr, group: tr ? 'trailer' : 'video' });
  }
  for (const w of D.wallpapers) items.push({ wall: w.id, id: `wall:${w.id}`, title: w.title, src: innerWidth < 900 ? w.videoSmall : w.video, poster: w.poster, loop: true, group: 'wall' });
  for (const t of TRACKS) items.push({ id: `music:${t.file}`, title: `${t.from} OST - ${t.title}`, src: t.file, poster: '', slug: t.slug, audio: true, group: 'music' });
  const order = { trailer: 0, video: 1, music: 2, wall: 3 };
  items.sort((a, b) => order[a.group] - order[b.group]);
  // « slug » starts on its trailer (or its first clip); « slug@src » on that very video.
  const [want, src] = slug.split('@');
  const first = () => {
    if (src) return items.findIndex((i) => i.src === src);
    if (!want) return 0;
    const tr = items.findIndex((i) => i.slug === want && i.trailer);
    return tr >= 0 ? tr : items.findIndex((i) => i.slug === want);
  };
  const startAt = Math.max(0, first());

  const existing = wm.get('wmp') as (ReturnType<typeof wm.open> & { play?: (i: number) => void }) | undefined;
  if (existing) { if (slug) existing.play?.(startAt); wm.focus(existing); return existing; }

  let cues: Cue[] = [];
  let cur = startAt;
  let group: Item['group'] | 'all' = 'all';
  const win = wm.open({
    id: 'wmp',
    title: T.title,
    icon: 'wmp',
    width: 900,
    height: 580,
    minWidth: 360,
    minHeight: 320,
    path: D.paths.media,
    cls: 'xw-wmp',

    build: (body, w) => {
      body.innerHTML = `
        <div class="wmp">
          <nav class="wmp-nav">
            <button type="button" class="on" data-g="all">${esc(T.now)}</button>
            <button type="button" data-g="trailer">${esc(T.trailers)}</button>
            <button type="button" data-g="video">${esc(T.videos)}</button>
            <button type="button" data-g="music">${esc(T.music)}</button>
            <button type="button" data-g="wall">${esc(T.walls)}</button>
          </nav>
          <div class="wmp-stage"><video playsinline preload="metadata"></video><canvas class="wmp-viz" hidden></canvas><p class="wmp-sub" aria-live="off"></p><p class="wmp-name"></p></div>
          <aside class="wmp-list"><div class="wmp-art" hidden></div><p class="wmp-list-h"></p><ol></ol></aside>
          <div class="wmp-ctrl">
            <input class="wmp-seek" type="range" min="0" max="1000" value="0" aria-label="seek">
            <div class="wmp-row">
              <span class="wmp-status"></span>
              <div class="wmp-btns">
                <button type="button" class="wmp-b" data-a="stop" title="${esc(T.stop)}"><i class="ic-stop"></i></button>
                <button type="button" class="wmp-b" data-a="prev" title="${esc(T.prev)}"><i class="ic-prev"></i></button>
                <button type="button" class="wmp-play" data-a="play" title="${esc(T.play)}"><i class="ic-play"></i></button>
                <button type="button" class="wmp-b" data-a="next" title="${esc(T.next)}"><i class="ic-next"></i></button>
                <button type="button" class="wmp-b" data-a="mute" title="${esc(T.mute)}"><i class="ic-vol"></i></button>
                <input class="wmp-vol" type="range" min="0" max="100" value="85" aria-label="volume">
              </div>
              <span class="wmp-tools"><button type="button" class="wmp-b wmp-cc" data-a="vizmode" title="${esc(T.viz)}">✺</button><button type="button" class="wmp-b wmp-cc" data-a="skin" title="${esc(T.skin)}">◐</button><button type="button" class="wmp-b wmp-cc on" data-a="cc" title="${esc(T.subs)}">CC</button><button type="button" class="wmp-b" data-a="full" title="${esc(T.full)}"><i class="ic-full"></i></button><span class="wmp-time">0:00 / 0:00</span></span>
            </div>
          </div>
        </div>`;
      const video = body.querySelector('video') as HTMLVideoElement;
      const sub = body.querySelector('.wmp-sub') as HTMLElement;
      const name = body.querySelector('.wmp-name') as HTMLElement;
      const list = body.querySelector('.wmp-list ol') as HTMLElement;
      const listH = body.querySelector('.wmp-list-h') as HTMLElement;
      const art = body.querySelector('.wmp-art') as HTMLElement;
      /** The « album art » of what plays: its project (cover, name, a link back), or the wallpaper to set. */
      const paintArt = (it: Item) => {
        const p = it.slug ? ctx.bySlug(it.slug) : undefined;
        if (p) art.innerHTML = `<img src="${p.thumb || p.icon}" alt="" class="${p.coverLogo ? 'logo' : ''}"><div><small>${esc(T.from)}</small><b>${esc(p.name)}</b><span>${esc(p.category)} · ${p.year}</span><button type="button" data-a="proj">${esc(T.openProject)} ›</button></div>`;
        else if (it.wall) art.innerHTML = `<img src="${it.poster}" alt=""><div><b>${esc(it.title)}</b><button type="button" data-a="wallset">${esc(T.useWall)} ›</button></div>`;
        art.hidden = !p && !it.wall;
      };
      const seek = body.querySelector('.wmp-seek') as HTMLInputElement;
      const vol = body.querySelector('.wmp-vol') as HTMLInputElement;
      const time = body.querySelector('.wmp-time') as HTMLElement;
      const status = body.querySelector('.wmp-status') as HTMLElement;
      const playBtn = body.querySelector('.wmp-play') as HTMLElement;
      let ccOn = true;
      video.volume = 0.85;

      const visible = () => items.map((it, i) => ({ it, i })).filter(({ it }) => group === 'all' || it.group === group);
      const renderList = () => {
        const label = { all: T.now, trailer: T.trailers, video: T.videos, wall: T.walls, music: T.music }[group];
        listH.textContent = label;
        list.innerHTML = visible().map(({ it, i }) => `<li><button type="button" data-i="${i}" class="${i === cur ? 'on' : ''}">${esc(it.title)}</button></li>`).join('');
      };
      const load = async (i: number, autoplay: boolean) => {
        cur = i;
        const it = items[i];
        cues = [];
        sub.textContent = '';
        video.loop = !!it.loop;
        video.poster = it.poster;
        viz.hidden = !it.audio;
        if (it.audio && autoplay) graphUp();
        video.src = it.trailer && innerWidth < 900 ? it.src.replace(/trailer\.mp4$/, 'trailer-sd.mp4') : it.src;
        name.textContent = it.title;
        paintArt(it);
        w.setTitle(`${it.title} - ${T.title}`);
        renderList();
        if (autoplay) video.play().catch(() => {});
        if (it.trailer && it.slug) {
          try {
            const r = await fetch(`/media/voice/en/${it.slug}.json`, { cache: 'no-cache' });
            if (r.ok && cur === i) cues = ((await r.json()).trailer?.cues ?? []) as Cue[];
          } catch {}
        }
      };
      const paintState = () => {
        const playing = !video.paused && !video.ended;
        playBtn.classList.toggle('on', playing);
        playBtn.title = playing ? T.pause : T.play;
        status.textContent = video.src ? (playing ? T.playing : video.currentTime > 0 ? T.paused : T.ready) : T.ready;
      };
      video.addEventListener('timeupdate', () => {
        const d = video.duration || 0;
        if (d) seek.value = String(Math.round((video.currentTime / d) * 1000));
        time.textContent = `${fmtTime(video.currentTime)} / ${fmtTime(d)}`;
        const c = ccOn ? cues.find((x) => video.currentTime >= x.t0 && video.currentTime < x.t1) : undefined;
        const text = c ? (fr ? c.fr : c.en) : '';
        if (sub.textContent !== text) sub.textContent = text;
      });
      ['play', 'pause', 'ended', 'loadeddata'].forEach((ev) => video.addEventListener(ev, paintState));
      video.addEventListener('ended', () => { if (!video.loop) next(1, true); });
      seek.addEventListener('input', () => { if (video.duration) video.currentTime = (Number(seek.value) / 1000) * video.duration; });
      vol.addEventListener('input', () => { video.volume = Number(vol.value) / 100; video.muted = false; });
      const next = (d: number, auto = false) => {
        const vis = visible();
        const k = vis.findIndex(({ i }) => i === cur);
        const n = vis[(k + d + vis.length) % vis.length];
        if (n) load(n.i, auto || !video.paused);
      };
      body.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        const g = t.closest<HTMLElement>('[data-g]')?.dataset.g as Item['group'] | 'all' | undefined;
        if (g) { group = g; body.querySelectorAll('[data-g]').forEach((b) => b.classList.toggle('on', (b as HTMLElement).dataset.g === g)); renderList(); return; }
        const li = t.closest<HTMLElement>('[data-i]');
        if (li) { load(Number(li.dataset.i), true); return; }
        const a = t.closest<HTMLElement>('[data-a]')?.dataset.a;
        if (a === 'play') { if (video.paused) video.play().catch(() => {}); else video.pause(); }
        else if (a === 'stop') { video.pause(); video.currentTime = 0; paintState(); }
        else if (a === 'prev') next(-1);
        else if (a === 'next') next(1);
        else if (a === 'mute') { video.muted = !video.muted; t.closest('[data-a]')!.classList.toggle('off', video.muted); }
        else if (a === 'cc') { ccOn = !ccOn; t.closest('[data-a]')!.classList.toggle('on', ccOn); if (!ccOn) sub.textContent = ''; }
        else if (a === 'full') { (body.querySelector('.wmp-stage') as HTMLElement).requestFullscreen?.().catch(() => {}); }
        else if (a === 'vizmode') {
          vizMode = vizMode === 'bars' ? 'ambiance' : 'bars';
          // say which one is on (and that a video shows itself, not a visualization)
          const fr2 = ctx.D.lang === 'fr';
          const name = vizMode === 'bars' ? (fr2 ? 'Barres et ondes' : 'Bars and Waves') : (fr2 ? 'Ambiance' : 'Ambience');
          status.textContent = items[cur]?.audio ? `${fr2 ? 'Visualisation' : 'Visualization'} : ${name}` : `${fr2 ? 'Visualisation' : 'Visualization'} : ${name} (${fr2 ? 'pour la musique' : 'for music'})`;
          t.closest('[data-a]')!.classList.toggle('on', vizMode === 'ambiance');
        }
        else if (a === 'skin') skinMode();
        else if (a === 'proj') { const sl = items[cur]?.slug; if (sl) ctx.open(`project:${sl}`); }
        else if (a === 'wallset') { const wl = items[cur]?.wall; if (wl) ctx.setWallpaper(wl); }
      });
      body.querySelector('.wmp-stage')!.addEventListener('click', (e) => { if (e.target === video) { if (video.paused) video.play().catch(() => {}); else video.pause(); } });
      (w as typeof w & { play?: (i: number) => void }).play = (i: number) => load(i, true);

      // ---------- visualizations on music: « Barres et ondes », « Ambiance » ----------
      const viz = body.querySelector('.wmp-viz') as HTMLCanvasElement;
      let vizMode: 'bars' | 'ambiance' = 'bars';
      let actx: AudioContext | null = null, an: AnalyserNode | null = null, vraf = 0;
      const graphUp = () => {
        if (!actx) {
          const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          if (!AC) return;
          actx = new AC();
          an = actx.createAnalyser();
          an.fftSize = 512;
          actx.createMediaElementSource(video).connect(an).connect(actx.destination);
          drawViz();
        }
        actx.resume();
      };
      const parts = Array.from({ length: 90 }, () => ({ a: Math.random() * 7, r: Math.random(), s: 0.002 + Math.random() * 0.01 }));
      const drawViz = () => {
        vraf = requestAnimationFrame(drawViz);
        if (viz.hidden || !an) return;
        const W = (viz.width = viz.clientWidth), H = (viz.height = viz.clientHeight);
        const g = viz.getContext('2d')!;
        const f = new Uint8Array(an.frequencyBinCount), t = new Uint8Array(an.fftSize);
        an.getByteFrequencyData(f); an.getByteTimeDomainData(t);
        const bass = f.slice(0, 10).reduce((x, y) => x + y, 0) / 2550;
        if (vizMode === 'bars') {
          g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
          const n = 48, bw = W / n;
          for (let i = 0; i < n; i++) {
            const v = f[Math.floor(Math.pow(i / n, 1.5) * f.length * 0.8)] / 255;
            const grd = g.createLinearGradient(0, H, 0, H - v * H * 0.7);
            grd.addColorStop(0, '#0a5bd9'); grd.addColorStop(1, '#7fe0ff');
            g.fillStyle = grd;
            g.fillRect(i * bw + 1, H - v * H * 0.7, bw - 2, v * H * 0.7);
          }
          g.strokeStyle = '#ffd84f'; g.lineWidth = 2; g.beginPath();
          for (let i = 0; i < t.length; i += 2) { const x = (i / t.length) * W, y = H * 0.28 + ((t[i] - 128) / 128) * H * 0.18; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
          g.stroke();
        } else {
          g.fillStyle = 'rgba(0, 0, 20, 0.18)'; g.fillRect(0, 0, W, H);
          parts.forEach((p, i) => {
            p.a += p.s * (1 + bass * 6);
            const r = (0.15 + p.r * 0.45 + bass * 0.2) * Math.min(W, H);
            const x = W / 2 + Math.cos(p.a + i) * r, y = H / 2 + Math.sin(p.a * 1.3 + i) * r * 0.7;
            g.fillStyle = `hsla(${(i * 4 + performance.now() / 30) % 360}, 90%, 60%, .8)`;
            g.beginPath(); g.arc(x, y, 2 + bass * 8 * p.r, 0, 7); g.fill();
          });
        }
      };
      w.opts.onClose = () => { cancelAnimationFrame(vraf); video.pause(); video.removeAttribute('src'); video.load(); actx?.close().catch(() => {}); };

      // ---------- « Mode apparence »: a small odd-shaped skinned player takes over ----------
      const skinMode = () => {
        const it = items[cur];
        const t0 = video.currentTime;
        const wasPlaying = !video.paused;
        video.pause();
        let backToFull = false;
        w.el.dataset.notask = '1';
        w.minimize();
        wm.open({
          id: 'wmp-skin',
          title: T.title,
          icon: 'wmp',
          bare: true,
          cls: 'xw-wmpskin',
          build: (sb, sw) => {
            sb.innerHTML = `<div class="wmps" data-drag><div class="wmps-screen">${it.audio ? '<i class="wmps-orb"></i>' : `<video playsinline src="${esc(it.src)}"></video>`}</div>
              <div class="wmps-ctl"><button type="button" data-k="play">▶</button><button type="button" data-k="stop">■</button><button type="button" data-k="full" title="${esc(T.fullMode)}">⤢</button><button type="button" data-k="close">✕</button></div><p class="wmps-t"></p></div>`;
            (sb.querySelector('.wmps-t') as HTMLElement).textContent = it.title;
            const m: HTMLMediaElement = (sb.querySelector('video') as HTMLVideoElement | null) ?? new Audio(it.src);
            m.currentTime = t0;
            if (wasPlaying) m.play().catch(() => {});
            // closing the skin closes the player, as on the real one; « mode complet » brings the big window back
            sw.opts.onClose = () => { m.pause(); delete w.el.dataset.notask; if (!backToFull) w.close(); };
            sb.addEventListener('click', (e) => {
              const k = (e.target as HTMLElement).closest<HTMLElement>('[data-k]')?.dataset.k;
              if (k === 'play') { if (m.paused) m.play().catch(() => {}); else m.pause(); }
              else if (k === 'stop') { m.pause(); m.currentTime = 0; }
              else if (k === 'close') sw.close();
              else if (k === 'full') { const tt = m.currentTime, pl = !m.paused; backToFull = true; sw.close(); w.focus(); video.currentTime = tt; if (pl) video.play().catch(() => {}); }
            });
          },
        });
      };
      load(startAt, !!slug);
      paintState();
    },
  });
  return win;
}

// ------------------------------------------------------------------ Winamp
const TRACKS = soundtracks;
const BANDS = [60, 170, 310, 600, 1000, 3000, 6000, 12000, 14000, 16000];

export function openWinamp(wm: WM, ctx: Ctx) {
  let cur = 0;
  let ac: AudioContext | null = null;
  let analyser: AnalyserNode | null = null;
  const filters: BiquadFilterNode[] = [];
  let preamp: GainNode | null = null;
  let raf = 0;
  let marquee = 0;
  const audio = new Audio();
  audio.preload = 'metadata';
  audio.volume = 0.8;
  const label = (i: number) => `${i + 1}. ${TRACKS[i].from} OST - ${TRACKS[i].title} (${fmtTime(TRACKS[i].dur)})`;

  const win = wm.open({
    id: 'winamp',
    title: 'Winamp',
    icon: 'winamp',
    bare: true,
    place: 'corner',
    cls: 'xw-winamp',
    onClose: () => { cancelAnimationFrame(raf); clearInterval(marquee); audio.pause(); audio.src = ''; ac?.close().catch(() => {}); setNowPlaying(''); },
    build: (body, w) => {
      body.innerHTML = `
        <div class="wa" tabindex="0">
          <section class="wa-win wa-main">
            <header class="wa-tb" data-drag><button type="button" class="wa-opt" data-a="opts" title="Options"></button><span class="wa-tt">WINAMP</span><button type="button" data-a="min" title="Minimize"></button><button type="button" data-a="shade" title="Shade"></button><button type="button" data-a="close" title="Close"></button></header>
            <div class="wa-body">
              <div class="wa-lcd">
                <span class="wa-state"></span>
                <span class="wa-time">00:00</span>
                <canvas class="wa-vis" width="152" height="34"></canvas>
              </div>
              <div class="wa-info">
                <div class="wa-title"><span></span></div>
                <div class="wa-kbps"><b>160</b> kbps <b>44</b> kHz <i class="wa-st">stereo</i></div>
                <div class="wa-sliders"><input type="range" class="wa-volume" min="0" max="100" value="80" aria-label="Volume"><input type="range" class="wa-bal" min="-100" max="100" value="0" aria-label="Balance"><button type="button" class="wa-tg on" data-a="eq">EQ</button><button type="button" class="wa-tg on" data-a="pl">PL</button></div>
              </div>
              <input type="range" class="wa-seek" min="0" max="1000" value="0" aria-label="Seek">
              <div class="wa-ctrl">
                <button type="button" data-a="prev" title="Previous (Z)"><i class="ic-prev"></i></button><button type="button" data-a="play" title="Play (X)"><i class="ic-play"></i></button><button type="button" data-a="pause" title="Pause (C)"><i class="ic-pause"></i></button><button type="button" data-a="stop" title="Stop (V)"><i class="ic-stop"></i></button><button type="button" data-a="next" title="Next (B)"><i class="ic-next"></i></button>
                <button type="button" class="wa-ej" data-a="eject" title="Eject"><i class="ic-eject"></i></button>
                <button type="button" class="wa-tg" data-a="shuffle">SHUFFLE</button><button type="button" class="wa-tg on" data-a="repeat">REP</button>
                <span class="wa-bolt" aria-hidden="true">${iconImg('winamp', 22)}</span>
              </div>
            </div>
          </section>
          <section class="wa-win wa-eq">
            <header class="wa-tb wa-tb2" data-drag><span class="wa-tt">WINAMP EQUALIZER</span></header>
            <div class="wa-eq-body">
              <div class="wa-eq-top"><button type="button" class="wa-tg on" data-a="eqon">ON</button><button type="button" class="wa-tg" data-a="auto">AUTO</button><canvas class="wa-eq-graph" width="113" height="19"></canvas><button type="button" class="wa-tg" data-a="flat">PRESETS</button></div>
              <div class="wa-eq-sl">
                <label><input type="range" class="wa-v" data-pre min="-12" max="12" value="0" orient="vertical"><span>PREAMP</span></label>
                ${BANDS.map((f, i) => `<label><input type="range" class="wa-v" data-band="${i}" min="-12" max="12" value="0" orient="vertical"><span>${f >= 1000 ? `${f / 1000}K` : f}</span></label>`).join('')}
              </div>
            </div>
          </section>
          <section class="wa-win wa-pl">
            <header class="wa-tb wa-tb2" data-drag><span class="wa-tt">WINAMP PLAYLIST</span></header>
            <ol class="wa-list"></ol>
            <footer class="wa-pl-f"><span>ADD</span><span>REM</span><span>SEL</span><span>MISC</span><b class="wa-total"></b></footer>
          </section>
        </div>`;
      const root = body.querySelector('.wa') as HTMLElement;
      const time = body.querySelector('.wa-time') as HTMLElement;
      const state = body.querySelector('.wa-state') as HTMLElement;
      const title = body.querySelector('.wa-title span') as HTMLElement;
      const seek = body.querySelector('.wa-seek') as HTMLInputElement;
      const vis = body.querySelector('.wa-vis') as HTMLCanvasElement;
      const g = vis.getContext('2d')!;
      const list = body.querySelector('.wa-list') as HTMLElement;
      const total = body.querySelector('.wa-total') as HTMLElement;
      let shuffle = false;
      let repeat = true;

      const renderList = () => {
        list.innerHTML = TRACKS.map((t, i) => `<li class="${i === cur ? 'on' : ''}" data-i="${i}"><span>${esc(label(i).replace(/ \(\d+:\d+\)$/, ''))}</span><em>${fmtTime(t.dur)}</em></li>`).join('');
        total.textContent = `${fmtTime(TRACKS.reduce((s, t) => s + t.dur, 0))}`;
      };
      const setTitle = () => { title.textContent = `${label(cur)}  ***  `; title.dataset.full = title.textContent; };
      const graph = () => {
        // set up the audio graph on the first play (needs a user gesture)
        if (ac) return;
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AC) return;
        ac = new AC();
        const src = ac.createMediaElementSource(audio);
        preamp = ac.createGain();
        let node: AudioNode = src.connect(preamp);
        for (const f of BANDS) {
          const b = ac.createBiquadFilter();
          b.type = 'peaking'; b.frequency.value = f; b.Q.value = 1.1; b.gain.value = 0;
          node = node.connect(b);
          filters.push(b);
        }
        analyser = ac.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.7;
        node.connect(analyser).connect(ac.destination);
      };
      const peaks = new Array(19).fill(0);
      const draw = () => {
        raf = requestAnimationFrame(draw);
        g.clearRect(0, 0, vis.width, vis.height);
        if (!analyser) return;
        const data = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(data);
        const bars = 19, bw = 6, gap = 2;
        for (let i = 0; i < bars; i++) {
          const v = data[Math.floor(Math.pow(i / bars, 1.6) * (data.length * 0.75))] / 255;
          const h = Math.round(v * vis.height);
          for (let y = 0; y < h; y += 2) {
            const k = y / vis.height;
            g.fillStyle = k > 0.8 ? '#ef3110' : k > 0.6 ? '#d6b526' : k > 0.35 ? '#a6c51b' : '#18c20f';
            g.fillRect(i * (bw + gap), vis.height - y - 2, bw, 1.6);
          }
          peaks[i] = Math.max(peaks[i] - 0.4, h);
          g.fillStyle = '#9a9aa6';
          g.fillRect(i * (bw + gap), vis.height - peaks[i] - 2, bw, 1);
        }
      };
      const load = (i: number, play: boolean) => {
        cur = (i + TRACKS.length) % TRACKS.length;
        audio.src = TRACKS[cur].file;
        setTitle();
        renderList();
        if (play) start();
      };
      const start = () => { graph(); ac?.resume(); audio.play().catch(() => {}); };
      const paint = () => {
        state.className = `wa-state ${audio.paused ? (audio.currentTime > 0 ? 'paused' : 'stopped') : 'playing'}`;
        time.textContent = fmtTime(audio.currentTime).padStart(5, '0');
        if (audio.duration) seek.value = String(Math.round((audio.currentTime / audio.duration) * 1000));
      };
      ['timeupdate', 'play', 'pause'].forEach((ev) => audio.addEventListener(ev, paint));
      // MSN shows « Écoute : … » while a track plays
      const announce = () => setNowPlaying(audio.paused ? '' : `${TRACKS[cur].from} OST - ${TRACKS[cur].title}`);
      audio.addEventListener('play', announce);
      audio.addEventListener('pause', announce);
      audio.addEventListener('ended', () => {
        if (shuffle) load(Math.floor(Math.random() * TRACKS.length), true);
        else if (cur < TRACKS.length - 1 || repeat) load(cur + 1, true);
      });
      seek.addEventListener('input', () => { if (audio.duration) audio.currentTime = (Number(seek.value) / 1000) * audio.duration; });
      (body.querySelector('.wa-volume') as HTMLInputElement).addEventListener('input', (e) => { audio.volume = Number((e.target as HTMLInputElement).value) / 100; });
      body.querySelectorAll<HTMLInputElement>('.wa-v').forEach((s) =>
        s.addEventListener('input', () => {
          graph();
          if (s.dataset.pre !== undefined && preamp) preamp.gain.value = Math.pow(10, Number(s.value) / 20);
          const b = s.dataset.band;
          if (b !== undefined && filters[Number(b)]) filters[Number(b)].gain.value = Number(s.value);
        }),
      );
      marquee = window.setInterval(() => {
        const t = title.textContent ?? '';
        if (t.length > 1) title.textContent = t.slice(1) + t[0];
      }, 260);

      // « Infos fichier MPEG »: the track, the trailer it scores, and the way back to its project
      const fileInfo = async () => {
        const fr = ctx.D.lang === 'fr';
        const t = TRACKS[cur];
        const p = t.slug ? ctx.bySlug(t.slug) : undefined;
        const { msgbox } = await import('../dialogs');
        const r = await msgbox(wm, ctx.S, {
          title: fr ? 'Infos fichier MPEG' : 'MPEG file info',
          text: fr
            ? `${t.title}\nArtiste : ${t.from} OST\nDurée : ${fmtTime(t.dur)}\nFichier : ${t.file.split('/').pop()}\n\nLa bande originale de la bande-annonce « ${p?.name ?? t.from} ».`
            : `${t.title}\nArtist: ${t.from} OST\nLength: ${fmtTime(t.dur)}\nFile: ${t.file.split('/').pop()}\n\nThe score of the ${p?.name ?? t.from} trailer.`,
          icon: 'info',
          buttons: p ? [fr ? 'Ouvrir le projet' : 'Open the project', 'OK'] : ['OK'],
        });
        if (p && r === 0) ctx.open(`project:${p.slug}`);
      };
      body.addEventListener('dblclick', (e) => { if ((e.target as HTMLElement).closest('.wa-title')) fileInfo(); });
      body.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        const li = t.closest<HTMLElement>('[data-i]');
        if (li) { load(Number(li.dataset.i), true); return; }
        const b = t.closest<HTMLElement>('[data-a]');
        const a = b?.dataset.a;
        if (!a) return;
        if (a === 'close') w.close();
        else if (a === 'opts') {
          const r = b!.getBoundingClientRect();
          popup([
            { label: ctx.D.lang === 'fr' ? 'Infos fichier…   Alt+3' : 'File Info…   Alt+3', action: fileInfo },
            { sep: true },
            { label: 'Skins', sub: [
              { label: 'Base Skin (classique)', icon: skin === 'classic' ? 'restart' : undefined, action: () => setSkin('classic') },
              { label: 'MMC Néon', icon: skin === 'neon' ? 'restart' : undefined, action: () => setSkin('neon') },
            ] },
            { label: ctx.D.lang === 'fr' ? 'Visualisation plein écran' : 'Full-screen visualization', action: fullVis },
            { sep: true },
            { label: ctx.D.lang === 'fr' ? 'À propos de Winamp…' : 'About Winamp…', action: () => import('../dialogs').then((d) => d.msgbox(wm, ctx.S, { title: 'Winamp', text: ctx.D.lang === 'fr' ? 'Winamp (hommage fan-made)\nIl lit les bandes originales des trailers du portfolio.\nWinamp appartient à ses propriétaires.' : 'Winamp (fan-made tribute)\nIt plays the soundtracks of the portfolio’s trailers.\nWinamp belongs to its owners.', icon: 'info' })) },
          ], r.left, r.bottom, ctx.root);
        }
        else if (a === 'min') w.minimize();
        else if (a === 'shade') root.classList.toggle('shade');
        else if (a === 'play') { if (!audio.src) load(cur, true); else if (audio.paused) start(); else audio.currentTime = 0; }
        else if (a === 'pause') { if (audio.paused) start(); else audio.pause(); }
        else if (a === 'stop') { audio.pause(); audio.currentTime = 0; paint(); }
        else if (a === 'prev') load(cur - 1, !audio.paused);
        else if (a === 'next') load(cur + 1, !audio.paused);
        else if (a === 'eject') ctx.open('folder:projects');
        else if (a === 'shuffle') { shuffle = !shuffle; b!.classList.toggle('on', shuffle); }
        else if (a === 'repeat') { repeat = !repeat; b!.classList.toggle('on', repeat); }
        else if (a === 'eq') { b!.classList.toggle('on'); root.classList.toggle('no-eq'); }
        else if (a === 'pl') { b!.classList.toggle('on'); root.classList.toggle('no-pl'); }
        else if (a === 'eqon') { b!.classList.toggle('on'); const on = b!.classList.contains('on'); filters.forEach((f, i) => (f.gain.value = on ? Number((body.querySelector(`[data-band="${i}"]`) as HTMLInputElement).value) : 0)); }
        else if (a === 'flat') { body.querySelectorAll<HTMLInputElement>('.wa-v').forEach((s) => (s.value = '0')); filters.forEach((f) => (f.gain.value = 0)); if (preamp) preamp.gain.value = 1; }
      });
      // the classic keys: Z X C V B
      // ---------- skins ----------
      let skin = 'classic';
      try { skin = localStorage.getItem('mmc-xp-wa-skin') || 'classic'; } catch {}
      const setSkin = (k: string) => { skin = k; root.dataset.skin = k; try { localStorage.setItem('mmc-xp-wa-skin', k); } catch {} };
      setSkin(skin);
      // ---------- full-screen visualization, in the spirit of MilkDrop: the image feeds back, the wave draws over it ----------
      const fullVis = () => {
        graph();
        const el = document.createElement('div');
        el.className = 'wa-full';
        el.tabIndex = -1;
        const cv = document.createElement('canvas');
        el.appendChild(cv);
        ctx.root.appendChild(el);
        cv.width = el.clientWidth; cv.height = el.clientHeight;
        const k = cv.getContext('2d')!;
        const tmp = document.createElement('canvas');
        tmp.width = cv.width; tmp.height = cv.height;
        const t2 = tmp.getContext('2d')!;
        const wave = new Uint8Array(1024), freq = new Uint8Array(128);
        let hue = 0, a = 0, id = 0;
        const frame = () => {
          id = requestAnimationFrame(frame);
          const W = cv.width, H = cv.height;
          analyser?.getByteTimeDomainData(wave);
          analyser?.getByteFrequencyData(freq);
          const bass = freq.slice(0, 8).reduce((x, y) => x + y, 0) / (8 * 255);
          hue = (hue + 0.6 + bass * 3) % 360;
          a += 0.004 + bass * 0.02;
          t2.clearRect(0, 0, W, H);
          t2.drawImage(cv, 0, 0);
          k.fillStyle = 'rgba(0,0,0,0.08)';
          k.fillRect(0, 0, W, H);
          k.save();
          k.globalAlpha = 0.93;
          k.translate(W / 2, H / 2);
          k.rotate(0.006 + bass * 0.02);
          k.scale(1.025 + bass * 0.04, 1.025 + bass * 0.04);
          k.drawImage(tmp, -W / 2, -H / 2);
          k.restore();
          k.strokeStyle = `hsl(${hue}, 95%, 62%)`;
          k.lineWidth = 2 + bass * 6;
          k.beginPath();
          const R = Math.min(W, H) * (0.18 + bass * 0.12);
          for (let i = 0; i < wave.length; i += 4) {
            const ang = (i / wave.length) * Math.PI * 2 + a;
            const r = R + ((wave[i] - 128) / 128) * R * 0.7;
            const x = W / 2 + Math.cos(ang) * r, y = H / 2 + Math.sin(ang) * r;
            if (i) k.lineTo(x, y); else k.moveTo(x, y);
          }
          k.closePath();
          k.stroke();
        };
        id = requestAnimationFrame(frame);
        const stop = () => { cancelAnimationFrame(id); el.remove(); removeEventListener('keydown', stop, true); };
        setTimeout(() => { el.addEventListener('pointerdown', stop); addEventListener('keydown', stop, true); }, 300);
        el.focus();
        if (audio.paused) start();
      };
      vis.addEventListener('dblclick', fullVis);

      root.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); fullVis(); return; }
        const k = e.key.toLowerCase();
        const map: Record<string, string> = { z: 'prev', x: 'play', c: 'pause', v: 'stop', b: 'next' };
        if (map[k] && !(e.target as HTMLElement).matches('input')) { e.preventDefault(); (body.querySelector(`[data-a="${map[k]}"]`) as HTMLElement).click(); }
      });
      setTitle();
      renderList();
      paint();
      load(0, true);
      draw();
    },
  });
  return win;
}

