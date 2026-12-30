"""The band: plays a written score with the recorded instruments of GarageBand, mixes it, and writes the MIDI file that
GarageBand opens. Nothing is synthesized: every sound is a recording from Apple's library on this Mac.

Two players:
  - the tuned instruments (.exs) go through Apple's own sampler (orchestra.swift), offline;
  - the drum kits, the snaps, the claps and the music box, which that sampler refuses outside of GarageBand, are read
    straight from their files: the .exs says where each take starts, for which key and which strength.

Everything lives on a grid of sixteenth notes (« slots ») counted from the first frame of the film, so that a note can
be written on a picture. Needs numpy, scipy, soundfile, ffmpeg and swiftc.
"""
import hashlib
import json
import os
import re
import struct
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import butter, fftconvolve, lfilter, sosfilt

SR = 44100
HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
WORK = ROOT / 'previews' / 'trailer-build' / 'music'
LOGIC = Path('/Library/Application Support/Logic')
GARAGE = Path('/Library/Application Support/GarageBand/Instrument Library/Sampler')
LOOPS = Path('/Library/Audio/Apple Loops/Apple')
INSTRUMENTS = [LOGIC / 'Sampler Instruments', GARAGE / 'Sampler Instruments']
SAMPLES = [LOGIC / 'EXS Factory Samples', GARAGE / 'Sampler Files']

# Attack of each instrument, measured (seconds): the notes are sent that much early, so that they sound on the grid.
LATE = {'Trumpets+': .012, 'Trombones+': .026, 'Full Brass+': .022, 'Full Brass Staccato': .022, 'French Horns+': .028,
        'French Horn Solo+': .028, 'French Horns Crescendo': .06, 'Tuba Solo+': .035, 'Clarinet Solo+': .033,
        'Clarinet Solo Staccato': .03, 'Bassoon Solo+': .018, 'Bassoon Solo Staccato': .018, 'Flute Solo+': .05,
        'Flute Solo Staccato': .03, 'Alto Sax': .038, 'Strings': .02, 'Strings Pizzicato iOS KB': .021,
        'Strings Staccato iOS KB': .03, 'Strings Sustain iOS KB': .1, 'String Ensemble': .14, 'Upright Jazz Bass': .012,
        'Fingerstyle Electric Bass': .016, 'Vintage Strat': .002, 'Classical Acoustic Guitar': .002, 'Grand Piano': .005,
        'Yamaha Grand Piano': .012, 'Harp': .006, 'African Marimba': .003, 'Classical Male Ensemble+': .06,
        'Classical Ensemble+': .06}


# ---------------------------------------------------------------- small things
def db(x):
    return 10 ** (np.asarray(x, float) / 20)


def stereo(x):
    return np.stack([x, x], 1) if x.ndim == 1 else x[:, :2]


def filt(x, kind, f, order=2):
    return sosfilt(butter(order, f, kind, fs=SR, output='sos'), x, axis=0)


def peak_eq(x, f, gain, q=.9):
    a, w = 10 ** (gain / 40), 2 * np.pi * f / SR
    al = np.sin(w) / (2 * q)
    b = np.array([1 + al * a, -2 * np.cos(w), 1 - al * a])
    c = np.array([1 + al / a, -2 * np.cos(w), 1 - al / a])
    return lfilter(b / c[0], c / c[0], x, axis=0)


def shelf(x, f, gain, high=True):
    a, w = 10 ** (gain / 40), 2 * np.pi * f / SR
    k, r = np.cos(w) * (1 if high else -1), np.sin(w) * np.sqrt(2 * a)
    sign = -2 if high else 2
    b = np.array([(a + 1) + (a - 1) * k + r, sign * ((a - 1) + (a + 1) * k), (a + 1) + (a - 1) * k - r]) * a
    c = np.array([(a + 1) - (a - 1) * k + r, -sign * ((a - 1) - (a + 1) * k), (a + 1) - (a - 1) * k - r])
    return lfilter(b / c[0], c / c[0], x, axis=0)


