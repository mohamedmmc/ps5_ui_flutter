"""The music of « Hang On, Kitty! », written on the pictures of its trailer (scripts/trailer/hang-on-kitty.json).

One piece, from the first second to the last: the same string pattern runs under everything and never stops. 108 BPM,
C minor, the tempo and the key of the game, whose two tunes are here. The hero's theme starts on the rhythm of the meme
(O-I-I-A: long, short, short, long); the godfather's one creeps down by semitones. Each fear winks as it goes by (a slide
whistle, a surf guitar, bubbles), on top of the orchestra, never instead of it. For the last eight bars before the title
everything goes up a tone. One bar = 2.2222 s, sixteen slots; slot 0 = first frame.

  python3 scripts/trailer/music/hang-on-kitty.py           plays, mixes, writes the song and the GarageBand file
  python3 scripts/trailer/music/hang-on-kitty.py --stems   and one file per instrument, in previews/
"""
import subprocess
import sys

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from band import *  # noqa: E402,F403

# Where each scene starts, in slots. The film (its shots, voice and sounds) uses the same numbers.
FEARS, PAGE, LEAP, CITY, HALF, BATH, RISE, LINE, DROP, LIFT, TITLE, END = 64, 96, 160, 176, 240, 304, 352, 368, 400, 464, 528, 568
LETTERS, DOGFALL = DROP - 12, CITY + 40                                          # the five letters; the dog lands
S = Score('Hang On, Kitty! - trailer', 108, END, swing=((DROP, TITLE, .53),))
NAMES = {'Cm': (0, 3, 7), 'Ab': (8, 0, 3), 'Eb': (3, 7, 10), 'Bb': (10, 2, 5), 'G7': (7, 11, 2, 5), 'Fm': (5, 8, 0), 'Db': (1, 5, 8),
         'Dm': (2, 5, 9), 'F': (5, 9, 0), 'Gm': (7, 10, 2), 'A7': (9, 1, 4, 7), 'D': (2, 6, 9)}
ROOT_ = {'Cm': 36, 'Ab': 32, 'Eb': 39, 'Bb': 34, 'G7': 31, 'Fm': 29, 'Db': 37, 'Dm': 38, 'F': 29, 'Gm': 31, 'A7': 33, 'D': 38}
# The harmony of the whole film, one line.
SONG = [(0, 'Cm'), (32, 'Db'), (48, 'G7'), (FEARS, 'Cm'), (PAGE - 4, 'G7'), (PAGE, 'Cm'), (PAGE + 16, 'Ab'), (PAGE + 32, 'Fm'), (PAGE + 48, 'G7'),
        (LEAP, 'Cm'), (LEAP + 8, 'G7'), (CITY, 'Cm'), (CITY + 16, 'Ab'), (CITY + 32, 'Eb'), (CITY + 48, 'Fm'), (CITY + 56, 'G7'),
        (HALF, 'Ab'), (HALF + 16, 'Bb'), (HALF + 32, 'Cm'), (HALF + 48, 'Fm'), (HALF + 56, 'G7'),
        (BATH, 'Ab'), (BATH + 16, 'Fm'), (BATH + 32, 'G7'), (RISE, 'Ab'), (RISE + 8, 'Bb'), (LINE, 'G7'),
        (DROP, 'Cm'), (DROP + 16, 'Ab'), (DROP + 32, 'Eb'), (DROP + 48, 'Fm'), (DROP + 56, 'A7'),
        (LIFT, 'Dm'), (LIFT + 16, 'Bb'), (LIFT + 32, 'F'), (LIFT + 48, 'Gm'), (LIFT + 56, 'A7'), (TITLE, 'Dm'), (TITLE + 4, 'D')]


def part(a, z):
    """The harmony between two slots: (start, end, chord)."""
    out = []
    for i, (s, c) in enumerate(SONG):
        e = SONG[i + 1][0] if i + 1 < len(SONG) else END
        if s < z and e > a:
            out.append((max(s, a), min(e, z), c))
    return out


def tones(c, lo, hi):
    return [k for k in range(lo, hi + 1) if k % 12 in NAMES[c]]


def warm(x):
    return peak_eq(shelf(x, 6000, -4), 2800, -2)


def bright(x):
    return shelf(x, 5200, 3)


def clean(f):
    return lambda x: filt(x, 'hp', f)


def ramp(points, t):
    return float(np.interp(t, [p for p, _ in points], [v for _, v in points]))


# ================================================================ the engine: one pattern of sixteenths, all along
# Root, root, third, root, fifth, root, third, root, with the accents 3-3-2. Only its strength and its players change.
def engine(a, z, base, force, step=1, fifth=True):
    out = []
    for s, e, c in part(a, z):
        r = base + (ROOT_[c] - base) % 12
        if r > base + 7:
            r -= 12
        third = next(k for k in (3, 4) if (r + k) % 12 in NAMES[c])
        line = (0, 0, third, 0, 7 if fifth else 12, 0, third, 0)
        for t in range(int(s), int(e), step):
            i = (t - int(s)) % 8
            out.append([t, step, r + line[i], int(ramp(force, t) * (1 if i in (0, 3, 6) else .74)), "'"])
    return out


