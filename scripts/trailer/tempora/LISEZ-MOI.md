# TEMPORA! : la bande-annonce

49 secondes, 1920 × 1080, vraies 60 images par seconde. Une vraie pub, posée sur une seule musique à 140 BPM et dessinée par le code
du jeu lui-même, une image à la fois. Script et voix (Liam) validés par Mohamed le 31 décembre 2026, version `875f272` du jeu.

## L'idée

La voix ne dit que trois choses : plein de mini-jeux, avec un ami ou contre lui, gratuit. Le reste, ce sont les images.
La première version (1 min 09, voix grave, « You are a walrus… », « the final boss ») a été refusée : trop sérieuse, trop bavarde.

| Moment | Ce qu'on voit | Ce qu'on entend |
|---|---|---|
| 0:00 | Le vrai menu, plein de canettes et de boutons | *In a world… full of buttons…* |
| 0:03 | Un seul gros bouton sous un projecteur, un doigt qui hésite | *…you get ONE!* |
| 0:07 | BAM, et trois ratés : le dinosaure, le chef, le coucou | *And you're still gonna miss it.* |
| 0:10 | Cinq beaux décors, puis les cinquante stages à la fois | *Fifty mini-games!* |
| 0:17 | Les toilettes qui chantent, les sumos de dos | *All of them… completely normal.* |
| 0:21 | Treize gêneurs, de plus en plus vite, et la série qui grimpe jusqu'à 30 | Personne ne parle |
| 0:31 | À deux, ensemble, avec BESTIE | *Play with a friend…* |
| 0:34 | En versus : EX-BESTIE envoie le chat | *…or against them. They can send you the cat.* |
| 0:39 | Le titre, et ses étiquettes de pub | *TEMPORA! One button. And it's free!* |
| 0:44 | Le gros bouton revient | *Go on… press it.* |
| 0:46 | BAM, le distributeur s'allume, l'adresse s'écrit | L'accord final |

Les scènes à deux sont dessinées par le code du mode à deux (`js/duo.js`), avec un deuxième joueur imaginaire.

## Les fichiers

- `jeu/plan.js` : le plan du film. Stages, figures, gêneurs, étiquettes et répliques, en temps.
- `jeu/film.html`, `jeu/film.js` : `image(T)` dessine l'instant T. `jeu/son.html` : les bruitages du jeu et la musique, rendus hors ligne.
- `morceaux_trailer.py` : la partition, le thème de TEMPORA! joué par de vrais instruments (GarageBand).
- `voice/` : les trois prises de Liam (ElevenLabs `eleven_v3`) et le temps de chaque lettre.
- `outils/` : tournage, mixage, vérifications, extraits et captures de la page.

## Pour le refaire

Les outils travaillent sur une copie du jeu, jamais sur le vrai dossier. Leurs chemins sont ceux de la session où ils ont été écrits : à adapter.

1. Copier `~/Desktop/reflex game` (sans `.git`, `musique`, ni `js/son` sauf `b_*.js`), y mettre les fichiers de `jeu/`, et `morceaux_trailer.py` dans `tools/musique/`.
   Dans la copie, `js/machine.js` lit `M.film` dans `M.accueil` (la pièce avancée et recrachée à la main).
2. `appels.cjs`, puis `TEMPORA_FAMILLE=trailer python3 compose.py trailer` : la musique (12 s).
3. `serve.cjs`, `menu.cjs 222` (le vrai menu), puis `refais.sh "0 1 2 3 4 5"` : le film, partagé entre six navigateurs (45 s).
4. `son.cjs jeu`, `son.cjs musique`, `mixe.py` : le son, à -16 LUFS.
5. `flash.py image.mp4` : part de l'image au-dessus de trois flashs par seconde. Viser le quart ; au pire 28 % ici, sur des mouvements de caméra.
6. `tourne.cjs <n> 6 poster` : la version à poster, avec les sous-titres anglais et le texte de fin dans l'image.