def loudness(x):
    """Integrated loudness (LUFS, BS.1770): silence does not count."""
    y = lfilter([1.53090959966428, -2.65097935920316, 1.16908116469238], [1, -1.66363794391344, .71259542806644], x, axis=0)
    y = lfilter([1, -2, 1], [1, -1.98916967362979, .98919159781614], y, axis=0)
    p = np.concatenate([[0], np.cumsum((y ** 2).sum(1))])
    w, h = int(.4 * SR), int(.1 * SR)
    i = np.arange(0, max(1, len(x) - w), h)
    m = (p[np.minimum(i + w, len(x))] - p[i]) / w + 1e-14
    lu = -.691 + 10 * np.log10(m)
    a = m[lu > -70]
    if not len(a):
        return -np.inf
    a = m[(lu > -70) & (lu > -.691 + 10 * np.log10(a.mean()) - 10)]
    return float(-.691 + 10 * np.log10(a.mean()))


def speed(x, k):
    """The recording played k times faster (and higher)."""
    if abs(k - 1) < 1e-5:
        return x
    t = np.arange(0, len(x) - 2, k)
    i = t.astype(int)
    f = (t - i)[:, None]
    return x[i] * (1 - f) + x[i + 1] * f


def load(path):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'],
                       capture_output=True, check=True)
    return np.frombuffer(p.stdout, np.float32).reshape(-1, 2).astype(float)


def loop(name):
    """One of the recordings of the Apple Loops library, by its name."""
    return load(next(LOOPS.rglob(name + '.caf')))


# ---------------------------------------------------------------- the instrument files
_index = {}


def instrument(name):
    if not _index:
        for r in INSTRUMENTS:
            for f in sorted(r.rglob('*.exs')):
                _index.setdefault(f.stem, f)
    return _index[name]


def zones(path):
    """The takes of an .exs file: root key, range of keys, range of strengths, place in the sample file, group."""
    b = Path(path).read_bytes()
    i, zs, groups, files = 0, [], [], []
    while i + 84 <= len(b):
        kind, size = b[i + 3] & 15, struct.unpack_from('<I', b, i + 4)[0]
        name = b[i + 20:i + 84].split(b'\0')[0].decode('latin1')
        u = lambda o, f='<I': struct.unpack_from(f, b, i + o)[0]
        if kind == 1:
            zs.append({'name': name, 'key': b[i + 85], 'gain': u(88, 'b'), 'k0': b[i + 90], 'k1': b[i + 91],
                       'v0': b[i + 93], 'v1': b[i + 94], 'a': u(96), 'z': u(100), 'group': u(172, '<i'), 'file': u(176, '<i')})
        elif kind == 2:
            groups.append(name)
        elif kind == 3:
            # A long file name is shortened in the title of the chunk: the real one is further in it.
            full = [s for s in re.findall(rb'[ -~]{5,}', b[i + 84:i + 84 + size]) if s.lower().endswith((b'.caf', b'.aif', b'.wav'))]
            files.append((full[-1] if full else name.encode()).decode())
        i += 84 + size
    for z in zs:
        z['group'] = groups[z['group']] if 0 <= z['group'] < len(groups) else ''
        z['file'] = files[z['file']]
    return zs


_files, _whole = {}, {}


def sample_file(name):
    if not _files:
        for r in SAMPLES:
            for f in r.rglob('*_consolidated.caf'):
                _files.setdefault(f.name, f)
    if name in _files:
        return _files[name]
    stem = re.split(r'_#|_consol', name)[0]
    return next(f for n, f in sorted(_files.items()) if n.startswith(stem))