climbing = [[FEARS + 4 * i + j, 1, 48 + i + (0, 0, 3 if i < 7 else 4, 0)[j], int((102 + 2 * i) * (1 if j in (0, 3) else .76)), "'"] for i in range(8) for j in range(4)]
low_engine = engine(0, FEARS, 48, ((0, 62), (30, 72), (FEARS, 100)), 2) + climbing
low_engine += engine(PAGE, LEAP - 16, 48, ((PAGE, 92), (PAGE + 12, 62), (LEAP - 16, 66)), 2)
low_engine += engine(LEAP - 16, LEAP, 48, ((LEAP - 16, 62), (LEAP, 110))) + engine(LEAP, BATH, 48, ((LEAP, 112), (BATH - 4, 112), (BATH, 86)))
low_engine += engine(BATH, RISE, 48, ((BATH, 100), (BATH + 10, 68), (BATH + 32, 70), (RISE, 108))) + engine(RISE, TITLE, 48, ((RISE, 112), (LINE, 108), (LINE + 8, 92), (LETTERS, 104), (DROP, 116), (TITLE, 118)))
low_engine += engine(TITLE, TITLE + 26, 48, ((TITLE, 112), (TITLE + 8, 92), (TITLE + 26, 34)))
high_engine = move(climbing, 0, 12, -14) + engine(LEAP + 8, BATH, 60, ((LEAP + 8, 96), (BATH - 4, 104), (BATH, 70)))
high_engine += engine(RISE - 8, TITLE, 60, ((RISE - 8, 50), (RISE, 100), (LINE, 92), (LINE + 8, 78), (LETTERS, 96), (DROP, 104), (TITLE, 110)))
pluck_engine = engine(PAGE - 4, LEAP - 8, 60, ((PAGE - 4, 74), (PAGE + 6, 58), (LEAP - 8, 74)), 2) + engine(BATH - 4, RISE - 8, 60, ((BATH - 4, 80), (BATH + 6, 66), (RISE - 8, 82)), 2)
harp_engine = [[t, 4, m, v, ''] for s, e, c in part(PAGE, LEAP - 12) + part(BATH, RISE - 6) for t, m, v in
               ((s + 2 * i, (tones(c, 55, 82) * 2)[(0, 2, 4, 1, 3, 5, 2, 4)[i % 8]], 52 + 8 * (i % 4 == 0)) for i in range(int((e - s) // 2)))]

# ================================================================ the ground: basses, held strings, pads
ground = []
for s, e, c in SONG and part(4, TITLE + 34):
    v = ramp(((4, 58), (FEARS - 8, 84), (FEARS, 104), (PAGE, 92), (PAGE + 16, 66), (LEAP - 16, 72), (LEAP, 112), (BATH, 100), (BATH + 16, 74), (RISE - 8, 86), (RISE, 112), (LINE, 108), (DROP, 114), (TITLE, 118), (TITLE + 34, 80)), s)
    ground += [[s, e - s, ROOT_[c] if ROOT_[c] > 30 else ROOT_[c] + 12, int(v), '~']]
ground = [n for n in ground if not FEARS <= n[0] < PAGE - 4]
pad = []
for s, e, c in part(0, FEARS) + part(PAGE - 4, TITLE + 36):
    v = ramp(((0, 58), (FEARS, 78), (PAGE, 92), (PAGE + 16, 66), (LEAP - 14, 68), (LEAP, 92), (BATH, 90), (BATH + 16, 66), (RISE - 6, 78), (RISE, 94), (LINE, 96), (DROP, 98), (TITLE + 34, 90)), s)
    pad += [[s, e - s, k, int(v), '~'] for k in tones(c, 54, 68)[:3]]
air = [[PAGE, 16, 79, 52, '~'], [PAGE + 16, 16, 80, 52, '~'], [PAGE + 32, 16, 80, 54, '~'], [PAGE + 48, 16, 79, 62, '~']]
air += [[BATH, 16, 80, 50, '~'], [BATH + 16, 16, 77, 52, '~'], [BATH + 32, 16, 79, 62, '~']]


def tremolo(notes, step=.5, soft=.72):
    out = []
    for t, d, m, v, a in notes:
        n = max(1, round(d / step))
        for i in range(n):
            shape = .72 + .28 * np.sin(np.pi * min(1, (i + 1) / n))
            out.append([t + i * step, step, m, max(8, int(v * shape * (1 if i % 2 == 0 else soft))), ''])
    return out


def tight(lead, voices=3):
    """The section under the lead: each note of the tune with the chord tones just below it."""
    out = []
    for t, d, m, v, a in lead:
        c = [h for s, h in SONG if s <= t][-1]
        under = [m]
        for k in range(m - 3, m - 17, -1):
            if k % 12 in NAMES[c] and len(under) <= voices and all((k - u) % 12 not in (1, 11) for u in under):
                under.append(k)
        out += [[t, d, k, v - 10, a] for k in under[1:]]
    return out


# ================================================================ 1. The red phone, the list
# The godfather's tune, on a mandolin, over the pattern; the horns take it at the end and carry it into the list.
mando = tremolo(mel('G4:6 Ab4:2 G4:4 Gb4:4 | F4:4 Ab4:4 Db5:6 C5:2 | B4:4 Ab4:4 G4:4 B4:2 D5:2', 16, 78))
shadow = mel('G3:6 Ab3:2 G3:4 Gb3:4 | F3:4 Ab3:4 Db4:6 C4:2 | B3:4 D4:4 F4:4 Ab4:2 B4:2', 16, 58)
shadow = [[t, d, m, int(ramp(((16, 44), (48, 66), (64, 104)), t)), a] for t, d, m, v, a in shadow]
# Eight pictures, one per beat: the band climbs a semitone each time, from C to G, and the last chord opens on the city.
steps = [(FEARS + 4 * i, 36 + i, 4 if i < 7 else 9) for i in range(8)]
stab_low = [[s, d * .8, r + k, 118, ''] for s, r, d in steps for k in (-12, 0)]
stab_mid = [[s, d * .7, r + k, 114, ''] for s, r, d in steps for k in (12, 19, 24)]
stab_top = [[s, d * .55, r + k, 112, ''] for s, r, d in steps for k in (27 if r < 43 else 28, 31, 36)]
stab_str = [[s, d * .8, r + k, 112, ''] for s, r, d in steps for k in (36, 39 if r < 43 else 40, 43)]
growl = mel("C2':.7 Db2':.7 C2':.6", FEARS + 2, 96)                              # the dog
buzz = [[FEARS + 6, 1.6, k, 92, "'"] for k in (50, 55)]                          # the vacuum
ping = [[FEARS + 10 + k * .66, 1, 91, 104 - 14 * k, ''] for k in range(3)]       # the red dot
slither = mel("Eb3':.5 E3':.5 F3':.5 Gb3':.5", FEARS + 14, 98)                   # the cucumber
bubbles = [[FEARS + 18 + k * .33, 1, m, 96 - 4 * k, ''] for k, m in enumerate((88, 84, 81, 76, 72, 69))]  # the bath
screech = [[FEARS + 22 + k * .5, .5, m, 100, "'"] for k in range(4) for m in (86, 87)]                    # the vet

# ================================================================ 2. The blank page
# The pattern goes on, plucked. The theme, far away, on one horn; a music box answers O-I-I-A to the cat; and it rises.
far = mel('C4:2 G4:1 G4:1 C5:8', PAGE + 18, 52)
echo = mel('C6:2 G6:1 G6:1 C7:4', PAGE + 44, 84) + mel('D6:2 A6:1 A6:1 D7:8', TITLE + 18, 74)
rise = swell([[LEAP - 14 + k * .5, .6, m + k // 2, 60, ''] for k in range(28) for m in (59, 71)], 30, 118)
rumble = swell([[LEAP - 14 + k * .5, 1, 36, 60, ''] for k in range(28)], 12, 104)
swells = [[LEAP - 11, 11, 46, 104, ''], [FEARS - 11, 11, 46, 84, ''], [CITY - 9, 9, 46, 100, '']]

# ================================================================ 3. The leap, then the theme: eight bars, nobody speaks
hit_brass = [[LEAP, 7, m, 118, ''] for m in (48, 55, 60, 63, 67)]
fall = swell([[LEAP + 1 + k * .5, .6, 84 - k, 100, ''] for k in range(14)], 108, 84)
climb = swell([[LEAP + 8 + k * .8, .8, m, 90, ''] for k, m in enumerate(midi(n) for n in 'G4 Ab4 B4 C5 D5 Eb5 F5 G5 Ab5 B5'.split())], 76, 122)
pedal = swell([[LINE + 4 * k, 4.2, m, 90, '~'] for k in range(8) for m in (31, 43)], 78, 118)
push = swell([[t, 2, m, 90, ''] for t in range(LEAP + 8, CITY, 2) for m in (43, 53, 59)], 76, 120)
tune = 'C4>:2 G4>:1 G4:1 C5>:6 D5:2 Eb5>:4 | C5:6 Ab4:2 Eb5>:8 | Bb4>:2 Eb5>:1 Eb5:1 G5>:6 F5:2 Eb5:4 | C5>:2 F5>:1 F5:1 Ab5>:4 G5>:2 B5>:1 B5>:1 D6>:4'
theme1 = mel(tune, CITY, 110)
theme2 = mel('Eb5>:6 C5:2 Ab5>:6 G5:2 | F5>:6 D5:2 Bb5>:6 Ab5:2 | G5>:2 G5>:1 G5:1 C6>:6 Bb5:2 Ab5:2 G5:2 | Ab5>:4 C6>:4 B5>:4 D6>:4', HALF, 110)
# The winks, on top of the band.
drop_in = [[DOGFALL - 7, 8, 2, 90, '']]                                          # the dog falls from the sky, whistling
paws = [[DOGFALL, 5, 24, 124, ''], [DOGFALL, 5, 36, 124, '']]
trot = grid('x...x...x...x...', CITY + 48, 60, 92) + grid('..xo..xo..xo..xo', CITY + 48, 61, 86)
reed = mel("C6':2 Ab5':1 Ab5':1 F5':2 Ab5':2 B5':2 G5':1 G5':1 D6':2 B5':2", CITY + 48, 84)
surf = [[t, 1, m + 12, v + 14, "'"] for t, d, m, v, a in engine(HALF, HALF + 32, 48, ((HALF, 88), (HALF + 32, 88)))]
whistle = [[HALF + 20.5, 6, 1, 96, '']]                                          # up the ramp
ping += [[HALF + 32 + k * .66, 1, 91, 104 - 14 * k, ''] for k in range(3)] + [[HALF + 34 + k * .66, 1, 88, 84 - 14 * k, ''] for k in range(3)]
ghost = [[HALF + 40 + k * .5, .6, 84 + (k % 2), 78, ''] for k in range(8)]
gliss = [[BATH - 3.2 + k * .4, 4, m, 72 + 3 * k, ''] for k, m in enumerate((56, 60, 63, 67, 68, 72, 75, 79))] + [[RISE - 3 + k * .36, 4, m, 70 + 3 * k, ''] for k, m in enumerate((55, 59, 62, 65, 67, 71, 74, 77))]

# ================================================================ 4. The bath: the same pattern, small. Then up again, without a gap
# The vibraphone of a hotel bar has the theme; the drum keeps walking.
vibes = mel('C5+Eb5:2 Eb5+G5:1 Eb5+G5:1 Ab5+C6:12 | Ab4+C5:2 C5+F5:1 C5+F5:1 F5+Ab5:12 | B4+D5:2 D5+G5:1 D5+G5:1 G5+B5:8', BATH, 70)
bubbles += [[BATH + 9 + k * .4, 1, m, 80 - 4 * k, ''] for k, m in enumerate((72, 75, 80, 84, 87, 92))] + [[BATH + 25 + k * .4, 1, m, 70 - 4 * k, ''] for k, m in enumerate((89, 84, 80, 77, 72))]
sag = mel('F3:4 E3:4 Eb3:4 D3:4', BATH + 28, 70)                                 # he has to lie down
back = mel('Ab5>:4 G5:2 F5:2 Bb5>:4 Ab5:2 F5:2', RISE, 110)
rise += swell([[RISE - 12 + k * .5, .6, m + k // 2, 60, ''] for k in range(24) for m in (55, 67)], 30, 104)
swells += [[RISE - 10, 10, 46, 92, ''], [LINE - 9, 9, 46, 70, ''], [DROP - 13, 13, 46, 118, '']]
# « What is WRONG with this cat?! »: one held G, a roll, a choir that climbs; then the five letters, five steps of the chord.
roll = swell([[LINE + k * .5, 1, 38, 80, ''] for k in range(63)], 12, 118)
climb2 = []
for k, ks in enumerate(((59, 62, 65), (62, 65, 67), (65, 67, 71), (67, 71, 74), (71, 74, 77))):
    climb2 += tremolo([[LINE + 6.4 * k, 6.4, m, 44 + 18 * k, ''] for m in ks], 1, .85)
voices_up = [[LINE + 8 * k, 8.2, m, 60 + 16 * k, '~'] for k, ks in enumerate(((55, 59, 62), (59, 62, 65), (62, 67, 71), (65, 71, 74))) for m in ks]
letters, letter_bells, letter_toms = [], [], []
for k, (m, tom) in enumerate(zip((67, 71, 74, 77, 80), (43, 43, 47, 47, 48))):
    s = LETTERS + 2 * k
    letters += [[s, 1.6, m, 102 + 4 * k, ''], [s, 1.6, m - 12, 102 + 4 * k, '']]
    letter_bells += [[s, 2, m + 12, 92, '']]
    letter_toms += [[s, 2, tom, 104 + 4 * k, '']]
letters += [[DROP - 2, 1, 83, 118, "'"], [DROP - 1, 1, 86, 120, "'"]]

# ================================================================ 5. OIIAI: the theme and the choir, four bars; then a tone higher, four more
theme3 = mel(tune.replace('G5>:2 B5>:1 B5>:1 D6>:4', 'A5>:2 C#6>:1 C#6>:1 E6>:4').replace('C#', 'Db'), DROP, 114)
theme4 = move(mel(tune, LIFT, 116), 0, 2)
hot = mel("r:10 G5':1 Bb5':1 C6':1 Eb6':1 D6':1 C6':1 | Bb5:2 r:14", DROP + 16, 100)
descant = move(mel('G5:8 Eb5:4 G5:4 | Ab5:8 C6:8 | Bb5:8 G5:8 | Ab5:8 B5:8', LIFT, 100), 0, 2)
runs = swell([[LIFT - 4 + k * .5, .5, m, 90, ''] for k, m in enumerate((69, 73, 74, 76, 77, 79, 81, 85))], 80, 118) + swell([[TITLE - 8 + k * .5, .5, m, 90, ''] for k, m in enumerate((69, 70, 73, 74, 76, 77, 79, 81, 82, 81, 82, 85, 86, 85, 86, 88))], 84, 120)
choir = []
for s, e, c in part(HALF, BATH - 1) + part(DROP, TITLE):
    v = 76 if s < BATH else 100 if s < LIFT else 114
    choir += [[s, e - s, k, v, '~'] for k in tones(c, 60, 77)[:4]]
men = [[s, e - s, k, 100 if s < LIFT else 114, '~'] for s, e, c in part(DROP, TITLE) for k in tones(c, 43, 56)[:2]]
men += [[s, d, r + 12 + k, 104, ''] for s, r, d in steps for k in (0, 7)]
jump = []
PARTY = part(DROP, TITLE)
for i, (s, z, c) in enumerate(PARTY):
    r = ROOT_[c]
    q = ROOT_[PARTY[i + 1][2]] if i + 1 < len(PARTY) else 38
    for a, d, k, v in ((0, 2, 0, 116), (3, 1, 0, 90), (4, 1.6, 12, 104), (6, 1.4, 7, 92), (8, 2, 0, 114), (10, 1.4, 12, 98), (12, 1.6, 7, 104), (14, 1.6, None, 98)):
        if s + a < z:
            jump.append([s + a, d, (q - 1 if q > r else q + 1) if k is None or s + a + 2 >= z else r + k, v, ''])

# ================================================================ 6. The title: O-I-I-A, all together, and it rings
t0 = TITLE
finale = [[t0, 1.7, 74, 124, ''], [t0 + 2, .95, 81, 118, ''], [t0 + 3, .95, 81, 120, ''], [t0 + 4, 20, 86, 122, '']]
fin_mid = [[t0 + s, d, m, 120, ''] for s, d, ks in ((0, 1.8, (50, 57, 65, 69)), (2, .95, (49, 55, 57, 64)), (3, .95, (49, 55, 57, 64)), (4, 20, (50, 57, 66, 69, 74))) for m in ks]
fin_low = [[t0 + s, d, m, 122, ''] for s, d, ks in ((0, 1.8, (26, 38)), (2, .95, (33, 45)), (3, .95, (33, 45)), (4, 18, (26, 38))) for m in ks]
fin_choir = [[t0, 4, m, 118, '~'] for m in (62, 65, 69, 74)] + [[t0 + 4, 24, m, 116, '~'] for m in (62, 66, 69, 74)]

# ================================================================ brass and drums on the big scenes
bones = []
for s, e, c in part(CITY, BATH) + part(RISE, LINE) + part(LIFT, TITLE):
    v = tones(c, 43, 62)[:3]
    hits = ((0, 4, 112), (6, 1, 94), (8, 2, 104), (11, 1, 96), (12, 3.6, 112)) if e - s == 16 else ((0, 2.6, 112), (3, 1, 98), (4, 3.6, 112))
    bones += [[s + a, d, m, q, ''] for m in v for a, d, q in hits]
stomp = [[t, 1, m, 104, "'"] for s, e, c in part(DROP, LIFT) for m in tones(c, 43, 63)[:4] for t in ((s + 2, s + 3, s + 6, s + 10, s + 11, s + 14) if e - s == 16 else (s + 2, s + 3, s + 6))]
hymn = [[s, e - s, k, 104, '~'] for s, e, c in part(HALF, BATH) + part(DROP, TITLE) for k in tones(c, 55, 70)[:3]]

heart = grid('x.....o.........', 0, 36, 60, 2) + grid('x.....o...x.....', 32, 36, 84, 2)
taiko = [n for n in heart if n[0] >= 4] + [[s, 2, 36, 120, ''] for s, r, d in steps] + grid('..x...x...x...xx', FEARS, 41, 92) + grid('..x.x.x.x.xxX...', FEARS + 16, 41, 100)
taiko += grid('x.....o...o.....', PAGE, 36, 62, 3) + [[t, m, k, int(ramp(((LEAP - 16, 50), (LEAP, 118)), t)), a] for t, m, k, v, a in grid('x..x..x.x..x..x.', LEAP - 16, 41, 100) + grid('x.......x.......', LEAP - 16, 36, 100)]
taiko += [[LEAP, 4, 36, 127, '']] + grid('....x..x..x.xxxx', LEAP, 41, 108)
taiko += grid('X.....X...X.....', CITY, 36, 116, 8) + grid('..xo..x.xo..x.xo', CITY, 41, 96, 8) + grid('....x.......x.xx', CITY, 45, 100, 8)
taiko += grid('x.....o...x.....', BATH, 36, 62, 2) + [[t, m, k, int(ramp(((RISE - 16, 54), (RISE, 112)), t)), a] for t, m, k, v, a in grid('x..x..x.x..x..xx', RISE - 16, 41, 100) + grid('x.......x.......', RISE - 16, 36, 100)]
taiko += grid('X..x..x.X..x.xxx', RISE, 36, 116) + grid('x.......x.......', LINE, 36, 84) + [[LETTERS + 2 * k, 2, 41, 100 + 5 * k, ''] for k in range(5)] + [[LETTERS - 4, 2, 36, 96, ''], [DROP - 2, 1, 45, 112, ''], [DROP - 1, 1, 48, 116, '']]
taiko += grid('X.......X.......', DROP, 36, 112, 4) + grid('X.....X...X.....', LIFT, 36, 122, 4) + grid('..xo..x.xo..x.xo', LIFT, 41, 104, 4) + grid('....x.......x.xx', LIFT, 45, 106, 4)
taiko += [[t0, 2, 36, 124, ''], [t0 + 2, 1, 41, 118, ''], [t0 + 3, 1, 41, 120, ''], [t0 + 4, 6, 36, 127, '']]

k1 = [[LEAP + t, 1, 36, v, ''] for t, v in ((0, 124), (4, 100), (8, 106), (10, 104), (12, 114), (14, 112))] + grid('X.....x.X..x..o.', CITY, 36, 116, 7) + grid('X.....x.X.x.x.xx', CITY + 112, 36, 116) + grid('x.......x.......', BATH, 36, 50, 3) + grid('X..x..x.X..x.xxx', RISE, 36, 114)
k1 += [[t0, 2, 36, 124, ''], [t0 + 2, 1, 36, 116, ''], [t0 + 3, 1, 36, 118, ''], [t0 + 4, 3, 36, 126, '']]
s1 = swell([[LEAP + 8 + k * .5, 1, 38, 90, ''] for k in range(16)], 46, 120) + grid('....X..-..-.X.-.', CITY, 38, 114, 7) + grid('....X..-X.x.xxxx', CITY + 112, 38, 114) + grid('....X..-X.x.X.xx', RISE, 38, 116)
s1 += swell([[RISE - 8 + k * .5, 1, 38, 90, ''] for k in range(16)], 20, 104) + [[t0 + 2, 1, 38, 116, ''], [t0 + 3, 1, 38, 120, '']] + roll
hats1 = grid('x...x..xx...x..x', CITY, 51, 104, 8) + grid('x...x..xx...x..x', RISE, 51, 108) + grid('..o...o...o...o.', BATH, 42, 80, 3) + grid('..o...o...o...o.', PAGE, 42, 60, 3)

# The drop: a dance beat under the orchestra.
kick2 = grid('X...X...X...X...', DROP, 36, 120, 8)
clap2 = grid('....X.......X...', DROP, 39, 112, 8)
snare2 = grid('....X..-....X.-.', DROP, 38, 112, 3) + grid('....X..-xxxxXXXX', DROP + 48, 38, 112) + grid('....X..-....X.-.', LIFT, 38, 114, 3) + grid('....X..-xxxxXXXX', LIFT + 48, 38, 116)
hats2 = grid('--x---x---x---x-', DROP, 42, 84, 8)
open2 = grid('..x...x...x...x.', DROP, 46, 92, 8)
shake2 = grid('x.oxx.oxx.oxx.ox', DROP, 60, 80, 8)
crash2 = [[DROP, 8, 49, 122, ''], [DROP + 32, 8, 57, 108, ''], [LIFT, 8, 57, 124, ''], [LIFT + 32, 8, 49, 112, '']]

# ================================================================ the band
motown, floor = Kit('Motown Revisited Kit'), Kit('Four on the Floor Kit')
drums_of_japan = Takes('Taiko Drums', r'GB Ensemble Main')
sounds = {1: loop('Slide Whistle FX 01'), 2: loop('Slide Whistle FX 09')[:int(.98 * SR)]}
for k in sounds:
    sounds[k] = sounds[k] / np.abs(sounds[k]).max() * .5
sounds[2][-2000:] *= np.linspace(1, 0, 2000)[:, None]

# The engine
S.add('Low strings', low_engine, play='Strings Staccato iOS KB', level=-23.5, hall=.12, room=.14, gm=48, pan=.12, fx=[lambda x: peak_eq(x, 240, -2)])
S.add('High strings', high_engine, play='Strings Staccato iOS KB', level=-26.5, hall=.16, room=.12, gm=48, pan=-.28, human=.006, fx=[clean(180), bright])
S.add('Plucked strings', pluck_engine, play='Strings Pizzicato iOS KB', level=-25, hall=.16, room=.2, pan=-.12, gm=45, fx=[bright])
S.add('Harp', harp_engine + bubbles + gliss, play='Harp', level=-27, hall=.3, gm=46, pan=-.3)
S.add('Basses', ground, play='Strings Sustain iOS KB', level=-26, hall=.16, room=.08, gm=43, wide=.3, fx=[lambda x: filt(x, 'lp', 2600, 1)])
S.add('Held strings', pad, play='Strings Sustain iOS KB', level=-28, hall=.3, room=.1, gm=48, fx=[clean(120), warm])
S.add('Air', air, play='Strings', level=-33, hall=.35, gm=49, gate=1, fx=[warm])
S.add('Mandolin', mando, kind='takes', play=Mandolin(S), level=-28.5, pan=.22, room=.2, hall=.22, gm=25, curve=.9, length=.09, fx=[clean(180)])
S.add('Trembling strings', rise + climb2 + ghost, play='Strings Staccato iOS KB', level=-26, hall=.22, room=.1, gm=44, fx=[clean(160)])
S.add('Violins', stab_str + screech + fall + climb + runs + descant + move([n for n in theme4 if n[2] <= 84], 0, 12, -14), play='Strings', level=-22.5, hall=.22, room=.12, pan=-.2, gm=48, fx=[clean(180), bright])
# Brass and voices
S.add('Trumpets', stab_top + theme1 + theme2 + back + theme3 + theme4 + letters + finale, play='Trumpets+', level=-19, hall=.18, room=.12, pan=.08, gm=56, human=.006, fx=[lambda x: peak_eq(x, 2600, 1.5)])
S.add('Trumpets, close harmony', tight(theme1, 2) + tight(theme2, 2) + tight(back, 2) + tight(theme3, 2) + tight(theme4, 2), play='Trumpets+', level=-24, hall=.18, room=.12, pan=-.25, gm=56, human=.008)
S.add('Trombones', stab_mid + hit_brass + push + bones + pedal + stomp + fin_mid, play='Trombones+', level=-21.5, hall=.16, room=.12, pan=.3, gm=57, human=.006, fx=[lambda x: peak_eq(x, 350, -2)])
S.add('Horns', shadow + far + buzz + move(theme1 + theme2 + back + theme3 + theme4, 0, -12, -8) + hymn, play='French Horns+', level=-22, hall=.28, room=.1, pan=-.3, gm=60)
S.add('Tuba', stab_low + growl + [[LEAP, 6, 24, 124, ''], [LEAP, 6, 36, 124, '']] + paws + fin_low + [[s, min(e - s, 7), ROOT_[c] if ROOT_[c] > 30 else ROOT_[c] + 12, 108, ''] for s, e, c in part(CITY, BATH) + part(RISE, LINE) + part(DROP, TITLE) if s != DOGFALL], play='Tuba Solo+', level=-24, hall=.1, room=.1, wide=.2, gm=58)
S.add('Choir', choir + voices_up + fin_choir, play='Classical Ensemble+', level=-22.5, hall=.34, room=.1, gm=52, human=.01, fx=[clean(160), lambda x: peak_eq(x, 3000, 2)])
S.add('Men', men, play='Classical Male Ensemble+', level=-26, hall=.3, room=.1, gm=52, human=.01, pan=.15)
# The winks
S.add('Clarinet', reed + hot, play='Clarinet Solo+', level=-25, hall=.15, room=.18, pan=-.18, gm=71)
S.add('Bassoon', slither + sag, play='Bassoon Solo+', level=-27, hall=.15, room=.18, pan=.15, gm=70)
S.add('Surf guitar', surf, play='Vintage Strat', level=-24, room=.3, hall=.16, pan=.35, gm=27, fx=[bright])
S.add('Vibraphone', vibes, play='Vibraphone', level=-25, hall=.2, room=.12, pan=.2, gm=11)
S.add('Marimba', move(reed, 0, 0, 6), play='African Marimba', level=-28, room=.2, hall=.08, pan=.3, gm=12)
S.add('Glockenspiel', ping + letter_bells + move([n for n in theme1 + theme3 + theme4 if n[1] >= 4 and n[2] < 84], 0, 12, -30), play='Glockenspiel', level=-32, hall=.25, pan=-.1, gm=9)
S.add('Music box', echo, kind='takes', play=Takes('Music Box', 'Notes', tuned=True, longest=4), level=-27, hall=.35, room=.1, gm=10, pan=.1, curve=.8)
S.add('Slide whistle', whistle + drop_in, kind='takes', play=lambda m, v: sounds[m], level=-25, room=.2, hall=.14, gm=78)
S.add('Trot', trot, play='Orchestral Kit', level=-30, room=.3, gm='drums', gmkey=76, pan=.15)
S.add('Bass guitar', jump, play='Fingerstyle Electric Bass', level=-21, room=.04, hall=.0, wide=.1, gm=33, fx=[lambda x: peak_eq(filt(x, 'lp', 3800, 1), 750, 3)])
# The drums
K = 'takes'
S.add('Taiko', taiko, kind=K, play=drums_of_japan, level=-22, room=.14, hall=.16, wide=.6, gm='drums', gmkey=41, curve=1.1, fx=[lambda x: peak_eq(x, 90, 1.5)])
S.add('Concert drum', [[s, 3, 36, 112, ''] for s, r, d in steps] + rumble + [[LEAP, 6, 36, 127, ''], [CITY, 6, 36, 118, ''], [DOGFALL, 6, 36, 127, ''], [HALF, 6, 36, 114, ''], [RISE, 6, 36, 114, ''], [DROP, 6, 36, 124, ''], [LIFT, 6, 36, 124, ''], [t0, 4, 36, 122, ''], [t0 + 4, 6, 36, 127, '']],
      play='Orchestral Kit', level=-23, hall=.2, room=.1, wide=.3, gm='drums', fx=[lambda x: filt(x, 'lp', 5000, 1)])
S.add('Cymbal swells', swells + [[LIFT - 9, 9, 46, 104, ''], [TITLE - 9, 9, 46, 112, ''], [HALF - 9, 9, 46, 84, '']], play='Orchestral Kit', level=-28, hall=.15, gm='drums', gmkey=59, fx=[clean(250)])
S.add('Kick', k1, kind=K, play=motown, level=-23.5, room=.12, wide=.2, gm='drums', fx=[lambda x: peak_eq(x, 65, 2)])
S.add('Snare', s1, kind=K, play=motown, level=-24, room=.25, hall=.06, wide=.4, gm='drums', curve=.9, fx=[bright])
S.add('Ride and hats', hats1, kind=K, play=motown, level=-30, room=.12, pan=.3, gm='drums')
S.add('Crashes', [[FEARS, 4, 49, 100, ''], [PAGE - 4, 8, 57, 92, ''], [LEAP, 8, 49, 124, ''], [CITY, 8, 57, 122, ''], [CITY + 32, 6, 49, 92, ''], [HALF, 6, 57, 116, ''], [HALF + 32, 6, 49, 98, ''], [RISE, 8, 57, 112, ''], [t0, 2, 49, 114, ''], [t0 + 4, 10, 57, 125, '']],
      kind=K, play=motown, level=-26, room=.1, hall=.1, pan=-.25, gm='drums')
S.add('Toms', [[LEAP + 1.5 + k * .6, 1, (48, 48, 47, 47, 47, 43, 43, 43, 43, 43)[k], 112 - 3 * k, ''] for k in range(10)] + letter_toms, kind=K, play=motown, level=-26, room=.2, wide=.7, gm='drums')
S.add('Party kick', kick2, kind=K, play=floor, level=-21.5, room=.05, wide=.15, gm='drums', fx=[lambda x: peak_eq(peak_eq(x, 62, 2.5), 3500, 2)])
S.add('Party snare', snare2, kind=K, play=floor, level=-25, room=.18, wide=.4, gm='drums')
S.add('Party claps', clap2, kind=K, play=Takes('Claps', 'Ens10|Ens14'), anykey=True, level=-25, room=.25, hall=.06, gm='drums', gmkey=39)
S.add('Party hats', hats2 + open2, kind=K, play=floor, level=-29, room=.06, pan=.25, gm='drums')
S.add('Party cymbals', crash2, kind=K, play=floor, level=-26, room=.1, hall=.08, pan=-.3, gm='drums')
S.add('Tambourine', shake2, kind=K, play=Takes('Tambourine', 'fwd 120|bwd 150'), anykey=True, level=-34, room=.12, pan=-.4, gm='drums', gmkey=54)

# One long line, no step: the band leans back when somebody speaks and grows into the next scene.
RIDE = ((0, 0), (FEARS - 20, -3), (FEARS - 1, -2), (FEARS, -2), (PAGE - 6, -2), (PAGE + 14, -3.5), (LEAP - 20, -3.5), (LEAP - 1, -.5), (CITY, 0), (HALF, .3), (BATH - 6, .3), (BATH + 14, -3), (RISE - 14, -3), (RISE, -.3),
        (LINE - 2, -1), (LINE + 8, -2), (LETTERS - 2, -1.5), (DROP, .5), (LIFT, 1), (TITLE + 6, 1), (TITLE + 34, -2), (END, -5))

if __name__ == '__main__':
    x = S.mix((), RIDE, -15.5)
    k = int(1.6 * SR)
    x[-k:] *= (np.cos(np.linspace(0, np.pi, k)) * .5 + .5)[:, None]
    wav = WORK / 'hang-on-kitty.wav'
    sf.write(wav, x, SR, subtype='PCM_24')
    song = ROOT / 'scripts/voice/scores/hang-on-kitty.mp3'
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(wav), '-c:a', 'libmp3lame', '-b:a', '256k', str(song)], check=True)
    S.write_midi(HERE / 'hang-on-kitty.mid')
    if '--stems' in sys.argv:
        out = ROOT / 'previews/hang-on-kitty/pistes'
        out.mkdir(parents=True, exist_ok=True)
        for i, (k, y) in enumerate(S.stems.items()):
            sf.write(out / f'{i + 1:02d} {k}.wav', y[:len(x)], SR, subtype='PCM_24')
    print(f'{len(x) / SR:.2f} s  {len(S.tracks)} instruments  {sum(len(t["notes"]) for t in S.tracks.values())} notes  {loudness(x):.1f} LUFS')
