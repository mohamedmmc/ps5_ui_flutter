# The trailer's music: one piece, 120 beats a minute (one beat = half a second), never interrupted. It is the game's own joke,
# Chopin's funeral march played in every style, with the game's own orchestra (tools/orchestra.py, public-domain recordings).
# Minor while he is dead, major as soon as he "is fine".
import sys, os
sys.path.insert(0, '/Users/macbook/Desktop/test 2/pepe-va-bien/tools')
from dsp import np, SR, encode, loud
from orchestra import Song, hall
OUT = os.path.dirname(os.path.abspath(__file__))
s = Song(120, 109, tail=2.5, seed=77, loose=.004)
P, H, G = s.play, s.hit, s.grid

# 0-8 · the notice: the organ, at half speed. A roll grows while the marker writes.
P('organ', 'organ', "[C3,G3,C4]:2 [C3,Ab3,Eb4]:1.5 [C3,Ab3,Eb4]:.5 [C3,G3,C4]:2 [G2,G3,B3,F4]:2", 0, 1, rel=.25, long=1.04)
P('pedal', 'organ_ped', "C2:2 Ab1:2 C2:2 G1:2", 0, 1, rel=.25, long=1.03)
P('sob', 'tbn', "C3:2 C3:1.5 C3:.5 C3:3.4", 0, 1, rel=.2, bend=lambda t: .2 * np.clip(t / .5, 0, 1) * np.sin(2 * np.pi * 5.4 * t))
P('bell', 'bells', "C4:4 C4:4", 0, .9, rel=2)
for b in (0, 4): H('low', 'bdrum', 'v5', b, .8)
for i in range(16): H('roll', 'msnare', 'snare3-f-|mp-1', 6 + i * .125, .28 + i * .05)
P('rise', 'harp', "G3:.125 A3 B3 C4 D4 E4 F4 G4 A4 B4 C5 D5 E5 F5 G5 A5", 6, .8, rel=.5)

# 8-24 · he is fine: the way back from the cemetery, New Orleans style, in major.
lead = "C5:1! C5:.75 C5:.25' C5:1.7! r:.3"; answer = "E5:.75! D5:.25' D5:.75 C5:.25' C5:.75 B4:.25' C5:1!"
P('tpt', 'tpt', lead, 8, 1.05, rel=.07); P('tpt', 'tpt_stac', lead, 8, .7, rel=.08); P('tbn', 'tbn', "C4:1! C4:.75 C4:.25' G3:1.7! r:.3", 8, 1, rel=.08)
P('clar', 'clar', "r:2 E5:.5 G5 C6 E6 | r:4", 8, .7, rel=.07)
P('tpt', 'tpt', answer, 20, 1.05, rel=.07); P('tpt', 'tpt_stac', answer, 20, .7, rel=.08); P('tbn', 'tbn', "C4:1! A3:1 G3:.75 G3:.25' C4:1!", 20, 1, rel=.08)
P('clar', 'clar', "G5:.5 E5 F5 D5 E5 D5 C5:1", 20, .8, rel=.07)
P('wah', 'tpt_harmon', "r:1 E4:.75' E4:.25' G4:1.6 r:.4 | r:1 A4:.75' A4:.25' G4:1.6 r:.4", 12, .8, rel=.1)
P('tuba', 'tuba_stac', "C2:1' r G1:1' r | C2:1' r G1:1' r | F1:1' r C2:1' r | C2:1' A1:1' D2:1' G1:1' ", 8, 1, rel=.12, long=1.7)
chop = {'C': '[E3,C4,G4]', 'A': '[E3,C#4,A4]', 'D': '[F#3,C4,A4]', 'G': '[F3,B3,G4]', 'F': '[F3,C4,A4]'}
for i, c in enumerate('CCCC CCCC FFCC CADG'.replace(' ', '')): P('banjo', 'gtr_stac', f"{chop[c]}:.5", 8 + i, .7 if i % 2 == 0 else 1, rel=.06, strum=.007)
for b in range(4):
    t = 8 + b * 4; full = b in (0, 3)
    G('drum', 'bdrum', 'v6', 'x...x...' if full else 'x.......', t, .5, .95 if full else .7)
    G('snare', 'msnare', 'snare3-f-', '..x...xX' if full else '........', t, .5, .9); G('soft', 'msnare', 'mp-1|p-1', 'oo.oxo.o', t, .5, .8)
    G('tamb', 'tamb_loop', 'shake', '.x.x', t, 1, .8)
    if full:
        for k in (1, 3): H('cym', 'clash', 'ff-tight', t + k, .5, cut=.8)
