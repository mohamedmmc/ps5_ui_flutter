// TEMPORA! in four beats: watch four lights, then answer on the same beat. The lights are enough, the sound is a choice.
import { gesture } from '../core/audience';
import { el, icon, t } from '../core/dom';
import { clamp } from '../core/math';
import { audio } from '../core/sound';

const BEAT = 600;
export function beatTry(host: HTMLElement) {
  const s = t.beat;
  host.innerHTML = `<div class="beatTop"><strong>${s.title}</strong><button type="button" id="beatSound" aria-pressed="false">${icon('mute')}<span>${s.off}</span></button></div>
    <div class="lamps" aria-hidden="true">${[0, 1, 2, 3].map((i) => `<i style="--n:${i}"><b></b></i>`).join('')}</div>
    <p id="beatSay" role="status">${s.say}</p>`;
  const press = el('button', { type: 'button', id: 'beatGo', textContent: s.start });
  host.append(press);
  const say = host.querySelector('#beatSay')!, lamps = [...host.querySelectorAll<HTMLElement>('.lamps i')], mute = host.querySelector<HTMLElement>('#beatSound')!;
  let run = 0, t0 = 0, context: AudioContext | null = null, on = false, marks: (number | undefined)[] = [], sung = -1, spoken = '';
  const tell = (text: string) => { if (text !== spoken) { spoken = text; say.textContent = text; } };
  function note(hz: number, long = 0.12) {
    if (!on || !context) return;
    const at = context.currentTime, o = context.createOscillator(), g = context.createGain();
    o.type = 'triangle';
    o.frequency.value = hz;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.16, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, at + long);
    o.connect(g);
    g.connect(context.destination);
    o.start(at);
    o.stop(at + long + 0.02);
  }
  mute.onclick = async () => {
    if (!on && !(context = await audio())) return;
    on = !on;
    mute.setAttribute('aria-pressed', String(on));
    mute.innerHTML = `${icon(on ? 'sound' : 'mute')}<span>${on ? s.on : s.off}</span>`;
    if (on) note(660);
  };
  function end() {
    cancelAnimationFrame(run);
    run = 0;
    const good = marks.filter((m) => m! > 0).length;
    lamps.forEach((l, i) => { l.style.setProperty('--k', '0'); l.className = marks[i] === 2 ? 'perfect' : marks[i] === 1 ? 'good' : 'miss'; });
    tell(s.score(good, marks.every((m) => m === 2)));
    press.textContent = s.again;
    host.classList.remove('reply');
    note(good === 4 ? 880 : 330, 0.3);
  }
  function tick(now: number) {
    if (!host.isConnected) { run = 0; return; }
    const at = (now - t0) / BEAT, n = Math.floor(at);
    if (n >= 0 && n < 8 && n !== sung) { sung = n; note(n < 4 ? [523, 523, 523, 784][n] : 262, 0.09); }
    const reply = at >= 3.55;
    host.classList.toggle('reply', reply);
    tell(at < 0 ? s.ready : reply ? s.yours : s.look);
    press.textContent = reply ? s.press : s.watch;
    lamps.forEach((l, i) => {
      if (!reply) { l.className = at >= i && at < i + 0.45 ? 'lit' : ''; return; }
      const d = i + 4 - at;
      if (marks[i] === undefined && d < -0.36) marks[i] = 0;
      const m = marks[i];
      l.className = m === undefined ? (Math.abs(d) < 0.16 ? 'due' : '') : ['miss', 'good', 'perfect'][m];
      l.style.setProperty('--k', m === undefined && d < 1 ? clamp(1 - d).toFixed(3) : '0');
    });
    if (at > 7.5 || marks.filter((m) => m !== undefined).length === 4) { end(); return; }
    run = requestAnimationFrame(tick);
  }
  function hit(now: number) {
    if (!run) { gesture('beat'); marks = []; sung = -1; t0 = now + 500; press.textContent = s.watch; run = requestAnimationFrame(tick); return; }
    const at = (now - t0) / BEAT - 4;
    if (at < -0.4) return;
    const i = clamp(Math.round(at), 0, 3);
    if (marks[i] !== undefined) return;
    const gap = Math.abs(at - i) * BEAT, mark = gap < 75 ? 2 : gap < 170 ? 1 : 0;
    marks[i] = mark;
    note(mark ? [523, 587, 659, 784][i] : 196);
  }
  let hand = false;
  press.onpointerdown = (e) => { if (!e.button) { hand = true; hit(performance.now()); } };
  press.onkeydown = (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); e.stopPropagation(); hit(performance.now()); } };
  // A click without a pointer comes from assistive technology.
  press.onclick = () => { if (!hand) hit(performance.now()); hand = false; };
}