class Takes:
    """An instrument read take by take, round and round, so that two hits in a row are never the same recording."""

    def __init__(self, name, group=None, tuned=False, longest=3.0):
        self.zs = [z for z in zones(instrument(name)) if group is None or re.search(group, z['group'] + ' ' + z['name'])]
        self.tuned, self.longest, self.turn, self.read = tuned, longest, {}, {}

    def hit(self, key, vel, anykey=False):
        c = [z for z in self.zs if anykey or z['k0'] <= key <= z['k1']]
        if not c:
            raise KeyError(f'no take for key {key}')
        near = [z for z in c if z['v0'] <= vel <= z['v1']]
        if not near:
            d = min(min(abs(z['v0'] - vel), abs(z['v1'] - vel)) for z in c)
            near = [z for z in c if min(abs(z['v0'] - vel), abs(z['v1'] - vel)) == d]
        k = (key, near[0]['a'])
        self.turn[k] = self.turn.get(k, -1) + 1
        z = near[self.turn[k] % len(near)]
        w = (z['file'], z['a'])
        if w not in self.read:
            f = sample_file(z['file'])
            a, b = z['a'], min(z['z'], z['a'] + int(self.longest * 48000))
            try:
                x, sr = sf.read(f, start=a, stop=b)
            except sf.LibsndfileError:  # a compressed file: decoded whole, once
                if f not in _whole:
                    _whole[f] = load(f)
                x, sr = _whole[f][a:b], SR
            assert sr == SR, (f, sr)
            x = stereo(x)
            e = np.abs(x).max(1)
            x = x[max(0, int(np.argmax(e > e.max() * .06)) - 12):]
            x[-300:] *= np.linspace(1, 0, min(300, len(x)))[:, None]
            self.read[w] = x * db(z['gain'])
        x = self.read[w]
        return speed(x, 2 ** ((key - z['key']) / 12)) if self.tuned else x


class Kit:
    """A drum kit on the usual keys: 36 kick, 38 snare, 37 rim, 40 edge, 42 closed hat, 33 foot, 46 open hat, 41 to 50 toms,
    49 and 57 crashes, 51 ride, 53 bell. The hat is recorded at seven openings: 42 takes the tightest, 46 a loose one."""

    def __init__(self, name):
        self.all, self.tight, self.loose = Takes(name), Takes(name, r'HH:(Brush_)?o1'), Takes(name, r'HH:(Brush_)?o5')

    def hit(self, key, vel, anykey=False):
        return (self.tight if key == 42 else self.loose if key == 46 else self.all).hit(key, vel)


class Mandolin:
    """GarageBand has no mandolin to play: the nylon guitar, an octave lower and played twice as fast, with its strings
    in pairs, a hair apart, the way a mandolin is strung."""

    def __init__(self, score, lo=55, hi=88):
        keys, step = range(lo, hi + 1), 1.8
        wav = WORK / 'mandolin.wav'
        if not wav.exists():
            ev = [e for i, k in enumerate(keys) for j, v in enumerate((64, 112))
                  for e in ([(2 * i + j) * step + .1, 0, k - 12, v], [(2 * i + j) * step + 1.6, 1, k - 12, 0])]
            job = {'sr': SR, 'tracks': [{'exs': str(instrument('Classical Acoustic Guitar')), 'out': str(wav),
                                         's': len(keys) * 2 * step + 1, 'ev': ev}]}
            f = WORK / 'mandolin.json'
            f.write_text(json.dumps(job))
            subprocess.run([str(score._orchestra()), str(f)], check=True)
        x, self.notes = sf.read(wav)[0], {}
        for i, k in enumerate(keys):
            for j in (0, 1):
                a = int(((2 * i + j) * step + .1) * SR)
                y = x[a:a + int(1.6 * SR)]
                p, q = speed(y, 2 * 2 ** (5 / 1200)), speed(y, 2 * 2 ** (-5 / 1200))
                n = min(len(p), len(q)) - 200
                y = p[:n].copy()
                y[200:] += q[:n - 200] * .8
                y[-2000:] *= np.linspace(1, 0, 2000)[:, None]
                self.notes[k, j] = y / np.abs(y).max()

    def __call__(self, key, vel):
        return self.notes[key, int(vel > 84)]


# ---------------------------------------------------------------- the score
PITCH = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def midi(n):
    """« Eb4 » -> 63."""
    p, i = PITCH[n[0]], 1
    while n[i] in 'b#':
        p += -1 if n[i] == 'b' else 1
        i += 1
    return 12 * (int(n[i:]) + 1) + p