H('cym', 'clash', 'ff-loose', 8, 1); H('drum', 'bdrum', 'v6', 23, 1)

# 24-40 · the bank: on tiptoe. The stamp falls on 27, the money on 32.
P('bass', 'bass', "C2:1' r G1:1' r | C2:1' r G1:1' C2:1' | F1:1' r C2:1' r | G1:1' A1:1' B1:1' r", 24, 1, rel=.14, long=1.5)
P('cello', 'vc_pizz', "C3:1' r G2:1' r | C3:1' r G2:1' C3:1' | F2:1' r C3:1' r | G2:1' A2:1' B2:1' r", 24, .8, rel=.3)
P('pizz', 'vla_pizz', "r [Eb4,G4]:1' r [Eb4,G4]:1' | r [F4,B4]:1' r [Eb4,G4]:1' | r [F4,Ab4]:1' r [F4,Ab4]:1' | r [F4,B4]:1' r [F4,B4]:1'", 24, .9, rel=.3)
P('bsn', 'bsn_stac', "C3:1 C3:.75 C3:.25 C3:1 r | Eb3:.75 D3:.25 D3:.75 C3:.25 C3:.75 B2:.25 C3:1 | r:2 F3:.75 F3:.25 F3:1 | Ab3:.75 G3:.25 G3:.75 F3:.25 F3:.5 r:1.5", 24, 1, rel=.2)
P('clars', 'clar_stac', "r:8 | G4:.5 Ab4 G4 F#4 G4:1 r | r:4", 24, .9, rel=.2)
P('ding', 'glock', "C6:.25 E6 G6 C7:1.5", 32, .8, rel=.9); P('harp', 'harp', "C4:.125 Eb4 G4 C5 Eb5 G5 C6 Eb6:1", 31.5, .9, rel=.6)
for b in range(4):
    t = 24 + b * 4; G('clock', 'wood', 'click-f-rr', 'x.x.', t, 1, .8); G('clock', 'wood', 'click3-vl1', '.x.x', t, 1, .8); G('snap', 'clap', 'soloclap-vl2', '.x.x' if b < 3 else '.x..', t, 1, .8)
H('thump', 'bdrum', 'v6', 27, 1.1); H('thump', 'bdrum', 'v5', 24, .7)

# 40-48 · « He's dead! » : one single note, and the clock.
P('note', 'vln', "G5:7.6", 39.8, .8, rel=.5); P('note2', 'vln', "G4:7.4", 40, .6, rel=.5)
for i, b in enumerate((40, 41, 42, 43, 44, 45, 46)): H('clock', 'wood', 'click-f-rr' if i % 2 == 0 else 'click3-vl1', b, .9)
P('sting', 'vc_pizz', "[C3,G3]:1", 47, 1.1, rel=.6); P('sting', 'bsn_stac', "[C3,F#3]:1", 47, 1, rel=.3); P('sting', 'tbn_stac', "[C3,Eb3,F#3]:1", 47, 1.1, rel=.2); P('stingh', 'vln_spic', "[C5,F#5]:.5 [C5,F#5]:.5", 47, 1, rel=.3); H('thump', 'bdrum', 'v6', 47, 1.2)
for k, (d, v) in enumerate((('htom', 14), ('htom', 16), ('ltom', 14), ('ltom', 16))): H('tom', 'kit', f'{d}_center', 47 + k * .25, .85 + k * .07, vl=v)

