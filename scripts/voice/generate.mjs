#!/usr/bin/env node
// Narration for the « Nouvelle partie » cinematics, generated with ElevenLabs (text-to-speech with timestamps).
// The voice is English on both sites, like a game trailer: the French pages keep their French subtitles under it.
// Games are done one by one, and each has its own vibe (scripts/voice/vibes.json): a narrator, a delivery (voice
// settings) and, when the facts read better in that tone, its own script, with the French subtitles that go with it.
//
// The narration reads what the cinematic shows: it is taken from the built pages (the `cine` data of each project
// page), so build the site first. One audio file per scene, plus a small manifest per game and language with the
// text and the start time of every character (the cinematic syncs its subtitles to the voice with it).
//
// Usage (from the project root, after `astro build`):
//   node scripts/voice/generate.mjs --only the-landlord            # dry run for one game: its lines and their cost
//   node scripts/voice/generate.mjs --only the-landlord --go       # generate that game (nothing is billed twice)
//   options: --voice <voice id or name> (this run's narrator)   --budget 9000   --force   --lang en|fr|all (default en)
//
// vibes.json, per game (every field optional):
//   "the-landlord": {
//     "vibe": "Classy and elegant",                      (a note for us, not sent anywhere)
//     "voice": "George",                                 (a voice name from the ElevenLabs account, or a voice id)
//     "settings": { "stability": 0.7, "similarity_boost": 0.8, "style": 0.1, "speed": 0.92 },
//     "script": { "tagline": { "en": "Spoken line.", "fr": "Its French subtitle." }, ... }
//   }
//   Scenes: title, tagline, line0, line1, line2, numbers (when the game has figures), end. A scene left out of the
//   script reads the page's own text. Changing a line, the voice or the settings regenerates that line only.
//   A game with a trailer (scripts/trailer/<slug>.json) can instead have free lines, in order:
//     "lines": [{ "id": "l01", "en": "Spoken line.", "fr": "Its French subtitle." }, ...]
//
// Key and voice: put them in `.env.voice` at the project root (git-ignored), never in the code:
//   ELEVENLABS_API_KEY=...
//   ELEVENLABS_VOICE_ID=...          (the French voice; also used for English unless ELEVENLABS_VOICE_ID_EN is set)
//   ELEVENLABS_VOICE_ID_EN=...       (optional)
//   ELEVENLABS_MODEL=eleven_multilingual_v2   (optional)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIST = path.join(ROOT, 'dist');
const OUT = path.join(ROOT, 'public/media/voice');

// ---------- options and secrets ----------
const args = process.argv.slice(2);
const flag = (n) => args.includes(`--${n}`);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const envFile = path.join(ROOT, '.env.voice');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const KEY = process.env.ELEVENLABS_API_KEY || '';
const VOICE = { fr: process.env.ELEVENLABS_VOICE_ID || '', en: process.env.ELEVENLABS_VOICE_ID_EN || process.env.ELEVENLABS_VOICE_ID || '' };
const MODEL = process.env.ELEVENLABS_MODEL || 'eleven_multilingual_v2';
const GO = flag('go');
const FORCE = flag('force');
const LANGS = (opt('lang', 'en') === 'all' ? ['fr', 'en'] : [opt('lang', 'en')]).filter((l) => l === 'fr' || l === 'en');
// Each game's vibe. The narrator: --voice for this run, else the game's vibe, else the default voice of .env.voice.
const vibesFile = path.join(ROOT, 'scripts/voice/vibes.json');
const VIBES = fs.existsSync(vibesFile) ? JSON.parse(fs.readFileSync(vibesFile, 'utf8')) : {};
const vibeOf = (slug) => VIBES[slug] || {};
const voiceFor = (slug, lang) => opt('voice', '') || vibeOf(slug).voice || VOICE[lang];
const DEFAULT_SETTINGS = { stability: 0.55, similarity_boost: 0.75, style: 0.15, use_speaker_boost: true };
const settingsFor = (slug) => ({ ...DEFAULT_SETTINGS, ...(vibeOf(slug).settings || {}) });
const ONLY = opt('only', '') ? opt('only').split(',') : null;
const BUDGET = Number(opt('budget', 'Infinity'));