def mel(text, slot=0, vel=90, tr=0):
    """« C4>:2 G4':1 r:4 C5+Eb5~:8 »: pitch, length in sixteenths. ' short, > accent, ~ tied. Bars (|) are only for the
    eye. Returns [slot, length, key, strength, style] notes."""
    out, t = [], slot
    for tok in text.replace('|', ' ').split():
        n, d = tok.rsplit(':', 1)
        art = ''
        while n[-1] in "'>~":
            art += n[-1]
            n = n[:-1]
        if n != 'r':
            for p in n.split('+'):
                out.append([t, float(d), midi(p) + tr, min(127, vel + (14 if '>' in art else 0)), art])
        t += float(d)
    return out


def move(notes, slots=0, tr=0, vel=0):
    return [[t + slots, d, m + tr, int(np.clip(v + vel, 1, 127)), a] for t, d, m, v, a in notes]


def swell(notes, v0, v1):
    """The strength of the notes goes from v0 to v1 along the phrase."""
    a, z = min(n[0] for n in notes), max(n[0] for n in notes)
    return [[t, d, m, int(v0 + (v1 - v0) * ((t - a) / max(1e-9, z - a)) ** 1.3), s] for t, d, m, v, s in notes]


def grid(pattern, slot, key, vel=100, bars=1, step=1.0):
    """« X..x..o. »: X accent, x normal, o soft, - ghost. Repeated « bars » times."""
    p = pattern.replace(' ', '').replace('|', '')
    lv = {'X': 1.0, 'x': .8, 'o': .6, '-': .36}
    return [[slot + (b * len(p) + i) * step, 1, key, int(vel * lv[c]), ''] for b in range(bars) for i, c in enumerate(p) if c in lv]


