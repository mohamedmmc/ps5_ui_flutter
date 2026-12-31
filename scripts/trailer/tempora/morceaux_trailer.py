"""La musique de la pub : le thème de TEMPORA! d'un seul tenant, à 140 BPM, écrit sur les images (plan.js). Que de vrais instruments."""
from sampler import Instrument as I_

_A = "E5 - - D5 - C5 - A4 | D5 - - C5 - B4 - G4 | B4 - - D5 - B4 - G4 | A4 - - - C5 - E5 -"
_B = "F5 - - E5 - D5 - C5 | D5 - - B4 - G4 - D5 | C5 - - - E5 - G5 - | G#5 - - - B5 - D6 -"
_ARP_A = "A5 C6 F6 C6 A5 C6 F6 C6 | B5 D6 G6 D6 B5 D6 G6 D6 | G5 B5 E6 B5 G5 B5 E6 B5 | A5 C6 E6 C6 A5 C6 E6 C6"
_CA, _CB = "F^7 | G7 | Em7 | Am7", "Dm7 | G7 | C | E7"


def _oct(s, n=1):
    return " ".join(x[:-1] + str(int(x[-1]) + n) if x[-1].isdigit() else x for x in s.split())


def _pique(s):
    return " ".join("." if x == "-" else x for x in s.split())


def _deux(s, a, b):
    return " | ".join(s.split(" | ")[a:b])