// ---------- the lines: one per cinematic scene, from the page data ----------
const pageData = (file) => {
  const html = fs.readFileSync(file, 'utf8');
  const m = html.match(/<script type="application\/json" id="page-data">([\s\S]*?)<\/script>/);
  return m ? JSON.parse(m[1]) : null;
};
/** Written text read aloud: a sentence cut short ends on a full stop, « & » is said, a period range reads naturally. */
function spoken(text, fr) {
  return text
    .replace(/\s*…$/, '.')
    .replace(/ & /g, fr ? ' et ' : ' and ')
    .replace(/^(.+?) [–-] (.+)$/, (_, a, b) => {
      if (!fr) return `From ${a} to ${b}`;
      const m = a.charAt(0).toLowerCase() + a.slice(1); // « Avril 2026 » -> « d’avril 2026 », « Mars 2024 » -> « de mars 2024 »
      return `${/^[aeiouyhéèêà]/i.test(m) ? 'D’' : 'De '}${m} à ${b.charAt(0).toLowerCase() + b.slice(1)}`;
    });
}
function lines(c, lang) {
  const fr = lang === 'fr';
  const out = [{ scene: 'title', text: `${c.name}.` }, { scene: 'tagline', text: c.tagline }];
  c.lines.forEach((l, i) => out.push({ scene: `line${i}`, text: /[.!?…]$/.test(l) ? l : `${l}.` }));
  if (c.metric) {
    const v = c.metric.value.trim();
    const plus = v.endsWith('+');
    out.push({ scene: 'numbers', text: `${plus ? (fr ? 'Plus de ' : 'Over ') : ''}${plus ? v.slice(0, -1).trim() : v} ${c.metric.label}.` });
  } else if (c.facts?.length) {
    out.push({ scene: 'numbers', text: `${c.facts[0][0]} : ${c.facts[0][1]}.`.replace(' : ', fr ? ' : ' : ': ') });
  }
  out.push({ scene: 'end', text: `${spoken(c.role, fr)}. ${spoken(c.period, fr)}.` });
  return out.map((l) => (l.scene === 'end' ? l : { ...l, text: spoken(l.text, fr) }));
}
const cineOf = (lang, slug) => {
  const f = path.join(DIST, lang === 'fr' ? 'projets' : 'en/projects', slug, 'index.html');
  return fs.existsSync(f) ? pageData(f)?.cine : null;
};
/** The game's lines in its vibe: its own script where it has one, the page's text elsewhere; each line carries its
 *  French subtitle (the French pages show it under the English voice). */
function script(slug, lang) {
  const c = cineOf(lang, slug);
  if (!c) return null;
  // A trailer's own script: free lines in order (« lines »: [{ "id", "en", "fr" }]), cut and placed by the trailer edit.
  const free = vibeOf(slug).lines;
  if (Array.isArray(free) && free.length) return free.map((l) => ({ scene: l.id, text: lang === 'fr' ? l.fr || l.en : l.en, ...(l.fr ? { fr: l.fr } : {}) }));
  const own = vibeOf(slug).script || {};
  const fr = cineOf('fr', slug);
  const frLines = fr ? lines(fr, 'fr') : [];
  return lines(c, lang).map((l) => {
    const s = own[l.scene];
    const text = s ? (lang === 'fr' ? s.fr || s.en : s.en) : l.text;
    const sub = s ? s.fr : frLines.find((x) => x.scene === l.scene)?.text;
    return { scene: l.scene, text, ...(sub ? { fr: sub } : {}) };
  });
}
const pages = [];
for (const lang of LANGS) {
  const dir = path.join(DIST, lang === 'fr' ? 'projets' : 'en/projects');
  if (!fs.existsSync(dir)) { console.error(`No build found in ${dir}: run the site build first.`); process.exit(1); }
  for (const slug of fs.readdirSync(dir)) {
    if (ONLY && !ONLY.includes(slug)) continue;
    const ls = script(slug, lang);
    if (ls) pages.push({ lang, slug, lines: ls });
  }
}

// ---------- plan: what is missing or changed ----------
// A line is regenerated when its text, its narrator, its settings or the model change.
const modelFor = (slug) => vibeOf(slug).model || MODEL;
const sha = (slug, lang, s) => crypto.createHash('sha1').update(`${modelFor(slug)}|${voiceFor(slug, lang)}|${JSON.stringify(settingsFor(slug))}|${s}`).digest('hex').slice(0, 12);
let total = 0, todo = 0;
const plan = pages.map((p) => {
  const manifestFile = path.join(OUT, p.lang, `${p.slug}.json`);
  const old = fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile, 'utf8')) : null;
  const segs = p.lines.map((l, k) => {
    const prev = old?.segments?.find((s) => s.scene === l.scene);
    const fresh = !FORCE && prev && prev.hash === sha(p.slug, p.lang, l.text) && fs.existsSync(path.join(OUT, p.lang, p.slug, prev.audio));
    total += l.text.length;
    if (!fresh) todo += l.text.length;
    return { ...l, k, fresh, prev };
  });
  return { ...p, manifestFile, segs, old };
});
console.log(`${pages.length} narrations, ${total} characters in all, ${todo} to generate (model ${MODEL}).`);
if (!GO) {
  for (const p of plan) {
    const n = p.segs.filter((s) => !s.fresh).reduce((a, s) => a + s.text.length, 0);
    const v = vibeOf(p.slug);
    console.log(`\n[${p.lang}] ${p.slug} — ${n} characters to generate`);
    console.log(`  vibe: ${v.vibe || '(none)'} · voice: ${voiceFor(p.slug, p.lang) || '(none yet)'} · ${JSON.stringify(v.settings || {})}`);
    p.segs.forEach((s) => console.log(`  ${s.fresh ? '✓' : '+'} ${s.scene.padEnd(8)} ${s.text}${s.fr && p.lang === 'en' ? `\n             fr: ${s.fr}` : ''}`));
  }
  console.log('\nDry run only. Add --go to generate (needs ELEVENLABS_API_KEY in .env.voice; the narrator comes from vibes.json).');
  process.exit(0);
}
if (!KEY) { console.error('Missing ELEVENLABS_API_KEY (put it in .env.voice).'); process.exit(1); }
for (const p of plan) if (!voiceFor(p.slug, p.lang)) { console.error(`No voice for ${p.slug}: pass --voice <id>, add it to scripts/voice/voices.json or set ELEVENLABS_VOICE_ID.`); process.exit(1); }