# 48-60 · the bank turns into a disco: three bars of the game's own funk.
O = lambda r, o: f"{r}:.5 {o}:.25' {o}:.25'? {r}:.5 {o}:.5' {r}:.5 {o}:.25' {o}:.25'? {r}:.5 {o}:.5'"
P('ebass', 'ebass', O('C2', 'C3') + " | Ab1:.5 Ab2:.5' Bb1:.5 Bb2:.5' G1:.5 G2:.25' B1:.25' C2:.5 C3:.5' | " + O('F1', 'F2'), 48, 1, rel=.05)
brass = "C5:1! C5:.75 C5:.25' C5:1.7! r:.3 | Eb5:.75! D5:.25' D5:.75! C5:.25' C5:.75! B4:.25' C5:1! | r:.5 C5:.25' C5:.5! r:1.25 C5:.25' C5:.5! r:.75"
P('dtpt', 'tpt', brass, 48, 1, rel=.06); P('dtpt', 'tpt_stac', brass, 48, .8, rel=.08); P('dsax', 'sax', brass, 48, .9, rel=.05, up=-12, late=.006); P('dtbn', 'tbn', brass, 48, 1, rel=.06, up=-12); P('dtbn', 'tbn_stac', brass, 48, .7, rel=.08, up=-12)
st = "G5:2 G5:1 Bb5:1 | Ab5:1 Bb5:1 B5:1 C6:1 | C5:.5 D5 Eb5 F5 G5 Ab5 Bb5 C6"
P('dstr', 'vln', st, 48, 1, rel=.12); P('dstr', 'vln_spic', st, 48, .8, rel=.1); P('dstr', 'vln', st, 48, .7, rel=.12, up=-12)
ch = ['[Eb4,G4,Bb4]'] * 4 + ['[Eb4,G4,C5]', '[D4,F4,Bb4]', '[F4,G4,B4]', '[Eb4,G4,C5]'] + ['[Eb4,Ab4,C5]'] * 4
for i, c in enumerate(ch): P('dgtr', 'gtr_stac', f"r:.25 {c}:.25'? {c}:.25! {c}:.25'?" if i % 2 == 0 else f"{c}:.25'? {c}:.25'? {c}:.25! {c}:.25", 48 + i, 1, rel=.03, strum=.004)
for b in range(3):
    t = 48 + b * 4
    G('kick', 'kit', 'kick_snoff', 'X.X.X.X.', t, .5, 1, vl=4); G('dsn', 'kit', 'snare_center', '.X.X', t, 1, 1, vl=34); G('dclap', 'clap', 'claps-clap', '.X.X', t, 1, 1)
    G('dhat', 'kit', 'hh_closed', 'xo.o' * 4, t, .25, .8, vl=4)
    for k in range(4): H('dopen', 'kit', 'hh_open', t + k + .5, 1, vl=3, cut=.42)
    G('dbell', 'cowbell', 'normal', 'x.xx' if b % 2 else 'x.x.', t, 1, .9)
H('crash', 'kit', 'crash_crash', 48, 1.1, vl=3); H('whis', 'whistle', 'short-005', 51, .9, cut=.3); H('whis', 'whistle', 'short-005', 51.5, .9, cut=.3)

