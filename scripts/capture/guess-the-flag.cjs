// Atlas · Guess the Flag, new design: a solo run and a two-player room, filmed frame by frame at a true 60 fps on a
// virtual clock (vclock.js, next to this file). Made for public/media/projects/guess-the-flag/{solo,multiplayer}.*
//
// Setup (a local copy of the game, so nothing reaches the real leaderboard):
//   1. copy "~/Desktop/guess the flag" without node_modules/.git/data to a scratch folder, symlink its node_modules,
//      and in server/gameManager.js multiply the two round timers (ROUND_DURATION_MS, REVEAL_DURATION_MS) by 1000:
//      the script drives the rounds itself.
//   2. run it with Node 22 (better-sqlite3 is built for it), with this folder's server-clock.cjs preloaded:
//        DATA_DIR=<scratch>/data PORT=3077 node -r <this folder>/server-clock.cjs server/index.js
//      The server's Date.now then follows the virtual clock the script sets on 127.0.0.1:3999.
//   3. node guess-the-flag.cjs <outDir> solo|multi   (Playwright from ~/Desktop/workiversary, headful off-screen
//      Chromium with the Mac's GPU for CesiumJS; about a minute per video)
// Questions are random: look at the frames before keeping a take.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium, devices } = require('/Users/macbook/Desktop/workiversary/node_modules/playwright');

const OUT = process.argv[2];
const WHICH = process.argv[3];
const B = 'http://127.0.0.1:3077/';
const FPS = 60;
const DT = 1000 / FPS;
// 10:30 UTC: the sun stands over Africa and Europe, the side of the planet the menu opens on.
const EPOCH = Date.UTC(2026, 11, 10, 10, 30, 0);
const VCLOCK = fs.readFileSync(path.join(__dirname, 'vclock.js'), 'utf8').replace('__EPOCH__', String(EPOCH));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const setServer = (v) => fetch(`http://127.0.0.1:3999/?v=${v}`).then((r) => r.text());

class Phone {
  constructor(page, { film = false, frames = null } = {}) { this.p = page; this.film = film; this.frames = frames; this.n = 0; }
  async init() { this.cdp = await this.p.context().newCDPSession(this.p); }
  /** One frame: advance the clock by 1/60 s, keep the server in step, then (when filming) take the picture. */
  async step(record, settle) {
    const now = await this.p.evaluate((dt) => window.__vtick(dt), DT);
    if (this.film) await setServer(now);
    if (settle) await sleep(settle);
    if (record && this.frames) {
      const { data } = await this.cdp.send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(this.frames, `f${String(this.n++).padStart(5, '0')}.png`), Buffer.from(data, 'base64'));
    }
  }
  /** Let `ms` of virtual time pass. Off camera, each frame also waits a little real time so tiles and images load. */
  async wait(ms, { record = true, settle = record ? 4 : 12 } = {}) {
    for (let i = 0, k = Math.round(ms / DT); i < k; i++) await this.step(record, settle);
  }
  /** Run `fn(k)` on every frame for `ms` (k from 0 to 1), filming. */
  async during(ms, fn) {
    const k = Math.round(ms / DT);
    for (let i = 1; i <= k; i++) { await this.p.evaluate(fn.src, fn.arg(i / k)); await this.step(true, 4); }
  }
  async tap(sel, nth = 0) {
    const el = this.p.locator(sel).nth(nth);
    const box = await el.boundingBox();
    if (!box) throw new Error('not visible: ' + sel);
    await this.p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  }
  async until(fn, arg, { maxMs = 15000, record = false } = {}) {
    for (let i = 0; i < maxMs / DT; i++) { if (await this.p.evaluate(fn, arg)) return; await this.step(record, record ? 4 : 12); }
    throw new Error('timeout waiting: ' + fn.toString().slice(0, 80));
  }
}

const correctIndex = (miss) => () => {
  const img = [...document.querySelectorAll('img')].find((x) => /flagcdn/.test(x.src) && x.offsetParent);
  const code = img && (img.src.match(/\/([a-z-]+)\.png/) || [])[1];
  const name = code ? new Intl.DisplayNames(['en'], { type: 'region' }).of(code.toUpperCase().split('-')[0]) : '';
  const o = [...document.querySelectorAll('button.option')].filter((b) => b.offsetParent);
  const norm = (x) => x.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '');
  let k = o.findIndex((b) => norm(b.textContent) === norm(name));
  if (k < 0) k = o.findIndex((b) => norm(name).includes(norm(b.textContent)) || norm(b.textContent).includes(norm(name)));
  return k;
};
const pick = async (ph, miss = false) => {
  const k = await ph.p.evaluate(correctIndex(miss));
  const i = miss ? (Math.max(0, k) + 2) % 4 : Math.max(0, k);
  if (k < 0) console.log('  (answer not found, tapping', i, ')');
  await ph.tap('button.option:visible', i);
  return k >= 0;
};
const optionsReady = () => [...document.querySelectorAll('button.option')].filter((b) => b.offsetParent && !b.disabled).length === 4 &&
  [...document.querySelectorAll('img')].some((x) => /flagcdn/.test(x.src) && x.offsetParent && x.complete && x.naturalWidth > 0);
const nextReady = () => { const b = document.getElementById('cp-next'); return !!(b && b.offsetParent); };

