// The sounds of the desk, off until someone asks for them. Each video keeps its own controls and its own volume.
import { gesture } from './audience';
import { $$, icon, notice, t } from './dom';

let on = false, context: AudioContext | null = null;
/** The audio of the page, started by a click. Null when the browser has none. */
export async function audio() {
  try { context ??= new AudioContext(); await context.resume(); return context; } catch { return null; }
}
export function tone(hz = 372) {
  if (!on || !context) return;
  const now = context.currentTime;
  for (const f of [hz, hz * 1.501]) {
    const osc = context.createOscillator(), g = context.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(f * 1.018, now + 0.155);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.036, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.23);
    osc.connect(g);
    g.connect(context.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }
}
export async function toggleSound() {
  if (!on && !(await audio())) { notice(t.soundNone); return; }
  on = !on;
  const say = on ? t.soundOff : t.soundOn;
  $$('[data-sound]').forEach((b) => {
    b.innerHTML = icon(on ? 'sound' : 'mute');
    b.setAttribute('aria-pressed', String(on));
    b.title = say;
    b.setAttribute('aria-label', say);
  });
  if (on) { tone(441); gesture('sound'); }
  notice(on ? t.soundIsOn : t.soundIsOff);
}