# 60-84 · faster and faster: Grieg's mountain king runs off with the march. Twice as many notes every eight beats.
k1 = "C3:.5 D3 Eb3 F3 G3 Eb3 G3:1! | F#3:.5 D3 F#3:1! F3:.5 Db3 F3:1!"
k2 = "C4:.5 D4 Eb4 F4 G4 Eb4 G4 C5! | Bb4 G4 Eb4 G4 Bb4:2"
P('kbsn', 'bsn_stac', k1, 60, 1, rel=.2); P('kpz', 'vc_pizz', k1, 60, 1, rel=.3); P('kpz', 'vln_pizz', k1, 60, .8, rel=.3, up=12)
P('kbsn', 'bsn_stac', k2, 68, .9, rel=.2, up=-12); P('kclar', 'clar_stac', k2, 68, 1, rel=.2); P('kpz', 'vln_pizz', k2, 68, 1, rel=.3); P('kstr', 'vln_spic', k2, 68, .8, rel=.1, up=12)
def twice(t): return ' '.join(f"{w}:.25 {w}:.25" for w in t.split())
k3 = twice("C5 D5 Eb5 F5 G5 Eb5 G5 G5") + ' ' + twice("F#5 D5 F#5 F#5 F5 Db5 F5 F5")
P('kstr', 'vln_spic', k3, 76, 1.05, rel=.09); P('kstr', 'vla_spic', k3, 76, .9, rel=.09, up=-12)
kb = "C5:.5'! D5' Eb5' F5' G5' Eb5' G5:1! | F#5:.5'! D5' F#5:1! F5:.5'! Db5' F5:1!"
P('ktpt', 'tpt_stac', kb, 76, 1.05, rel=.08); P('ktpt', 'tpt', kb, 76, .8, rel=.06); P('ktbn', 'tbn_stac', kb, 76, 1.05, rel=.08, up=-12); P('ktbn', 'tbn', kb, 76, .7, rel=.06, up=-24)
P('kbass', 'tuba_stac', "C2:1' G1:1' C2:1' G1:1' | D2:1' A1:1' Db2:1' Ab1:1' | C2:1' G1:1' C2:1' G1:1' | Eb2:1' Bb1:1' Eb2:1' G1:1' | " + "C2:.5' G1' " * 4 + "| " + "D2:.5' A1' " * 2 + "Db2:.5' Ab1' " * 2, 60, 1, rel=.12, long=1.5)
P('koff', 'gtr_stac', "r:.5 [Eb4,G4]:.5' " * 4 + "r:.5 [D4,F#4,A4]:.5' " * 2 + "r:.5 [Db4,F4,Ab4]:.5' " * 2 + "r:.5 [Eb4,G4,C5]:.5' " * 4 + "r:.5 [Eb4,G4,Bb4]:.5' " * 4 + "r:.5 [Eb4,G4,C5]:.5' " * 4 + "r:.5 [D4,F#4,A4]:.5' " * 2 + "r:.5 [Db4,F4,Ab4]:.5' " * 2, 60, .9, rel=.05, strum=.005)
G('kdrum', 'bdrum', 'v5', 'x.x.' * 2, 60, 1, .8); G('kdrum', 'bdrum', 'v6', 'x.x.' * 2, 68, 1, .9); G('kdrum', 'bdrum', 'v6', 'xxxx' * 2, 76, 1, 1)
G('ksn', 'msnare', 'mp-1|p-1', '.x.x.x.x' * 2, 60, .5, .8); G('ksn', 'msnare', 'mp-1|p-1', 'oxoxoxox' * 2, 68, .5, .9); G('ksnf', 'msnare', 'snare3-f-', '..X...X.' * 2, 68, .5, .8); G('ksnf', 'msnare', 'snare3-f-', '.X.X.X.X' * 2, 76, .5, .95)
for i in range(24): H('kroll', 'msnare', 'snare3-f-|mp-1', 81 + i * .125, .25 + i * .032)
G('khat', 'kit', 'hh_closed', 'xoxo' * 8, 60, .5, .8, vl=3); G('khat', 'tamb_loop', 'shake', 'xxxx' * 4, 76, .5, .8)
for b in (60, 68, 76): H('cym', 'clash', 'ff-tight', b, .8, cut=1)

