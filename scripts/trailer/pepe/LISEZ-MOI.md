# Grandpa Is Fine : tournage et bande-annonce

Les cinq vidéos et les dix-huit captures de la page sont de vraies parties : le robot du jeu joue, l'image et le son sortent
ensemble, à 60 images par seconde. La bande-annonce (55 s) est montée avec le même jeu, filmé par ses propres caméras.

## Le script (validé le 31/12/2026)

Les voix sont celles du jeu, déjà enregistrées : aucun crédit à dépenser. Une seule musique, sans coupure, écrite pour le film :
la marche funèbre de Chopin, de l'orgue à la fanfare, 120 à la minute. Chaque coupe tombe sur un temps. Sous-titres français sur la page.

| Moment | Ce qu'on voit | Ce qu'on entend |
|---|---|---|
| 0:00 | Le faire-part : « Grandpa is dead ». Un feutre rouge barre « is dead » et écrit « IS FINE » | L'orgue, très triste. Au coup de feutre, la fanfare démarre |
| 0:05 | Pépé pend au bout de ses ficelles, quatre prénoms sur ses membres. Carton : 4 PLAYERS. 1 GRANDPA. | La famille chuchote : *Okay. Everybody grab a limb. Grandpa's pension won't cash itself.* |
| 0:12 | La banque : la signature, le tampon ALIVE, les billets | *My doctor signs just like that.* … *Eight hundred and twelve euros. Don't die on me now!* |
| 0:20 | Theo le touche du doigt. Les cinq yeux s'ouvrent | *He's dead! I poked him, and he's dead!* La musique se réduit à une seule note |
| 0:23 | La banque devient une discothèque, Pépé danse | *DANCE!* … *If that's dead, sign me up.* |
| 0:29 | De plus en plus vite : le marié mangé sur le gâteau, la balance, les mains en l'air, le duel de regards, les deux pépés | *Did he just eat my husband?* · *Perfect weight. For luggage.* · *Hands up! You too, Grandpa!* · *Blink. Why won't you blink?* · *Two zombies! Fight! Fight!* |
| 0:41 | L'enterrement : un bras se relève dans le cercueil, puis le couvercle se ferme | *Mommy, the box is moving.* … *Boxes don't move, sweetie.* |
| 0:47 | Le titre, l'adresse. Carton : FREE. IN YOUR BROWSER. BRING THREE FRIENDS. | L'accord final, puis la famille chuchote : *Same time next month?* |

À la toute fin, on lâche les ficelles et Pépé s'écroule.

## Refaire le film (`film/`)

1. `montage.py` : la seule liste des coupes, pour l'image et pour le son (début dans le film, plan, sortie filmée). Il place aussi les voix.
2. `plans/*.js` puis `tourne.sh` : ce que chaque caméra regarde, puis le tournage. `papier.js` dessine le faire-part, le feutre et les bandes de papier dans le jeu ; `style.cjs` cache ce qui gêne.
3. `musique.py`, `mix.py`, `image.py` : la musique, le mixage (-16 LUFS, la musique baisse sous les voix), l'assemblage.
4. `sous-titres.py`, `integrer.py` : les sous-titres de la page, puis l'ajout au site. Sans texte anglais, la phrase est déjà écrite dans l'image.
5. `coupes.py`, `planches.sh` et `../tempora/outils/flash.py` : les contrôles (images autour de chaque coupe, planches, flashs).

`papiers.py` écrit les trois répliques sans bulle sur des bandes de papier, pour la version à poster ailleurs que sur le site.

## Les fichiers

- `film.cjs`, `film-libre.cjs`, `betises.cjs` : les prises (histoire, mode libre, bêtises), avec `lib.cjs` et `scene.cjs`.
- `photos.cjs`, `portraits.cjs`, `captures.sh` : les captures de la page.
- `extraits.sh` : des prises aux vidéos de la page (1600 × 900, -16 LUFS), avec affiche et vignette.
- `planche.py`, `mur.py`, `repere.cjs`, `cadres.cjs` : planches-contact et repérages.
- `pub.cjs` : le tournage des plans de la bande-annonce.

Les outils travaillent sur une copie du jeu, jamais sur le vrai dossier. Leurs chemins sont ceux de la session où ils ont été
écrits : à adapter. Les prises et les changements de la copie sont dans `previews/pepe/`, qui n'est pas publié.
