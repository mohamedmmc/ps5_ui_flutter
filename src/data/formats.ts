/*
 * The presentation of each project beyond its five chapters (audit, part 5: six reusable templates). Every project
 * picks from the same blocks, built once for the console and once for Windows XP:
 *   steps     a numbered walk through one use, from start to end (XP: a Back / Next wizard)
 *   roles     « Choose your role »: each role opens its screens and strengths (XP: tabs)
 *   compare   two pictures of the same screen with a slider (or a two-state switch)
 *   diagram   the system drawn in the page, read in columns on a computer and top to bottom on a phone
 *   hotspots  a real screenshot where the real buttons are clicked to move on
 *   langs     the same screen in several languages (built, left empty until the screenshots exist)
 *   bars      two or three numbers drawn as bars (before / after, planned / delivered)
 *   sign      a signature pad to try (Check-in)
 *   qr        a QR code to the live game (Guess the Flag), drawn at build time
 * Pictures are always existing files of the project (src/assets/projects/<slug>/<name>.webp, written « name », or
 * « other-slug/name » for another project's folder); videos are existing files under public/media. Every text is FR + EN
 * and only states facts already in projects.ts or in the audit.
 *
 * `at` says where the block goes: in the title screen (instead of the key art), at the top of the gameplay chapter,
 * in the media chapter, in the results chapter, or in place of the additional-content shelf.
 */
import type { T } from './projects';

export type Pic = string;
export type At = 'title' | 'media' | 'gameplay' | 'results' | 'dlc';
type Base = { at: At; title: T; intro?: T };

export type Block = Base &
  (
    | {
        kind: 'steps';
        /** tv: a TV frame driven with the arrow keys and OK; phone / web: the matching frame; none: plain pictures */
        frame?: 'tv' | 'phone' | 'web';
        /** the last step leads back to the first one (an app loop) */
        loop?: boolean;
        steps: { img?: Pic; video?: string; title: T; text: T; slug?: string }[];
      }
    | { kind: 'roles'; roles: { id: string; name: T; img?: Pic; text: T; points: T[]; slug?: string }[] }
    | { kind: 'compare'; mode?: 'slider' | 'toggle'; a: { img: Pic; label: T }; b: { img: Pic; label: T } }
    | {
        kind: 'diagram';
        /** the node drawn in the middle (MMCAI's orb, the Manager); the columns sit around it, left to right */
        center?: { label: T; sub?: T };
        cols: { title: T; nodes: { label: T; sub?: T; slug?: string }[] }[];
      }
    | {
        kind: 'hotspots';
        img: Pic;
        /** zones in % of the picture (x, y = top-left corner); `ok` marks the right answer of a question */
        spots: { x: number; y: number; w: number; h: number; label: T; text: T; ok?: boolean; key?: string }[];
        /** shown once the right zone is clicked */
        done?: T;
      }
    | { kind: 'langs'; shots: { lang: string; img: Pic; rtl?: boolean }[] }
    | { kind: 'bars'; unit?: T; bars: { label: T; value: number; shown: T }[]; note?: T }
    | { kind: 'sign'; text: T }
    | { kind: 'qr'; url: string; text: T }
  );

const t = (fr: string, en: string): T => ({ fr, en });
const same = (s: string): T => ({ fr: s, en: s });
/** A step: its picture (or none), [title, text] in French then in English, and an optional video or page. */
const step = (img: Pic | undefined, fr: [string, string], en: [string, string], more: { video?: string; slug?: string } = {}) => ({
  img,
  title: t(fr[0], en[0]),
  text: t(fr[1], en[1]),
  ...more,
});
/** The points of a role, each [fr, en]. */
const pts = (...p: [string, string][]): T[] => p.map(([fr, en]) => t(fr, en));
const node = (label: T, sub?: T, slug?: string) => ({ label, sub, slug });
const video = (slug: string, file: string) => `/media/projects/${slug}/${file}.mp4`;