/** The country card scrolls a little, eased, so its fact and the Wikipedia intro show. */
const sheetScroll = {
  src: (k) => {
    const panel = document.getElementById('country-panel');
    if (!panel) return;
    const all = [panel, ...panel.querySelectorAll('*')];
    const box = all.find((e) => e.scrollHeight > e.clientHeight + 40 && /(auto|scroll)/.test(getComputedStyle(e).overflowY));
    if (!box) return;
    if (box.__from == null) box.__from = box.scrollTop;
    const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    box.scrollTop = box.__from + Math.min(box.scrollHeight - box.clientHeight, 300) * e;
  },
  arg: (k) => k,
};

async function phone(browser, nick, film, frames) {
  const ctx = await browser.newContext({ ...devices['iPhone 14'], deviceScaleFactor: 2, locale: 'en-GB', serviceWorkers: 'block' });
  await ctx.addInitScript(VCLOCK);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('  [page]', String(e).slice(0, 160)));
  const ph = new Phone(page, { film, frames });
  await ph.init();
  await page.goto(B, { waitUntil: 'domcontentloaded' });
  await ph.until(() => !!document.getElementById('nick-input') && !!document.getElementById('nick-input').offsetParent, null, { maxMs: 20000 });
  await page.fill('#nick-input', nick);
  await ph.tap('#nick-go');
  await ph.wait(1500, { record: false });
  return ph;
}

function encode(frames, out, posterAt) {
  const list = fs.readdirSync(frames).filter((f) => f.endsWith('.png')).sort();
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(frames, 'f%05d.png'),
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-movflags', '+faststart', '-an', out]);
  const pf = path.join(frames, list[Math.min(list.length - 1, Math.floor(list.length * posterAt))]);
  execFileSync('magick', [pf, '-quality', '82', out.replace(/\.mp4$/, '.webp')]);
  execFileSync('magick', [pf, '-resize', '480x', '-quality', '80', out.replace(/\.mp4$/, '-card.webp')]);
  console.log('video', path.basename(out), `${(fs.statSync(out).size / 1048576).toFixed(1)} MB`, `${(list.length / FPS).toFixed(1)} s`, `${list.length} frames`);
}

(async () => {
  await setServer(EPOCH);
  const browser = await chromium.launch({ headless: false, args: ['--window-position=-4000,-4000', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--hide-scrollbars'] });
  const frames = path.join(OUT, `.frames-${WHICH}`);
  fs.rmSync(frames, { recursive: true, force: true }); fs.mkdirSync(frames, { recursive: true });

  if (WHICH === 'solo') {
    const p = await phone(browser, 'Melek', true, frames);
    await p.wait(5000, { record: false, settle: 30 }); // the planet's tiles come in
    console.log('filming solo');
    await p.wait(1000);
    await p.tap('#globe-zoom-in'); await p.wait(1700);
    await p.tap('[data-action=game][data-game=flag]'); await p.wait(1500);
    await p.tap('[data-action=play-mode][data-mode=solo]');
    const plan = [{ miss: false, hold: 2200, scroll: true }, { miss: false, hold: 1900 }, { miss: true, hold: 2100 }, { miss: false, hold: 2000 }];
    for (const [r, s] of plan.entries()) {
      await p.until(optionsReady, null, { record: true });
      await p.wait(r === 0 ? 1200 : 1000);
      await pick(p, s.miss);
      await p.until(nextReady, null, { record: true });
      await p.wait(s.hold);
      if (s.scroll) { await p.during(1100, sheetScroll); await p.wait(1300); }
      if (r === plan.length - 1) break;
      await p.tap('#cp-next');
      await p.wait(300);
    }
    await p.wait(400);
    encode(frames, path.join(OUT, 'solo.mp4'), 0.5);
  }

  if (WHICH === 'multi') {
    const p = await phone(browser, 'Melek', true, frames);
    await p.wait(3000, { record: false, settle: 30 });
    await p.tap('[data-action=game][data-game=flag]'); await p.wait(1200, { record: false });
    await p.tap('[data-action=play-mode][data-mode=multi]');
    await p.until(() => /Room code/i.test(document.body.innerText) && !!document.getElementById('lobby-start'), null, { maxMs: 10000 });
    await p.wait(1500, { record: false });
    const code = await p.p.evaluate(() => (document.body.innerText.match(/Room code\s+([A-Z])\s*([A-Z])\s*([A-Z])\s*([A-Z])/i) || []).slice(1).join(''));
    console.log('room', code);
    const q = await phone(browser, 'Sami', false, null);
    await q.tap('[data-action=join-room]'); await q.wait(900, { record: false });
    await q.p.fill('#nick-code-input', code);

    console.log('filming multi');
    await p.wait(1600);
    await q.tap('#nick-go'); // Sami joins
    await p.until(() => /Sami/.test(document.body.innerText), null, { record: true, maxMs: 6000 });
    await p.wait(1800);
    await p.tap('#lobby-start');
    for (let r = 0; r < 3; r++) {
      await p.until(optionsReady, null, { record: true });
      await q.wait(600, { record: false, settle: 0 });
      await p.wait(1100);
      await pick(q, r === 1); // Sami misses the second flag
      await p.wait(800);
      await pick(p, false);
      await p.until(nextReady, null, { record: true });
      await p.wait(r === 2 ? 2600 : 2300);
      if (r === 2) break;
      await p.tap('#cp-next');
      await p.wait(300);
    }
    encode(frames, path.join(OUT, 'multiplayer.mp4'), 0.55);
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