# 84-98 · the cemetery: everything falls silent but the organ. The lid closes on 96.
H('thump', 'bdrum', 'v6', 84, 1.2); H('cym', 'clash', 'fff-loose', 84, .8)
P('org2', 'organ', "[C3,G3,C4]:2 [C3,Ab3,Eb4]:1.5 [C3,Ab3,Eb4]:.5 [C3,G3,C4]:2 [Ab2,Eb3,C4]:2 [F2,C3,Ab3]:2 [G2,F3,B3]:2 [C3,G3,C4]:2", 84, .9, rel=.3, long=1.04)
P('ped2', 'organ_ped', "C2:2 Ab1:2 C2:2 Ab1:2 F1:2 G1:2 C2:2", 84, .9, rel=.3, long=1.03)
P('box', 'glock', "C6:1' r:1 C6:.75' C6:.25' C6:2 r:1 Eb6:.75' D6:.25' D6:.75' C6:.25' C6:.75' B5:.25' C6:1.2", 86, .7, rel=.9)
P('arm', 'bsn_stac', "C3:.25 D3 Eb3 F3 G3 Ab3 B3 C4", 84.9, .8, rel=.2)
P('bell2', 'bells', 'C4:4', 92, .8, rel=2); H('thump', 'bdrum', 'v6', 96, 1.25)

# 98-109 · the title: home, in major, with everybody. A last wink after the whisper.
for i in range(12): H('roll2', 'msnare', 'snare3-f-|mp-1', 96.5 + i * .125, .3 + i * .06)
P('ftpt', 'tpt', "C5:1! C5:.75 C5:.25' E5:.75! D5:.25' C5:.5' B4:.5' C5:2.2!", 98, 1.05, rel=.12); P('ftpt', 'tpt_stac', "C5:1! C5:.75 C5:.25' E5:.75! D5:.25' C5:.5' B4:.5' C5:1!", 98, .8, rel=.1); P('ftpt', 'tpt', "r:4 E5:2.2! ", 98, .8, rel=.12); P('ftpt', 'tpt', "r:4 G5:2.2! ", 98, .8, rel=.12)
P('ftbn', 'tbn', "C4:1! G3:.75 G3:.25' A3:.75! F3:.25' G3:.5' G3:.5' [C3,G3,E4]:2.2!", 98, 1, rel=.12); P('fclar', 'clar', "G5:.5 E5 G5 C6 A5 F5 D5 G5 C6:2.2", 98, .9, rel=.1)
P('ftuba', 'tuba_stac', "C2:1' E2:1' F2:1' G2:.5' G1:.5' C2:2!", 98, 1.1, rel=.2, long=1.7)
for i, c in enumerate('CCFG'): P('banjo', 'gtr_stac', f"{chop[c]}:.5", 98 + i, 1, rel=.06, strum=.007)
P('banjo', 'gtr', "[C3,E3,C4,G4,C5]:2.5", 102, 1, rel=.4, strum=.02)
G('drum', 'bdrum', 'v6', 'x.x.', 98, 1, 1); G('snare', 'msnare', 'snare3-f-', '..x..xXX', 98, .5, .95); G('soft', 'msnare', 'mp-1|p-1', 'oo.oxo.o', 98, .5, .8); H('drum', 'bdrum', 'v6', 102, 1.25); H('snare', 'msnare', 'snare3-f-', 102, 1.1)
H('cym', 'clash', 'ff-loose', 98, .9); H('cym', 'clash', 'fff-loose', 102, 1.2); P('gliss', 'harp', "C5:.125 E5 G5 C6 E6 G6 C7:1", 102.2, .8, rel=.9)
P('wink', 'vc_pizz', "G2:.5' C3:.5'", 106.5, 1.1, rel=.5); P('wink', 'bass', "G1:.5' C2:.5'", 106.5, 1, rel=.4); P('winkh', 'glock', "r:.5 C7:.5'", 106.5, .8, rel=.9); H('winkh', 'wood', 'click-f-rr', 106.5, .9)