// ---------- generate ----------
// A narrator given by name: the ElevenLabs default voices are known here (no extra key permission needed); any other
// name is looked up among the account's voices (the key then needs « Voices: read »). An id is used as it is.
const DEFAULT_VOICES = {
  aria: '9BWtsMINqrJLrRacOk9x', roger: 'CwhRBWXzGAHq8TQ4Fs17', sarah: 'EXAVITQu4vr4xnAE8H7y', laura: 'FGY2WhTYpPnrIDTdsKH5',
  charlie: 'IKne3meq5aSn9XLyUdCD', george: 'JBFqnCBsd6RMkjVDRZzb', callum: 'N2lVS1w4EtoT3dr4eOWO', river: 'SAz9YHcvj6GT2YYXdXww',
  liam: 'TX3LPaxmHKxFdv7VOQHJ', charlotte: 'XB0fDUnXU5powFXDhCwa', alice: 'Xb7hH8MSUJpSbSDYk0k2', matilda: 'XrExE9yKIg1WjnnlVkGX',
  will: 'bIHbv24MWmeRgasZH58o', jessica: 'cgSgspJ2msm6clMCkdW9', eric: 'cjVigY5qzO86Huf0OWal', chris: 'iP95p4xoKVk53GoZ742B',
  brian: 'nPczCjzI2devNBz1zQrb', daniel: 'onwK4e9ZLuTAKqWW03F9', lily: 'pFZP5JQG7iQjIQuC4Bku', bill: 'pqHfZKP75CvOlQylNhV4',
};
let accountVoices = null;
async function voiceId(v) {
  if (/^[A-Za-z0-9]{20}$/.test(v)) return v;
  if (DEFAULT_VOICES[v.toLowerCase()]) return DEFAULT_VOICES[v.toLowerCase()];
  if (!accountVoices) {
    const r = await fetch('https://api.elevenlabs.io/v1/voices', { headers: { 'xi-api-key': KEY } });
    if (!r.ok) throw new Error(`ElevenLabs voices ${r.status}: ${(await r.text()).slice(0, 200)}`);
    accountVoices = (await r.json()).voices || [];
  }
  const want = v.toLowerCase();
  const hit = accountVoices.find((x) => x.name.toLowerCase() === want) || accountVoices.find((x) => x.name.toLowerCase().startsWith(`${want} `));
  if (!hit) throw new Error(`No voice named « ${v} » in this ElevenLabs account: add it from the Voice Library or use its id.`);
  return hit.voice_id;
}
async function speak(text, voice, slug) {
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(await voiceId(voice))}/with-timestamps?output_format=mp3_44100_64`, {
    method: 'POST',
    headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ text, model_id: modelFor(slug), voice_settings: settingsFor(slug) }),
  });
  if (!r.ok) throw new Error(`ElevenLabs ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return r.json();
}
let spent = 0;
for (const p of plan) {
  const dir = path.join(OUT, p.lang, p.slug);
  fs.mkdirSync(dir, { recursive: true });
  const segments = [];
  for (const s of p.segs) {
    // Kept as it is, but with the current subtitle (a French subtitle can change without a new recording).
    if (s.fresh) { segments.push({ ...s.prev, ...(s.fr ? { fr: s.fr } : {}) }); continue; }
    if (spent + s.text.length > BUDGET) { console.log(`Budget reached: stopping before ${p.lang}/${p.slug}/${s.scene}.`); break; }
    process.stdout.write(`${p.lang}/${p.slug}/${s.scene} … `);
    const res = await speak(s.text, voiceFor(p.slug, p.lang), p.slug);
    const audio = `${s.scene}.mp3`;
    fs.writeFileSync(path.join(dir, audio), Buffer.from(res.audio_base64, 'base64'));
    const a = res.alignment || res.normalized_alignment;
    const starts = (a?.character_start_times_seconds ?? []).map((t) => Math.round(t * 100) / 100);
    const ends = a?.character_end_times_seconds ?? [];
    spent += s.text.length;
    segments.push({ scene: s.scene, text: s.text, ...(s.fr ? { fr: s.fr } : {}), audio, hash: sha(p.slug, p.lang, s.text), duration: Math.round((ends[ends.length - 1] ?? 0) * 100) / 100, starts });
    console.log('ok');
  }
  if (segments.length === p.segs.length) {
    fs.writeFileSync(p.manifestFile, JSON.stringify({ lang: p.lang, slug: p.slug, model: modelFor(p.slug), voice: voiceFor(p.slug, p.lang), credit: 'elevenlabs.io', ...(p.old?.trailer ? { trailer: p.old.trailer } : {}), segments }));
  }
  if (spent >= BUDGET) break;
}
console.log(`Done: ${spent} characters generated.`);
