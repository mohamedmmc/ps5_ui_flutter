// Every word of the studio, in French and in English. What a project says comes from src/data/projects.ts and
// src/data/studio.ts; the wallpapers from src/data/media.ts.
const n2 = (n: number) => String(n).padStart(2, '0');

const fr = {
  // ---------- addresses: what follows the # of each view
  rooms: { library: 'projets', about: 'a-propos', contact: 'contact', help: 'aide', wallpapers: 'fonds-animes' },
  tabs: { home: '', tour: 'details', cinema: 'medias' },
  titles: { library: 'Mes projets', about: 'À propos', contact: 'Contact', help: 'Aide', wallpapers: 'Fonds animés' },

  // ---------- around the desk
  canvas: 'Studio en 3D : à gauche le travail, logo The Landlord, MacBook Pro, Botsitter et tableau d’Elden Ring Nightreign ; au centre deux moniteurs ; à droite les jeux, globe de Guess the Flag, borne TEMPORA!, PS5 et tableau de Hang On, Kitty!.',
  canvasFlat: 'Studio de Mohamed Melek Chtourou',
  objects: 'Objets interactifs',
  first: 'Revenir à la vue initiale',
  nav: { studio: 'Studio', projects: 'Projets', about: 'À propos' },
  fun: 'Mode fun', funShort: 'Fun', funTitle: 'Le même portfolio, dans une PS5, Windows ou un Mac', funIntro: 'Le même portfolio, dans…',
  contactMe: 'Me contacter',
  otherLang: 'English', otherLangShort: 'EN',
  opening: 'Ouverture du studio', desk: 'Commandes du studio', recentre: 'Recentrer',
  soundOn: 'Activer les sons du bureau', soundOff: 'Couper les sons du bureau', soundIsOn: 'Sons du bureau activés', soundIsOff: 'Sons du bureau coupés', soundNone: 'Le son est indisponible',
  screensStop: 'Mettre les écrans en pause', screensGo: 'Animer les écrans',
  full: 'Plein écran', fullLeave: 'Quitter le plein écran', fullNone: 'Plein écran indisponible',
  city: 'Tunis',
  spot: 'À la une', spotLast: 'Dernier projet ouvert', seeProject: 'Voir le projet', spotAria: 'Projets à la une',
  all: 'Tous les projets', filter: 'Filtrer les projets', prevProject: 'Projet précédent', nextProject: 'Projet suivant',
  open: (name: string) => `Ouvrir ${name}`,
  close: 'Fermer',
  projects: (n: number) => `${n} projets`,
  plain: 'Tous les projets de Mohamed Melek Chtourou',

  // ---------- what the objects of the desk say
  thing: {
    about: 'À propos de Melek', sounds: 'Les sons du bureau', bip: 'Botsitter · Bip', kitty: 'Oiiai · Hang On, Kitty!', night: 'Elden Ring Nightreign · Nightfarer Ledger',
    mac: (name: string) => `Fonds animés pour Mac · ${name}`, ps5: 'Entrer dans la PS5 · HDMI 2',
  },
  discover: 'Découvrir',

  // ---------- filters and library
  facets: { all: 'Tous', spot: 'À la une', apps: 'Apps', games: 'Jeux', web: 'Web', family: 'The Landlord', archives: 'Archives' },
  familyShort: 'Landlord',
  mine: 'Mes projets', search: 'Rechercher un projet', searchHint: 'Nom, année, rôle…', categories: 'Catégories',
  found: (n: number, q: string, where: string) => `${n} ${n > 1 ? 'projets' : n || !q ? 'projet' : 'résultat'}${q ? ` pour « ${q} »` : ''}${where ? ` dans ${where}` : ''}`,
  nothing: (q: string, where: string) => `Rien pour « ${q} » dans ${where || 'mes projets'}.`,
  clear: 'Effacer la recherche', wider: (n: number) => `Voir toutes les catégories · ${n}`,

  // ---------- about, contact, help
  bio: [
    'Je crée des jeux, des applications mobiles et des outils pour le Web et le bureau. J’interviens sur l’interface, les services côté serveur et le déploiement.',
    'Chez The Landlord, je développe la plateforme et je pilote le produit avec une équipe de deux développeurs full-stack.',
  ],
  cv: 'Mon CV', cvSee: 'Consulter le CV', profile: 'Profil complet', terms: 'Mentions et confidentialité',
  ps5By: 'PS5 de', ps5Note: 'Édition standard, échelle et éclairage adaptés.',
  talk: 'Parlons de ton projet.', copyMail: 'Copier l’adresse', mailCopied: 'Adresse copiée', copyNo: 'Copie impossible',
  help: {
    title: 'Dans le studio',
    turn: ['Changer de point de vue', 'Glisser'], zoom: ['Zoomer', 'Molette ou pincement'], back: ['Revenir à la vue de départ', 'Bouton Recentrer'],
    lines: [['Changer de projet', '← &nbsp; →'], ['Ouvrir la fiche', 'Entrée'], ['Bibliothèque', 'G'], ['Revenir d’un niveau', 'Échap'], ['Quitter la PS5, Windows ou le Mac', 'Maj + Échap, ou bouton Studio']],
    text: 'Survole une icône : le projet s’affiche à gauche et y reste. Sa vidéo se lance toute seule, sans le son : clique pour ouvrir la fiche. Le MacBook montre mes fonds animés pour Mac : clique dessus pour les voir en grand et les télécharger. Le « Mode fun » ouvre le même portfolio dans une PS5, dans Windows ou dans macOS, et tu en ressors par l’écran où tu es entré. Le bouton pause arrête tous les écrans. Le haut-parleur ne règle que les sons du bureau.',
  },

  // ---------- a project
  sheet: {
    backResults: '<em>Retour aux </em><span>résultats</span>', backProjects: '<em>Retour aux </em><span>projets</span>', studio: 'Studio', toStudio: 'Retour au studio',
    browse: 'Parcourir le projet', home: 'Présentation', tour: 'En détail', media: 'Médias',
    site: 'Voir le site', play: 'Jouer', guided: 'Visite guidée', trailer: 'Bande-annonce', demo: 'Voir la démo', screens: 'Parcourir les écrans', source: 'Code source',
    enlarge: 'Agrandir', read: 'Lire', see: 'Voir', readVideo: 'La lire en vidéo',
    why: (reason: string, steps: number, shots: number, clips: number) => `${reason} La visite : ${steps} étapes, ${shots} captures${clips ? ` et ${clips} ${clips > 1 ? 'vidéos' : 'vidéo'}` : ''}.`,
    picks: 'Découvrir le jeu',
    family: 'Six produits, un seul système. Je les développe et je pilote le produit.', familyAria: 'Les six produits The Landlord',
    beat: 'Essai de rythme',
    strip: 'Captures et vidéos', stripBoth: 'Vidéos et captures', stripShots: 'Captures du projet', media_n: (n: number) => `${n} ${n > 1 ? 'médias' : 'média'}`,
    left: 'Faire défiler vers la gauche', right: 'Faire défiler vers la droite', prevMedia: 'Média précédent', nextMedia: 'Média suivant',
    steps: 'Parcours du projet', prevStep: 'Chapitre précédent', next: 'Suivant', step: (k: number, n: number) => `Chapitre <b>${k}</b> sur ${n}`,
    page: 'Fiche complète', share: 'Copier le lien', shared: 'Lien copié',
    viewer: 'Visionneuse', backToProject: 'Retour au projet', fullScreen: 'Ouvrir en plein écran',
    playVideo: 'Lecture', noVideo: 'Vidéo indisponible.', seeShots: 'Voir les captures',
  },
  lens: { title: 'Capture en plein écran', less: 'Réduire', more: 'Zoomer', prev: 'Capture précédente', next: 'Capture suivante', close: 'Fermer la capture', of: (k: number, n: number) => ` · ${k} sur ${n}` },
  beat: {
    title: 'Essaie en quatre temps', off: 'Son coupé', on: 'Son activé', say: 'Regarde les quatre lumières, puis réponds en rythme.', start: 'Commencer', again: 'Recommencer', watch: 'Regarde…', press: 'Appuie',
    ready: 'Prêt ?', look: 'Regarde.', yours: 'À toi !',
    score: (good: number, best: boolean) => (best ? '4 sur 4, pile sur le temps !' : good === 4 ? '4 sur 4, bien joué !' : `${good} sur 4. ${good > 1 ? 'Presque, réessaie.' : 'Laisse venir le cercle, puis appuie.'}`),
  },

  // ---------- the wallpapers of the MacBook
  walls: {
    region: 'Fonds animés pour Mac', kicker: 'Fond animé pour Mac', prev: 'Fond précédent', next: 'Fond suivant', choose: 'Choisir un fond',
    pause: 'Mettre les fonds en pause', go: 'Animer les fonds', said: (k: number, n: number, name: string) => `Fond ${k} sur ${n} : ${name}`,
    count: (k: number, n: number) => `${n2(k)} / ${n2(n)}`, mb: 'Mo', get: 'Télécharger', getAria: (name: string, size: string) => `Télécharger ${name} pour Mac · ${size}`,
    openMac: 'Ouvrir macOS',
  },

  // ---------- a system inside a screen
  system: {
    region: (name: string) => `${name}, dans l’écran`, back: 'Retour au studio', keys: ' · Maj + Échap',
    none: (name: string) => `${name} ne répond pas`, noneText: 'Il met trop de temps à répondre. Ta connexion est peut-être coupée.', retry: 'Réessayer', alone: 'L’ouvrir seul',
  },
};

