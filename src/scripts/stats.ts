// The site's own audience measurement: first-party, anonymous, no cookie, nothing sent anywhere else. What it counts,
// what it never collects and how to say no are written in the terms (/cgu/, /terms/); the server side, and how it keeps
// the numbers honest (robots, flash visits, reloads), is deploy/stats/server.mjs. The private dashboard is /ops/.
//
// It sends: the page (path only), the system it runs in, the site's language, the profile picked, where the visitor came
// from (the referring site's name only), the time zone, the browser's language and the screen size, how long the page
// was really looked at (visible, and touched in the last minute), and a few named moments: a system switched to, a
// program opened in Windows or on the Mac, a profile picked, a trailer played, a link out (email, LinkedIn, résumé…).
// The studio keeps one address for everything, so it also says which of its views is open and what it was opened by, a few
// gestures on the desk, and whether the 3D came up and how fast (src/studio/core/audience.ts).
// The browser keeps a random id for 13 months at most (« mmc-vid »), so a visitor who comes back is not counted twice.
// Nothing is sent from the owner's devices (« mmc-ops », set by /ops/), from a visitor who said no (« mmc-stats-off »,
// Settings or the terms) or who sends Global Privacy Control, from automated browsers, or off the real domain.
import { currentSystem } from '../systems/registry';

const DOMAIN = 'mohamedmelekchtourou.com';
const END = '/api/p';
const SESSION_GAP = 30 * 60_000;
const VID_LIFE = 395 * 86_400_000; // 13 months, never extended by a visit
const IDLE = 60_000; // no touch for a minute: the visitor stopped looking (unless a video with sound plays)

type Ev = Record<string, unknown>;
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch {} };

