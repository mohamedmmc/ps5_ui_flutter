import type { T } from './projects';

/* « Médias »: work that is not a game. Animated macOS wallpapers made by Mohamed (clips in /public/media/wallpapers).
   Each wallpaper is a « world » of the carousel at the top of the page; `fx` is the transition it arrives with
   (src/scripts/media/fx.ts). The clips are 12 s excerpts of the 30 s loops, cross-faded so they loop too; `videoSmall`
   is the 1280 px version for phones, `thumb` the 480 px poster for the world rail. */
export type WorldFx = 'glass' | 'rain' | 'code' | 'embers';
export interface Media { id: string; title: T; description: T; technique: T; tech: string[]; video: string; videoSmall: string; poster: string; thumb: string;
  duration: number; clip: T; date: T; fx: WorldFx; note?: T;
  /** The Mac download: a zip of the installer and this wallpaper's video (hosted apart, in /telechargements/ on the
      server, not in the repository). `mb` is the zip's size, `movMb` what install.sh prints when it copies the video.
      Every world has one; a world without it simply shows no « Télécharger » button. */
  download?: { file: string; mb: number; movMb: number };
  credits?: { note: T; items: { title: string; author: string; license: string; url: string }[] } }

const clip: T = { fr: '12 s, bouclées par un fondu, sans son', en: '12 seconds, looped with a cross-fade, no sound' };
export const downloadUrl = (file: string) => `/telechargements/${file}`;
const files = (id: string) => ({ video: `/media/wallpapers/${id}.mp4`, videoSmall: `/media/wallpapers/${id}-m.mp4`, poster: `/media/wallpapers/${id}.webp`, thumb: `/media/wallpapers/${id}-480.webp` });

