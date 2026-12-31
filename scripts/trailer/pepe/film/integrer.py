# Writes the page's manifest (subtitles) and adds the trailer and its music to the site's lists.
import sys, json, importlib
W = sys.argv[1]; c = importlib.import_module('sous-titres').cues()
# what is written in the picture, for the French page
c += [{'t0': .5, 't1': 2.5, 'en': '', 'fr': 'La famille Moore a le regret de vous annoncer que Pépé est mort.'}, {'t0': 2.95, 't1': 4.6, 'en': '', 'fr': 'Pardon : que Pépé va bien.'}, {'t0': 50.0, 't1': 51.75, 'en': '', 'fr': 'Gratuit, dans le navigateur. Viens avec trois amis.'}]
c.sort(key=lambda q: q['t0'])
for p, q in zip(c, c[1:]): assert p['t1'] <= q['t0'], (p, q)
v = {'lang': 'en', 'slug': 'grandpa-is-fine', 'credit': 'elevenlabs.io', 'segments': [], 'trailer': {'video': '/media/trailer/grandpa-is-fine/trailer.mp4', 'videoSd': '/media/trailer/grandpa-is-fine/trailer-sd.mp4', 'poster': '/media/trailer/grandpa-is-fine/poster.webp', 'duration': 55.2, 'cues': c, 'cards': [], 'credits': {'en': 'Voices: elevenlabs.io · Music: the game’s own orchestra', 'fr': 'Voix : elevenlabs.io · Musique : l’orchestre du jeu'}}}
E = [
 ('src/data/projects.ts', "      { src: '/media/projects/grandpa-is-fine/bank.mp4'", "      { src: '/media/trailer/grandpa-is-fine/trailer.mp4', poster: '/media/trailer/grandpa-is-fine/poster.webp', orientation: 'landscape', title: { fr: 'La bande-annonce', en: 'The trailer' } },\n      { src: '/media/projects/grandpa-is-fine/bank.mp4'"),
 ('src/data/media.ts', "export const soundtracks = [\n", "export const soundtracks = [\n  { file: '/media/music/grandpa-is-fine.mp3', title: 'Second Line for Grandpa', from: 'Grandpa Is Fine', slug: 'grandpa-is-fine', dur: 57 },\n"),
 ('src/systems/xp/apps/tools.ts', "const TRACKS = [\n", "const TRACKS = [\n  { title: 'Second Line for Grandpa', from: 'Grandpa Is Fine', dur: 57 },\n"),
 ('README.md', 'screenshot montage (TEMPORA!, Hang On', 'screenshot montage (Grandpa Is Fine, TEMPORA!, Hang On'),
 ('README.md', "TEMPORA!'s ad is drawn by the game's own code", "Grandpa Is Fine's trailer is the real game replayed frame by frame with the film's own cameras, on a march written for it, outside\nbuild.py: `scripts/trailer/pepe/LISEZ-MOI.md`.\nTEMPORA!'s ad is drawn by the game's own code"),
 ('STATUS.md', 'Done with a real trailer: TEMPORA!', 'Done with a real trailer: Grandpa Is Fine, TEMPORA!'),
]
S = {f: open(f'{W}/{f}').read() for f, _, _ in E}; E = [e for e in E if e[2] not in S[e[0]]]; bad = [(f, a, S[f].count(a)) for f, a, _ in E if S[f].count(a) != 1]
if bad: sys.exit(f'nothing written, not found exactly once: {bad}')
for f, a, b in E: S[f] = S[f].replace(a, b)
for f, s in S.items(): open(f'{W}/{f}', 'w').write(s)
json.dump(v, open(f'{W}/public/media/voice/en/grandpa-is-fine.json', 'w'), ensure_ascii=False)
for q in c: print(f"{q['t0']:6.2f} {q['t1']:6.2f}  {q['en'] or '—':62s} {q['fr']}")