export type Texts = typeof fr;

const en: Texts = {
  rooms: { library: 'projects', about: 'about', contact: 'contact', help: 'help', wallpapers: 'wallpapers' },
  tabs: { home: '', tour: 'details', cinema: 'media' },
  titles: { library: 'My projects', about: 'About', contact: 'Contact', help: 'Help', wallpapers: 'Animated wallpapers' },

  canvas: '3D studio: work on the left, with The Landlord logo, a MacBook Pro, Botsitter and the Elden Ring Nightreign picture; two monitors in the middle; games on the right, with the Guess the Flag globe, the TEMPORA! machine, a PS5 and the Hang On, Kitty! picture.',
  canvasFlat: 'Mohamed Melek Chtourou’s studio',
  objects: 'Interactive objects',
  first: 'Back to the first view',
  nav: { studio: 'Studio', projects: 'Projects', about: 'About' },
  fun: 'Fun mode', funShort: 'Fun', funTitle: 'The same portfolio, inside a PS5, Windows or a Mac', funIntro: 'The same portfolio, inside…',
  contactMe: 'Contact me',
  otherLang: 'Français', otherLangShort: 'FR',
  opening: 'Opening the studio', desk: 'Studio controls', recentre: 'Recentre',
  soundOn: 'Turn the desk sounds on', soundOff: 'Turn the desk sounds off', soundIsOn: 'Desk sounds on', soundIsOff: 'Desk sounds off', soundNone: 'Sound is not available',
  screensStop: 'Pause the screens', screensGo: 'Play the screens',
  full: 'Full screen', fullLeave: 'Leave full screen', fullNone: 'Full screen is not available',
  city: 'Tunis',
  spot: 'Featured', spotLast: 'Last project opened', seeProject: 'See the project', spotAria: 'Featured projects',
  all: 'All projects', filter: 'Filter the projects', prevProject: 'Previous project', nextProject: 'Next project',
  open: (name) => `Open ${name}`,
  close: 'Close',
  projects: (n) => `${n} projects`,
  plain: 'All of Mohamed Melek Chtourou’s projects',

  thing: {
    about: 'About Melek', sounds: 'Desk sounds', bip: 'Botsitter · Bip', kitty: 'Oiiai · Hang On, Kitty!', night: 'Elden Ring Nightreign · Nightfarer Ledger',
    mac: (name) => `Animated wallpapers for Mac · ${name}`, ps5: 'Enter the PS5 · HDMI 2',
  },
  discover: 'Discover',

  facets: { all: 'All', spot: 'Featured', apps: 'Apps', games: 'Games', web: 'Web', family: 'The Landlord', archives: 'Archives' },
  familyShort: 'Landlord',
  mine: 'My projects', search: 'Search for a project', searchHint: 'Name, year, role…', categories: 'Categories',
  found: (n, q, where) => `${n} ${q && !n ? 'results' : n === 1 ? 'project' : 'projects'}${q ? ` for “${q}”` : ''}${where ? ` in ${where}` : ''}`,
  nothing: (q, where) => `Nothing for “${q}” in ${where || 'my projects'}.`,
  clear: 'Clear the search', wider: (n) => `See every category · ${n}`,

  bio: [
    'I make games, mobile apps, and tools for the Web and the desktop. I work on the interface, the server side and the deployment.',
    'At The Landlord, I build the platform and lead the product with a team of two full-stack developers.',
  ],
  cv: 'My résumé', cvSee: 'See my résumé', profile: 'Full profile', terms: 'Terms and privacy',
  ps5By: 'PS5 by', ps5Note: 'Standard edition, scale and lighting adapted.',
  talk: 'Let’s talk about your project.', copyMail: 'Copy the address', mailCopied: 'Address copied', copyNo: 'Could not copy',
  help: {
    title: 'In the studio',
    turn: ['Look around', 'Drag'], zoom: ['Zoom', 'Wheel or pinch'], back: ['Back to the first view', 'Recentre button'],
    lines: [['Change project', '← &nbsp; →'], ['Open the project', 'Enter'], ['Library', 'G'], ['Go up one level', 'Escape'], ['Leave the PS5, Windows or the Mac', 'Shift + Escape, or the Studio button']],
    text: 'Point at an icon: the project shows on the left monitor and stays there. Its video starts by itself, without sound: click to open the project. The MacBook shows my animated wallpapers for Mac: click it to see them large and download them. “Fun mode” opens the same portfolio inside a PS5, Windows or macOS, and you come back out of the screen you went in by. The pause button stops every screen. The speaker only controls the sounds of the desk.',
  },

  sheet: {
    backResults: '<em>Back to the </em><span>results</span>', backProjects: '<em>Back to the </em><span>projects</span>', studio: 'Studio', toStudio: 'Back to the studio',
    browse: 'Browse the project', home: 'Overview', tour: 'In detail', media: 'Media',
    site: 'Visit the website', play: 'Play', guided: 'Guided tour', trailer: 'Trailer', demo: 'Watch the demo', screens: 'Browse the screens', source: 'Source code',
    enlarge: 'Enlarge', read: 'Play', see: 'See', readVideo: 'Watch it',
    why: (reason, steps, shots, clips) => `${reason} The tour: ${steps} steps, ${shots} screenshots${clips ? ` and ${clips} ${clips > 1 ? 'videos' : 'video'}` : ''}.`,
    picks: 'Discover the game',
    family: 'Six products, one system. I build them and lead the product.', familyAria: 'The six products of The Landlord',
    beat: 'Try the rhythm',
    strip: 'Screenshots and videos', stripBoth: 'Videos and screenshots', stripShots: 'Screenshots', media_n: (n) => `${n} ${n === 1 ? 'item' : 'items'}`,
    left: 'Scroll left', right: 'Scroll right', prevMedia: 'Previous', nextMedia: 'Next',
    steps: 'Steps of the tour', prevStep: 'Previous chapter', next: 'Next', step: (k, n) => `Chapter <b>${k}</b> of ${n}`,
    page: 'Full page', share: 'Copy the link', shared: 'Link copied',
    viewer: 'Viewer', backToProject: 'Back to the project', fullScreen: 'Open full screen',
    playVideo: 'Play', noVideo: 'This video is not available.', seeShots: 'See the screenshots',
  },
  lens: { title: 'Screenshot, full screen', less: 'Zoom out', more: 'Zoom in', prev: 'Previous screenshot', next: 'Next screenshot', close: 'Close the screenshot', of: (k, n) => ` · ${k} of ${n}` },
  beat: {
    title: 'Try it in four beats', off: 'Sound off', on: 'Sound on', say: 'Watch the four lights, then answer on the beat.', start: 'Start', again: 'Start again', watch: 'Watch…', press: 'Press',
    ready: 'Ready?', look: 'Watch.', yours: 'Your turn!',
    score: (good, best) => (best ? '4 out of 4, right on the beat!' : good === 4 ? '4 out of 4, well played!' : `${good} out of 4. ${good > 1 ? 'Almost, try again.' : 'Wait for the circle to close, then press.'}`),
  },

  walls: {
    region: 'Animated wallpapers for Mac', kicker: 'Animated wallpaper for Mac', prev: 'Previous wallpaper', next: 'Next wallpaper', choose: 'Choose a wallpaper',
    pause: 'Pause the wallpapers', go: 'Play the wallpapers', said: (k, n, name) => `Wallpaper ${k} of ${n}: ${name}`,
    count: (k, n) => `${n2(k)} / ${n2(n)}`, mb: 'MB', get: 'Download', getAria: (name, size) => `Download ${name} for Mac · ${size}`,
    openMac: 'Open macOS',
  },

  system: {
    region: (name) => `${name}, inside the screen`, back: 'Back to the studio', keys: ' · Shift + Escape',
    none: (name) => `${name} is not answering`, noneText: 'It is taking too long to answer. Your connection may be down.', retry: 'Try again', alone: 'Open it on its own',
  },
};

export const TEXTS = { fr, en };