M = s.mix
M('organ', -19, -.05, -5, low=55); M('pedal', -22, 0, -10, low=30); M('sob', -24, .15, -7, low=80); M('bell', -28, .4, -3, low=150); M('low', -25, 0, -9, low=34); M('roll', -25, .1, -10, low=160); M('rise', -26, -.2, -7, low=150)
M('tpt', -18.5, -.08, -11, low=180, air=1); M('tbn', -21, -.35, -11, low=90); M('clar', -23, .4, -11, low=250); M('wah', -26, .3, -9, low=250); M('tuba', -21, .1, -17, low=36, bell=((110, 2), (420, 2))); M('banjo', -28, .55, -14, low=200, air=2)
M('drum', -22, 0, -15, low=36); M('snare', -23.5, .12, -12, low=160, squash=2.5); M('soft', -31, .12, -12, low=160); M('tamb', -34, -.5, -12, low=900); M('cym', -28, .2, -10, low=350)
M('bass', -21, 0, -22, low=36); M('cello', -26, -.2, -14, low=80); M('pizz', -25, .25, -11, low=180); M('bsn', -20, -.1, -13, low=70); M('clars', -23, .3, -11, low=180); M('ding', -27, -.3, -4, low=500); M('harp', -26, .3, -7, low=150); M('clock', -29, .4, -12, low=300); M('snap', -31, -.45, -9, low=400); M('thump', -21, 0, -12, low=34)
M('note', -27, .15, -6, low=400); M('note2', -31, -.15, -6, low=250); M('sting', -18, 0, -12, low=60); M('stingh', -22, 0, -9, low=300); M('tom', -21, .1, -14, low=60)
M('kick', -19, 0, -30, low=34, bell=((62, 5), (3200, 4), (300, -4)), squash=3); M('dsn', -21, .06, -13, low=130, bell=((200, 2),), air=3, squash=3); M('dclap', -23, -.05, -9, low=500); M('dhat', -29, .3, -20, low=600); M('dopen', -25, .25, -16, low=900, air=2); M('dbell', -31, .5, -14, low=400); M('crash', -25, -.2, -10, low=400); M('whis', -29, -.35, -8, low=800)
M('ebass', -18, 0, -34, low=34, bell=((90, 2), (900, 3)), drive=1.6, squash=3); M('dtpt', -19, -.18, -12, low=200, air=2); M('dtbn', -21, .22, -13, low=110); M('dsax', -23, .38, -13, low=140); M('dstr', -22, -.3, -7, low=300, air=2); M('dgtr', -25, .62, -16, low=260, air=2)
M('kbsn', -21, -.1, -13, low=70); M('kpz', -21, -.3, -11, low=90); M('kclar', -23, .3, -11, low=180); M('kstr', -21, .2, -9, low=180, air=1); M('ktpt', -20, -.15, -11, low=200, air=1); M('ktbn', -21, .25, -12, low=90); M('kbass', -22, 0, -17, low=36); M('koff', -28, .5, -14, low=200); M('kdrum', -23, 0, -14, low=36); M('ksn', -30, .12, -12, low=160); M('ksnf', -25, .12, -12, low=160, squash=2.5); M('kroll', -24, .1, -11, low=160); M('khat', -34, .3, -14, low=600)
M('org2', -25, -.05, -4, low=60); M('ped2', -27, 0, -9, low=30); M('box', -29, .25, -3, low=500); M('arm', -27, -.2, -10, low=80); M('bell2', -30, .4, -3, low=150); M('roll2', -26, .1, -10, low=160)
M('ftpt', -17.5, -.08, -10, low=180, air=1); M('ftbn', -20, -.35, -10, low=90); M('fclar', -22, .4, -10, low=250); M('ftuba', -20, .1, -15, low=36, bell=((110, 2), (420, 2))); M('gliss', -26, .3, -5, low=300); M('wink', -21, 0, -12, low=40); M('winkh', -27, .3, -5, low=400)
x = s.render(aim=-15, room=hall(1.5, bright=.7, seed=12), loop=False, squash=1.8)
encode(x, f'{OUT}/musique.wav', '-c:a', 'pcm_s24le')
h = SR // 2; print(f'{len(x)/SR:.2f}s {loud(x):.1f} dB'); print(' '.join(f"{b}:{20*np.log10(np.sqrt(np.mean(x[b*h:(b+1)*h]**2))+1e-9):.0f}" for b in range(0, 109)))