export const FORMATS: Record<string, Block[]> = {
  // The Landlord: « Le fil d'un séjour » (6 apps in the order of the trailer, one subtitle line each) in place of the DLC
  // shelf, and chapter 4's stack drawn in 3 columns (app → 2 Node.js servers → third-party services).
  'the-landlord': [
    {
      at: 'dlc',
      kind: 'steps',
      title: t('Le fil d’un séjour', 'The thread of a stay'),
      intro: t('Six apps, un seul séjour : de la recherche au versement du propriétaire.', 'Six apps, one stay: from the search to the owner’s payout.'),
      steps: [
        step('web-property', ['Réserver · The Landlord', 'Un séjour commence par une recherche… et un logement qui semble fait pour vous.'], ['Book · The Landlord', 'A stay begins with a search… and a home that feels right.'], { slug: 'the-landlord' }),
        step('the-landlord-checkin/signature', ['Arriver · Check-in', 'Avant l’arrivée, le check-in se fait en ligne. Le contrat se signe du bout du doigt.'], ['Arrive · Check-in', 'Before arrival, check-in happens online. The contract is signed with a finger.'], { slug: 'the-landlord-checkin' }),
        step('the-landlord-tv/home-sahara', ['Séjourner · TV', 'Quand la porte s’ouvre enfin… l’écran connaît déjà votre nom.'], ['Stay · TV', 'When the door finally opens… the screen already knows your name.'], { slug: 'the-landlord-tv' }),
        step('the-landlord-team/cleaner-home', ['Nettoyer · Team', 'En coulisses, une équipe prépare chaque logement, pièce par pièce.'], ['Clean · Team', 'Behind the scenes, a team prepares every home, room by room.'], { slug: 'the-landlord-team' }),
        step('the-landlord-manager/dashboard', ['Piloter · Manager', 'Les réservations de toutes les plateformes, les arrivées, le ménage : tout se pilote au même endroit.'], ['Run · Manager', 'Bookings from every platform, arrivals, cleanings: everything runs from one place.'], { slug: 'the-landlord-manager' }),
        step('the-landlord-owner/dashboard', ['Encaisser · Owner', 'Les propriétaires voient chaque réservation, chaque dépense, chaque versement.'], ['Get paid · Owner', 'Owners see every booking, every expense, every payout.'], { slug: 'the-landlord-owner' }),
      ],
    },
    {
      at: 'results',
      kind: 'diagram',
      title: t('La plateforme', 'The platform'),
      intro: t('Une seule app Flutter, deux serveurs Node.js et les services tiers branchés dessus.', 'One Flutter app, two Node.js servers and the third-party services plugged into them.'),
      cols: [
        { title: t('Une seule app Flutter', 'One Flutter app'), nodes: [node(same('iOS')), node(same('Android')), node(same('Web'))] },
        {
          title: t('2 serveurs Node.js dockerisés', '2 dockerized Node.js servers'),
          nodes: [
            node(t('19 modules métier', '19 business modules'), t('réservations, paiements, chat, parrainage…', 'bookings, payments, chat, referrals…')),
            node(same('MySQL · Redis'), t('40+ modèles de données', '40+ data models')),
            node(same('Socket.io'), t('chat en temps réel', 'real-time chat')),
            node(t('VPS OVH', 'OVH VPS'), same('Docker Compose')),
          ],
        },
        {
          title: t('Services tiers', 'Third-party services'),
          nodes: [
            node(same('Channel Manager'), t('annonces synchronisées', 'listings in sync')),
            node(same('WhatsApp Business API')),
            node(t('Paiement en ligne', 'Online payment')),
            node(same('Firebase FCM'), t('notifications push', 'push notifications')),
            node(same('OpenAI API'), t('Landy, l’assistant IA', 'Landy, the AI assistant')),
          ],
        },
      ],
    },
  ],

  // Check-in: the numbered flow (language → check-in 1/2 → ID → arrival and departure → signature → instructions), the two
  // clips looping at their step; then the real signature pad to try (« une démo jouable à la place du lien public »).
  'the-landlord-checkin': [
    {
      at: 'media',
      kind: 'steps',
      frame: 'phone',
      title: t('Le check-in, écran par écran', 'Check-in, screen by screen'),
      intro: t('Le parcours du voyageur sur son téléphone, de la langue aux instructions d’entrée.', 'The guest’s flow on their phone, from the language to the entry instructions.'),
      steps: [
        step('language', ['Dans sa langue', 'Français, anglais ou arabe, avec la mise en page de droite à gauche.'], ['In your language', 'French, English or Arabic, with a right-to-left layout.']),
        step('welcome', ['Check-in 1/2', 'Les coordonnées du voyageur, sur un parcours en deux écrans pensé pour le mobile.'], ['Check-in 1/2', 'The guest’s contact details, in a two-screen flow built for mobile.']),
        step('identity', ['La pièce d’identité', 'Un fichier ou une photo prise sur place, rangée hors de la racine web.'], ['The ID', 'A file or a photo taken on the spot, stored outside the web root.']),
        step('arrival', ['Arrivée et départ', 'Les heures d’arrivée et de départ, le motif du séjour et le transfert aéroport.'], ['Arrival and departure', 'Arrival and departure times, the purpose of the stay and the airport transfer.']),
        step('signature', ['Signé au doigt', 'Le contrat est généré en PDF, signé à l’écran et envoyé par e-mail.'], ['Signed with a finger', 'The contract is generated as a PDF, signed on screen and sent by email.'], { video: video('the-landlord-checkin', 'signature') }),
        step('instructions', ['La veille à 21 h', 'Maps, Wi-Fi et codes s’ouvrent la veille à 21 h, et restent bloqués tant qu’un solde est dû.'], ['9 pm the night before', 'Maps, Wi-Fi and codes open at 9 pm the night before, and stay locked while a balance is due.'], { video: video('the-landlord-checkin', 'instructions') }),
      ],
    },
    {
      at: 'gameplay',
      kind: 'sign',
      title: t('À vous de signer', 'Your turn to sign'),
      text: t('Signez au doigt ou à la souris, comme le voyageur : rien n’est envoyé ni stocké.', 'Sign with a finger or the mouse, like the guest: nothing is sent or stored.'),
    },
  ],

  // TV: « Vous êtes le voyageur », the TV frame driven like the remote through the welcome (welcome.mp4 in the frame) and
  // the five views of its menu, in the order a guest uses them.
  'the-landlord-tv': [
    {
      at: 'media',
      kind: 'steps',
      frame: 'tv',
      title: t('Vous êtes le voyageur', 'You are the guest'),
      intro: t('Pilotez la TV comme à la télécommande : flèches et OK.', 'Drive the TV as with the remote: arrows and OK.'),
      steps: [
        step('home-sahara', ['Bonsoir, à votre nom', 'La TV s’ouvre sur le nom du voyageur, ses dates et la nuit en cours, dans sa langue.'], ['Good evening, by name', 'The TV opens on the guest’s name, dates and current night, in their language.'], { video: video('the-landlord-tv', 'welcome') }),
        step('wifi', ['Le Wi-Fi en un scan', 'Le QR de l’écran connecte le téléphone au réseau du logement.'], ['Wi-Fi in one scan', 'The QR on screen connects the phone to the rental’s network.']),
        step('cast', ['Caster son téléphone', 'Films et séries depuis son téléphone, sans mot de passe à saisir sur la TV.'], ['Cast from your phone', 'Films and shows from your phone, with no password to type on the TV.']),
        step('snacks-cart', ['Snacks à la télécommande', 'Menu par catégories, panier, paiement par carte via QR ou en espèces.'], ['Snacks by remote', 'Menu by category, cart, card payment by QR code or cash.']),
        step('concierge', ['La conciergerie', 'WhatsApp, numéros d’urgence et adresse du logement en QR.'], ['The concierge', 'WhatsApp, emergency numbers and the rental’s address as a QR code.']),
        step('problem', ['Un souci ?', 'Une catégorie, un détail : l’équipe reçoit un ticket dans le Manager.'], ['Something wrong?', 'A category, a detail: the team gets a ticket in the Manager.']),
      ],
    },
  ],

  // Team: « Écran partagé, deux joueurs » (field | manager, which sorts the photo mode), then the thread of one job in four
  // screens plus the issue report, with « jusqu'à 33 étapes » from the data.
  'the-landlord-team': [
    {
      at: 'media',
      kind: 'roles',
      title: t('Écran partagé, deux joueurs', 'Split screen, two players'),
      intro: t('La même journée vue par le terrain et par le gérant.', 'The same day seen by the field staff and by the manager.'),
      roles: [
        {
          id: 'field',
          name: t('Terrain', 'Field'),
          img: 'cleaner-home',
          text: t('Femmes de ménage et techniciens suivent leur tournée, mission par mission.', 'Cleaners and technicians follow their round, job by job.'),
          points: pts(['Tournée du jour', 'Today’s round'], ['Checklist pièce par pièce', 'Room-by-room checklist'], ['Photos avant / après', 'Before / after photos'], ['Signalement avec mémo vocal', 'Reports with voice memos']),
        },
        {
          id: 'manager',
          name: t('Gérant', 'Manager'),
          img: 'manager-team',
          text: t('Le gérant voit les missions de l’équipe en direct et traite les demandes.', 'The manager sees the team’s jobs live and handles the requests.'),
          points: pts(['Missions en direct', 'Jobs live'], ['Retards et contrôles qualité', 'Delays and quality checks'], ['Demandes d’intervention', 'Maintenance requests'], ['Congés à valider', 'Leave to approve']),
        },
      ],
    },
    {
      at: 'gameplay',
      kind: 'steps',
      frame: 'phone',
      title: t('Une mission de ménage', 'One cleaning job'),
      intro: t('Jusqu’à 33 étapes par ménage, suivies en direct par le gérant.', 'Up to 33 steps per cleaning, followed live by the manager.'),
      steps: [
        step('cleaner-home', ['La tournée', 'Chaque mission avec la photo du logement, l’avancement et l’heure limite.'], ['The round', 'Every job with the home’s photo, its progress and the deadline.']),
        step('cleaner-mission', ['La mission', 'L’accès au logement, la checklist et les photos avant / après, au même endroit.'], ['The job', 'Access to the home, the checklist and the before / after photos, in one place.']),
        step('cleaner-checklist', ['Pièce par pièce', 'Chaque étape se coche pièce par pièce : ici 19 sur 33.'], ['Room by room', 'Each step is ticked room by room: here 19 of 33.']),
        step('cleaner-close', ['La clôture', 'Un rapport horodaté part au bureau, avec une note ou un mémo vocal.'], ['Closing', 'A time-stamped report goes to the office, with a note or a voice memo.']),
        step('cleaner-report', ['En cas de souci', 'Catégorie, note, mémo vocal et photos : le signalement part au bureau.'], ['If something’s wrong', 'Category, note, voice memo and photos: the report goes to the office.']),
      ],
    },
  ],

  // Manager: the hub world of the saga, a map of the ecosystem centred on the Manager (the four booking sources on one
  // side, Team, TV, Check-in and Owner on the other, each with its real link and a door to its page).
  'the-landlord-manager': [
    {
      at: 'gameplay',
      kind: 'diagram',
      title: t('Le cœur de l’écosystème', 'The heart of the ecosystem'),
      intro: t('Les réservations de toutes les plateformes arrivent ici, et les quatre autres apps s’y branchent.', 'Bookings from every platform land here, and the four other apps plug into it.'),
      center: { label: same('The Landlord Manager'), sub: t('CRM Laravel + React', 'Laravel + React CRM') },
      cols: [
        {
          title: t('Les réservations', 'Bookings'),
          nodes: [
            node(same('Airbnb'), t('via Channel Manager', 'via Channel Manager')),
            node(same('Booking'), t('via Channel Manager', 'via Channel Manager')),
            node(same('Expedia'), t('via Channel Manager', 'via Channel Manager')),
            node(same('app.thelandlord.tn'), t('le site', 'the website'), 'the-landlord'),
          ],
        },
        {
          title: t('Les apps branchées', 'The apps plugged in'),
          nodes: [
            node(same('Team'), t('API mobile', 'Mobile API'), 'the-landlord-team'),
            node(same('TV'), t('Appairage QR · synchro 120 s', 'QR pairing · 120 s sync'), 'the-landlord-tv'),
            node(same('Check-in'), t('Base partagée', 'Shared database'), 'the-landlord-checkin'),
            node(same('Owner'), t('Base partagée · API interne', 'Shared database · internal API'), 'the-landlord-owner'),
          ],
        },
      ],
    },
  ],

  // Owner: « 10 000 → quelques requêtes » drawn before / after in « Les chiffres » (a full bar, then a hairline).
  // « Quelques-unes » has no figure in the data: value 0 only draws the hairline, the label says it, no number is shown.
  'the-landlord-owner': [
    {
      at: 'results',
      kind: 'bars',
      title: t('Un tableau de bord allégé', 'A lighter dashboard'),
      unit: t('requêtes', 'queries'),
      bars: [
        { label: t('Avant', 'Before'), value: 10000, shown: t('10 000', 'about 10,000') },
        { label: t('Après', 'After'), value: 0, shown: t('quelques-unes', 'a handful') },
      ],
      note: t('Requêtes pour charger le tableau de bord du propriétaire.', 'Queries to load the owner’s dashboard.'),
    },
  ],

  // Africa Summit: the timeline in three times, Avant (registration, approval), Jour J (reminders, shuttles), Après
  // (survey statistics); and « 116 reçues, 108 acceptées » as one bar.
  'bausch-lomb-africa-summit': [
    {
      at: 'gameplay',
      kind: 'steps',
      frame: 'web',
      title: t('Avant, le jour J, après', 'Before, on the day, after'),
      intro: t('La journée du 9 mai 2026, de l’inscription au questionnaire de satisfaction.', 'The 9 May 2026 meeting, from sign-up to the satisfaction survey.'),
      steps: [
        step('registration', ['Avant · S’inscrire', 'Champs contrôlés, e-mail de confirmation et la journée ajoutée à Google Agenda.'], ['Before · Sign up', 'Checked fields, a confirmation email and the day added to Google Calendar.']),
        step('admin-registrations', ['Avant · Valider une à une', 'Chaque demande est acceptée ou refusée, et le participant reçoit l’e-mail qui va avec.'], ['Before · One by one', 'Each request is accepted or refused, and the attendee gets the matching email.']),
        step('admin-emails', ['Jour J · Les rappels', 'Des rappels envoyés tout de suite ou programmés aux participants acceptés.'], ['On the day · Reminders', 'Reminders sent at once or scheduled to the accepted attendees.']),
        step('admin-transport', ['Jour J · Les navettes', 'Les trajets en navette s’affichent sur l’accueil, l’agenda et les e-mails.'], ['On the day · Shuttles', 'Shuttle routes show on the home page, the agenda and the emails.']),
        step('admin-surveys', ['Après · Le questionnaire', 'Fermé jusqu’au 9 mai à 18 h par un compte à rebours, puis les statistiques : 4,9 / 5.'], ['After · The survey', 'Locked until 9 May at 6 pm by a countdown, then the statistics: 4.9 / 5.']),
      ],
    },
    {
      at: 'results',
      kind: 'bars',
      title: t('Validées une à une', 'Approved one by one'),
      unit: t('inscriptions', 'registrations'),
      bars: [
        { label: t('Reçues', 'Received'), value: 116, shown: same('116') },
        { label: t('Acceptées', 'Accepted'), value: 108, shown: same('108') },
      ],
      note: t('Chaque acceptation ou refus envoie son e-mail automatique.', 'Each acceptance or refusal sends its automatic email.'),
    },
  ],

  // Workiversary: « le déroulé de la soirée » on the TV (lobby, the three questions, the honoree, the finale), and « Tu tiens
  // la régie »: the real buttons of control-room.webp, « Question 3 → » moving the evening on.
  workiversary: [
    {
      at: 'media',
      kind: 'steps',
      frame: 'tv',
      title: t('Le déroulé de la soirée', 'How the evening runs'),
      intro: t('Sur le grand écran : on rejoint, trois questions d’une minute, puis la fête.', 'On the big screen: everyone joins, three one-minute questions, then the party.'),
      steps: [
        step('tv-lobby', ['Rejoindre la fête', 'Chaque collègue entre depuis son téléphone, par QR code et code à 6 chiffres.'], ['Join the party', 'Each colleague joins from their phone with a QR code and a 6-digit code.']),
        step('tv-wordcloud', ['Question 1 : un mot', 'Chacun décrit le fêté en un seul mot, et les réponses forment un nuage.'], ['Question 1: one word', 'Everyone describes the honoree in one word, and the answers form a cloud.']),
        step('tv-anecdotes', ['Question 2 : les anecdotes', 'Les souvenirs des collègues, en cartes ; l’animateur en retire une d’un geste.'], ['Question 2: the stories', 'Colleagues’ memories as cards; the host removes one with a single tap.']),
        step('tv-ministers', ['Question 3 : les ministères', '« Ministre du Bureau » : les titres proposés par les collègues.'], ['Question 3: the ministries', '“Minister of the Office”: the titles the colleagues came up with.']),
        step('tv-honoree', ['Le fêté', 'Son nom et ses années dans l’entreprise, en grand.'], ['The honoree', 'Their name and their years at the company, up big.']),
        step('tv-finale', ['Joyeux anniversaire', 'Les fêtés du mois réunis, avant l’image souvenir et le certificat en PDF.'], ['Happy anniversary', 'The month’s honorees together, before the keepsake image and the PDF certificate.']),
      ],
    },
    {
      at: 'gameplay',
      kind: 'hotspots',
      title: t('Tu tiens la régie', 'You’re running the show'),
      intro: t('La vraie régie de l’animateur, au PC ou au téléphone : lancez la question suivante.', 'The host’s real control room, on a PC or a phone: start the next question.'),
      img: 'control-room',
      spots: [
        { x: 1.9, y: 17.7, w: 68.6, h: 61.8, label: t('L’aperçu de la TV', 'The TV preview'), text: t('Ce que voit la salle : la question 2, les anecdotes pour Camille.', 'What the room sees: question 2, the stories for Camille.') },
        { x: 73.7, y: 15.0, w: 25.2, h: 21.2, label: t('Les 13 cartes', 'The 13 cards'), text: t('Toutes les anecdotes reçues ; on en touche une pour l’ouvrir en grand.', 'Every story received; tap one to open it up big.') },
        { x: 73.7, y: 37.6, w: 25.2, h: 5.2, label: t('Monter / Descendre', 'Up / Down'), text: t('On fait défiler les cartes, et la TV suit.', 'Scroll the cards, and the TV follows.') },
        { x: 73.5, y: 92.4, w: 3.6, h: 6.4, label: t('Reculer', 'Back'), text: t('Revient à l’étape précédente de la soirée.', 'Goes back one step in the evening.'), key: 'ArrowLeft' },
        { x: 77.6, y: 92.4, w: 17.4, h: 6.4, label: same('Question 3 →'), text: t('Lance la dernière question, « Ministre du Bureau ».', 'Starts the last question, “Minister of the Office”.'), ok: true, key: 'ArrowRight' },
      ],
      done: t('La TV et chaque téléphone passent ensemble à la question 3 : les chronos tournent côté serveur.', 'The TV and every phone move to question 3 together: the timers run on the server.'),
    },
  ],

  // Dr Chami: the request flow (« Formulaire rempli », « Position ajoutée », « Reçu sur Telegram »), from the patient's
  // phone; the Telegram screen does not exist yet, so the last step is text only.
  'dr-chami-sofien': [
    {
      at: 'gameplay',
      kind: 'steps',
      title: t('Le parcours de la demande', 'How a request travels'),
      intro: t('Du téléphone du patient au Telegram du médecin, jour et nuit.', 'From the patient’s phone to the doctor’s Telegram, day and night.'),
      steps: [
        step('mobile-home', ['Trouver le médecin', 'Sur mobile, la barre d’appel et de rendez-vous reste toujours à portée.'], ['Find the doctor', 'On mobile, the call and appointment bar always stays within reach.']),
        step('mobile-appointment', ['Choisir sa demande', 'Visite à domicile ou consultation, avec les numéros d’urgence rappelés.'], ['Pick the request', 'A home visit or a consultation, with the emergency numbers close by.']),
        step('appointment', ['Position en un clic', 'Zone, adresse, position GPS en un clic, créneau souhaité et motif.'], ['Location in one click', 'Area, address, one-tap GPS location, preferred time and reason.'], { video: video('dr-chami-sofien', 'appointment') }),
        step(undefined, ['Reçu sur Telegram', 'La demande arrive sur le Telegram du médecin, avec la zone, l’adresse et la position GPS.'], ['Received on Telegram', 'The request lands on the doctor’s Telegram, with the area, the address and the GPS location.']),
      ],
    },
  ],

  // Dar3D: the shopping flow in four numbered screens (shop → product → cart → checkout), and home / home-dark merged into
  // one light / dark slider in the photo mode.
  'dar3d-boutique': [
    {
      at: 'gameplay',
      kind: 'steps',
      frame: 'web',
      title: t('Le parcours d’achat', 'The shopping flow'),
      intro: t('Quatre écrans, du catalogue à la commande payée à la livraison.', 'Four screens, from the catalog to a cash-on-delivery order.'),
      steps: [
        step('shop', ['Le catalogue', 'Un catalogue filtrable, en français, arabe ou anglais.'], ['The catalog', 'A filterable catalog, in French, Arabic or English.']),
        step('product', ['La fiche produit', 'Les couleurs au choix et les avis des clients.'], ['The product page', 'Colour choices and customer reviews.']),
        step('cart', ['Le panier', 'Le panier montre le seuil de la livraison gratuite.'], ['The cart', 'The cart shows the free-delivery threshold.']),
        step('checkout', ['La commande', 'Paiement à la livraison dans les 24 gouvernorats, puis suivi par numéro.'], ['Checkout', 'Cash on delivery across all 24 governorates, then tracking by number.']),
      ],
    },
    {
      at: 'media',
      kind: 'compare',
      mode: 'slider',
      title: t('Clair ou sombre', 'Light or dark'),
      intro: t('La même page d’accueil dans les deux thèmes.', 'The same home page in both themes.'),
      a: { img: 'home', label: t('Thème clair', 'Light theme') },
      b: { img: 'home-dark', label: t('Thème sombre', 'Dark theme') },
    },
  ],

  // Grandpa Is Fine: the five Fridays of the main game, one card per outing.
  'grandpa-is-fine': [
    {
      at: 'gameplay',
      kind: 'roles',
      title: t('Cinq vendredis', 'Five Fridays'),
      intro: t('Il faut 5 000 € pour l’enterrer dignement. Chaque vendredi rapporte un peu, et Pépé sent un peu plus fort.', 'A decent burial costs €5,000. Every Friday brings in a little, and Grandpa smells a little stronger.'),
      roles: [
        {
          id: 'bank',
          name: t('La banque', 'The bank'),
          img: 'sign',
          text: t('Toucher sa retraite au guichet 1. Il y a une photo à faire, un papier à signer et une guichetière qui n’oublie jamais un visage.', 'Cash his pension at window one. There is a photo to take, a paper to sign and a clerk who never forgets a face.'),
          points: pts(['Vendredi 1', 'Friday 1'], ['Encore frais', 'Still fresh'], ['Sourire, signer, sortir', 'Smile, sign, get out']),
        },
        {
          id: 'doctor',
          name: t('Le médecin', 'The doctor'),
          img: 'scale',
          text: t('Le faire déclarer vivant. Le docteur veut trois examens réussis avant de signer quoi que ce soit.', 'Get him certified alive. The doctor wants three tests passed before he signs anything.'),
          points: pts(['Vendredi 2', 'Friday 2'], ['Il se remplit de gaz', 'He fills up with gas'], ['Peser, lever, cogner', 'Weigh, raise, knock']),
        },
        {
          id: 'wedding',
          name: t('Le mariage', 'The wedding'),
          img: 'dance',
          text: t('Ramasser un maximum d’enveloppes avant minuit. Personne ne sait de qui il est l’oncle.', 'Collect as many envelopes as you can before midnight. Nobody knows whose uncle he is.'),
          points: pts(['Vendredi 3', 'Friday 3'], ['Des morceaux se détachent', 'Bits are coming off'], ['Danser, trinquer, partir', 'Dance, toast, leave']),
        },
        {
          id: 'robbery',
          name: t('Le braquage', 'The robbery'),
          img: 'stare',
          text: t('Mauvais jour pour la banque. Le braqueur tient un sèche-cheveux, et Pépé ne cligne jamais des yeux.', 'Wrong bank, wrong day. The robber is holding a hair dryer, and Grandpa never blinks.'),
          points: pts(['Vendredi 4', 'Friday 4'], ['Il a viré au vert', 'He has gone green'], ['Ne plus bouger', 'Don’t move']),
        },
        {
          id: 'funeral',
          name: t('L’enterrement', 'The funeral'),
          img: 'coffin',
          text: t('Pour une fois, il doit avoir l’air mort. Son corps n’est pas d’accord.', 'For once, he has to look dead. His body disagrees.'),
          points: pts(['Vendredi 5', 'Friday 5'], ['Raide', 'Stiff'], ['Du carton à la pyramide', 'Cardboard box to pyramid']),
        },
      ],
    },
  ],

  // TEMPORA!: the « YOU » label of the game. Six stages, who you are in each of them and what will bother you.
  tempora: [
    {
      at: 'gameplay',
      kind: 'roles',
      title: t('Aujourd’hui, tu es…', 'Today, you are…'),
      intro: t('Au début de chaque stage, une étiquette YOU tombe sur quelqu’un. C’est toi. On ne choisit pas.', 'At the start of every stage, a YOU label drops on somebody. That’s you. You don’t get to choose.'),
      roles: [
        {
          id: 'walrus',
          name: t('Un morse', 'A walrus'),
          img: 'stamp',
          text: t('Le chef approuve tout ce qui passe. Même le chat. Même le mont Fuji.', 'The boss approves everything that goes by. Even the cat. Even Mount Fuji.'),
          points: pts(['Mambo de bureau', 'Office mambo'], ['Gêneur : la paperasse', 'In your way: the paperwork'], ['Outil : un tampon', 'Tool: a stamp']),
        },
        {
          id: 'granny',
          name: t('Une mamie', 'A granny'),
          img: 'granny',
          text: t('Finale nationale : une mamie, un radis, un distributeur furieux.', 'National final: one granny, one radish, one furious vending machine.'),
          points: pts(['Rock de stade à l’orgue', 'Stadium organ rock'], ['Gêneurs : les fans qui filment', 'In your way: the fans filming'], ['Outil : un radis', 'Tool: a radish']),
        },
        {
          id: 'toilet',
          name: t('Une cuvette', 'A toilet'),
          img: 'toilets',
          text: t('Trois cuvettes, une boule à facettes, un public en délire. Il faut tenir la note.', 'Three toilets, one disco ball, a roaring crowd. You have to hold the note.'),
          points: pts(['Disco de porcelaine', 'Porcelain disco'], ['Gêneur : la chasse d’eau', 'In your way: the flush'], ['Outil : ta voix', 'Tool: your voice']),
        },
        {
          id: 'duck',
          name: t('Un canard en réunion', 'A duck in a meeting'),
          img: 'meeting',
          text: t('Une réunion qui aurait dû être un mail. Cravate en haut, caleçon en bas.', 'A meeting that should have been an email. Tie on top, boxers below.'),
          points: pts(['Musique de chambre à coucher', 'Bedroom chamber music'], ['Gêneur : le chat sur le clavier', 'In your way: the cat on the keyboard'], ['Outil : rire au bon moment', 'Tool: laughing on cue']),
        },
        {
          id: 'sumo',
          name: t('Un sumo en tutu', 'A sumo in a tutu'),
          img: 'sumo',
          text: t('Cent soixante kilos de grâce et un tutu chacun. Tu fermes la rangée.', 'Three hundred and fifty pounds of grace, and a tutu each. You’re last in line.'),
          points: pts(['Ballet de poids lourds', 'Heavyweight ballet'], ['Gêneurs : les remplaçants', 'In your way: the understudies'], ['Outil : l’élégance', 'Tool: elegance']),
        },
        {
          id: 'ghost',
          name: t('Un fantôme stagiaire', 'An intern ghost'),
          img: 'ghost',
          text: t('Stage d’observation au manoir. On observe surtout que tu ne fais pas peur.', 'Work experience at the manor. So far, nobody’s scared.'),
          points: pts(['Swing hanté', 'Haunted swing'], ['Gêneurs : les portraits', 'In your way: the portraits'], ['Outil : « bouh »', 'Tool: “boo”']),
        },
      ],
    },
  ],

  // Hang On, Kitty!: the Mothfather's list, one card per fear, the boss it becomes and what that boss really wanted.
  'hang-on-kitty': [
    {
      at: 'gameplay',
      kind: 'roles',
      title: t('La liste du parrain', 'The godfather’s list'),
      intro: t('THE MOTHFATHER a noté la peur de chaque chat. En face de Kitty, la page est blanche. Alors il les essaie toutes.', 'THE MOTHFATHER wrote down what every cat is afraid of. Next to Kitty, the paper is blank. So he tries them all.'),
      roles: [
        {
          id: 'dogs',
          name: t('Les chiens', 'Dogs'),
          img: 'dog',
          text: t('GOOD BOY, un chiot de quarante tonnes. On finit à califourchon sur son dos.', 'GOOD BOY, a forty-ton puppy. You end up riding him.'),
          points: pts(['Chapitre 2', 'Chapter 2'], ['Un rodéo dans le parc', 'A rodeo in the park'], ['Il voulait jouer', 'He wanted to play']),
        },
        {
          id: 'vacuums',
          name: t('Les aspirateurs', 'Vacuums'),
          img: 'vroom',
          text: t('THE GREAT VROOM avale une avenue entière, couleurs comprises. Son point faible : il a un fil.', 'THE GREAT VROOM swallows a whole avenue, colors included. His weak spot: he has a cord.'),
          points: pts(['Chapitre 4', 'Chapter 4'], ['Du ski sur le bitume', 'Skiing on asphalt'], ['Il voulait aider', 'He wanted to help']),
        },
        {
          id: 'dot',
          name: t('Le point rouge', 'The red dot'),
          img: 'dot',
          text: t('THE RED DOT éteint la ville et ne laisse que le rouge. Aucun chat ne l’a jamais attrapé.', 'THE RED DOT turns the city off and leaves only red. No cat ever caught it.'),
          points: pts(['Chapitre 6', 'Chapter 6'], ['Une piste de danse', 'A dance floor'], ['Il voulait qu’on l’attrape', 'He wanted to be caught']),
        },
        {
          id: 'cucumbers',
          name: t('Les concombres', 'Cucumbers'),
          img: 'king',
          text: t('KING DILL règne sur Pickle Row, avec une couronne et neuf cents invitations refusées.', 'KING DILL rules Pickle Row, with a crown and nine hundred declined invitations.'),
          points: pts(['Chapitre 7', 'Chapter 7'], ['Un ventre en trampoline', 'A belly for a trampoline'], ['Il voulait un ami', 'He wanted a friend']),
        },
        {
          id: 'baths',
          name: t('Le bain', 'Baths'),
          img: 'duck',
          text: t('ADMIRAL QUACK, un canard de bain grand comme une poste, noie le quai sous la mousse.', 'ADMIRAL QUACK, a rubber duck the size of a post office, floods the pier with foam.'),
          points: pts(['Chapitre 8', 'Chapter 8'], ['Une baignoire géante', 'A giant bathtub'], ['Il voulait qu’on l’admire', 'He wanted to be admired']),
        },
        {
          id: 'vet',
          name: t('Le véto', 'The vet'),
          img: 'doctor',
          text: t('DOCTOR CONE, un hérisson grand comme une maison, poursuit ses patients dans la rue.', 'DOCTOR CONE, a hedgehog the size of a house, chases his patients down the street.'),
          points: pts(['Chapitre 9', 'Chapter 9'], ['Des lunettes qui tournent', 'Spinning glasses'], ['Il avait une écharde', 'He had a splinter']),
        },
      ],
    },
  ],

  // Guess the Flag: « Une question avant de jouer », the real answers of question.webp clickable (Bangladesh is right), and
  // a QR code to the live game, built for phones.
  'guess-the-flag': [
    {
      at: 'gameplay',
      kind: 'hotspots',
      title: t('Une question avant de jouer', 'One question before you play'),
      intro: t('Une vraie manche : touchez le bon pays. Un aperçu, le jeu complet est en ligne.', 'A real round: tap the right country. A preview; the full game is online.'),
      img: 'question',
      spots: [
        { x: 5, y: 65.4, w: 90, h: 7, label: same('Philippines'), text: t('Raté : ce ne sont pas les Philippines.', 'Wrong: it isn’t the Philippines.') },
        { x: 5, y: 73.6, w: 90, h: 7, label: t('Jordanie', 'Jordan'), text: t('Raté. En mode survie, une seule erreur et la partie s’arrête.', 'Wrong. In survival mode, one mistake ends the game.') },
        { x: 5, y: 81.8, w: 90, h: 7, label: same('Bangladesh'), text: t('Bonne réponse : c’est le Bangladesh.', 'Right: it’s Bangladesh.'), ok: true },
        { x: 5, y: 90.1, w: 90, h: 7, label: same('Iran'), text: t('Raté : regardez bien, un seul disque rouge sur fond vert.', 'Wrong: look again, a single red disc on green.') },
      ],
      done: t('Dans le jeu, la fiche pays suit : capitale, population, langues, une anecdote et l’intro Wikipédia.', 'In the game, the country card comes next: capital, population, languages, a fun fact and the Wikipedia intro.'),
    },
    {
      at: 'gameplay',
      kind: 'qr',
      title: t('Jouer sur son téléphone', 'Play on your phone'),
      url: 'https://guess-flag.mohamedmelekchtourou.com/',
      text: t('Pensé pour le téléphone : scannez pour jouer, sans installation.', 'Built for phones: scan to play, nothing to install.'),
    },
  ],

  // Nightfarer Ledger: the captures grouped in 4 aisles that follow the site's menu (Ledger, Nightmap, Relics, Codex), each
  // with its gameplay bullet as caption.
  'nightfarer-ledger': [
    {
      at: 'media',
      kind: 'roles',
      title: t('Le site en quatre rayons', 'The site in four aisles'),
      intro: t('Les quatre parties du site, comme dans son menu.', 'The four parts of the site, as in its menu.'),
      roles: [
        {
          id: 'ledger',
          name: same('Ledger'),
          img: 'stats',
          text: t('Une capture du jeu suffit : le site la lit dans le navigateur et tient l’historique de chaque partie.', 'One game screenshot is enough: the site reads it in the browser and logs every run.'),
          points: pts(['OCR dans le navigateur', 'In-browser OCR'], ['Note au fil du temps', 'Rating over time'], ['Victoires par Seigneur nocturne', 'Wins per Nightlord'], ['Il demande au lieu de deviner', 'Asks instead of guessing']),
        },
        {
          id: 'nightmap',
          name: same('Nightmap'),
          img: 'nightmap',
          text: t('On coche ce qu’on voit à l’atterrissage, et le site retrouve la carte parmi 520 configurations.', 'Tick what you see when you land, and the site finds the map among 520 layouts.'),
          points: pts(['520 configurations fixes', '520 fixed layouts'], ['Les boss de chaque nuit', 'Each night’s bosses'], ['Les cinq terres de Shifting Earth', 'The five Shifting Earth lands']),
        },
        {
          id: 'relics',
          name: t('Reliques', 'Relics'),
          img: 'relic-odds',
          text: t('Les calices lus par capture ou depuis la sauvegarde PC, avec la vraie probabilité de chaque relique.', 'Chalices read from a screenshot or the PC save, with each relic’s real odds.'),
          points: pts(['Jusqu’à 1 sur 3,8 millions', 'Down to 1 in 3.8 million'], ['Sauvegarde PC lue', 'Reads the PC save'], ['Partage par lien', 'Shared by link']),
        },
        {
          id: 'codex',
          name: same('Codex'),
          img: 'codex',
          text: t('Chaque boss, avec sa santé à chaque profondeur, sa posture et ses faiblesses.', 'Every boss, with its health at each depth, its poise and its weaknesses.'),
          points: pts(['Santé en solo, duo, trio', 'Health solo, duo, trio'], ['Posture', 'Poise'], ['Faiblesses', 'Weaknesses']),
        },
      ],
    },
  ],

  // Crimson Keep: the game's weather switch on the same shot, delivered with its two existing states (courtyard in the
  // sun, night in vampire mode), and « 0 fichier d'asset » from the facts.
  'crimson-keep': [
    {
      at: 'gameplay',
      kind: 'compare',
      mode: 'toggle',
      title: t('Soleil ou nuit vampire', 'Sun or vampire night'),
      intro: t('Le même cadrage dans deux des quatre ambiances, sans un seul fichier d’asset : tout est généré en code.', 'The same shot in two of the four moods, with not one asset file: everything is generated in code.'),
      a: { img: 'courtyard', label: t('Ensoleillé', 'Sunny') },
      b: { img: 'night', label: same('Vampire') },
    },
  ],

  // TFGC: the creator's player card (data, not a retouched capture) next to the scene's scoreboard since 2018.
  'tesa-fighting-league': [
    {
      at: 'gameplay',
      kind: 'roles',
      title: t('Le joueur et sa scène', 'The player and his scene'),
      intro: t('Compétiteur classé, j’ai reconstruit en 2026 la plateforme de ma propre scène.', 'A ranked competitor, in 2026 I rebuilt the platform of my own scene.'),
      roles: [
        {
          id: 'player',
          name: same('Gehenna-mmc'),
          text: t('Mon pseudo sur Street Fighter 6 : bronze sur la scène tunisienne en 2024.', 'My Street Fighter 6 tag: bronze on the Tunisian scene in 2024.'),
          points: pts(['Street Fighter 6', 'Street Fighter 6'], ['Bronze 2024', 'Bronze 2024'], ['Créateur · développeur · compétiteur', 'Creator · developer · competitor']),
        },
        {
          id: 'scene',
          name: t('La scène depuis 2018', 'The scene since 2018'),
          img: 'tesa/web-history',
          text: t('L’historique réel, importé de l’ancienne base et identique à l’ancien site.', 'The real history, imported from the old database and matching the old site.'),
          points: pts(['18 tournois', '18 tournaments'], ['141 joueurs', '141 players'], ['226 placements', '226 placements']),
        },
      ],
    },
  ],

  // Cyber CV: the two faces of the site, « La façade » for a recruiter and « Derrière la touche / » for a developer.
  'cyber-cv': [
    {
      at: 'gameplay',
      kind: 'roles',
      title: t('Deux sites en un', 'Two sites in one'),
      roles: [
        {
          id: 'front',
          name: t('La façade', 'The front'),
          img: 'hero',
          text: t('Pour un recruteur, c’est un portfolio classique.', 'For a recruiter, it is a regular portfolio.'),
          points: pts(['Démarrage façon BIOS', 'BIOS-style boot'], ['Six études de cas', 'Six case studies'], ['Français, anglais ou leet', 'French, English or leet'], ['Quatre thèmes', 'Four themes']),
        },
        {
          id: 'terminal',
          name: t('Derrière la touche /', 'Behind the / key'),
          img: 'hack',
          text: t('Pour un développeur, c’est un jeu : on tape help et on fouille un système de fichiers simulé.', 'For a developer, it is a game: type help and dig through a simulated file system.'),
          points: pts(['Plus de 60 commandes', '60+ commands'], ['CTF Basic et Elite', 'Basic and Elite CTF'], ['11 niveaux, de SCRIPT_KIDDIE à NEO', '11 levels, SCRIPT_KIDDIE to NEO'], ['Snake, 2048, donut en ASCII', 'Snake, 2048, an ASCII donut']),
        },
      ],
    },
  ],

  // Max Muscle Coaching: the app's game loop with its real screens (mission of the day → in session → results → stats → the
  // next session), after a three-phase onboarding.
  'max-muscle-coaching': [
    {
      at: 'gameplay',
      kind: 'steps',
      frame: 'phone',
      loop: true,
      title: t('La boucle de l’app', 'The app loop'),
      intro: t('Après une inscription en trois phases, la même boucle à chaque séance.', 'After a three-phase sign-up, the same loop every session.'),
      steps: [
        step('today-workout', ['La mission du jour', 'Une séance recommandée d’après le profil, le planning et la durée disponible.'], ['Today’s mission', 'A session suggested from the profile, the schedule and the time available.']),
        step('session-active', ['En séance', 'Série par série : répétitions, charges et minuteurs de repos.'], ['In session', 'Set by set: reps, weights and rest timers.']),
        step('session-complete', ['L’écran de résultats', 'La séance validée rapporte ses points.'], ['The results screen', 'The completed session earns its points.']),
        step('dashboard-stats', ['La fiche de stats', 'Tendances, points, niveaux et groupes musculaires, puis la séance suivante.'], ['The stats sheet', 'Trends, points, levels and muscle groups, then the next session.']),
      ],
    },
  ],

  // MMCAI: « un cerveau, trois portes »: the server on the VPS in the middle, the three doors of the summary around it
  // (desktop app, quick ask, Telegram).
  mmcai: [
    {
      at: 'gameplay',
      kind: 'diagram',
      title: t('Un cerveau, trois portes', 'One brain, three doors'),
      intro: t('Un seul serveur sur un VPS, relié à une IA par API, qui répond par l’app de bureau, la question rapide et Telegram.', 'One server on a VPS, connected to an AI through an API, answering through the desktop app, the quick ask and Telegram.'),
      center: { label: t('IA par API', 'AI through an API'), sub: t('VPS · 55 outils · SQLite · 18 tâches', 'VPS · 55 tools · SQLite · 18 jobs') },
      cols: [
        {
          title: t('App de bureau', 'Desktop app'),
          nodes: [
            node(same('Tauri v2 · React 19'), t('8 écrans, palette ⌘K', '8 screens, ⌘K palette')),
            node(t('Mot de réveil vocal', 'Voice wake word'), t('programme Swift séparé', 'separate Swift program')),
            node(t('Panneau de la barre des menus', 'Menu-bar panel'), t('mises à jour signées', 'signed updates')),
          ],
        },
        {
          title: t('Question rapide', 'Quick ask'),
          nodes: [node(t('Raccourci global', 'Global shortcut'), t('ouvre la fenêtre de question', 'opens the ask window')), node(t('Réponse en streaming', 'Streamed answer'), same('SSE'))],
        },
        {
          title: same('Telegram'),
          nodes: [
            node(t('Bot grammY', 'grammY bot')),
            node(t('Briefing de 7 h 30', '7:30 briefing'), t('tâche planifiée', 'scheduled job')),
            node(t('Rappels et chat à distance', 'Reminders and remote chat')),
            node(t('Agir sur le Mac', 'Act on the Mac'), t('la demande attend dix minutes', 'the request waits ten minutes')),
          ],
        },
      ],
    },
  ],

  // Botsitter: the open notch of the site's demo, to answer for real (zones in % of notch-open.webp, its close-up), and the road of a
  // request, from Claude Code's hooks to the robot and back.
  botsitter: [
    {
      at: 'gameplay',
      kind: 'hotspots',
      title: t('À toi de répondre', 'Your call'),
      intro: t('L’encoche ouverte : quatre sessions de Claude Code, et une qui attend ton accord.', 'The open notch: four Claude Code sessions, and one waiting for your OK.'),
      img: 'notch-open',
      spots: [
        { x: 28.1, y: 10.4, w: 20.9, h: 39.6, label: same('Ronin · Home page'), text: t('Point orange : Claude modifie une page, rien à faire.', 'Orange dot: Claude is editing a page, nothing to do.') },
        { x: 51, y: 10.4, w: 20.9, h: 39.6, label: same('Rivet · Payments'), text: t('Orange aussi : Claude lit un fichier.', 'Orange too: Claude is reading a file.') },
        { x: 73.9, y: 10.4, w: 20.9, h: 39.6, label: same('Omega · Translation'), text: t('Point vert : la traduction est finie.', 'Green dot: the translation is done.') },
        { x: 65.1, y: 52.8, w: 31.2, h: 22.6, label: t('Les limites du forfait', 'Your plan’s limits'), text: t('Les cinq heures, la semaine et le modèle ; Bip prévient à 90 %.', 'The five hours, the week and the model; Bip warns you at 90%.') },
        { x: 7, y: 74.7, w: 23.9, h: 10.1, label: t('Refuser', 'Deny'), text: t('Refusé : Claude ne lance pas la commande.', 'Denied: Claude doesn’t run the command.') },
        { x: 32.6, y: 74.7, w: 23.9, h: 10.1, label: t('Autoriser', 'Allow'), text: t('Autorisé : Claude lance npm test.', 'Allowed: Claude runs npm test.'), ok: true },
      ],
      done: t('Dans l’app, Claude reprend aussitôt son travail, et tu n’as pas quitté ta fenêtre.', 'In the app, Claude gets straight back to work, and you never left your window.'),
    },
    {
      at: 'results',
      kind: 'diagram',
      title: t('Le chemin d’une demande', 'The road of a request'),
      intro: t('Claude Code prévient Bip, Bip te prévient, ta réponse repart. Tout reste sur le Mac.', 'Claude Code tells Bip, Bip tells you, your answer goes back. It all stays on the Mac.'),
      cols: [
        {
          title: same('Claude Code'),
          nodes: [
            node(same('16 hooks'), t('début, outil, question, fin…', 'start, tool, question, end…')),
            node(t('Plusieurs sessions', 'Several sessions'), t('Terminal, iTerm2 ou app Claude', 'Terminal, iTerm2 or the Claude app')),
          ],
        },
        {
          title: t('Bip, dans son coin', 'Bip, in his corner'),
          nodes: [
            node(t('Il tape', 'He types'), t('Claude travaille', 'Claude is working')),
            node(t('Il lève la main', 'He raises his hand'), t('Claude a besoin de toi', 'Claude needs you')),
            node(t('Il fait la fête', 'He parties'), t('Claude a fini', 'Claude is done')),
            node(t('Il fait la sieste', 'He naps'), t('rien à signaler', 'nothing to report')),
          ],
        },
        {
          title: t('Ta réponse', 'Your answer'),
          nodes: [
            node(t('Autoriser ou refuser', 'Allow or deny'), t('jamais par défaut', 'never by default')),
            node(t('Choisir ou écrire', 'Pick or write'), t('les questions de Claude', 'Claude’s questions')),
            node(t('Ouvrir la session', 'Open the session'), t('la bonne, d’un clic', 'the right one, in a click')),
          ],
        },
      ],
    },
  ],

  // MouseCraft: the mouse drawn with its set buttons as in buttons.webp (middle button, buttons 4 and 5, only the cases that
  // do something) and the cross of gestures.
  mousecraft: [
    {
      at: 'results',
      kind: 'diagram',
      title: t('La souris, bouton par bouton', 'The mouse, button by button'),
      intro: t('Les réglages de la capture : une action au clic ou au glisser, parmi 21.', 'The settings in the screenshot: one action on click or drag, out of 21.'),
      center: { label: t('La souris', 'The mouse'), sub: t('Clics gauche et droit jamais modifiés', 'Left and right clicks never changed') },
      cols: [
        {
          title: t('Bouton du milieu', 'Middle button'),
          nodes: [node(t('Clic', 'Click'), t('Clic normal', 'Normal click')), node(t('Maintenir et glisser', 'Hold and drag'), t('Gestes directionnels', 'Directional gestures'))],
        },
        {
          title: t('Gestes', 'Gestures'),
          nodes: [
            node(same('↑ Mission Control')),
            node(t('↓ Fenêtres de l’app', '↓ App windows')),
            node(t('← → Changer d’Espace', '← → Switch Space'), t('l’écran suit la souris', 'the screen follows the mouse')),
          ],
        },
        {
          title: t('Boutons latéraux', 'Side buttons'),
          nodes: [node(t('Bouton 4', 'Button 4'), t('Page précédente', 'Previous page')), node(t('Bouton 5', 'Button 5'), t('Page suivante', 'Next page'))],
        },
      ],
    },
  ],

  // Witch: « Le parcours », the original backgrounds from the sunny meadow to the final interior (not numbered: 4 sets
  // for 3 stages), and the original riddle, playable with A / Z / E.
  'witch-undo-the-spell': [
    {
      at: 'media',
      kind: 'steps',
      title: t('Le parcours', 'The journey'),
      intro: t('Les décors d’origine tirés du dépôt, du pré ensoleillé à l’intérieur final.', 'The original backgrounds from the repository, from the sunny meadow to the final interior.'),
      steps: [
        step('story', ['Il était une fois', 'Un des huit panneaux de l’introduction racontée.'], ['Once upon a time', 'One of the eight panels of the story intro.']),
        step('stage-house', ['Le pré ensoleillé', 'Une maison de pierre au pied des montagnes.'], ['The sunny meadow', 'A stone house at the foot of the mountains.']),
        step('stage-forest', ['La forêt', 'Arbres morts, toiles et araignées.'], ['The forest', 'Dead trees, webs and spiders.']),
        step('stage-haunted', ['La maison hantée', 'Pierres levées et maison tordue sous un ciel orange.'], ['The haunted house', 'Standing stones and a crooked house under an orange sky.']),
        step('stage-final', ['L’intérieur final', 'Cheminée, balai et chat noir, au bout du parcours.'], ['The final interior', 'Fireplace, broom and black cat, at the end of the road.']),
      ],
    },
    {
      at: 'gameplay',
      kind: 'hotspots',
      title: t('L’énigme d’origine', 'The original riddle'),
      intro: t('Une des quatre énigmes du jeu : répondez avec A, Z ou E, les touches d’un clavier AZERTY.', 'One of the game’s four riddles: answer with A, Z or E, the keys of an AZERTY keyboard.'),
      img: 'riddle',
      spots: [
        { x: 0.8, y: 66.4, w: 30.7, h: 20.6, label: t('A : Witch undo the spell', 'A: Witch undo the spell'), text: t('Bonne réponse : c’est le nom du jeu.', 'Right: that’s the game’s name.'), ok: true, key: 'a' },
        { x: 34.3, y: 66.3, w: 30.7, h: 20.6, label: t('Z : The witch', 'Z: The witch'), text: t('Raté : la sorcière a jeté le sort, mais ce n’est pas le nom du jeu.', 'Wrong: the witch cast the spell, but that isn’t the game’s name.'), key: 'z' },
        { x: 67.8, y: 66.3, w: 30.7, h: 20.6, label: t('E : the full moon', 'E: the full moon'), text: t('Raté : la pleine lune n’est pas le nom du jeu.', 'Wrong: the full moon isn’t the game’s name.'), key: 'e' },
      ],
      done: t('Dans le jeu, résoudre une énigme débloque un bouclier sur la touche H.', 'In the game, solving a riddle unlocks a shield on the H key.'),
    },
  ],

  // EuroRent: « Qui se connecte ? », the three areas (client, administrator, agent; the agent column only says what the
  // data confirms), and « 8 des 14 commits » drawn as bars.
  'eurorent-a-car': [
    {
      at: 'gameplay',
      kind: 'roles',
      title: t('Qui se connecte ?', 'Who’s signing in?'),
      intro: t('Un site, trois espaces, une base MySQL de 12 tables.', 'One site, three areas, one 12-table MySQL database.'),
      roles: [
        {
          id: 'client',
          name: same('Client'),
          img: 'web-home',
          text: t('Le site public : catalogue, compte et réservation.', 'The public site: catalogue, account and booking.'),
          points: pts(['Filtre par marque et prix', 'Filter by make and price'], ['Prix en dinars', 'Prices in dinars'], ['Panier et commandes', 'Cart and orders'], ['Modifier ou annuler', 'Edit or cancel']),
        },
        {
          id: 'admin',
          name: t('Administrateur', 'Administrator'),
          text: t('Le back-office sur le gabarit SB Admin 2, avec exports PDF et graphiques.', 'The back-office on the SB Admin 2 template, with PDF exports and charts.'),
          points: pts(['Voitures, chauffeurs, agents', 'Cars, drivers, agents'], ['Réservations et factures', 'Bookings and invoices'], ['Coupons et promotions', 'Coupons and promotions'], ['PDF TCPDF, graphiques Morris.js', 'TCPDF PDFs, Morris.js charts']),
        },
        {
          id: 'agent',
          name: same('Agent'),
          text: t('Le second back-office, réservé aux agents.', 'The second back-office, for the agents.'),
          points: pts(['Un espace à part', 'An area of its own'], ['La même base MySQL', 'The same MySQL database']),
        },
      ],
    },
    {
      at: 'results',
      kind: 'bars',
      title: t('8 commits sur 14', '8 of 14 commits'),
      unit: same('commits'),
      bars: [
        { label: t('Commits du projet', 'Project commits'), value: 14, shown: same('14') },
        { label: t('Dont Melek', 'By Melek'), value: 8, shown: same('8') },
      ],
      note: t('Trois contributeurs sur GitHub.', 'Three contributors on GitHub.'),
    },
  ],

  // Lost & Found: « Suivre l'objet », the quest of the grey shoe from the report to the hand-over, with the other ending
  // (the donation).
  'lost-and-found': [
    {
      at: 'gameplay',
      kind: 'steps',
      frame: 'phone',
      title: t('La quête de la chaussure', 'The quest for the shoe'),
      intro: t('Un même objet, du signalement à la remise, avec deux fins possibles.', 'One item, from the report to the hand-over, with two possible endings.'),
      steps: [
        step('screen-home', ['Trouvée', 'Une chaussure de course grise est signalée trouvée près du Lac 2.'], ['Found', 'A grey running shoe is reported found near Lac 2.']),
        step('screen-detail', ['C’est à moi', 'La fiche situe l’objet sur une carte, et son propriétaire le réclame.'], ['That’s mine', 'The card puts the item on a map, and its owner claims it.']),
        step('screen-claim', ['La question secrète', 'Celui qui l’a trouvée a posé une question, contre les fausses réclamations.'], ['The secret question', 'The finder set a question, against false claims.']),
        step('screen-chat', ['Rendue', 'Les deux se parlent dans la messagerie, et l’objet est marqué rendu.'], ['Returned', 'The two talk in the chat, and the item is marked as returned.']),
        step('screen-ngo', ['Sinon, le don', 'Un objet non réclamé après le délai de grâce part à une association.'], ['Otherwise, a donation', 'An item left unclaimed after the grace period goes to a charity.']),
      ],
    },
  ],

  // Randev: « Choix du joueur », Player 1 · Customer and Player 2 · Merchant, above the band of screens; the same 10:30
  // « Cut & beard » on both sides.
  randev: [
    {
      at: 'media',
      kind: 'roles',
      title: t('Choix du joueur', 'Player select'),
      intro: t('Le même rendez-vous des deux côtés : lundi 19 septembre, 10:30, « Cut & beard ».', 'The same booking on both sides: Monday 19 September, 10:30, “Cut & beard”.'),
      roles: [
        {
          id: 'customer',
          name: t('Joueur 1 · Client', 'Player 1 · Customer'),
          img: 'screen-booking',
          text: t('Il cherche un service sur la carte, choisit un créneau et réserve.', 'They find a service on the map, pick a slot and book.'),
          points: pts(['Recherche sur carte', 'Map search'], ['Filtres avancés', 'Advanced filters'], ['Créneau et confirmation', 'Slot and confirmation']),
        },
        {
          id: 'merchant',
          name: t('Joueur 2 · Commerçant', 'Player 2 · Merchant'),
          img: 'screen-agenda',
          text: t('Il retrouve les rendez-vous pris dans son agenda.', 'They find the booked appointments in their agenda.'),
          points: pts(['Agenda des rendez-vous', 'Appointment agenda'], ['Un parcours dédié', 'A dedicated flow']),
        },
      ],
    },
  ],

  // Esprit App: the six screens as two flows of three, « La vie du campus » and « Trouver un enseignant ».
  'esprit-app': [
    {
      at: 'media',
      kind: 'steps',
      frame: 'phone',
      title: t('La vie du campus', 'Campus life'),
      steps: [
        step('screen-news', ['Les actualités', 'Des contenus dynamiques, branchés sur les API du backend.'], ['News', 'Dynamic content, wired to the backend APIs.']),
        step('screen-events', ['Les événements', 'Le calendrier du mois et ses événements, fidèle à la maquette Figma.'], ['Events', 'The month’s calendar and its events, true to the Figma design.']),
        step('screen-map', ['Le plan', 'Les blocs du campus sur une carte, en Auto Layout.'], ['The map', 'The campus blocks on a map, with Auto Layout.']),
      ],
    },
    {
      at: 'media',
      kind: 'steps',
      frame: 'phone',
      title: t('Trouver un enseignant', 'Find a teacher'),
      steps: [
        step('screen-teachers', ['Les départements', 'On choisit d’abord un département.'], ['Departments', 'First, pick a department.']),
        step('screen-dept', ['Les spécialités', 'Chaque spécialité du département, avec ses enseignants.'], ['Specialities', 'Each speciality of the department, with its teachers.']),
        step('screen-profile', ['La fiche', 'Le bureau de l’enseignant, ses horaires et un bouton pour le contacter.'], ['The profile', 'The teacher’s office, hours and a button to get in touch.']),
      ],
    },
  ],

  // 4IN Shield: the photo grid as a numbered flow, from sign-in to the dashboard (the QR pairing step waits for its
  // capture; screen-start, an illustration, is left out to stay within six steps).
  '4in-shield': [
    {
      at: 'media',
      kind: 'steps',
      frame: 'phone',
      title: t('De bout en bout', 'End to end'),
      intro: t('Construit seul en 4 jours : 16 scènes de storyboard, aucune dépendance.', 'Built solo in 4 days: 16 storyboard scenes, no dependency.'),
      steps: [
        step('screen-welcome', ['Connexion', 'Connexion par e-mail ; les boutons Gmail et Facebook ne sont pas branchés.'], ['Sign in', 'Email sign-in; the Gmail and Facebook buttons are not wired up.']),
        step('screen-signup', ['Inscription', 'Le parent crée son compte et accepte les conditions.'], ['Sign up', 'The parent creates an account and accepts the terms.']),
        step('screen-choice', ['Parent ou enfant', 'Après l’inscription, on choisit qui utilise l’appareil.'], ['Parent or child', 'After sign-up, you choose who uses the device.']),
        step('screen-social', ['Ses réseaux', 'Les comptes de réseaux sociaux de l’enfant, après son appareil lié par QR code.'], ['Their social accounts', 'The child’s social media accounts, after their device is linked by QR code.']),
        step('screen-childform', ['Son profil', 'Prénom, nom, genre et date de naissance de l’enfant.'], ['Their profile', 'The child’s first name, last name, gender and birth date.']),
        step('screen-dashboard', ['Le tableau de bord', 'Danger, temps d’écran, appels et sommeil, par jour, semaine ou mois (données de démonstration).'], ['The dashboard', 'Danger, screen time, calls and sleep, by day, week or month (demo data).']),
      ],
    },
  ],

  // Artisan d'Art: « Choisis ton rôle » (buyer, artisan, administrator), and the three tiers drawn in « Les chiffres »
  // (clients → API → database, with FCM, Twilio and Nodemailer on the API).
  'artisan-d-art': [
    {
      at: 'gameplay',
      kind: 'roles',
      title: t('Choisis ton rôle', 'Choose your role'),
      intro: t('Une marketplace, trois rôles : chacun ouvre ses écrans.', 'One marketplace, three roles: each opens its own screens.'),
      roles: [
        {
          id: 'buyer',
          name: t('Acheteur', 'Buyer'),
          img: 'screen-home',
          text: t('Il découvre l’artisanat tunisien, cherche un artisan près de lui et suit les événements.', 'They browse Tunisian crafts, find an artisan nearby and follow the events.'),
          points: pts(['Recherche géolocalisée', 'Location-aware search'], ['Événements des artisans', 'Artisans’ events'], ['Avis et notes', 'Reviews and ratings']),
        },
        {
          id: 'artisan',
          name: same('Artisan'),
          img: 'screen-seller',
          text: t('Sa boutique : son profil, ses articles et ses avis.', 'Their shop: profile, items and reviews.'),
          points: pts(['Profil et articles', 'Profile and items'], ['Moteur d’avis et de notes', 'Rating and review engine'], ['Notifications push', 'Push notifications']),
        },
        {
          id: 'admin',
          name: t('Administrateur', 'Administrator'),
          text: t('Le back-office React : statistiques, modération des contenus et gestion multi-rôles.', 'The React admin: analytics, content moderation and multi-role management.'),
          points: pts(['React · Redux · CoreUI', 'React · Redux · CoreUI'], ['Statistiques', 'Analytics'], ['Modération des contenus', 'Content moderation'], ['Bilingue français / anglais', 'Bilingual French / English']),
        },
      ],
    },
    {
      at: 'results',
      kind: 'diagram',
      title: t('Trois étages', 'Three tiers'),
      intro: t('Deux clients, une API, une base : livrés ensemble à l’Orange Digital Center.', 'Two clients, one API, one database: delivered together at Orange Digital Center.'),
      cols: [
        {
          title: t('Les clients', 'The clients'),
          nodes: [node(t('App iOS SwiftUI', 'SwiftUI iOS app'), t('30+ écrans · MVVM', '30+ screens · MVVM')), node(t('Back-office React', 'React admin'), same('Redux · CoreUI'))],
        },
        {
          title: t('L’API', 'The API'),
          nodes: [
            node(same('Node.js · Express'), t('60+ endpoints REST · JWT', '60+ REST endpoints · JWT')),
            node(same('Firebase FCM'), t('notifications push', 'push notifications')),
            node(same('Twilio · Nodemailer'), t('SMS et e-mails', 'SMS and email')),
          ],
        },
        { title: t('Les données', 'The data'), nodes: [node(same('MySQL'), t('15+ modèles · Sequelize', '15+ models · Sequelize'))] },
      ],
    },
  ],
};
