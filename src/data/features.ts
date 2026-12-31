/*
 * « Le gameplay » of each project: 3 to 5 things the product does, each with a short title written by hand, one
 * sentence and the screenshot that shows it (a file of the project's own images, never a new one). Only facts that
 * are already in projects.ts (the CV) are used here. A project without screenshots would get a plain list.
 */
import type { T } from './projects';

export type FeatureSrc = { img?: string; title: T; text: T };

const f = (img: string | undefined, fr: [string, string], en: [string, string]): FeatureSrc => ({
  img,
  title: { fr: fr[0], en: en[0] },
  text: { fr: fr[1], en: en[1] },
});

export const FEATURES: Record<string, FeatureSrc[]> = {
  'the-landlord': [
    f('web-home', ['Trouver un séjour', 'Recherche par ville, dates et voyageurs, sur le Web comme dans l’app iOS et Android.'], ['Find a stay', 'Search by city, dates and guests, on the Web and in the iOS and Android app.']),
    f('app-property', ['La visite avant d’arriver', 'Une fiche par logement : photos pièce par pièce, équipements, note et réservation instantanée.'], ['The tour before you arrive', 'One page per home: room-by-room photos, amenities, rating and instant booking.']),
    f('app-amenities', ['Réserver et payer', 'On choisit ses dates, on réserve tout de suite et on paie en ligne.'], ['Book and pay', 'Pick your dates, book at once and pay online.']),
    f('app-club', ['Le Club', 'Un portefeuille et un parrainage : jusqu’à 30 000 coins par filleul.'], ['The Club', 'A wallet and referrals: up to 30,000 coins per friend who joins.']),
    f('web-franchise', ['Cinq langues, deux marchés', 'Français, anglais, arabe, espagnol et indonésien, en Tunisie et en Indonésie, avec une offre propriétaires et la franchise.'], ['Five languages, two markets', 'French, English, Arabic, Spanish and Indonesian, in Tunisia and Indonesia, with an owner offer and a franchise.']),
  ],
  'the-landlord-tv': [
    f('home-villa', ['Bienvenue, à votre nom', 'La TV s’ouvre sur le nom du voyageur, ses dates, la nuit en cours, l’heure et la météo locale.'], ['Welcome, by name', 'The TV opens on the guest’s name, dates, current night, time and local weather.']),
    f('home-chef', ['Des expériences en un scan', 'Chef à domicile, nuit dans le Sahara, chauffeur privé : le QR ouvre WhatsApp avec la demande déjà rédigée.'], ['Experiences in one scan', 'Private chef, a night in the Sahara, a driver: the QR opens WhatsApp with the request already written.']),
    f('snacks-cart', ['Snacks à la télécommande', 'Menu par catégories, panier, paiement par carte via QR ou en espèces.'], ['Snacks by remote', 'Menu by category, a cart, card payment through a QR or cash.']),
    f('problem', ['Un souci ?', 'Deux clics, une catégorie, un détail : l’équipe reçoit un ticket dans le Manager.'], ['Something wrong?', 'Two clicks, a category, a detail: the team gets a ticket in the Manager.']),
    f('wifi', ['Wi-Fi et cast en un scan', 'Le Wi-Fi par QR, le cast depuis son téléphone sans mot de passe, la conciergerie et les urgences à portée.'], ['Wi-Fi and cast in one scan', 'Wi-Fi through a QR, casting from your phone with no password, concierge and emergency numbers at hand.']),
  ],
  'the-landlord-team': [
    f('cleaner-home', ['La tournée du jour', 'Chaque mission avec la photo du logement, l’avancement et l’heure limite.'], ['Today’s round', 'Every job with the photo of the home, its progress and the deadline.']),
    f('cleaner-checklist', ['Pièce par pièce', 'Jusqu’à 33 étapes, des photos avant / après, puis un rapport horodaté à la clôture.'], ['Room by room', 'Up to 33 steps, before / after photos, then a time-stamped report at the end.']),
    f('cleaner-report', ['Signaler en un geste', 'Catégorie, note, mémo vocal et photos, transmis au bureau.'], ['Report in one move', 'Category, note, voice memo and photos, sent to the office.']),
    f('manager-team', ['La vue gérant', 'Les missions de l’équipe en direct, les retards et les contrôles qualité.'], ['The manager’s view', 'The team’s jobs live, the delays and the quality checks.']),
    f('manager-leave', ['Les congés', 'Demandes validées par le gérant, avec le décompte des week-ends et des jours fériés.'], ['Time off', 'Requests approved by the manager, with weekends and public holidays counted.']),
  ],
  'the-landlord-manager': [
    f('dashboard', ['Le tableau du jour', 'Départs, arrivées, séjours en cours, état du check-in, ménage à assigner et reste à payer.'], ['Today’s board', 'Departures, arrivals, current stays, check-in status, cleaning to assign and balance due.']),
    f('reservations', ['Toutes les réservations', 'Les plateformes synchronisées par Channel Manager, les contrats signés en ligne.'], ['Every booking', 'All platforms synced by a Channel Manager, contracts signed online.']),
    f('planning', ['Le planning', 'Check-in, check-out, ménages et contrôles qualité, logement par logement.'], ['The schedule', 'Check-ins, check-outs, cleaning and quality checks, home by home.']),
    f('yield', ['Yield Manager', 'Prix minimum, de base et maximum par annonce, règles, jours fériés et données de marché.'], ['Yield Manager', 'Minimum, base and maximum price per listing, rules, holidays and market data.']),
    f('reclamations', ['Les réclamations', 'Classées par catégorie, priorité et intervenant.'], ['Claims', 'Sorted by category, priority and assignee.']),
  ],
  'the-landlord-owner': [
    f('dashboard', ['L’année en un écran', 'Nuits occupées, loyers, dépenses et net à percevoir, par mois et par plateforme.'], ['The year on one screen', 'Nights booked, rent, expenses and net payout, by month and by platform.']),
    f('reservations', ['Chaque réservation', 'Airbnb, Booking et le site, avec la commission et le loyer propriétaire, export Excel.'], ['Every booking', 'Airbnb, Booking and the website, with the fee and the owner’s rent, Excel export.']),
    f('invoices', ['Les dépenses', 'Par logement, avec les factures jointes et le mode de règlement.'], ['Expenses', 'Per home, with invoices attached and how they were paid.']),
    f('stay', ['Séjourner chez soi', 'Le propriétaire choisit ses dates, seuls les frais de ménage sont dus, et les nuits se ferment sur les plateformes.'], ['Stay at your own place', 'The owner picks the dates, only cleaning is due, and the nights close on every platform.']),
  ],
  'the-landlord-checkin': [
    f('language', ['Dans sa langue', 'Français, anglais et arabe, avec la mise en page de droite à gauche.'], ['In your language', 'French, English and Arabic, with a right-to-left layout.']),
    f('identity', ['La pièce d’identité', 'Un fichier ou une photo prise sur place, rangée hors de la racine web.'], ['ID on the spot', 'A file or a photo taken there and then, stored outside the web root.']),
    f('signature', ['Signé au doigt', 'Le contrat est généré en PDF, signé à l’écran et envoyé par e-mail.'], ['Signed with a finger', 'The lease is generated as a PDF, signed on screen and sent by email.']),
    f('instructions', ['Les clés, la veille à 21 h', 'Maps, Wi-Fi, codes et vidéos s’ouvrent la veille à 21 h et se referment à l’heure du départ.'], ['The keys, at 9 pm the night before', 'Maps, Wi-Fi, codes and videos open at 9 pm the night before and close at check-out time.']),
  ],
  'nightfarer-ledger': [
    f('home', ['Une capture suffit', 'L’OCR tourne dans le navigateur ; en cas de doute, le site demande au lieu de deviner.'], ['One screenshot is enough', 'OCR runs in the browser; when unsure, the site asks instead of guessing.']),
    f('stats', ['Vos parties en chiffres', 'Note au fil du temps, prévisions, victoires par Seigneur nocturne, personnage et coéquipier.'], ['Your runs in numbers', 'Rating over time, forecasts, wins by Nightlord, character and teammate.']),
    f('nightmap', ['Nightmap', 'On coche ce qu’on voit et le site retrouve la carte parmi 520 configurations, avec les boss de chaque nuit.'], ['Nightmap', 'Tick what you see and the site finds the map among 520 layouts, with each night’s bosses.']),
    f('relic-odds', ['Les vraies chances', 'La probabilité de chaque relique, jusqu’à 1 sur 3,8 millions, partagée par lien.'], ['The real odds', 'The odds of every relic, down to 1 in 3.8 million, shared with a link.']),
    f('codex', ['Le Codex', 'Chaque boss, sa santé en solo, duo et trio à chaque profondeur, sa posture et ses faiblesses.'], ['The Codex', 'Every boss, its health solo, duo and trio at each depth, its poise and weaknesses.']),
  ],
  workiversary: [
    f('tv-lobby', ['On rejoint en un scan', 'Chaque collègue entre depuis son téléphone, par QR code et code à 6 chiffres.'], ['Join with one scan', 'Each colleague joins from their phone with a QR code and a 6-digit code.']),
    f('tv-question', ['Trois écrans en phase', 'La TV projetée, la régie de l’animateur et chaque téléphone, sur la même horloge.'], ['Three screens in step', 'The TV on the wall, the host’s console and every phone, on one clock.']),
    f('tv-wordcloud', ['Les réponses en direct', 'Elles s’affichent sur la TV, et l’animateur en retire une d’un geste.'], ['Answers live', 'They appear on the TV, and the host removes one with a swipe.']),
    f('control-room', ['La régie', 'L’animateur pilote la soirée au PC ou au téléphone ; les chronos tournent côté serveur.'], ['The control room', 'The host runs the evening from a PC or a phone; timers run on the server.']),
    f('certificate', ['Un souvenir à la fin', 'Une image souvenir, l’historique par collègue et un certificat de fidélité en PDF.'], ['A keepsake at the end', 'A souvenir picture, each colleague’s history and a loyalty certificate as a PDF.']),
  ],
  'bausch-lomb-africa-summit': [
    f('landing', ['Le site du congrès', 'Accueil, programme scientifique (glaucome et surface oculaire), intervenants et FAQ.'], ['The summit site', 'Home, scientific programme (glaucoma and ocular surface), speakers and FAQ.']),
    f('registration', ['S’inscrire', 'Champs contrôlés, e-mail de confirmation et la journée ajoutée à Google Agenda.'], ['Sign up', 'Checked fields, a confirmation email and the day added to Google Calendar.']),
    f('admin-registrations', ['116 inscriptions en main', 'Recherche, filtres par statut ou pays, acceptation ou refus avec e-mail automatique, export CSV.'], ['116 sign-ups in hand', 'Search, filters by status or country, accept or decline with an automatic email, CSV export.']),
    f('admin-live-qa', ['Le jour J', 'Les questions du public modérées en direct, les navettes affichées partout, les rappels programmés.'], ['On the day', 'Audience questions moderated live, shuttles shown everywhere, scheduled reminders.']),
    f('survey', ['Le questionnaire', 'Fermé par un compte à rebours, puis les statistiques des réponses.'], ['The survey', 'Closed by a countdown, then the statistics of the answers.']),
  ],
  'guess-the-flag': [
    f('menu', ['La planète', 'La vraie Terre en CesiumJS, éclairée par le soleil du moment ; on touche un pays pour jouer sur son continent.'], ['The planet', 'The real Earth in CesiumJS, lit by the sun of the moment; tap a country to play on its continent.']),
    f('satellite', ['Jusqu’aux rues', 'Du globe entier à un quartier en images satellite, avec une échelle d’altitudes nommées.'], ['Down to the streets', 'From the whole globe to a neighbourhood in satellite imagery, with a scale of named altitudes.']),
    f('question', ['Quatre modes', 'Drapeaux, capitales, duel de population et survie, plus un défi du jour identique pour tous.'], ['Four modes', 'Flags, capitals, population duel and survival, plus one daily challenge for everyone.']),
    f('reveal', ['La fiche pays', 'Capitale, population, langues, monnaie, une anecdote et l’introduction Wikipédia.'], ['The country card', 'Capital, population, languages, currency, a fun fact and the Wikipedia intro.']),
    f('multiplayer', ['Jusqu’à 8 joueurs', 'Une salle à code de 4 lettres, le même drapeau au même moment, le classement en direct.'], ['Up to 8 players', 'A room with a 4-letter code, the same flag at the same moment, live standings.']),
  ],
  'grandpa-is-fine': [
    f('desk', ['Un membre chacun', 'Tête, bras droit, bras gauche, jambes : chaque joueur tient le sien. Seul, on passe de l’un à l’autre en cliquant dessus.'], ['One limb each', 'Head, right arm, left arm, legs: every player holds one. Alone, you switch by clicking on them.']),
    f('busted', ['Prouver qu’il est vivant', 'Une gaffe vue ouvre un œil. Au cinquième, la banque entière se retourne : il n’y a plus qu’à le faire danser.'], ['Prove he’s alive', 'Every blunder somebody sees opens an eye. At the fifth, the whole bank turns around: all you can do is make him dance.']),
    f('fridge', ['Le frigo de la semaine', 'Une astuce à emporter avant chaque vendredi, et le devis du cercueil qui attend sur la porte.'], ['This week’s fridge', 'One trick to take along before every Friday, and the quote for the coffin waiting on the door.']),
    f('groom', ['Bêtises en liberté', 'Quatre lieux, huit bêtises dans chacun. Une étoile de plus quand personne ne regarde.'], ['Grandpa runs wild', 'Four places, eight bad ideas in each. An extra star when nobody is looking.']),
    f('duel', ['Famille contre famille', 'Deux pépés, un seul guichet. On peut se gifler, et même dénoncer l’autre au vigile.'], ['Family against family', 'Two grandpas, a single window. You can slap each other, and even tell the guard on them.']),
    f('newspaper', ['À la une', 'Chaque partie finit dans le journal, avec une vraie photo de ce qui s’est passé.'], ['Front page', 'Every game ends in the paper, with a real photo of what happened.']),
  ],
  tempora: [
    f('menu', ['Le distributeur', 'Le menu est une machine vivante : ses yeux suivent ce qu’on regarde, et chaque canette joue son stage en petit.'], ['The vending machine', 'The menu is a living machine: its eyes follow what you look at, and every can plays its stage in miniature.']),
    f('stamp', ['Écoute, réponds', 'Le hamster crie un rythme, le morse le rend à coups de tampon. Un bouton, pile sur le temps.'], ['Listen, answer', 'The hamster shouts a rhythm, the walrus stamps it back. One button, right on the beat.']),
    f('kaiju', ['Les gêneurs', 'Trois par stage, et ils passent devant l’action. Le bébé, lui, prend la caméra pour un hochet.'], ['The distractions', 'Three per stage, right in front of the action. The baby takes the camera for a rattle.']),
    f('fifty', ['Cinquante stages', 'Et douze mix qui les enchaînent sans s’arrêter, dont un avec les cinquante.'], ['Fifty stages', 'And twelve mixes that chain them without stopping, one of them with all fifty.']),
    f('versus', ['À deux', 'Une salle à code de quatre lettres : ensemble, ou l’un contre l’autre. Huit coups d’affilée envoient un gêneur chez l’autre.'], ['Two players', 'A room with a four-letter code: together, or against each other. Eight hits in a row send a distraction to the other player.']),
    f('phone', ['Sur téléphone', 'La machine entoure la scène avec son visage, et on tape sur son nez.'], ['On a phone', 'The machine wraps its face around the stage, and you tap its nose.']),
  ],
  'hang-on-kitty': [
    f('swing', ['Le fil', 'Un fil de laine rouge pour se balancer entre les tours : on lâche en montant, on raccroche en retombant.'], ['The thread', 'A red yarn thread to swing between the towers: let go on the way up, catch on the way down.']),
    f('dog', ['Les boss', 'Une peur de chat par boss. On ne les bat pas vraiment : on joue avec, et ils deviennent des amis.'], ['The bosses', 'One cat fear per boss. You don’t really beat them: you play with them, and they become friends.']),
    f('oiiai', ['Le mode OIIAI', 'Le chat tourne en chantant le mème, et l’image devient une page de bande dessinée.'], ['OIIAI mode', 'The cat spins and sings the meme, and the picture turns into a comic book page.']),
    f('stealth', ['Sans un bruit', 'Des caves et des gardes à surprendre dans le noir : bordés, hissés au plafond ou emballés dans un carton.'], ['Not a sound', 'Cellars and guards to surprise in the dark: tucked in, pulled to the ceiling or packed in a box.']),
    f('race', ['Jusqu’à 8 chats', 'Course, duel de cornichon, pêche et bagarre en équipe, en ligne ou contre des robots.'], ['Up to 8 cats', 'A race, a pickle duel, fishing and a team brawl, online or against bots.']),
    f('wardrobe', ['La garde-robe', '42 tenues tricotées à débloquer, du smoking au burger.'], ['The wardrobe', '42 knitted suits to unlock, from the tuxedo to the burger.']),
  ],
  'crimson-keep': [
    f('hall', ['Le donjon', 'De la cave au toit : grande salle, cuisine, chambre, bureau, toit crénelé et crypte.'], ['The keep', 'From cellar to roof: great hall, kitchen, bedroom, study, battlements and crypt.']),
    f('gatehouse', ['Les remparts', 'Un chemin de ronde praticable, 4 tours d’angle, un corps de garde à herse, l’écurie et le puits.'], ['The walls', 'A walkable wall walk, 4 corner towers, a gatehouse with a portcullis, stables and a well.']),
    f('guard', ['Les habitants', 'Sept habitants et 43 répliques qui changent avec la météo.'], ['The people', 'Seven inhabitants and 43 lines that change with the weather.']),
    f('night', ['La nuit vampire', 'Quatre ambiances au clavier ; la dernière rougit le ciel et fait sortir Lord Valdric.'], ['The vampire night', 'Four moods on the keyboard; the last one turns the sky red and brings out Lord Valdric.']),
    f('courtyard', ['Aucun fichier', 'Textures en Canvas, ciel et pluie en shaders, personnages et sons générés en code.'], ['Not a single file', 'Canvas textures, sky and rain in shaders, characters and sounds made in code.']),
  ],
  'cyber-cv': [
    f('terminal-help', ['Le terminal', 'Plus de 60 commandes sur un système de fichiers Unix simulé en mémoire.'], ['The terminal', '60+ commands on a Unix file system simulated in memory.']),
    f('hack', ['Le CTF', 'Basic en 5 étapes ou Elite en 3 ; CHIP donne trois indices par étape avant de bouder.'], ['The CTF', 'Basic in 5 steps or Elite in 3; CHIP gives three hints per step, then sulks.']),
    f('boot', ['Le démarrage', 'Façon BIOS, puis le noyau et la connexion, une fois par session.'], ['The boot', 'BIOS style, then the kernel and the login, once per session.']),
    f('skills', ['Le CV en façade', 'Compétences, projets et contact, en français, anglais ou leet, avec quatre thèmes.'], ['The CV up front', 'Skills, projects and contact, in French, English or leet, with four themes.']),
  ],
  botsitter: [
    f('ask', ['Il lève la main', 'Claude veut lancer une commande : autorise ou refuse, sans changer de fenêtre.'], ['He raises his hand', 'Claude wants to run a command: allow or deny it without switching windows.']),
    f('three-sessions', ['Trois sessions, un coup d’œil', 'Une bulle par session au-dessus de sa tête ; un clic ouvre la bonne.'], ['Three sessions, one look', 'One bubble per session above his head; a click opens the right one.']),
    f('notch-answer', ['Dans l’encoche', 'Un personnage par session, les questions de Claude et les limites du forfait.'], ['In the notch', 'One character per session, Claude’s questions and your plan’s limits.']),
    f('hides', ['Jamais dans le passage', 'Il se range au bord de l’écran quand il cache quelque chose.'], ['Never in the way', 'He tucks himself behind the screen edge when he covers something.']),
    f('end-card', ['Quatre caractères', 'Bip, Ronin, Rivet et Omega : le même travail, chacun ses animations et ses répliques.'], ['Four personalities', 'Bip, Ronin, Rivet and Omega: the same job, each with their own animations and lines.']),
  ],
  mousecraft: [
    f('scroll', ['Chaque appareil son sens', 'Le sens de la molette se règle à part pour la souris et pour le trackpad, sans toucher au défilement naturel.'], ['Each device its own direction', 'Wheel direction is set apart for the mouse and the trackpad, leaving natural scrolling alone.']),
    f('hero-scroll', ['Défilement à 120 Hz', 'Vitesse, douceur et accélération réglables, désactivable app par app.'], ['120 Hz scrolling', 'Adjustable speed, smoothness and acceleration, off app by app.']),
    f('buttons', ['Tous les boutons', 'Clic, double-clic, maintien ou glisser, parmi 21 actions.'], ['Every button', 'Click, double-click, hold or drag, out of 21 actions.']),
    f('apps', ['App par app', 'Une liste d’apps où MouseCraft s’efface complètement.'], ['App by app', 'A list of apps where MouseCraft steps aside completely.']),
  ],
  mmcai: [
    f('chat', ['55 outils, rien d’autre', 'Une IA reliée par API, avec 55 outils MCP : mémoire, objectifs, argent, habitudes, travail, rappels.'], ['55 tools, nothing else', 'An AI connected through an API, with 55 MCP tools: memory, goals, money, habits, work, reminders.']),
    f('quick-ask', ['Trois portes', 'L’app de bureau Tauri, la question rapide au raccourci clavier, le bot Telegram et le mot de réveil vocal.'], ['Three doors', 'The Tauri desktop app, the quick ask on a keyboard shortcut, the Telegram bot and the voice wake word.']),
    f('briefing', ['Le briefing de 7 h 30', '18 tâches planifiées, dont le briefing du matin.'], ['The 7:30 briefing', '18 scheduled jobs, the morning briefing among them.']),
    f('finances', ['L’argent au millime', 'Montants en unités mineures entières (le dinar a 3 décimales), budgets, banque et factures.'], ['Money to the millime', 'Amounts in whole minor units (the dinar has 3 decimals), budgets, bank and invoices.']),
    f('work', ['Le temps de travail', 'Reconstruit à partir des commits GitHub et des tickets Jira, affiché comme une estimation (≈).'], ['Work time', 'Rebuilt from GitHub commits and Jira tickets, shown as an estimate (≈).']),
  ],
  'dar3d-boutique': [
    f('home', ['L’impression en direct', 'L’emblème s’imprime couche par couche, 348 couches, en Three.js.'], ['Printing live', 'The emblem prints layer by layer, 348 layers, in Three.js.']),
    f('particles', ['DAR3D en particules', 'Un nuage de particules écrit DAR3D et explose au clic.'], ['DAR3D in particles', 'A cloud of particles spells DAR3D and bursts on click.']),
    f('product', ['La fiche produit', 'Couleurs, avis et seuil de livraison gratuite.'], ['The product page', 'Colours, reviews and a free-delivery threshold.']),
    f('checkout', ['Commander', 'Paiement à la livraison et suivi par numéro, sans données personnelles.'], ['Check out', 'Cash on delivery and tracking by number, with no personal data.']),
    f('custom', ['Sur mesure', 'Un devis avec croquis, photo ou fichier STL en pièce jointe.'], ['Made to order', 'A quote with a sketch, a photo or an STL file attached.']),
  ],
  'dr-chami-sofien': [
    f('mobile-home', ['Appeler en un geste', 'Une barre d’appel fixe sur mobile et les numéros d’urgence rappelés.'], ['Call in one tap', 'A call bar pinned on mobile and the emergency numbers close by.']),
    f('appointment', ['Demander une visite', 'Type, zone, adresse, position GPS en un clic et créneau, envoyés au médecin sur Telegram.'], ['Request a visit', 'Type, area, address, GPS position in one click and a time slot, sent to the doctor on Telegram.']),
    f('reviews', ['Les avis Google', 'Affichés en direct, avec la note moyenne.'], ['Google reviews', 'Shown live, with the average rating.']),
    f('areas', ['Un quartier, une page', 'Dix pages locales pour le référencement : Ennasr, El Menzah, La Soukra, Lac 2…'], ['One area, one page', 'Ten local pages for search: Ennasr, El Menzah, La Soukra, Lac 2…']),
  ],
  'lost-and-found': [
    f('screen-home', ['Chercher près de soi', 'Une recherche filtrée et géolocalisée, par proximité et pas seulement par mot-clé.'], ['Search nearby', 'A filtered, location-aware search, by distance and not only by keyword.']),
    f('screen-claim', ['La question secrète', 'Une question de vérification avant chaque réclamation, contre les fausses demandes.'], ['The secret question', 'A check question before every claim, against false ones.']),
    f('screen-chat', ['Se parler', 'Une messagerie entre la personne qui a perdu l’objet et celle qui l’a trouvé.'], ['Talk it through', 'Messaging between the person who lost the item and the one who found it.']),
    f('screen-ngo', ['Sinon, un don', 'Un objet non réclamé après le délai de grâce part à une association.'], ['Otherwise, a donation', 'An item left unclaimed after the grace period goes to a charity.']),
  ],
  'tesa-fighting-league': [
    f('tesa/web-home', ['En direct', 'Le tournoi en cours avec stream et tableau, les prochains événements et les derniers podiums.'], ['Live', 'The tournament on now with stream and bracket, the next events and the latest podiums.']),
    f('tesa/web-ranking', ['Le classement', 'Par points, avec un barème versionné et des saisons calées sur le Capcom Pro Tour.'], ['The ranking', 'By points, with a versioned scale and seasons set on the Capcom Pro Tour.']),
    f('tesa/web-tournament', ['Les tournois', 'En ligne et sur place, tableaux Challonge, ajout au calendrier et itinéraire.'], ['Tournaments', 'Online and on site, Challonge brackets, add to calendar and directions.']),
    f('tesa/web-player', ['Votre fiche', 'Un profil joueur revendicable, des suivis et des notifications Web Push.'], ['Your player card', 'A claimable player profile, follows and Web Push notifications.']),
    f('tesa/web-history', ['2018 – 2024', '18 tournois, 141 joueurs et 226 placements repris de l’ancienne base.'], ['2018 – 2024', '18 tournaments, 141 players and 226 placings brought over from the old database.']),
  ],
  'artisan-d-art': [
    f('screen-home', ['Plus de 30 écrans', 'Une app iOS en SwiftUI, architecture MVVM, bilingue de bout en bout.'], ['30+ screens', 'An iOS app in SwiftUI, MVVM architecture, bilingual end to end.']),
    f('screen-search', ['Trouver un artisan', 'Une recherche géolocalisée sur la carte.'], ['Find an artisan', 'A location-aware search on the map.']),
    f('screen-events', ['Les événements', 'Les rendez-vous des artisans, avec des notifications push en temps réel.'], ['Events', 'The artisans’ events, with real-time push notifications.']),
    f('screen-seller', ['Côté artisan', 'Son profil, ses articles et ses avis, avec un moteur de notes.'], ['The artisan’s side', 'Their profile, items and reviews, with a rating engine.']),
  ],
  'max-muscle-coaching': [
    f('onboarding-goal', ['Un programme à soi', 'L’inscription part du profil pour personnaliser le programme et le planning.'], ['A plan of your own', 'Sign-up starts from your profile to tailor the programme and the schedule.']),
    f('today-workout', ['La séance du jour', 'Des recommandations adaptatives, avec les jours de repos et d’entraînement posés tout seuls.'], ['Today’s session', 'Adaptive suggestions, with rest and training days set automatically.']),
    f('session-active', ['Série par série', 'Répétitions, charges, minuteurs de repos et parcours guidé.'], ['Set by set', 'Reps, weights, rest timers and a guided flow.']),
    f('dashboard-stats', ['Progresser', 'Tendances, points, niveaux et groupes musculaires.'], ['Progress', 'Trends, points, levels and muscle groups.']),
  ],
  'esprit-app': [
    f('screen-news', ['Les actualités', 'Des contenus dynamiques branchés sur les API du backend.'], ['News', 'Dynamic content wired to the backend APIs.']),
    f('screen-events', ['Les événements', 'Les maquettes Figma intégrées fidèlement, écran par écran.'], ['Events', 'The Figma designs built faithfully, screen by screen.']),
    f('screen-map', ['Le plan', 'Des mises en page adaptatives avec Auto Layout.'], ['The map', 'Adaptive layouts with Auto Layout.']),
    f('screen-teachers', ['Les enseignants', 'En storyboards, de l’iPhone 4s à l’iPhone 13.'], ['Teachers', 'In storyboards, from the iPhone 4s to the iPhone 13.']),
  ],
  randev: [
    f('screen-home', ['Deux rôles', 'Des parcours dédiés au client et au commerçant.'], ['Two roles', 'Dedicated flows for the customer and the merchant.']),
    f('screen-map', ['Sur la carte', 'Les services cherchés sur une carte, avec des filtres avancés.'], ['On the map', 'Services searched on a map, with advanced filters.']),
    f('screen-booking', ['Réserver', 'Un parcours complet en Flutter, servi par Spring Boot et GraphQL.'], ['Book', 'A full flow in Flutter, served by Spring Boot and GraphQL.']),
    f('screen-agenda', ['L’agenda', 'Les rendez-vous pris, rangés dans un agenda.'], ['The agenda', 'Booked appointments, laid out in an agenda.']),
  ],
  'witch-undo-the-spell': [
    f('story', ['Le conte', 'Une introduction racontée en huit panneaux, puis le menu à la souris ou au clavier.'], ['The tale', 'An intro told in eight panels, then a menu by mouse or keyboard.']),
    f('stage-forest', ['Trois niveaux', 'Défilement horizontal, ennemis, pièges, points de vie, score, chrono et mini-carte.'], ['Three levels', 'Side-scrolling, enemies, traps, health, score, timer and a progress map.']),
    f('stage-haunted', ['Deux joueurs, un clavier', 'L’écran se partage en deux caméras de 683 × 768 pixels.'], ['Two players, one keyboard', 'The screen splits into two 683 × 768 cameras.']),
    f('riddle', ['L’énigme', 'Quatre énigmes tirées au hasard ; en résoudre une donne un bouclier sur la touche H.'], ['The riddle', 'Four riddles drawn at random; solving one gives a shield on the H key.']),
  ],
  'eurorent-a-car': [
    f('web-home', ['Le catalogue', 'Voitures filtrables par marque et par prix en dinars, compte client et connexion.'], ['The catalogue', 'Cars filtered by make and price in dinars, customer account and sign-in.']),
    f('web-cars', ['Réserver', 'Panier, commandes, modification et annulation d’une réservation.'], ['Book', 'Cart, orders, changing or cancelling a booking.']),
    f('web-services', ['Les services', 'Pages services et contact, e-mails envoyés avec PHPMailer.'], ['Services', 'Services and contact pages, emails sent with PHPMailer.']),
  ],
  '4in-shield': [
    f('screen-choice', ['Parent ou enfant', 'Après l’inscription, on choisit qui utilise l’appareil.'], ['Parent or child', 'After sign-up, you choose who uses the device.']),
    f('screen-childform', ['Ajouter l’enfant', 'L’appareil lié par QR code, ses réseaux sociaux, puis son identité.'], ['Add the child', 'The device linked by QR code, their social accounts, then who they are.']),
    f('screen-social', ['Les réseaux', 'Les comptes de réseaux sociaux de l’enfant, ajoutés un par un.'], ['Social accounts', 'The child’s social media accounts, added one by one.']),
    f('screen-dashboard', ['Le tableau de bord', 'Danger, temps d’écran, appels et sommeil, par jour, semaine ou mois (données de démonstration).'], ['The dashboard', 'Danger level, screen time, calls and sleep, by day, week or month (demo data).']),
  ],
};