BAT.update({
    "pas1": "d:x.......x.......", "pas1b": "d:x.....x.x.....x.", "monteT": "d:x...x...x.x.xxxx n:x...............", "coup": "d:x............... n:x...............",
    "leger": "h:..x...x...x...x. m:x.xxx.xxx.xxx.xx", "petit": "h:..x...x...x...x. g:....x.......x...", "roule": "s:x...x...x.x.xxxx k:x...x...x...x...",
    "roule2": "s:x.x.x.x.x.x.x.x. k:x...x...x...x...", "roule4": "s:xxxxxxxxxxxxxxxx k:x...x...x.x.x.x.",
    "tutti": "k:x...x...x...x... s:....x.......x..x o:..x...x...x...x. c:x...............", "tuttif": "k:x...x...x.x.x.x. s:....x...x.x.xxxx t:........x.x.xxxx",
    "fonce": "k:x..x..x.x..x..x. s:....x..o.o..x..o h:x.x.x.x.x.x.x.x. o:..............x.", "fonce2": "k:x..x..x.x..x..x. s:....x..o.o..x.xx r:x.x.x.x.x.x.x.x. c:x...............",
    "duel": "d:x..x..x.x..x..x. n:x.......x......." , "coup1": "k:x...............",
})
INS_PLUS.update({
    "cordes_st": (lambda: I_("Strings", "1st Violin:Staccato:f|Viola:Staccato:f|Cello:Staccato:f", couches=True, rel=0.12), 48),
    "pizz": (lambda: I_("Strings", "1st Violin:Pizzicato:f|Cello:Pizzicato:f", couches=True, rel=0.25), 45),
})
M["trailer"] = dict(
    titre="One Button Overture", style="Pub pour un distributeur, tout à la main", tempo=[(0, 140)], fort=0.25, pompe=0, refait=True, appels_de="trailer", annonces=[],
    pistes=dict(
        osti=P("mel", "cordes_st", -5, rev=0.2, pan=-0.15, bas=120),
        boum=P("bat", "socal", -5, rev=0.06), taiko=P("bat", "taiko", -3, rev=0.25), bat=P("bat", "socal", -4, rev=0.1), perc=P("bat", "latin", -5, rev=0.12),
        contreb=P("basse", "contreb", -4, haut=1800), tuba=P("basse", "tuba", -4, rev=0.12), slap=P("basse", "slap", -4, haut=2500),
        piano=P("acc", "piano", -8, rev=0.12, centre=72, pan=0.25, bas=200), pouet=P("acc", "tromb_st", -8, rev=0.12, centre=60, pan=-0.3, vx=3),
        cuivres=P("acc", "cuivres", -7, rev=0.18, centre=66, bas=200), gtr=P("acc", "strat", -9, voix="power", dist=12, haut=4300, larg=1),
        folk=P("acc", "folk", -8, rev=0.15, centre=64, pan=0.3, bas=150), clav=P("acc", "clav", -12, centre=66, pan=0.35, bas=250),
        choeur=P("acc", "choeur", -10, rev=0.4, centre=69, bas=250), chorale=P("acc", "chorale", -9, rev=0.4, centre=62, bas=150), nappe=P("acc", "cordes", -12, rev=0.35, centre=62, bas=180),
        braam=P("mel", "tromb_leg", -3, rev=0.35), cors=P("mel", "cors", -3, rev=0.35, pan=-0.1), tromp=P("mel", "tromp_leg", -3, rev=0.2, pan=0.1),
        clar=P("mel", "clar", -8, rev=0.18, pan=-0.25), cordes=P("mel", "cordes", -5, rev=0.3, bas=250), vibra=P("mel", "vibra", -6, rev=0.25, pan=0.2),
        boite=P("mel", "boite", -3, rev=0.35, pan=0.2), jouet=P("mel", "jouet", -4, rev=0.2, pan=-0.2), glock=P("mel", "glock", -10, rev=0.25, pan=0.3),
        flute=P("mel", "flute_st", -6, rev=0.2, pan=-0.2), pizz=P("mel", "pizz", -4, rev=0.2, pan=0.15), tubas=P("mel", "tuba", -4, rev=0.15), sax=P("mel", "sax", -5, rev=0.15, pan=-0.2),
        appels=P("appels", "marimba", -4, rev=0.22, centre=72)),
    form="I R B N H1 H2 CO VS TI PR F".split(),
    sec=dict(
        # l'intro : le menu, puis un seul bouton
        I=dict(ch="Am | Am | F | E7", taiko="pas1 pas1b pas1b monteT", boum="- coeur coeur roule",
               osti="A3 . E3 . A3 . C4 . | A3 . E3 . A3 . C4 E4 | A3 F3 C4 F3 A3 F3 C4 F3 | G#3 E3 B3 E3 G#3 B3 D4 E4",
               braam="A2 - - - - - - - | A2 - - - E2 - - - | F2 - - - - - - - | E2 - - - G#2 - B2 -", nappe="x---------------",
               cors=". . . . . . . . | E4 - - - - - D4 - | C4 - - - A3 - C4 - | B3 - - - E4 - G#4 -", choeur="................ | ................ | x--------------- | x-------x-------",
               glock="E6 . . . . . . . | . . . . . . . . | A5 . C6 . F6 . . . | . . . . . . . ."),
        # BAM, et trois ratés : tuba, trombone et clarinette qui se moquent, sans que ça s'arrête
        R=dict(ch="Am7 | E7", perc="mambo2 mambof", boum="coeur", taiko="coup -", contreb="R..5..8...5.R.8.", piano="x.oxo.xox.oxo.xo", osti="A3 . E4 . A3 . C4 . | G#3 . D4 . G#3 B3 D4 E4",
               pouet="..x...x...x...x.", clar="E5 D#5 E5 . C5 B4 C5 . | B4 A#4 B4 . D5 E5 F5 G#5", tubas=". . . . A2 . G#2 . | G2 . F#2 . E2 . E2 ."),
        # les plus beaux : le thème, fanfare et rock
        B=dict(ch=_CA, bat="fonce fonce fonce tuttif", boum="coeur", perc="mambo2", taiko="coup - coup -", tuba="R...5...R...5...", gtr="x-------x--x--x-", pouet="..x...x...x...x.", tromp=_A, glock=_pique(_oct(_A)), clar=_ARP_A, choeur="x---------------",
               osti="F4 A4 C5 A4 F4 A4 C5 A4 | G4 B4 D5 B4 G4 B4 D5 B4 | E4 G4 B4 G4 E4 G4 B4 G4 | A4 C5 E5 C5 A4 C5 E5 C5"),
        # « complètement normal » : la même chose, en musique d'ascenseur
        N=dict(ch=_deux(_CB, 0, 2), bat="petit petit", boum="coeur", slap="R.8.R.8.R.8.R.8.", clav="x.xx.xx.x.xx.xx.", vibra=_deux(_B, 0, 2), pizz="D4 . F4 . A4 . F4 . | G4 . B4 . D5 . B4 .", osti="D4 . A3 . D4 . F4 . | D4 . B3 . D4 . G4 A4", taiko="- monteT"),
        # la folie : tout le monde joue, et ça monte
        H1=dict(ch=_CB, bat="fonce2 fonce2 fonce2 tuttif", boum="coeur", taiko="taiko1 taiko1 taiko1 taikof", perc="samba2", tuba="R.R.R.R.R.R.R.R.", gtr="x--x--x-x--x--x-", cuivres="x..x..x...x..x..", tromp=_B, sax=_B, flute="A5 D6 F6 D6 A5 D6 F6 D6 | B5 D6 G6 D6 B5 D6 G6 D6 | C6 E6 G6 E6 C6 E6 G6 E6 | B5 D6 G#6 D6 B5 G#5 E5 D5",
                osti="D4 F4 A4 F4 D4 F4 A4 F4 | G4 B4 D5 B4 G4 B4 D5 B4 | C5 E5 G5 E5 C5 E5 G5 E5 | B4 D5 G#5 D5 B4 D5 G#5 B5"),
        H2=dict(ch="Am F | Dm E7", bat="fonce2 roule4", boum="coeur", taiko="taiko1 taikof", perc="samba2 sambaf", tuba="R.R.R.R.R.R.R.R.", gtr="x-x-x-x-x-x-x-x-", cuivres="x..x..x.x..x..x. | x.x.x.x.xxxxxxxx", choeur="x-------x-------", chorale="x-------x-------",
                tromp="A5 - E5 - F5 - A5 - | F5 - A5 - G#5 - B5 -", cordes="A5 C6 E6 C6 F5 A5 C6 F6 | D5 F5 A5 D6 E5 G#5 B5 E6", flute="E6 C6 A5 C6 F6 C6 A5 C6 | D6 A5 F5 A5 G#6 E6 B5 E6", osti="A4 C5 E5 C5 F4 A4 C5 A4 | D4 F4 A4 F4 E4 G#4 B4 D5"),
        # avec un ami : deux jouets qui se répondent, main dans la main
        CO=dict(ch="F^7 | G7", bat="leger", boum="coeur", perc="mambo2", contreb="R...5...R...5.a.", folk="..x...x...x...x.", jouet="E5 - - D5 - C5 - A4 | . . . . . . . .", boite=". . . . . . . . | D5 - - C5 - B4 - G4", glock="C6 . A5 . C6 . F6 . | D6 . B5 . D6 . G6 .", nappe="x---------------",
                osti="F3 . C4 . F3 . A3 . | G3 . D4 . G3 . B3 ."),
        # contre lui : western
        VS=dict(ch="Dm | Dm | E7", taiko="duel duel monteT", boum="coeur coeur roule2", perc="mambot mambot mambof", gtr="x-------x------- | x-------x------- | x--x--x-x-x-x-x-", folk="x.xxx.xxx.xxx.xx", contreb="R.....R.....R.a.", braam="D2 - - - A2 - - - | D2 - - - F2 - A2 - | E2 - - - G#2 - B2 -",
                tromp="A4 - D5 - . . F5 E5 | D5 - A4 - . . C5 D5 | E5 - G#5 - B5 - D6 -", osti="D4 A3 D4 F4 D4 A3 D4 F4 | D4 A3 D4 F4 A4 F4 D4 F4 | E4 B3 E4 G#4 B4 G#4 B4 D5", cordes=". . . . . . . . | . . . . . . . . | G#5 - - - B5 - E6 -"),
        # le titre, un ton plus haut
        TI=dict(ch="F^7 | G7", tr=2, bat="tutti tutti", boum="coeur", taiko="coup taiko1", perc="mambo2", tuba="R.R.R.R.R.R.R.R.", gtr="x-------x--x--x-", cuivres="x..x..x...x..x..", choeur="x---------------", chorale="x---------------", tromp=_deux(_A, 0, 2), cordes=_oct(_deux(_A, 0, 2)), cors=_oct(_deux(_A, 0, 2), -1), glock=_deux(_ARP_A, 0, 2),
                osti="F4 A4 C5 A4 F4 A4 C5 A4 | G4 B4 D5 B4 G4 B4 D5 B4", braam="F2 - - - C3 - F2 - | G2 - - - D3 - G2 -"),
        # « vas-y… appuie » : on retient son souffle, le battement continue
        PR=dict(ch="Em7 | G7", tr=2, taiko="pas1b monteT", boum="coeur roule2", nappe="x---------------", pizz="E4 . G4 . B4 . G4 . | G4 . B4 . D5 . F5 .", osti="E4 . B3 . E4 . G4 . | G3 B3 D4 F4 G4 B4 D5 F5", cors="B4 - - - G4 - E4 - | D4 - - - F4 - B4 -", choeur="................ | x-------x-------", braam=". . . . . . . . | G2 - - - B2 - D3 -"),
        F=dict(ch="C", tr=2, taiko="coup", bat="fin", boum="coup1", tuba="R---------------", cuivres="x---............", choeur="x---------------", chorale="x---------------", gtr="x---------------", tromp="C6 - - - - - . .", cordes="E6 - - - - - - -", cors="G4 - - - - - - -", osti="C4 . . . . . . .", glock="C6 E6 G6 C6 . . . .", braam="C2 - - - - - - -"),
    ))