/** Interface text of the world carousel and of the credits section. */
export const mediaUi = {
  fr: {
    label: 'Fonds animés, quatre mondes', roledesc: 'carrousel', choose: 'Choisir un monde', prev: 'Monde précédent', next: 'Monde suivant',
    kickerMac: 'Fond animé pour macOS', jump: 'Aller à',
    tryHere: 'Pas de Mac sous la main ? Essaie-le ici, sans rien installer :', onXp: 'Sur Windows XP', onMacos: 'Sur macOS Big Sur',
    trailers: 'Bandes-annonces', trailersSub: 'Les apps en vrai, en musique et souvent avec une voix. Chaque film se termine devant la porte de son jeu.',
    videosSub: 'Les enregistrements d’écran des projets, rangés par jeu.', openGame: 'Ouvrir le jeu', openX: 'Ouvrir {t}',
    music: 'Bandes originales', musicSub: 'Les musiques des bandes-annonces, les mêmes que dans le Winamp de Windows XP.', listen: 'Écouter {t}', pauseX: 'Mettre {t} en pause',
    behind: 'Coulisses des fonds', endKicker: 'Fin de la bande-annonce', next: 'Bande-annonce suivante', replay: 'Revoir',
    hint: 'Clique sur l’image, glisse ou ← →', hintTouch: 'Touche l’image ou glisse', live: 'Monde {i} sur {n} : {t}', world: 'monde {i} sur {n}',
    credits: 'Crédits', creditsSub: 'Les œuvres des autres qui apparaissent dans ces fonds, et à qui elles appartiennent.',
    autoPause: 'Mettre en pause le défilement', autoPlay: 'Reprendre le défilement',
    watchFull: 'Regarder {t} en plein écran', lock: 'Écran verrouillé : {t}', lockHint: '← → pour changer de monde', lockBack: 'Revenir au site',
    download: 'Télécharger', forMac: 'Pour Mac', downloadFor: 'Télécharger {t} pour Mac',
    dl: {
      kicker: 'Fond d’écran animé pour Mac', title: '{t} sur ton Mac',
      lead: 'Comme les fonds d’Apple, il s’anime sur l’écran verrouillé et se fige doucement sur le bureau.',
      needs: 'macOS 26 Tahoe ou plus récent', time: '2 minutes', get: 'Télécharger', mb: 'Mo',
      started: 'Le téléchargement a commencé : pendant ce temps, voici comment l’installer. Rien ne vient ? Clique sur le bouton.',
      steps: [
        { t: 'Télécharge le zip', d: 'Puis double-clique dessus pour l’ouvrir : tu obtiens un dossier {t}.' },
        { t: 'Ouvre une fois Réglages Système › Fond d’écran', d: 'Puis quitte-les : macOS prépare ainsi sa liste de fonds.' },
        { t: 'Ouvre le Terminal', d: 'Tape « Terminal », puis Entrée.', keys: ['⌘', 'Espace'] },
        { t: 'Lance l’installateur', d: 'Tape bash et un espace, glisse install.sh depuis le dossier dans la fenêtre, puis Entrée.' },
        { t: 'Choisis-le', d: 'Rouvre Réglages Système › Fond d’écran : {t} est à la fin de la rangée « Mac ».' },
        { t: 'Verrouille l’écran', d: 'Et regarde-le s’animer.', keys: ['⌃', '⌘', 'Q'] },
      ],
      good: 'Bon à savoir',
      goodItems: [
        'Rien d’Apple n’est remplacé ni supprimé : l’installateur ajoute le fond à la liste et garde une copie de ce qu’il change, à côté d’install.sh.',
        'Pourquoi le Terminal et pas un double-clic : les scripts ne sont pas signés par Apple, et le Terminal est le moyen le plus simple de les lancer. Ils sont courts : ouvre-les dans TextEdit pour les lire avant.',
        'Pour l’enlever : choisis un fond d’Apple, puis lance uninstall.sh de la même façon.',
        'Une mise à jour de macOS peut réinitialiser la liste des fonds. S’il disparaît, relance install.sh : garde le dossier sur ton Mac.',
        'Toujours rien dans la liste ? Ferme ta session et rouvre-la. Sinon, bash diagnostic.sh ne change rien et copie un rapport dans le presse-papiers.',
      ],
      notMac: 'Ces fonds sont faits pour macOS 26 Tahoe ou plus récent. Garde le lien pour ton Mac :',
      copy: 'Copier le lien', copied: 'Lien copié', close: 'Fermer', installerFr: '',
    },
  },
  en: {
    label: 'Animated wallpapers, four worlds', roledesc: 'carousel', choose: 'Choose a world', prev: 'Previous world', next: 'Next world',
    kickerMac: 'Animated wallpaper for macOS', jump: 'Jump to',
    tryHere: 'No Mac at hand? Try it here, with nothing to install:', onXp: 'On Windows XP', onMacos: 'On macOS Big Sur',
    trailers: 'Trailers', trailersSub: 'The apps for real, with music and often a voice. Each one ends at the door of its game.',
    videosSub: 'Screen recordings of the projects, sorted by game.', openGame: 'Open the game', openX: 'Open {t}',
    music: 'Original soundtracks', musicSub: 'The music of the trailers, the same as in Windows XP’s Winamp.', listen: 'Play {t}', pauseX: 'Pause {t}',
    behind: 'Behind the wallpapers', endKicker: 'End of the trailer', next: 'Next trailer', replay: 'Watch again',
    hint: 'Click the image, swipe, or ← →', hintTouch: 'Tap the image or swipe', live: 'World {i} of {n}: {t}', world: 'world {i} of {n}',
    credits: 'Credits', creditsSub: 'Other people’s work that appears in these wallpapers, and who it belongs to.',
    autoPause: 'Pause the slideshow', autoPlay: 'Resume the slideshow',
    watchFull: 'Watch {t} full screen', lock: 'Lock screen: {t}', lockHint: '← → to change world', lockBack: 'Back to the site',
    download: 'Download', forMac: 'For Mac', downloadFor: 'Download {t} for Mac',
    dl: {
      kicker: 'Animated wallpaper for Mac', title: '{t} on your Mac',
      lead: 'Like Apple’s own wallpapers, it moves on the lock screen and slows to a still on the desktop.',
      needs: 'macOS 26 Tahoe or later', time: '2 minutes', get: 'Download', mb: 'MB',
      started: 'The download has started: meanwhile, here is how to install it. Nothing coming? Click the button.',
      steps: [
        { t: 'Download the zip', d: 'Then double-click it to open it: you get a folder named {t}.' },
        { t: 'Open System Settings › Wallpaper once', d: 'Then quit it: this is how macOS sets up its wallpaper list.' },
        { t: 'Open Terminal', d: 'Type “Terminal”, then Return.', keys: ['⌘', 'Space'] },
        { t: 'Run the installer', d: 'Type bash and a space, drag install.sh from the folder into the window, then Return.' },
        { t: 'Pick it', d: 'Open System Settings › Wallpaper again: {t} is at the end of the “Mac” row.' },
        { t: 'Lock your screen', d: 'And watch it move.', keys: ['⌃', '⌘', 'Q'] },
      ],
      good: 'Good to know',
      goodItems: [
        'Nothing of Apple’s is replaced or deleted: the installer adds the wallpaper to the list and keeps a copy of what it changes next to install.sh.',
        'Why Terminal and not a double-click: the scripts are not signed by Apple, and Terminal is the simplest way to run them. They are short: open them in TextEdit to read them first.',
        'To remove it: pick one of Apple’s wallpapers, then run uninstall.sh the same way.',
        'A macOS update can reset the wallpaper list. If it disappears, run install.sh again: keep the folder on your Mac.',
        'Still not in the list? Log out and back in. Otherwise, bash diagnostic.sh changes nothing and copies a report to the clipboard.',
      ],
      notMac: 'These wallpapers are made for macOS 26 Tahoe or later. Keep the link for your Mac:',
      copy: 'Copy link', copied: 'Link copied', close: 'Close', installerFr: 'The installer’s messages are in French.',
    },
  },
};