/** The visitor's choice (Settings, the terms): no measurement at all from this browser. */
export const statsRefused = () => get('mmc-stats-off') === '1';
export function refuseStats(no: boolean) {
  put('mmc-stats-off', no ? '1' : null);
  if (no) { put('mmc-vid', null); put('mmc-sess', null); }
}
/** Global Privacy Control: the browser already says no for the visitor. */
export const gpc = () => (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;

const rid = () => [...crypto.getRandomValues(new Uint32Array(3))].map((n) => n.toString(36)).join('').slice(0, 20).padEnd(10, '0');

function enabled() {
  if (location.hostname !== DOMAIN && get('mmc-stats-dev') !== '1') return false;
  if (statsRefused() || get('mmc-ops') === '1' || gpc() || navigator.webdriver) return false;
  return /^\/(?!ops\/)/.test(location.pathname);
}

function start() {
  // ---------- who: a random id kept 13 months at most (none if the browser keeps nothing: the server then uses a
  // hash of the day that it forgets), and the visit (30 minutes without a sign of life starts a new one)
  const now = Date.now();
  let vid: string | null = null, fresh = false;
  const kept = get('mmc-vid')?.split('.');
  if (kept && /^[a-z0-9]{10,20}$/.test(kept[0]) && now - Number(kept[1]) < VID_LIFE) vid = kept[0];
  else { vid = rid(); fresh = true; put('mmc-vid', `${vid}.${now}`); if (get('mmc-vid') === null) { vid = null; fresh = false; } }
  const sess = get('mmc-sess')?.split('.');
  let sid = sess && /^[a-z0-9]{10,20}$/.test(sess[0]) && now - Number(sess[1]) < SESSION_GAP ? sess[0] : '';
  const newVisit = !sid;
  if (!sid) sid = rid();
  const alive = () => put('mmc-sess', `${sid}.${Date.now()}`);
  alive();

  // The studio is above the systems. One of them running inside a screen is a page of its own, and measures itself.
  const studio = document.documentElement.dataset.page === 'studio';
  const sys = studio ? 'studio' : currentSystem();
  const framed = window.top !== window ? 1 : undefined;
  const lang = document.documentElement.lang === 'en' ? 'en' : 'fr';
  const profile = () => get('mmc-visitor') || undefined;
  let path = location.pathname;
  let queue: Ev[] = [];
  let timer = 0;

  function flush() {
    clearTimeout(timer); timer = 0;
    if (!queue.length) return;
    const body = JSON.stringify({ v: vid, s: sid, tp: navigator.maxTouchPoints || 0, e: queue });
    queue = [];
    alive();
    const ok = navigator.sendBeacon?.(END, new Blob([body], { type: 'text/plain' }));
    if (!ok) fetch(END, { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(() => {});
  }
  const soon = (ms = 2000) => { if (!timer) timer = window.setTimeout(flush, ms); };

  // ---------- engaged time: counted while the page is in front and the visitor is there
  let act = performance.now(), tick = performance.now(), acc = 0, touched = false, told = false, press = -1e9;
  const playing = () => [...document.querySelectorAll<HTMLMediaElement>('video, audio')].some((m) => !m.paused && !m.muted && m.volume > 0);
  setInterval(() => {
    const t = performance.now(), dt = Math.min(t - tick, 2000);
    tick = t;
    if (document.visibilityState === 'visible' && document.activeElement?.tagName !== 'IFRAME' && (t - act < IDLE || playing())) acc += dt;
  }, 1000);
  // the time since the last report, and once per page that the visitor has touched it (what makes a visit count)
  const engaged = () => {
    if (acc < 500 && !(touched && !told)) return;
    const [a, b] = zone.split(':');
    queue.push({ k: 'e', p: path, sys, f: framed, a: a || undefined, b, ms: Math.round(acc), i: touched ? 1 : undefined });
    acc = 0;
    if (touched) told = true;
  };
  // the view of the studio that is open (« sheet:the-landlord »): its time is told when another one takes its place
  const open = () => (studio ? document.documentElement.dataset.view ?? '' : '');
  let zone = open();
  addEventListener('mmc-view', () => { engaged(); zone = open(); });
  const human = (e: Event) => {
    if (!e.isTrusted) return;
    act = performance.now();
    if (e.type !== 'mousemove' && e.type !== 'wheel') press = act;
    if (!touched && e.type !== 'mousemove') { touched = true; engaged(); soon(800); }
  };
  for (const type of ['pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(type, human, { capture: true, passive: true });
  let moved = 0;
  addEventListener('mousemove', (e) => { const t = performance.now(); if (t - moved > 1000) { moved = t; human(e); } }, { capture: true, passive: true });
  setInterval(() => { if (document.visibilityState === 'visible' && acc >= 1000) { engaged(); flush(); } }, 20_000);

  // ---------- pages: this one, then each address a system's window gives the page (Windows, the Mac)
  const view = (first: boolean) => {
    const e: Ev = { k: 'v', p: path, sys, f: framed, l: lang, pr: profile() };
    if (first) {
      let r: string | undefined;
      try { r = document.referrer ? new URL(document.referrer).hostname : undefined; } catch {}
      const q = new URLSearchParams(location.search);
      const u = { s: q.get('utm_source') || q.get('ref') || undefined, m: q.get('utm_medium') || undefined, c: q.get('utm_campaign') || undefined };
      Object.assign(e, {
        r: r && r !== location.hostname ? r : undefined,
        u: u.s || u.m || u.c ? u : undefined,
        tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
        bl: navigator.language,
        sw: screen.width, sh: screen.height,
        n: fresh && newVisit ? 1 : undefined,
      });
    }
    queue.push(e);
    soon();
  };
  const moved_ = () => {
    if (location.pathname === path) return;
    engaged();
    path = location.pathname;
    told = false;
    view(false);
  };
  for (const m of ['pushState', 'replaceState'] as const) {
    const orig = history[m];
    history[m] = function (this: History, ...args: Parameters<History['pushState']>) { const r = orig.apply(this, args); moved_(); return r; } as History['pushState'];
  }
  addEventListener('popstate', moved_);

  // ---------- named moments, from anywhere: dispatchEvent(new CustomEvent('mmc-stat', { detail: { n, a, b, c } }))
  const out = (href: string): string | null => {
    let u: URL;
    try { u = new URL(href, location.href); } catch { return null; }
    if (u.protocol === 'mailto:') return 'email';
    if (u.protocol === 'tel:') return 'phone';
    if (!/^https?:$/.test(u.protocol)) return null;
    const h = u.hostname.replace(/^www\./, '');
    if (h === location.hostname || h === DOMAIN) {
      const f = u.pathname.match(/^\/(contactform|telechargements)\/([^/]+\.(?:pdf|zip|7z|rar))$/i);
      return f ? `${f[1] === 'contactform' ? 'cv' : 'download'}:${f[2].toLowerCase()}` : null;
    }
    if (/wa\.me$|whatsapp\.com$/.test(h)) return 'whatsapp';
    if (/linkedin\.com$/.test(h)) return 'linkedin';
    if (/github\.com$/.test(h)) return 'github';
    if (/apps\.apple\.com$/.test(h)) return 'appstore';
    if (/play\.google\.com$/.test(h)) return 'playstore';
    return h.slice(0, 80);
  };
  const moment = (n: string, a?: string, b?: string, c?: string) => {
    // a program counts when the visitor opened it (a click or a key just before), not when a system reopens a window
    // itself; a view of the studio also counts when a link led straight to it
    if (n === 'open' && c !== 'link' && performance.now() - press > 1500) return;
    if (n === 'open' && a === 'url') { const to = b && out(b); if (to) moment('out', to); return; }
    if (!a) return;
    queue.push({ k: 'x', n, a, b, c, p: path, sys });
    // a switch reloads the page, a link may leave it: send now
    if (n === 'switch' || n === 'out') { engaged(); flush(); } else soon();
  };
  const text = (x: unknown) => (x ? String(x) : undefined);
  addEventListener('mmc-stat', (e) => { const d = (e as CustomEvent).detail || {}; moment(String(d.n || ''), text(d.a), text(d.b), text(d.c)); });
  const click = (e: MouseEvent) => {
    const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href]');
    const to = a && out(a.href);
    if (to) moment('out', to);
  };
  addEventListener('click', click, true);
  addEventListener('auxclick', click, true);

  // ---------- leaving or hiding the page: what is left goes now
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { engaged(); flush(); } });
  addEventListener('pagehide', () => { engaged(); flush(); });

  view(true);
}

if (enabled()) {
  // a page prerendered by the browser (speculation, a hovered link) is not a visit until it is shown
  const doc = document as Document & { prerendering?: boolean };
  const go = () => { if (document.visibilityState === 'visible') start(); else document.addEventListener('visibilitychange', function once() { if (document.visibilityState !== 'visible') return; document.removeEventListener('visibilitychange', once); start(); }); };
  if (doc.prerendering) document.addEventListener('prerenderingchange', go, { once: true });
  else go();
}
