"""The film's sound: the music, the game's own sounds and the narrator, each line placed on its picture."""
import json, subprocess, sys, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.ndimage import uniform_filter1d
SR = 48000; B = lambda b: b * 60 / 140
D = B(108) + 3.2; N = int(D * SR)
src = open('plan.js').read()
V = json.loads(subprocess.run(['node', '-e', "require('./plan.js');console.log(JSON.stringify(PLAN.voix))"], capture_output=True, text=True).stdout)
mus, _ = sf.read('stem-musique.wav'); jeu, _ = sf.read('stem-jeu.wav')
mus, jeu = mus[:N], jeu[:N]
f = lambda x, lo, hi: sosfilt(butter(2, [lo, hi], 'bandpass', fs=SR, output='sos'), x, axis=0)
db = lambda x: 10 ** (x / 20)
def ride(pts):  # smooth ramps, never a jump
    t = np.arange(N) / SR; p = sorted(pts); y = np.interp(t, [a for a, _ in p], [b for _, b in p]); return uniform_filter1d(y, int(.12 * SR))
# --- the narrator
rng = np.random.default_rng(3)
def salle(sec, bright):
    n = int(sec * SR); t = np.arange(n) / SR
    h = rng.standard_normal((n, 2)) * np.exp(-t * 6.9 / sec)[:, None]; h[:int(.018 * SR)] = 0
    h = sosfilt(butter(2, [180, bright], 'bandpass', fs=SR, output='sos'), h, axis=0); return h / np.sqrt((h ** 2).sum(0)).mean()
HALL = salle(2.4, 4200); ROOM = salle(.35, 7000)
STYLE = [(0, .26), (.5, .1), (0, 0), (1.2, .1), (0, 0), (0, 0), (0, 0), (0, 0), (.3, 0), (1.5, .22), (.8, .08), (1, .08), (1.5, 0)]  # level, hall: the first line plays the epic trailer, the rest is close and dry
dry = np.zeros((N + 3 * SR, 2)); wet = np.zeros_like(dry); room = np.zeros_like(dry); spans = []
cache = {}
for n_, (clip, a, z, at) in enumerate(V):
    if clip not in cache:
        x, sr = sf.read(f'v2/{clip}.wav'); x = np.interp(np.arange(int(len(x) * SR / sr)) * sr / SR, np.arange(len(x)), x)
        x = sosfilt(butter(2, 75, 'highpass', fs=SR, output='sos'), x)
        e = np.sqrt(uniform_filter1d(x ** 2, int(.02 * SR)) + 1e-10); act = e > e.max() * .08
        g = np.minimum(1, (np.sqrt((x[act] ** 2).mean()) * 1.1 / uniform_filter1d(np.maximum(e, 1e-4), int(.05 * SR))) ** .45)  # a gentle leveller
        x = x * np.where(e > 1e-4, g, 1); x /= np.sqrt((x[act] ** 2).mean()); x = x + .35 * sosfilt(butter(1, 2800, 'highpass', fs=SR, output='sos'), x)
        cache[clip] = x * .115
    x = cache[clip][int(a * SR):int(z * SR)].copy(); r = int(.012 * SR); x[:r] *= np.linspace(0, 1, r); x[-r * 3:] *= np.linspace(1, 0, r * 3)
    g, w = STYLE[n_]; x *= db(g); i = int(at * SR); dry[i:i + len(x)] += x[:, None]; (wet if w else room)[i:i + len(x)] += x[:, None] * (w or .10)
    on = np.where(np.abs(x) > .012)[0]; spans.append((clip, at + on[0] / SR, at + on[-1] / SR))
voix = dry[:N] + np.stack([fftconvolve(wet[:, k], HALL[:, k])[:N] + fftconvolve(room[:, k], ROOM[:, k])[:N] for k in (0, 1)], 1)
# --- levels: the shape of the film, then a soft step back under each line
forme = ride([(0, -3), (.7, -2), (B(16) - .3, -1), (B(16), 0), (B(24), 1), (B(40) - .1, 1), (B(40) + .2, -2), (B(47), -1), (B(48), 1.5), (B(72) - .1, 2), (B(72) + .25, -1.5), (B(80), -.5), (B(92) - .1, .5), (B(92), 1.5), (B(100), 0), (B(107), 0), (B(108), 1.5), (D, 1.5)])
pts = [(0, 0)]
S2 = sorted((a, z, -8.5) for c, a, z in spans); M = []
for a, z, d in S2:
    if M and a - M[-1][1] < .7: M[-1][1] = max(z, M[-1][1]); M[-1][2] = min(d, M[-1][2])
    else: M.append([a, z, d])
for a, z, d in M: pts += [(a - .3, 0), (a - .03, d), (z, d), (z + .45, 0)]
sous = ride(pts)
x = f(mus, 300, 4000)
m = (mus - .28 * f(mus, 1200, 3800)) * db(forme + sous)[:, None]
jt = jeu * db(-5 + sous * .7)[:, None]
jt = np.sign(jt) * np.where(np.abs(jt) < .5, np.abs(jt), .5 + .35 * np.tanh((np.abs(jt) - .5) / .35))
mix = m * .62 + jt * .55 + voix * 1.3
for n, y in (('m', m * .62), ('j', jt * .55), ('v', voix * 1.3)): sf.write(f'mix-{n}.wav', y, SR, subtype='PCM_24')
sf.write('premix.wav', mix, SR, subtype='PCM_24')
meas = subprocess.run(['ffmpeg', '-hide_banner', '-i', 'premix.wav', '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
st = json.loads(meas[meas.rindex('{'):meas.rindex('}') + 1]); g = -16 - float(st['input_i'])
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'premix.wav', '-af', f'volume={g:.2f}dB,alimiter=limit=0.84:attack=3:release=70:level=false', '-ar', '48000', '-c:a', 'pcm_s24le', 'mix.wav'], check=True)
print('LUFS', st['input_i'], 'gain', round(g, 1), 'LRA', st['input_lra'])
q = lambda y: uniform_filter1d(f(y, 300, 4000).mean(1) ** 2, 2400)[::480]
Vq, Mq = q(voix * 1.3), q(m * .62 + jt * .55); o = []
for clip, a, z in spans:
    i, j = int(a * 100), int(z * 100); A, C = Vq[i:j], Mq[i:j]; k = A > A.max() / 60; r = 10 * np.log10(A[k] / (C[k] + 1e-9)); o.append(f'{clip} {a:.2f}-{z:.2f} : {np.median(r):.0f} dB (pire quart {np.percentile(r, 25):.0f})')
print('\n'.join(o))
json.dump(spans, open('spans.json', 'w'))
