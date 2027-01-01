import type { T } from './projects';

/*
 * What the 3D studio (the home page) shows of each project, on top of src/data/projects.ts: the name, the year, the
 * role, the links, the features and the videos come from there; here are the choices made for the studio only.
 *
 * A new project needs nothing here to appear: without an entry it gets its first pictures, its pitch and its place by
 * date. An entry makes it better. A picture, a clip or a step that does not exist stops the build.
 */

/** How the screens of a project are composed: a full picture, phones, a screen with a phone, two windows, one screen. */
export type Look = 'film' | 'mobiles' | 'combo' | 'tools' | 'desktop';

export interface StudioEntry {
  look?: Look;
  /** Filed with the games on the console, but it is a website: not in the « Games » of the studio. */
  website?: boolean;
  /** The colour of its buttons and lights (by default, the project's own). */
  accent?: string;
  /** Three techniques at most, in one line. */
  tech?: string;
  /** The two sentences of its card. */
  text?: T;
  /** The captures, in order: a file of the project's folder, and its caption in French and in English. */
  shots?: [file: string, fr: string, en: string][];
  /** For each feature of the project (features.ts), the capture that shows it: a place in `shots`. */
  steps?: number[];
  /** One concrete result, when the project has no figure. */
  proof?: { value: T; label: T };
  /** Why there is nothing to open. The card then offers a guided tour. */
  closed?: T;
  /** The short film the left monitor plays (by default its first video). */
  clip?: string;
  /** A silent loop made for the monitor (src/assets/studio). `whole`: it waits until it can play to the end in one go. */
  loop?: { film: 'landlord' | 'kitty'; whole?: boolean };
  /** A picture made for the monitor (src/assets/studio), or the project's cover, instead of the composed screen. */
  art?: 'cover' | 'landlord-logo' | 'kitty' | 'nightreign';
  /** The name written under that picture. */
  caption?: boolean;
  /** A title kept above the loop, and the logo that replaces the name on the card. */
  over?: 'kitty-title';
  logo?: 'kitty-logo';
  /** What is behind the card (by default its first capture). */
  back?: 'landlord-hero' | 'nightreign-back';
  /** Where the name is cut on the monitor: « Atlas|Guess the Flag ». `title` cuts it on the card too. */
  heading?: string;
  title?: 'br' | 'em';
  /** What it is known for, in the dock and above the desk. */
  nick?: string;
  /** The line above the name, the line of the phone's card, and his role, when the project's own are not enough. */
  kind?: T;
  card?: [T, T];
  role?: T;
  /** The button to its website. */
  visit?: T;
  /** Who made what, when the picture is not his. */
  credit?: T;
  /** Steps offered right on the card, three pictures that explain the tool, something to play with. */
  picks?: number[];
  proofs?: [label: T, show: string | number][];
  play?: 'beat';
}

const g = (fr: string, en: string): T => ({ fr, en });

/** « À la une », and the first icons of the dock. Every other project follows, the most recent first; then the add-ons
 *  of The Landlord, then the archives. */
export const FEATURED = ['the-landlord', 'hang-on-kitty', 'tempora'];
export const NEXT = ['nightfarer-ledger', 'botsitter', 'dar3d-boutique', 'guess-the-flag'];

/** The products of The Landlord, by the people who use them. What follows the bar goes away on a small screen. */
export const FAMILY: [T, string[]][] = [
  [g('Voyageurs', 'Guests'), ['the-landlord', 'the-landlord-checkin', 'the-landlord-tv']],
  [g('Gérants', 'Managers'), ['the-landlord-manager']],
  [g('Équipe| terrain', 'Field| team'), ['the-landlord-team']],
  [g('Propriétaires', 'Owners'), ['the-landlord-owner']],
];

/** The wallpapers of « Médias » on the MacBook, in this order. The film of its screen (src/assets/studio/wallpapers.mp4,
 *  made by design/studio/prepare.py) shows each of them for `STAY` seconds. */
export const ON_MAC = ['matrix', 'nokron', 'shinjuku-neon', 'graphite'];
export const STAY = 7;

