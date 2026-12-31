# The cutting list: one place for picture and sound. Every cut falls on the music (120 beats a minute, a beat = 0.5 s).
import os
F = os.path.dirname(os.path.abspath(__file__))
# film start, clip, seconds into the clip, outing it comes from, outing time of the clip's first picture
CUTS = [
    (0.00, 'titre', 0, 'titre-a', 0.0), (8.00, 'crew', 0, 'crew', .8),
    (12.00, 'sign', 0, 'banque2', 5.3), (16.00, 'cash', 0, 'banque2', 9.67), (20.00, 'poke', 0, 'banque2', 15.72), (23.00, 'eyes', 0, 'banque2', 19.92),
    (24.00, 'disco1', 0, 'banque', 20.92), (26.00, 'disco2', 0, 'banque', 22.92), (27.50, 'guard', 0, 'banque', 25.6),
    (30.00, 'groom', 0, 'betises', 5.0), (33.00, 'scale', 0, 'docteur-a', 7.2), (35.00, 'hands', 0, 'braquage-a', 4.65), (37.00, 'blink1', 0, 'braquage-b', 5.1), (38.00, 'blink2', 0, 'braquage-c', 5.42), (39.00, 'zombies', 0, 'duel', 2.9),
    (41.00, 'bride', 0, 'betises', 18.28), (41.25, 'knee', .1, 'docteur-b', 15.12), (41.50, 'slap', .03, 'duel', 6.76),
    (42.00, 'arm', 0, 'bras', 22.3), (42.90, 'kid', 0, 'enterrement-a', 23.45), (45.20, 'mom', 0, 'enterrement-a', 25.97), (46.92, 'lid', 0, 'enterrement-b', 3.0), (49.00, 'fin', 0, 'titre-b', .5),
]
END = 55.2
def when(outing, line):
    """Second of the outing at which this line was said."""
    return [float(l.split('\t')[0]) for l in open(f'{F}/log/{outing}.txt') if f'\t{line}' in l][0]
def film(clip, t):
    a = [c for c in CUTS if c[1] == clip][0]; return a[0] + t - a[4] - a[2]
def said(clip, line):
    a = [c for c in CUTS if c[1] == clip][0]; return film(clip, when(a[3], line))
# line, film second, from / to inside the recording, level, French
def lines():
    return [
        ('fam.intro', 5.55, 0, 9, 1.5, 'Bon. Chacun prend un membre. La pension de Pépé ne va pas se toucher toute seule.'),
        ('finch.doctor', said('sign', 'finch.doctor'), 0, 9, 0, 'Mon médecin signe exactement comme ça.'),
        ('finch.money', said('cash', 'finch.money'), 0, 9, 0, 'Huit cent douze euros. Ne me claquez pas entre les doigts !'),
        ('kid.dead', said('poke', 'kid.dead'), 0, 9, 0, 'Il est mort ! Je l’ai touché, et il est mort !'),
        ('fam.dance', 24.0, 0, .5, 2.5, None),
        ('guard.wow', 27.58, 0, 9, 1, 'Si c’est ça être mort, je signe.'),
        ('bride.husband', said('groom', 'bride.husband'), 0, 9, 0, 'Il vient de manger mon mari ?'),
        ('doc.fit', said('scale', 'doc.fit'), 0, 9, 0, 'Poids parfait. Pour une valise.'),
        ('rob.hands', said('hands', 'rob.hands'), 0, 9, 0, 'Les mains en l’air ! Toi aussi, Pépé !'),
        ('rob.blink', said('blink1', 'rob.blink'), 0, 9, 0, 'Cligne. Pourquoi tu clignes pas ?'),
        ('kid.two', said('zombies', 'kid.two'), 0, 9, 0, 'Deux zombies ! Bagarre ! Bagarre !'),
        ('kid.box', said('kid', 'kid.box'), 0, 9, 0, 'Maman, la boîte bouge.'),
        ('mom.box', said('mom', 'mom.box'), 0, 9, 0, 'Une boîte, ça ne bouge pas, mon chéri.'),
        ('fam.win', 51.85 - 1.33, 1.33, 9, 1.5, 'Même heure le mois prochain ?'),
    ]
# noises added by hand where the game's title screen is silent: file, film second, dB, stereo place
FX = [('pen.1', 2.5, -5, -.1), ('pen.3', 3.0, -7, 0), ('pen.2', 3.27, -7, .15), ('whoosh.2', 3.95, -6, -.4), ('paper.1', 3.98, -4, -.3), ('cheer.1', 4.05, -17, .3),
      ('pop.1', 5.0, -8, -.4), ('pop.2', 5.5, -8, .4), ('pop.3', 6.0, -8, .2), ('pop.1', 6.5, -8, 0), ('stamp.1', 10.0, -9, .3), ('stamp.2', 11.0, -9, .3),
      ('whoosh.1', 48.92, -9, -.3), ('stamp.1', 49.02, -5, -.4), ('stamp.2', 50.0, -10, -.5), ('stamp.1', 50.5, -10, -.2), ('stamp.2', 51.0, -9, .3), ('paper.1', 51.5, -10, 0),
      ('snap.1', 53.2, -6, .2), ('whoosh.3', 53.24, -8, .3), ('fall.1', 53.55, -3, .3), ('squeak.1', 54.35, -14, .3)]
