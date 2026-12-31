# The lines, word by word, for the full-screen player: French under everything; English only where no bubble shows the line.
import json
from montage import *
# line: [(from, to) inside the recording, English, French]; English None = already in a bubble on the picture
P = {
 'fam.intro': [((.03, .33), 'Okay.', 'Bon.'), ((.84, 1.96), 'Everybody grab a limb.', 'Chacun prend un membre.'), ((2.34, 4.16), 'Grandpa’s pension won’t cash itself.', 'La retraite de Pépé ne va pas se toucher toute seule.')],
 'finch.doctor': [((.09, 2.03), None, 'Mon médecin signe pareil.')],
 'finch.money': [((.02, 1.70), None, 'Huit cent douze euros.'), ((1.96, 3.65), None, 'Et ne mourez pas tout de suite !')],
 'kid.dead': [((.06, .91), None, 'Il est mort !'), ((1.21, 2.87), None, 'Je l’ai touché, il est mort !')],
 'guard.wow': [((.03, 1.11), None, 'Si c’est ça, être mort…'), ((1.30, 2.14), None, '…je signe.')],
 'bride.husband': [((.03, 2.27), None, 'Il vient de manger mon mari ?')],
 'doc.fit': [((.02, .94), None, 'Poids parfait.'), ((1.30, 1.88), None, 'Pour une valise.')],
 'rob.hands': [((.03, .52), None, 'Les mains en l’air !'), ((.93, 1.95), None, 'Toi aussi, papi !')],
 'rob.blink': [((.03, .33), None, 'Cligne.'), ((.89, 1.96), None, 'Pourquoi tu clignes pas ?')],
 'kid.two': [((.04, .75), None, 'Deux zombies !'), ((1.18, 1.90), None, 'Bagarre ! Bagarre !')],
 'kid.box': [((.02, .52), None, 'Maman, la boîte,'), ((.96, 2.26), None, 'elle bouge.')],
 'mom.box': [((.03, 1.70), None, 'Les boîtes ne bougent pas, mon cœur.')],
 'fam.dance': [((.04, .32), 'Dance!', 'Danse !')],
 'fam.win': [((1.45, 2.51), 'Same time next month?', 'On remet ça le mois prochain ?')],
}
def words(text, a, b):
    w = text.split(' '); n = [len(x) + 1.5 for x in w]; s = sum(n); o, c = [], 0
    for k in n: o.append(round(a + (b - a) * c / s, 2)); c += k
    return o
def cues():
    out = []
    for id, t, *_ in lines():
        if id not in P: continue
        L = P[id]; en = ' '.join(p[1] for p in L) if L[0][1] else ''; fr = ' '.join(p[2] for p in L); a, b = t + L[0][0][0], t + L[-1][0][1]
        q = {'t0': round(a - .05, 2), 't1': round(b + .35, 2), 'en': en, 'fr': fr, 'at': {k: [x for (r, e, f) in L if (e if k == 'en' else f) for x in words(e if k == 'en' else f, t + r[0], t + r[1])] for k in ('en', 'fr')}}
        out.append(q)
    for p, q in zip(out, out[1:]): p['t1'] = min(p['t1'], round(q['t0'] - .02, 2))
    return out
if __name__ == '__main__': print(json.dumps(cues(), ensure_ascii=False, indent=0))