export const wallpapers: Media[] = [
  {
    id: 'graphite',
    title: { fr: 'Graphite', en: 'Graphite' },
    description: {
      fr: 'Un fond d’écran animé pour macOS : des capsules de verre graphite glissent sur des voies en diagonale, éclairées de l’intérieur par une lumière argentée qui dérive lentement.',
      en: 'An animated macOS wallpaper: graphite glass capsules slide along diagonal lanes, lit from inside by a slowly drifting silver light.',
    },
    technique: {
      fr: 'Un shader Metal, rendu image par image par un programme Swift en vidéo HEVC 10 bits au format des fonds animés d’Apple (5632 × 3524, 240 i/s). Chaque mouvement est périodique : la boucle de 30 s n’a pas de raccord. Installé comme nouvelle entrée du catalogue des fonds animés de macOS 26.',
      en: 'A Metal shader, rendered frame by frame by a Swift program into 10-bit HEVC video in Apple’s animated-wallpaper format (5632 × 3524, 240 fps). Every motion is periodic, so the 30 s loop has no seam. Installed as a new entry in the macOS 26 animated-wallpaper catalogue.',
    },
    tech: ['Metal', 'Swift', 'AVFoundation', 'HEVC'],
    ...files('graphite'),
    download: { file: 'Graphite-macOS.zip', mb: 47, movMb: 46 },
    duration: 12,
    clip,
    fx: 'glass',
    date: { fr: 'Octobre 2026', en: 'October 2026' },
  },
  {
    id: 'shinjuku-neon',
    title: { fr: 'Shinjuku Neon', en: 'Shinjuku Neon' },
    description: {
      fr: 'Une ruelle de Tokyo sous la pluie, la nuit : néons et bandes LED reflétés dans l’asphalte mouillé, gouttes qui troublent les flaques, enseignes qui grésillent.',
      en: 'A rain-soaked Tokyo alley at night: neon tubes and LED strips mirrored in the wet asphalt, drops rippling the puddles, signs that buzz and stutter.',
    },
    technique: {
      fr: 'Scène construite et rendue dans Blender (Cycles) avec des modèles, textures et HDRI libres (CC0) de Poly Haven et des enseignes générées. La rue est rendue une seule fois en plaques fixes, une par groupe de lumières éteint ; un shader Metal recompose ensuite l’animation : scintillement des enseignes, pluie sur 10 plans de profondeur, ronds dans les flaques calculés au sol. Boucle de 30 s sans raccord, au format des fonds animés d’Apple (5632 × 3524, 240 i/s).',
      en: 'Scene built and rendered in Blender (Cycles) from free CC0 Poly Haven models, textures and HDRIs, plus generated signs. The street is rendered once as still plates, one per light group switched off; a Metal shader then composites the animation: sign flicker, rain on 10 depth layers, ripples computed on the ground plane. Seamless 30 s loop in Apple’s animated-wallpaper format (5632 × 3524, 240 fps).',
    },
    tech: ['Blender', 'Cycles', 'Python', 'Metal', 'Swift', 'HEVC'],
    ...files('shinjuku-neon'),
    download: { file: 'Shinjuku-Neon-macOS.zip', mb: 232, movMb: 231 },
    duration: 12,
    clip,
    fx: 'rain',
    date: { fr: 'Octobre 2026', en: 'October 2026' },
    credits: {
      note: {
        fr: 'Les modèles 3D, textures et HDRI de la scène viennent de Poly Haven, sous licence CC0. Les enseignes sont générées, avec des noms inventés.',
        en: 'The scene’s 3D models, textures and HDRIs come from Poly Haven, under CC0. The signs are generated, with invented names.',
      },
      items: [{ title: 'Poly Haven assets', author: 'Poly Haven', license: 'CC0 1.0', url: 'https://polyhaven.com' }],
    },
  },
  {
    id: 'matrix',
    title: { fr: 'Matrix', en: 'Matrix' },
    description: {
      fr: 'La pluie de code en fond d’écran animé : des colonnes de katakana inversés, de chiffres et de symboles tombent en vert phosphore sur un écran noir, chacune menée par un glyphe chauffé à blanc, sa traînée s’éteignant derrière elle pendant que les glyphes changent sur place.',
      en: 'Digital rain as an animated wallpaper: columns of mirrored katakana, digits and symbols fall down a black screen in phosphor green, each led by a white-hot glyph, its trail fading behind it while glyphs flicker in place.',
    },
    technique: {
      fr: 'Un shader Metal, rendu image par image par un programme Swift. Les glyphes sont dessinés une fois dans un atlas avec CoreText (Hiragino Sans) ; trois couches de colonnes de tailles différentes donnent la profondeur, la plus lointaine petite, sombre et un peu floue, et deux flous gaussiens ajoutent la lueur. Chaque goutte tombe un nombre entier de fois par boucle et chaque glyphe change un nombre entier de fois, donc la boucle de 30 s n’a pas de raccord. Le shader connaît trois mouvements (case par case comme dans le film, fluide, ou glyphes qui glissent avec leur goutte) et quatre couleurs (vert, ambre, cyan, rouge). Format des fonds animés d’Apple (5632 × 3524, 240 i/s).',
      en: 'A Metal shader, rendered frame by frame by a Swift program. The glyphs are drawn once into an atlas with CoreText (Hiragino Sans); three layers of columns at different sizes give depth, the far one small, dim and slightly out of focus, and two Gaussian blurs add the glow. Every drop falls a whole number of times per loop and every glyph changes a whole number of times, so the 30 s loop has no seam. The shader knows three motions (cell by cell as in the film, smooth, or glyphs sliding down with their drop) and four colours (green, amber, cyan, red). Apple’s animated-wallpaper format (5632 × 3524, 240 fps).',
    },
    tech: ['Metal', 'Swift', 'CoreText', 'Metal Performance Shaders', 'HEVC'],
    ...files('matrix'),
    download: { file: 'Matrix-macOS.zip', mb: 226, movMb: 225 },
    duration: 12,
    clip,
    fx: 'code',
    date: { fr: 'Novembre 2026', en: 'November 2026' },
    note: { fr: 'Hommage, sans lien avec Warner Bros.', en: 'A tribute, not affiliated with Warner Bros.' },
  },
  {
    id: 'nokron',
    title: { fr: 'Nokron', en: 'Nokron' },
    description: {
      fr: 'Les ciels étoilés de Nokron, de Nokstella et du lac d’Astel, dans Elden Ring : un pont sous les étoiles, des arches en ruine sous la nébuleuse rose, l’aqueduc de Nokron, une cathédrale sous un ciel plein d’étoiles.',
      en: 'The starry skies of Nokron, Nokstella and Astel’s lake, in Elden Ring: a bridge against the stars, ruined arches under the pink nebula, Nokron’s aqueduct, a cathedral under a sky full of stars.',
    },
    technique: {
      fr: 'Huit plans en caméra libre tirés des films de DS Cinematics, choisis pour leurs ciels étoilés. Un script Python coupe chaque plan un peu en deçà des coupes des films et les enchaîne par des fondus de 0,7 s, le dernier dans le premier : une boucle de 37 s sans raccord. Un programme Swift et Metal la met ensuite au format des fonds animés d’Apple (5632 × 3524, 240 i/s).',
      en: 'Eight free-camera shots from DS Cinematics’ films, picked for their starry skies. A Python script trims each shot clear of the films’ own cuts and chains them with 0.7 s cross-fades, the last into the first: a seamless 37 s loop. A Swift and Metal program then puts it in Apple’s animated-wallpaper format (5632 × 3524, 240 fps).',
    },
    tech: ['Python', 'FFmpeg', 'Swift', 'Metal', 'HEVC'],
    ...files('nokron'),
    download: { file: 'Nokron-macOS.zip', mb: 234, movMb: 234 },
    duration: 12,
    clip,
    fx: 'embers',
    date: { fr: 'Novembre 2026', en: 'November 2026' },
    note: { fr: 'Fan art, sans lien avec FromSoftware ni Bandai Namco.', en: 'Fan art, not affiliated with FromSoftware or Bandai Namco.' },
    credits: {
      note: {
        fr: 'ELDEN RING © Bandai Namco Entertainment / FromSoftware. Les images sont des captures en caméra libre de DS Cinematics, en 4K60 ; allez voir les films complets :',
        en: 'ELDEN RING © Bandai Namco Entertainment / FromSoftware. The footage is free-camera captures in 4K60 by DS Cinematics; go watch the full films:',
      },
      items: [
        { title: 'The World of Elden Ring: Underground', author: 'DS Cinematics', license: 'YouTube', url: 'https://www.youtube.com/watch?v=JNYrJQuNIDc' },
        { title: 'The Beauty of ELDEN RING', author: 'DS Cinematics', license: 'YouTube', url: 'https://www.youtube.com/watch?v=a4XWVqXhBRI' },
      ],
    },
  },
];

/** The music of the trailers (made for them, see scripts/trailer): played on the Media page and in Winamp under XP. */
export const soundtracks = [
  { file: '/media/music/grandpa-is-fine.mp3', title: 'Second Line for Grandpa', from: 'Grandpa Is Fine', slug: 'grandpa-is-fine', dur: 57 },
  { file: '/media/music/tempora.mp3', title: 'One Button Overture', from: 'TEMPORA!', slug: 'tempora', dur: 51 },
  { file: '/media/music/hang-on-kitty.mp3', title: 'Nine Lives, One Thread', from: 'Hang On, Kitty!', slug: 'hang-on-kitty', dur: 79 },
  { file: '/media/music/the-landlord.mp3', title: 'Warm Resolving Chord', from: 'The Landlord', slug: 'the-landlord', dur: 184 },
  { file: '/media/music/nightfarer-ledger.mp3', title: 'The Final Toll', from: 'Nightfarer Ledger', slug: 'nightfarer-ledger', dur: 214 },
];
