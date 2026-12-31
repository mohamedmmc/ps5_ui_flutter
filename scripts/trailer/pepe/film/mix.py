# The film's sound: the march, the game's own noises shot by shot, and each recorded line on the mouth that says it.
import sys, json, subprocess, os
sys.path.insert(0, '/Users/macbook/Desktop/test 2/pepe-va-bien/tools')
import numpy as np
from montage import *
SR = 48000; N = int(END * SR); db = lambda x: 10 ** (x / 20)
def read(p, ch=2, a=0, d=None):
    c = ['ffmpeg', '-v', 'error', *(['-ss', f'{a:.4f}'] if a else []), '-i', p, *(['-t', f'{d:.4f}'] if d else []), '-f', 'f32le', '-ar', str(SR), *(['-ac', str(ch)] if ch else []), '-']
    return np.frombuffer(subprocess.run(c, capture_output=True, check=True).stdout, np.float32).reshape(-1, ch).astype(np.float64)
def smooth(y, s): n = max(1, int(s * SR)); c = np.cumsum(np.r_[np.full(n, y[0]), y]); return (c[n:] - c[:-n]) / n
def band(x, lo, hi):
    X = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(len(x), 1 / SR); g = 1 / np.sqrt(1 + (lo / np.maximum(f, 1)) ** 4) / np.sqrt(1 + (f / hi) ** 4); return np.fft.irfft(X * (g[:, None] if x.ndim > 1 else g), len(x), axis=0)
def conv(x, h): n = len(x) + len(h); return np.fft.irfft(np.fft.rfft(x, n, axis=0) * np.fft.rfft(h, n, axis=0), n, axis=0)[:len(x)]
rng = np.random.default_rng(5)
def room(sec, bright): n = int(sec * SR); t = np.arange(n) / SR; h = band(rng.standard_normal((n, 2)) * np.exp(-t * 6.9 / sec)[:, None], 200, bright); h[:int(.008 * SR)] = 0; return h / np.sqrt((h ** 2).sum(0)).mean()
def put(y, x, t): i = int(round(t * SR)); a = max(0, -i); n = min(len(x) - a, N - i - a); y[i + a:i + a + n] += x[a:a + n]
# ---- the voices
dry = np.zeros((N, 2)); spans = []
for id, t, a, b, g, fr in lines():
    x = band(read(f'{F}/voix/{id}.mp3', 1)[:, 0], 85, 15000)[int(a * SR):int(b * SR)]; e = np.sqrt(np.maximum(smooth(x ** 2, .03), 1e-12)); on = e > e.max() * .08
    x = x * np.minimum(1.6, (np.sqrt((x[on] ** 2).mean()) / np.maximum(e, e.max() * .05))) ** .35; x /= np.sqrt((x[on] ** 2).mean()); r = int(.01 * SR); x[:r] *= np.linspace(0, 1, r); x[-r:] *= np.linspace(1, 0, r)
    put(dry, np.repeat((x * .13 * db(g))[:, None], 2, 1), t + a); k = np.where(np.abs(x) > .25)[0]; spans.append((id, t + a + k[0] / SR, t + a + k[-1] / SR, fr))
voice = dry + .16 * conv(dry, room(.45, 6000))
# ---- the noises of the game, each shot with its own, never past its cut
game = np.zeros((N, 2)); LV = {'titre': 0, 'fin': 0}
for (t, clip, into, outing, first), nxt in zip(CUTS, [c[0] for c in CUTS[1:]] + [END]):
    if clip in ('titre', 'fin'): continue
    x = read(f'{F}/prises/{outing}.wav', 4, first + into, nxt - t + .12)[:, :2]; r = int(.008 * SR); q = min(len(x), int(.12 * SR)); x[:r] *= np.linspace(0, 1, r)[:, None]; x[-q:] *= np.linspace(1, 0, q)[:, None]; put(game, x * db(LV.get(clip, 0)), t)
for f, t, g, p in FX: x = read(f'{F}/bruits/{f}.mp3', 1)[:, 0]; put(game, np.stack([x * np.sqrt((1 - p) / 2), x * np.sqrt((1 + p) / 2)], 1) * 1.3 * db(g), t)
# ---- the music steps back under each line, gently, and never stops
mus = read(f'{F}/musique.wav')[:N]; mus = np.pad(mus, ((0, N - len(mus)), (0, 0))); pts = [(0, 0)]; M = []
for _, a, b, _ in spans:
    if M and a - M[-1][1] < .8: M[-1][1] = b
    else: M.append([a, b])
D = -7.5
for a, b in M: pts += [(a - .25, 0), (a - .03, D), (b, D), (b + .4, 0)]
duck = smooth(np.interp(np.arange(N) / SR, *zip(*pts)), .1); mus = (mus - .3 * band(mus, 1200, 3800) * (duck / D)[:, None]) * db(duck)[:, None]
game = np.sign(game) * np.where(np.abs(game) < .4, np.abs(game), .4 + .3 * np.tanh((np.abs(game) - .4) / .3)) * db(duck * .45)[:, None]
GM, GG, GV = .62, .75, 1.25
end = np.clip((END - np.arange(N) / SR) / .5, 0, 1)[:, None]; mix = (mus * GM + game * GG + voice * GV) * end
raw = mix.astype(np.float32).tobytes(); I = ['-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-']
m = subprocess.run(['ffmpeg', '-hide_banner', *I, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], input=raw, capture_output=True).stderr.decode(); st = json.loads(m[m.rindex('{'):m.rindex('}') + 1]); g = -15.8 - float(st['input_i'])
subprocess.run(['ffmpeg', '-v', 'error', '-y', *I, '-af', f'volume={g:.2f}dB,alimiter=limit=0.83:attack=3:release=70:level=false', '-c:a', 'pcm_s24le', f'{F}/son.wav'], input=raw, check=True)
print('avant', st['input_i'], 'LUFS, gain', round(g, 1), 'dB')
q = lambda y: smooth(band(y, 300, 4000).mean(1) ** 2, .05)[::480]; V, O = q(voice * GV), q(mus * GM + game * GG)
for id, a, b, _ in spans: i, j = int(a * 100), int(b * 100); A, C = V[i:j], O[i:j]; k = A > A.max() / 60; r = 10 * np.log10(A[k] / (C[k] + 1e-9)); print(f'{id:14s} {a:6.2f} -> {b:6.2f}   voix au-dessus du reste : {np.median(r):4.0f} dB, au pire {np.percentile(r, 15):4.0f}')
json.dump(spans, open(f'{F}/repliques.json', 'w'), ensure_ascii=False)