class Score:
    def __init__(self, name, bpm, slots, swing=()):
        self.name, self.bpm, self.six, self.slots = name, bpm, 15 / bpm, slots
        self.swing, self.tracks = swing, {}
        WORK.mkdir(parents=True, exist_ok=True)

    def t(self, slot):
        """Slot -> seconds. Where the music swings, the second sixteenth of each pair comes later."""
        r = next((r for a, z, r in self.swing if a <= slot < z), .5)
        pair, f = divmod(slot, 2)
        f = f * r if f <= 1 else r + (f - 1) * (1 - r)
        return (pair * 2 + f * 2) * self.six

    def add(self, track, notes, **how):
        """how: play (instrument), kind (exs, takes, sound), level (loudness, LUFS), pan, room, hall, gm, fx, ride."""
        tr = self.tracks.setdefault(track, {'notes': [], 'how': {}})
        tr['how'].update(how)
        tr['notes'] += notes
        return self

    # ---- players
    def _orchestra(self):
        exe = WORK / 'orchestra'
        src = HERE / 'orchestra.swift'
        if not exe.exists() or exe.stat().st_mtime < src.stat().st_mtime:
            subprocess.run(['swiftc', '-O', str(src), '-o', str(exe)], check=True)
        return exe

    def _events(self, tr):
        how, rng = tr['how'], np.random.default_rng(len(tr['notes']))
        late, human = LATE.get(how['play'], .01), how.get('human', .004)
        by = {}
        for t, d, m, v, a in sorted(tr['notes']):
            gate = .5 if "'" in a else 1.02 if '~' in a else how.get('gate', .92)
            t0 = self.t(t) - late + rng.normal(0, human * .5) + .5
            t1 = self.t(t + d * gate) - late * .5 + .5
            by.setdefault(int(m), []).append([t0, max(t1, t0 + .05), int(np.clip(v + rng.integers(-4, 5), 1, 127))])
        ev = []
        for m, l in by.items():
            for i, (a0, a1, v) in enumerate(l):
                if i + 1 < len(l):
                    a1 = min(a1, l[i + 1][0] - .008)
                ev += [[round(a0, 5), 0, m, v], [round(a1, 5), 1, m, 0]]
        return sorted(ev)

    def _tuned(self, todo):
        """The tuned instruments, four at a time; a part that has not changed is not played again."""
        jobs = []
        for name in todo:
            tr = self.tracks[name]
            job = {'exs': str(instrument(tr['how']['play'])), 's': self.t(self.slots) + 4.5, 'ev': self._events(tr)}
            key = hashlib.sha1(json.dumps(job).encode()).hexdigest()[:16]
            job['out'] = str(WORK / f'{key}.wav')
            tr['wav'] = job['out']
            if not os.path.exists(job['out']):
                jobs.append(job)
        exe = self._orchestra()

        def run(js):
            if not js:
                return ''
            with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False) as f:
                json.dump({'sr': SR, 'tracks': js}, f)
            r = subprocess.run([str(exe), f.name], capture_output=True, text=True)
            os.unlink(f.name)
            return r.stdout + r.stderr
        # Now and then Apple's sampler starts before its takes are read, and a part comes out silent: every note is
        # checked, and a part with a hole is played again, alone.
        with ThreadPoolExecutor(4) as ex:
            said = ''.join(ex.map(run, [jobs[i::4] for i in range(4)]))
        if 'ERROR' in said:
            raise SystemExit(said)
        for job in jobs:
            for again in range(5):
                lost = missing(job)
                if not lost:
                    break
                run([job])
            if lost:
                os.unlink(job['out'])
                raise SystemExit(f"{Path(job['exs']).stem}: no sound for the keys {sorted({m for _, m in lost})}, first at {lost[0][0] - .5:.2f} s")

    def _takes(self, tr, n):
        how, x, rng = tr['how'], np.zeros((n, 2)), np.random.default_rng(len(tr['notes']))
        p = how['play']
        for t, d, m, v, a in sorted(tr['notes']):
            y = p.hit(int(m), v, how.get('anykey', False)) if hasattr(p, 'hit') else p(int(m), v)
            if how.get('length'):
                k = min(len(y), int((self.t(t + d) - self.t(t) + how['length']) * SR))
                y = y[:k].copy()
                f = min(k, int(how['length'] * SR))
                y[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5
            y = y * (v / 100) ** how.get('curve', .6)
            i = int((self.t(t) + rng.normal(0, how.get('human', .003) * .5)) * SR)
            i = max(0, i)
            y = y[:n - i]
            x[i:i + len(y)] += y
        return x

    # ---- mix
    def mix(self, stops=(), ride=(), level=-16.0):
        """stops: (slot, fade in seconds, slot where the sound comes back). ride: (slot, dB) for the whole band."""
        n = int((self.t(self.slots) + 3.5) * SR)
        self._tuned([k for k, tr in self.tracks.items() if tr['how'].get('kind', 'exs') == 'exs'])
        rooms = {}
        for kind, preset, length in (('room', 1, .55), ('hall', 4, 1.7)):
            f = WORK / f'room-{preset}.wav'
            if not f.exists():
                subprocess.run([str(self._orchestra()), '--room', str(preset), str(f)], check=True)
            ir = sf.read(f)[0]
            ir = ir * np.exp(-np.arange(len(ir)) / SR * 6.9 / length)[:, None]
            rooms[kind] = ir[:int(length * 1.6 * SR)] / np.sqrt((ir ** 2).sum() / 2)
        dry, send, self.stems = np.zeros((n, 2)), {k: np.zeros((n, 2)) for k in rooms}, {}
        for name, tr in self.tracks.items():
            how = tr['how']
            if how.get('kind', 'exs') == 'exs':
                x = sf.read(tr['wav'])[0][int(.5 * SR):][:n]
                x = np.pad(x, ((0, n - len(x)), (0, 0)))
            else:
                x = self._takes(tr, n)
            for f in how.get('fx', ()):
                x = f(x)
            lu = loudness(x)
            if not np.isfinite(lu):
                raise SystemExit(f'{name}: silent')
            x = x * db(how['level'] - lu)
            if how.get('ride'):
                x = x * db(np.interp(np.arange(n), [self.t(s) * SR for s, _ in how['ride']], [g for _, g in how['ride']]))[:, None]
            pan, mid = (how.get('pan', 0) + 1) * np.pi / 4, x.mean(1, keepdims=True)
            wide = how.get('wide', .5)
            x = (x * wide + mid * (1 - wide)) * np.array([np.cos(pan), np.sin(pan)]) * 1.414
            self.stems[name] = x
            dry += x
            send['room'] += x * how.get('room', .15)
            send['hall'] += x * how.get('hall', .1)
        out = dry
        for k, ir in rooms.items():
            s = filt(filt(send[k], 'hp', 220), 'lp', 8000, 1)
            out = out + np.stack([fftconvolve(s[:, c], ir[:, c])[:n] for c in (0, 1)], 1) * .5
        if ride:
            out *= db(np.interp(np.arange(n), [self.t(s) * SR for s, _ in ride], [g for _, g in ride]))[:, None]
        # The stops: the whole band and its echo fall silent together.
        g = np.ones(n)
        for a, fade, z in stops:
            i, j, f = int(self.t(a) * SR), int(self.t(z) * SR) - 60, int(fade * SR)
            g[i:i + f] *= np.linspace(1, 0, f) ** 1.5
            g[i + f:j] = 0
        out *= g[:, None]
        out = filt(out, 'hp', 32)
        out = glue(out)
        out *= db(level - loudness(out[:int(self.t(self.slots) * SR)]))
        return limit(out)[:int(self.t(self.slots) * SR)]

    # ---- the file for GarageBand
    def write_midi(self, path):
        tpb = 960

        def vlq(k):
            b = [k & 127]
            k >>= 7
            while k:
                b.append(k & 127 | 128)
                k >>= 7
            return bytes(reversed(b))

        def chunk(ev):
            out, last = b'', 0
            for tick, _, data in sorted(ev, key=lambda e: (e[0], e[1])):
                out += vlq(tick - last) + data
                last = tick
            out += b'\0\xff\x2f\0'
            return b'MTrk' + struct.pack('>I', len(out)) + out
        text = lambda kind, s: bytes([0xff, kind]) + vlq(len(s.encode())) + s.encode()
        chunks = [chunk([(0, 0, text(3, self.name)), (0, 1, b'\xff\x51\x03' + struct.pack('>I', round(6e7 / self.bpm))[1:]),
                         (0, 1, b'\xff\x58\x04\x04\x02\x18\x08')])]
        ch = 0
        for name, tr in self.tracks.items():
            gm = tr['how'].get('gm')
            if gm is None:
                continue
            c = 9 if gm == 'drums' else ch % 15 + (ch % 15 >= 9)
            ev = [(0, 0, text(3, name))]
            if gm != 'drums':
                ch += 1
                ev.append((0, 1, bytes([0xc0 | c, gm])))
            for t, d, m, v, a in tr['notes']:
                key = tr['how'].get('gmkey', int(m))
                t0 = round(self.t(t) * self.bpm / 60 * tpb)
                t1 = round(self.t(t + d * (.5 if "'" in a else .95)) * self.bpm / 60 * tpb)
                ev += [(t0, 3, bytes([0x90 | c, key, int(np.clip(v, 1, 127))])), (max(t0 + 20, t1), 2, bytes([0x80 | c, key, 0]))]
            chunks.append(chunk(ev))
        Path(path).write_bytes(b'MThd' + struct.pack('>IHHH', 6, 1, len(chunks), tpb) + b''.join(chunks))


def missing(job):
    """The notes of a part that cannot be heard in its recording."""
    x = np.abs(sf.read(job['out'])[0]).max(1)
    return [(t, m) for t, kind, m, v in job['ev'] if kind == 0 and x[int(t * SR):int((t + .3) * SR)].max(initial=0) < 2e-4]


def glue(x, ratio=1.8, att=.03, rel=.25):
    """A gentle compression of the whole band, over its loudest passages."""
    k = 64
    e = 20 * np.log10(np.sqrt(np.maximum(0, uniform_filter1d((x ** 2).mean(1), 1024))) + 1e-9)[::k]
    want = -np.maximum(0, e - (np.percentile(e, 95) - 5)) * (1 - 1 / ratio)
    a, r, u, g = np.exp(-k / SR / att), np.exp(-k / SR / rel), 0.0, np.empty(len(want))
    for i, w in enumerate(want):
        c = a if w < u else r
        u = c * u + (1 - c) * w
        g[i] = u
    return x * db(np.interp(np.arange(len(x)), np.arange(len(g)) * k, g))[:, None]


def limit(x, ceiling=-1.5):
    p = float(db(ceiling))
    e = maximum_filter1d(np.abs(x).max(1), 441)
    g = uniform_filter1d(np.minimum(1, p / (e + 1e-9)), 441)
    return np.clip(x * g[:, None], -p, p)