export const STUDIO: Record<string, StudioEntry> = {
  'the-landlord': {
    look: 'combo', accent: '#6cebc1',
    tech: 'Flutter · Node.js · MySQL',
    text: g('De la première visite virtuelle au paiement du séjour, plus de 146 000 voyageurs utilisent la plateforme sur le Web et sur mobile.', 'From the first virtual tour to the payment of the stay, more than 146,000 travellers use the platform on the Web and on mobile.'),
    clip: '/media/trailer/the-landlord-film/trailer.mp4',
    art: 'landlord-logo',
    back: 'landlord-hero',
    loop: { film: 'landlord', whole: true },
    shots: [
      ['web-stays', 'Séjours en Tunisie', 'Stays in Tunisia'],
      ['app-property', 'Fiche sur mobile', 'Listing on mobile'],
      ['app-home', 'Accueil mobile', 'Mobile home'],
      ['web-selection', 'Sélection de villas', 'Villa selection'],
      ['web-property', 'Réservation', 'Booking'],
      ['app-explore', 'Explorer', 'Explore'],
      ['web-club', 'Le Club', 'The Club'],
      ['web-franchise', 'Devenir partenaire', 'Become a partner'],
    ],
    steps: [0, 1, 4, 6, 7],
  },
  'the-landlord-checkin': {
    look: 'mobiles', accent: '#88e9ce',
    tech: 'Symfony · PHP · MySQL',
    text: g('Signature au doigt, pièce d’identité et arrivée en trois langues. La veille du séjour, les instructions d’accès se débloquent sur le téléphone.', 'A signature with a finger, an ID and an arrival in three languages. The day before the stay, the access instructions unlock on the phone.'),
    clip: '/media/projects/the-landlord-checkin/signature.mp4',
    closed: g('Réservé aux voyageurs qui ont une réservation.', 'Only for guests who have a booking.'),
    shots: [
      ['welcome', 'Le logement', 'The home'],
      ['signature', 'Signature', 'Signature'],
      ['language', 'Trois langues', 'Three languages'],
      ['identity', 'Identité', 'Identity'],
      ['arrival', 'Préparer l’arrivée', 'Preparing the arrival'],
      ['instructions', 'Instructions', 'Instructions'],
    ],
    steps: [2, 3, 1, 5],
  },
  'the-landlord-tv': {
    look: 'desktop', accent: '#79f5cb',
    tech: 'Kotlin · Compose for TV',
    text: g('À l’arrivée, la télévision accueille le voyageur par son nom. Un problème dans la villa ? Deux clics envoient un ticket au gérant.', 'When guests arrive, the television welcomes them by name. A problem in the villa? Two clicks send a ticket to the manager.'),
    clip: '/media/projects/the-landlord-tv/welcome.mp4',
    closed: g('L’application tourne sur les télés des logements.', 'The app runs on the televisions of the homes.'),
    shots: [
      ['home-villa', 'Vue sur mer', 'Sea view'],
      ['home-sahara', 'Séjour au Sahara', 'A stay in the Sahara'],
      ['home-chef', 'Chef à domicile', 'Private chef'],
      ['snacks-cart', 'Commander un repas', 'Ordering a meal'],
      ['concierge', 'Conciergerie', 'Concierge'],
      ['problem', 'Assistance', 'Support'],
      ['cast', 'Diffuser son écran', 'Casting your screen'],
    ],
    steps: [0, 2, 3, 5, 6],
  },
  'the-landlord-manager': {
    look: 'desktop', accent: '#6be1bf',
    tech: 'Laravel · React · PHP',
    text: g('Le gérant retrouve les demandes de la villa au milieu du planning des arrivées, des réservations et des ménages.', 'The manager finds the requests of the villa in the middle of the schedule of arrivals, bookings and cleanings.'),
    clip: '/media/projects/the-landlord-manager/tour.mp4',
    closed: g('Réservé aux gérants de The Landlord.', 'Only for The Landlord’s managers.'),
    shots: [
      ['properties', 'Le parc de logements', 'All the homes'],
      ['calendar', 'Calendrier', 'Calendar'],
      ['dashboard', 'La journée', 'The day'],
      ['planning', 'Planning', 'Schedule'],
      ['yield', 'Tarification', 'Pricing'],
      ['reclamations', 'Réclamations', 'Complaints'],
    ],
    steps: [2, 1, 3, 4, 5],
  },
  'the-landlord-team': {
    look: 'mobiles', accent: '#72e8ce',
    tech: 'Flutter · Dart · Riverpod',
    text: g('Au départ du voyageur, l’équipe suit sa tournée pièce par pièce, photos et mémos vocaux à l’appui.', 'When the guest leaves, the team follows its round room by room, with photos and voice notes.'),
    clip: '/media/projects/the-landlord-team/round.mp4',
    closed: g('Réservé à l’équipe de terrain.', 'Only for the field team.'),
    shots: [
      ['cleaner-home', 'Tournée du jour', 'Today’s round'],
      ['manager-home', 'Vue du gérant', 'Manager’s view'],
      ['cleaner-mission', 'Détail de la mission', 'Job details'],
      ['cleaner-checklist', 'Checklist', 'Checklist'],
      ['cleaner-report', 'Signaler un problème', 'Reporting a problem'],
      ['manager-team', 'Équipe', 'Team'],
      ['manager-leave', 'Les congés', 'Leave'],
    ],
    steps: [0, 3, 4, 1, 6],
  },
  'the-landlord-owner': {
    look: 'desktop', accent: '#7cf1dd',
    tech: 'Laravel · Blade · Livewire',
    text: g('Le propriétaire retrouve ses réservations, ses dépenses et son revenu net dans un portail bilingue.', 'Owners find their bookings, their expenses and their net income in a bilingual portal.'),
    clip: '/media/projects/the-landlord-owner/tour.mp4',
    closed: g('Réservé aux propriétaires.', 'Only for owners.'),
    shots: [
      ['dashboard', 'Bilan annuel', 'Yearly summary'],
      ['dashboard-2', 'Répartition des revenus', 'Revenue split'],
      ['calendar', 'Disponibilités', 'Availability'],
      ['reservations', 'Réservations', 'Bookings'],
      ['invoices', 'Factures', 'Invoices'],
      ['stay', 'Séjour propriétaire', 'Owner’s stay'],
    ],
    steps: [0, 3, 4, 5],
  },
  'witch-undo-the-spell': {
    look: 'film', accent: '#ff737d',
    tech: 'C · SDL 1.2',
    text: g('En 2019, un premier village à libérer en C. Trois niveaux à parcourir en solo ou à deux sur le même écran.', 'In 2019, a first village to set free, in C. Three levels to play alone or with a friend on the same screen.'),
    heading: 'Witch|Undo the Spell',
    closed: g('Projet archivé, sans version en ligne.', 'Archived project, with no online version.'),
    shots: [
      ['stage-forest', 'La forêt', 'The forest'],
      ['stage-house', 'Près du village', 'Near the village'],
      ['stage-haunted', 'Le manoir', 'The manor'],
      ['stage-final', 'Près du feu', 'By the fire'],
      ['riddle', 'Énigme', 'Riddle'],
      ['title', 'Générique', 'Title screen'],
    ],
    steps: [5, 0, 1, 4],
  },
  'eurorent-a-car': {
    look: 'desktop', accent: '#ff7782',
    tech: 'PHP · MySQL',
    text: g('Un site de location de voitures avec trois espaces pour réserver, facturer et gérer les véhicules.', 'A car rental website with three spaces to book, invoice and manage the vehicles.'),
    closed: g('Projet archivé, sans version en ligne.', 'Archived project, with no online version.'),
    shots: [
      ['web-home', 'Sélection de véhicules', 'Choice of vehicles'],
      ['web-cars', 'Parc automobile', 'The fleet'],
      ['web-services', 'Services', 'Services'],
    ],
    steps: [1, 0, 2],
  },
  'lost-and-found': {
    look: 'mobiles', accent: '#b4a1ff',
    tech: 'Swift · Kotlin · Node.js',
    text: g('Une application pour signaler les objets perdus et retrouvés, publiée sur trois boutiques mobiles.', 'An app to report lost and found items, published on three mobile stores.'),
    closed: g('Projet archivé, sans version en ligne.', 'Archived project, with no online version.'),
    shots: [
      ['screen-detail', 'Localiser un objet', 'Locating an item'],
      ['screen-home', 'Objets retrouvés', 'Found items'],
      ['screen-chat', 'Discussion', 'Chat'],
      ['screen-claim', 'Vérification', 'Verification'],
      ['screen-post', 'Signaler', 'Reporting'],
      ['screen-ngo', 'Associations', 'Charities'],
    ],
    steps: [1, 3, 2, 5],
  },
  randev: {
    look: 'mobiles', accent: '#ffd173',
    tech: 'Flutter · Spring Boot · GraphQL',
    text: g('En deux mois, une application pour trouver un commerçant sur la carte et réserver un créneau.', 'In two months, an app to find a shop on the map and book a slot.'),
    proof: { value: g('2 mois', '2 months'), label: g('pour livrer l’application', 'to deliver the app') },
    closed: g('Projet archivé, sans version en ligne.', 'Archived project, with no online version.'),
    shots: [
      ['screen-map', 'Rechercher sur la carte', 'Searching on the map'],
      ['screen-home', 'Les adresses', 'The places'],
      ['screen-booking', 'Choisir le créneau', 'Choosing a slot'],
      ['screen-store', 'Le commerce', 'The shop'],
      ['screen-agenda', 'Agenda', 'Schedule'],
      ['mockup-v2', 'Le parcours client', 'The customer journey'],
    ],
    steps: [5, 0, 2, 4],
  },
  'esprit-app': {
    look: 'mobiles', accent: '#ff6772',
    tech: 'Swift · Auto Layout',
    text: g('Pendant mon premier stage, j’ai adapté les maquettes du campus à tous les écrans, de l’iPhone 4s à l’iPhone 13.', 'During my first internship, I adapted the campus app’s screens to every size, from the iPhone 4s to the iPhone 13.'),
    proof: { value: g('4s → 13', '4s → 13'), label: g('tous les iPhone pris en charge', 'every iPhone supported') },
    closed: g('Projet archivé, sans version en ligne.', 'Archived project, with no online version.'),
    shots: [
      ['screen-news', 'Actualités', 'News'],
      ['screen-map', 'Plan du campus', 'Campus map'],
      ['screen-events', 'Calendrier', 'Calendar'],
      ['screen-teachers', 'Enseignants', 'Teachers'],
      ['screen-dept', 'Départements', 'Departments'],
      ['screen-profile', 'Profil', 'Profile'],
    ],
    steps: [0, 2, 1, 3],
  },
  '4in-shield': {
    look: 'mobiles', accent: '#89c5ff',
    tech: 'Swift · UIKit',
    text: g('Un prototype iOS réalisé en quatre jours pour réunir les appareils et les réseaux sociaux de la famille.', 'An iOS prototype built in four days to bring a family’s devices and social networks together.'),
    closed: g('Projet archivé, sans version en ligne.', 'Archived project, with no online version.'),
    shots: [
      ['screen-choice', 'Choix du profil', 'Choosing a profile'],
      ['screen-dashboard', 'Tableau de bord', 'Dashboard'],
      ['screen-welcome', 'Accueil', 'Welcome'],
      ['screen-social', 'Réseaux sociaux', 'Social networks'],
      ['screen-childform', 'Profil enfant', 'Child profile'],
    ],
    steps: [0, 4, 3, 1],
  },
  'artisan-d-art': {
    look: 'mobiles', accent: '#f0bc89',
    tech: 'SwiftUI · React · Node.js',
    text: g('Une place de marché pour les artisans, livrée à l’Orange Digital Center avec plus de 60 points d’accès à l’API.', 'A marketplace for craftspeople, delivered at the Orange Digital Center with more than 60 API endpoints.'),
    closed: g('Projet archivé, sans version en ligne.', 'Archived project, with no online version.'),
    shots: [
      ['screen-item', 'Une pièce en détail', 'A piece up close'],
      ['screen-home', 'Découverte', 'Discover'],
      ['screen-events', 'Événements', 'Events'],
      ['screen-search', 'Artisans', 'Craftspeople'],
      ['screen-seller', 'Vitrine du vendeur', 'Seller’s shop'],
      ['screen-premium', 'Abonnement', 'Subscription'],
    ],
    steps: [1, 3, 2, 4],
  },
  botsitter: {
    look: 'desktop', accent: '#ffab87',
    tech: 'Swift · SceneKit · Metal',
    text: g('Bip surveille tes sessions Claude Code depuis le coin du Mac. Quand il lève la main, tu peux répondre sans quitter ton écran.', 'Bip watches your Claude Code sessions from a corner of the Mac. When he raises his hand, you can answer without leaving your screen.'),
    visit: g('Découvrir Bip', 'Meet Bip'),
    clip: '/media/projects/botsitter/answer-fullscreen.mp4',
    shots: [
      ['demo-desk', 'Bip sur le bureau', 'Bip on the desktop'],
      ['demo-notch', 'Dans l’encoche', 'In the notch'],
      ['characters', 'Les quatre compagnons', 'The four companions'],
      ['three-sessions', 'Trois sessions', 'Three sessions'],
      ['ask', 'Répondre à Claude', 'Answering Claude'],
      ['hides', 'Discrétion', 'Out of the way'],
      ['notch-answer', 'Réponse rapide', 'Quick answer'],
    ],
    steps: [4, 3, 1, 5, 2],
  },
  mmcai: {
    look: 'desktop', accent: '#1fb6ff',
    tech: 'TypeScript · Node.js · Hono',
    text: g('Un assistant personnel pilotable à la voix depuis le bureau ou par Telegram, connecté à 55 outils.', 'A personal assistant driven by voice from the desktop or through Telegram, connected to 55 tools.'),
    closed: g('Mon assistant personnel, sans accès public.', 'My personal assistant, with no public access.'),
    shots: [
      ['dashboard', 'Centre de contrôle', 'Control centre'],
      ['work', 'Travail', 'Work'],
      ['gaming', 'Jeux', 'Gaming'],
      ['habits', 'Habitudes', 'Habits'],
      ['finances', 'Finances', 'Finances'],
      ['briefing', 'Briefing', 'Briefing'],
      ['palette', 'Palette de commandes', 'Command palette'],
    ],
    steps: [0, 6, 5, 4, 1],
  },
  mousecraft: {
    look: 'tools', accent: '#8aafff',
    tech: 'Swift · SwiftUI · AppKit',
    text: g('Sur Mac, la souris et le pavé tactile ont enfin chacun leur sens de défilement. Les boutons donnent accès à 21 actions.', 'On a Mac, the mouse and the trackpad finally have their own scroll direction. The buttons give access to 21 actions.'),
    closed: g('Une application pour Mac, à compiler depuis son code.', 'A Mac app, to build from its code.'),
    shots: [
      ['scroll', 'Défilement', 'Scrolling'],
      ['apps', 'Réglages par application', 'Settings per app'],
      ['buttons', 'Raccourcis', 'Shortcuts'],
    ],
    steps: [0, 0, 2, 1],
  },
  'cyber-cv': {
    website: true,
    look: 'desktop', accent: '#22e5ff',
    tech: 'JavaScript · HTML · CSS',
    text: g('L’ancien portfolio démarre sur un faux BIOS. La touche « / » révèle un terminal avec plus de 60 commandes et un jeu de piste.', 'The previous portfolio starts on a fake BIOS. The “/” key reveals a terminal with more than 60 commands and a treasure hunt.'),
    shots: [
      ['hero', 'Page d’accueil', 'Home page'],
      ['neofetch', 'Neofetch', 'Neofetch'],
      ['projects', 'Projets', 'Projects'],
      ['skills', 'Compétences', 'Skills'],
      ['terminal-help', 'Terminal', 'Terminal'],
      ['hack', 'Le défi', 'The challenge'],
      ['boot', 'Le BIOS', 'The BIOS'],
    ],
    steps: [4, 5, 6, 0],
  },
  'max-muscle-coaching': {
    look: 'mobiles', accent: '#9be22a',
    tech: 'Flutter · GetX · Node.js',
    text: g('Une application de coaching qui adapte le planning et garde le détail de chaque série.', 'A coaching app that adapts the schedule and keeps the detail of every set.'),
    heading: 'Max Muscle|Coaching',
    clip: '/media/projects/max-muscle-coaching/workout.mp4',
    proof: { value: g('Série par série', 'Set by set'), label: g('charges, répétitions et repos suivis', 'weights, reps and rests tracked') },
    closed: g('En développement, pas encore ouvert.', 'In development, not open yet.'),
    shots: [
      ['session-active', 'Une série en cours', 'A set in progress'],
      ['dashboard-top', 'Tableau de bord', 'Dashboard'],
      ['dashboard-stats', 'Statistiques', 'Statistics'],
      ['today-workout', 'Séance du jour', 'Today’s workout'],
      ['dashboard-muscles', 'Groupes musculaires', 'Muscle groups'],
      ['dashboard-records', 'Records', 'Records'],
      ['session-complete', 'Séance terminée', 'Workout complete'],
    ],
    steps: [1, 3, 0, 2],
  },
  'dar3d-boutique': {
    look: 'combo', accent: '#ff6b5e',
    tech: 'Node.js · Prisma · Three.js',
    text: g('À L’Aouina, un atelier reçoit des commandes d’impression 3D à partir d’un croquis ou d’un fichier STL. Le catalogue existe en trois langues.', 'In L’Aouina, Tunis, a workshop receives 3D printing orders from a sketch or an STL file. The catalogue exists in three languages.'),
    closed: g('Prêt pour la production, pas encore en ligne.', 'Ready for production, not online yet.'),
    shots: [
      ['home-dark', 'Vitrine de nuit', 'The shop at night'],
      ['mobile-product', 'Produit sur mobile', 'Product on mobile'],
      ['product', 'Lampe lune', 'Moon lamp'],
      ['home', 'Thème clair', 'Light theme'],
      ['particles', 'Logo en particules', 'Logo in particles'],
      ['favorites', 'Les favoris', 'Favourites'],
      ['cart', 'Panier', 'Cart'],
      ['custom', 'Sur mesure', 'Made to order'],
    ],
    steps: [0, 4, 2, 6, 7],
  },
  'bausch-lomb-africa-summit': {
    look: 'desktop', accent: '#82eaf5',
    tech: 'Next.js · TypeScript · React',
    text: g('Pour un congrès d’ophtalmologie à Paris La Défense, les participants retrouvent leur badge et posent leurs questions en ligne.', 'For an ophthalmology summit in Paris La Défense, attendees find their badge and ask their questions online.'),
    shots: [
      ['landing', 'Le congrès', 'The summit'],
      ['admin-registrations', 'Inscriptions', 'Registrations'],
      ['admin-live-qa', 'Questions en direct', 'Live questions'],
      ['programme', 'Programme', 'Programme'],
      ['admin-transport', 'Transport', 'Transport'],
      ['admin-surveys', 'Résultats', 'Results'],
    ],
    steps: [0, 3, 1, 2, 5],
  },
  workiversary: {
    look: 'combo', accent: '#ff8471',
    tech: 'TypeScript · React · Vite',
    text: g('Trente collègues répondent en direct sur leur téléphone pour célébrer un anniversaire professionnel.', 'Thirty colleagues answer live on their phones to celebrate a work anniversary.'),
    shots: [
      ['tv-finale', 'La finale', 'The finale'],
      ['phone-word', 'Répondre sur mobile', 'Answering on a phone'],
      ['tv-wordcloud', 'Nuage de mots', 'Word cloud'],
      ['tv-lobby', 'Rejoindre la partie', 'Joining the game'],
      ['tv-honoree', 'Portrait du jour', 'Portrait of the day'],
      ['tv-ministers', 'Ministres', 'Ministers'],
      ['control-room', 'Régie', 'Control room'],
      ['certificate', 'Le certificat', 'The certificate'],
    ],
    steps: [3, 6, 2, 1, 7],
  },
  'dr-chami-sofien': {
    look: 'combo', accent: '#91caff',
    tech: 'Next.js · React · TypeScript',
    text: g('À Ariana, une demande de visite à domicile passe directement du site trilingue au Telegram du médecin.', 'In Ariana, a home-visit request goes straight from the trilingual website to the doctor’s Telegram.'),
    shots: [
      ['home', 'Accueil', 'Home'],
      ['mobile-appointment', 'Consultation sur mobile', 'Consultation on mobile'],
      ['appointment', 'Demande de visite', 'Visit request'],
      ['doctor', 'Fiche médecin', 'About the doctor'],
      ['reviews', 'Avis', 'Reviews'],
      ['contact', 'Carte', 'Map'],
      ['mobile-home', 'Version mobile', 'Mobile version'],
    ],
    steps: [0, 2, 4, 5],
  },
  tempora: {
    look: 'film', accent: '#ffdc5b',
    tech: 'JavaScript · Canvas · Web Audio',
    text: g('Choisis une canette, écoute le rythme et réponds avec un seul bouton. Du ring de sumo au poulailler, cinquante stages t’attendent.', 'Pick a can, listen to the beat and answer with a single button. From the sumo ring to the henhouse, fifty stages are waiting for you.'),
    art: 'cover',
    play: 'beat',
    clip: '/media/projects/tempora/mix.mp4',
    shots: [
      ['avocado', 'Le ring', 'The ring'],
      ['menu', 'Le distributeur', 'The vending machine'],
      ['granny', 'Mamie au radis', 'Granny and the radish'],
      ['dino', 'Le dinosaure', 'The dinosaur'],
      ['henhouse', 'Les poules', 'The hens'],
      ['meeting', 'En réunion', 'In a meeting'],
      ['kaiju', 'Kaiju', 'Kaiju'],
      ['llama', 'Les lamas', 'The llamas'],
      ['fifty', 'Les cinquante stages', 'The fifty stages'],
      ['versus', 'À deux', 'Versus'],
      ['phone', 'Sur téléphone', 'On a phone'],
    ],
    steps: [1, 2, 0, 8, 9, 10],
  },
  'grandpa-is-fine': {
    look: 'film', accent: '#ff9379',
    tech: 'Three.js · Rapier · WebSocket',
    text: g('Quatre joueurs, un grand-père et un rendez-vous à la banque. Chacun contrôle une partie du corps de Pépé.', 'Four players, one grandpa and an appointment at the bank. Each one controls a part of Grandpa’s body.'),
    heading: 'Grandpa|Is Fine',
    clip: '/media/projects/grandpa-is-fine/wedding.mp4',
    shots: [
      ['smile', 'Un sourire, Pépé', 'Smile, Grandpa'],
      ['dance', 'La piste de danse', 'The dance floor'],
      ['sign', 'Signature', 'Signature'],
      ['desk', 'Au guichet', 'At the counter'],
      ['coffin', 'Le cercueil', 'The coffin'],
      ['scale', 'Sur la balance', 'On the scale'],
      ['newspaper', 'La une', 'The front page'],
      ['duel', 'Famille contre famille', 'Family against family'],
    ],
    steps: [0, 2, 6, 1, 7, 6],
  },
  'hang-on-kitty': {
    look: 'film', accent: '#ffce67',
    tech: 'TypeScript · Three.js · WebGL',
    text: g('Balance-toi entre les tours de Meow York au bout d’un fil de laine. Dix chapitres, six peurs de chat et un smoking à garder impeccable.', 'Swing between the towers of Meow York at the end of a thread of yarn. Ten chapters, six cat fears and a tuxedo to keep spotless.'),
    nick: 'Oiiai',
    kind: g('Oiiai · Jeu d’action 3D', 'Oiiai · 3D action game'),
    card: [g('Oiiai', 'Oiiai'), g('Jeu d’action 3D', '3D action game')],
    role: g('Créateur et développeur solo', 'Solo creator and developer'),
    art: 'kitty',
    over: 'kitty-title',
    logo: 'kitty-logo',
    loop: { film: 'kitty' },
    picks: [0, 1, 4],
    shots: [
      ['gargoyle', 'Les toits de Meow York', 'The rooftops of Meow York'],
      ['oiiai', 'Mode OIIAI', 'OIIAI mode'],
      ['swing', 'Sur le fil', 'On the thread'],
      ['dog', 'Good Boy', 'Good Boy'],
      ['dot', 'Le point rouge', 'The red dot'],
      ['duck', 'Le canard', 'The duck'],
      ['stealth', 'Infiltration', 'Stealth'],
      ['dinner', 'Le dîner', 'The dinner'],
      ['race', 'Course en ville', 'City race'],
      ['wardrobe', 'Garde-robe', 'Wardrobe'],
    ],
    steps: [2, 3, 1, 6, 8, 9],
  },
  'crimson-keep': {
    look: 'film', accent: '#ff7669',
    tech: 'Three.js · GLSL · Web Audio',
    text: g('De la crypte au donjon, explore un château et rencontre ses sept habitants. Même les sons et les décors sont générés par le code.', 'From the crypt to the keep, explore a castle and meet its seven inhabitants. Even the sounds and the scenery are generated by the code.'),
    heading: 'Crimson|Keep',
    closed: g('Un monde 3D à lancer depuis son code.', 'A 3D world to run from its code.'),
    shots: [
      ['night', 'Nuit vampire', 'Vampire night'],
      ['courtyard', 'La cour', 'The courtyard'],
      ['valdric', 'Rencontre avec Valdric', 'Meeting Valdric'],
      ['hall', 'La grande salle', 'The great hall'],
      ['guard', 'Le garde', 'The guard'],
      ['crypt', 'La crypte', 'The crypt'],
    ],
    steps: [1, 4, 2, 0, 3],
  },
  'guess-the-flag': {
    look: 'mobiles', accent: '#f5c77e',
    tech: 'JavaScript · HTML · CSS',
    text: g('Un globe en 3D ouvre quatre modes de jeu sur téléphone. Jusqu’à huit joueurs peuvent partager une salle.', 'A 3D globe opens four game modes on a phone. Up to eight players can share a room.'),
    heading: 'Atlas|Guess the Flag',
    title: 'em',
    shots: [
      ['menu', 'La Terre en 3D', 'The Earth in 3D'],
      ['country', 'Un pays vu du ciel', 'A country from above'],
      ['reveal', 'La réponse', 'The answer'],
      ['satellite', 'Satellite', 'Satellite'],
      ['showdown', 'Duel de population', 'Population duel'],
      ['results', 'Résultats', 'Results'],
      ['lobby', 'Salon privé', 'Private room'],
    ],
    steps: [0, 3, 4, 2, 6],
  },
  'nightfarer-ledger': {
    website: true,
    look: 'film', accent: '#b0c9ff',
    tech: 'TypeScript · React · Vite',
    text: g('Dépose une capture de fin de partie. Nightfarer Ledger reconnaît la carte parmi 520 configurations et reconstitue tes expéditions dans Elden Ring Nightreign.', 'Drop a screenshot from the end of a run. Nightfarer Ledger finds the map among 520 layouts and rebuilds your expeditions in Elden Ring Nightreign.'),
    nick: 'Elden Ring Nightreign',
    kind: g('Site compagnon · Outil web', 'Companion site · Web tool'),
    card: [g('Inspiré d’Elden Ring Nightreign', 'Inspired by Elden Ring Nightreign'), g('Outil web', 'Web tool')],
    visit: g('Ouvrir le journal', 'Open the log'),
    heading: 'Nightfarer|Ledger',
    title: 'br',
    art: 'nightreign',
    caption: true,
    back: 'nightreign-back',
    credit: g('Le site est mon travail. Le jeu, son univers et le tableau de fond sont de FromSoftware et Bandai Namco.', 'The website is my work. The game, its world and the painting behind are by FromSoftware and Bandai Namco.'),
    proofs: [[g('Une capture de fin de partie', 'A screenshot from the end of a run'), '/media/projects/nightfarer-ledger/reading.mp4'], [g('La carte reconnue', 'The map, recognised'), 0], [g('Les statistiques', 'The statistics'), 2]],
    clip: '/media/projects/nightfarer-ledger/nightmap.mp4',
    shots: [
      ['nightmap', 'Nightmap', 'Nightmap'],
      ['home', 'Le journal', 'The log'],
      ['rating', 'Évolution du score', 'Score over time'],
      ['relic-odds', 'Rareté des reliques', 'Relic odds'],
      ['tools', 'Outils', 'Tools'],
      ['chalice', 'Le calice', 'The chalice'],
      ['codex', 'Codex', 'Codex'],
      ['nightlords', 'Seigneurs de la Nuit', 'Nightlords'],
    ],
    steps: [1, 2, 0, 3, 6],
  },
  'tesa-fighting-league': {
    website: true,
    look: 'combo', accent: '#ff766a',
    tech: 'Next.js · React · TypeScript',
    text: g('J’ai créé la plateforme de la communauté tunisienne des jeux de combat. En 2024, j’ai aussi décroché le bronze sur Street Fighter 6.', 'I built the platform of the Tunisian fighting game community. In 2024, I also won bronze on Street Fighter 6.'),
    closed: g('En développement, pas encore ouvert.', 'In development, not open yet.'),
    shots: [
      ['web-results', 'Résultats en direct', 'Live results'],
      ['mobile-player', 'Profil mobile', 'Mobile profile'],
      ['web-tournament', 'Tournoi', 'Tournament'],
      ['web-ranking', 'Classement', 'Ranking'],
      ['web-player', 'Profil joueur', 'Player profile'],
      ['web-videos', 'Vidéos', 'Videos'],
      ['mobile-home', 'Actualités sur mobile', 'News on mobile'],
      ['web-history', 'L’historique', 'The history'],
    ],
    steps: [0, 3, 2, 4, 7],
  },
};
