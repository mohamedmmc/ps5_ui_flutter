# One-based indices refer to the gallery of each project in the French build.
# The first three define the composition visible in the studio.
scenes=[
'3 Séjours en Tunisie|11 Fiche sur mobile|9 Accueil mobile|2 Sélection de villas|4 Réservation|10 Explorer|5 Le Club|7 Devenir partenaire',
'2 Le logement|5 Signature|1 Trois langues|3 Identité|4 Préparer l’arrivée|7 Instructions',
'3 Vue sur mer|2 Séjour au Sahara|1 Chef à domicile|4 Commander un repas|5 Conciergerie|6 Assistance|8 Diffuser son écran',
'5 Le parc de logements|3 Calendrier|1 La journée|4 Planning|6 Tarification|7 Réclamations',
'1 Tournée du jour|7 Vue du gérant|2 Détail de la mission|3 Checklist|5 Signaler un problème|8 Équipe',
'1 Bilan annuel|2 Répartition des revenus|4 Disponibilités|3 Réservations|5 Factures|6 Séjour propriétaire',
'5 La forêt|4 Près du village|6 Le manoir|7 Près du feu|8 Énigme|1 Générique',
'1 Sélection de véhicules|2 Parc automobile|3 Services',
'2 Localiser un objet|1 Objets retrouvés|4 Discussion|3 Vérification|5 Signaler|6 Associations',
'5 Rechercher sur la carte|4 Les adresses|7 Choisir le créneau|6 Le commerce|9 Agenda|2 Le parcours client',
'1 Actualités|3 Plan du campus|2 Calendrier|4 Enseignants|5 Départements|6 Profil',
'4 Choix du profil|7 Tableau de bord|1 Accueil|5 Réseaux sociaux|6 Profil enfant',
'6 Une pièce en détail|4 Découverte|7 Événements|5 Artisans|8 Vitrine du vendeur|9 Abonnement',
'2 Bip sur le bureau|3 Dans l’encoche|7 Les quatre compagnons|5 Trois sessions|4 Répondre à Claude|6 Discrétion|8 Réponse rapide',
'1 Centre de contrôle|5 Travail|7 Jeux|6 Habitudes|3 Finances|4 Briefing|8 Palette de commandes',
'1 Défilement|3 Réglages par application|2 Raccourcis',
'1 Page d’accueil|8 Neofetch|5 Projets|4 Compétences|7 Terminal|9 Le défi|2 Le BIOS',
'3 Une série en cours|1 Tableau de bord|5 Statistiques|2 Séance du jour|7 Groupes musculaires|6 Records|4 Séance terminée',
'9 Vitrine de nuit|10 Produit sur mobile|5 Lampe lune|1 Thème clair|3 Logo en particules|2 Les favoris|6 Panier|8 Sur mesure',
'1 Le congrès|6 Inscriptions|8 Questions en direct|2 Programme|9 Transport|7 Résultats',
'9 La finale|2 Répondre sur mobile|4 Nuage de mots|1 Rejoindre la partie|8 Portrait du jour|7 Ministres|10 Régie',
'1 Accueil|11 Consultation sur mobile|6 Demande de visite|3 Fiche médecin|4 Avis|7 Carte|10 Version mobile',
'8 Le ring|1 Le distributeur|3 Mamie au radis|13 Le dinosaure|10 Les poules|6 En réunion|5 Kaiju|11 Les lamas|17 Les cinquante stages',
'5 Un sourire, Pépé|10 La piste de danse|6 Signature|4 Au guichet|14 Le cercueil|8 Sur la balance|17 La une',
'2 Les toits de Meow York|4 Mode OIIAI|1 Sur le fil|5 Good Boy|7 Le point rouge|9 Le canard|11 Infiltration|12 Le dîner|14 Course en ville|17 Garde-robe',
'1 Nuit vampire|5 La cour|2 Rencontre avec Valdric|6 La grande salle|3 Le garde|7 La crypte',
'1 La Terre en 3D|2 Un pays vu du ciel|6 La réponse|3 Satellite|9 Duel de population|11 Résultats|13 Salon privé',
'2 Nightmap|1 Le journal|4 Évolution du score|8 Rareté des reliques|10 Outils|7 Le calice|9 Codex|6 Seigneurs de la Nuit',
'2 Résultats en direct|11 Profil mobile|4 Tournoi|5 Classement|6 Profil joueur|7 Vidéos|9 Actualités sur mobile'
]
# One chapter per interaction. Select a matching frame for each feature.
chapters=[
[0,1,4,6],[2,3,1,5],[0,2,3,5],[2,1,3,4],[0,3,4,1],[0,3,4,5],[5,0,1,4],[1,0,2],[1,3,2,5],[5,0,2,4],[0,2,1,3],[0,4,3,1],[1,3,2,4],[4,3,1,5],[0,6,5,4],[0,0,2,1],[4,5,6,0],[1,3,0,2],[0,4,2,6],[0,3,1,2],[3,6,2,1],[0,2,4,5],[1,2,0,8],[0,2,6,1],[2,3,1,6,8,9],[1,4,2,0],[0,3,4,2],[1,2,0,3],[0,3,2,4]]
copy={
0:'De la première visite virtuelle au paiement du séjour, plus de 146 000 voyageurs utilisent la plateforme sur le Web et sur mobile.',
1:'Signature au doigt, pièce d’identité et arrivée en trois langues. La veille du séjour, les instructions d’accès se débloquent sur le téléphone.',
10:'Pendant mon premier stage, j’ai adapté les maquettes du campus à tous les écrans, de l’iPhone 4s à l’iPhone 13.',
13:'Bip surveille tes sessions Claude Code depuis le coin du Mac. Quand il lève la main, tu peux répondre sans quitter ton écran.',
22:'Choisis une canette, écoute le rythme et réponds avec un seul bouton. Du ring de sumo au poulailler, cinquante stages t’attendent.',
24:'Balance-toi entre les tours de Meow York au bout d’un fil de laine. Dix chapitres, six peurs de chat et un smoking à garder impeccable.',
27:'Dépose une capture de fin de partie. Nightfarer Ledger reconnaît la carte parmi 520 configurations et reconstitue tes expéditions dans Elden Ring Nightreign.',
28:'J’ai créé la plateforme de la communauté tunisienne des jeux de combat. En 2024, j’ai aussi décroché le bronze sur Street Fighter 6.'
}
# One concrete result for the projects that have no figure on the site.
proof={
9:{'value':'2 mois','label':'pour livrer l’application'},
10:{'value':'4s → 13','label':'tous les iPhone pris en charge'},
17:{'value':'Série par série','label':'charges, répétitions et repos suivis'}
}
# Why there is nothing to open, for the projects without a public demo. The page then offers its guided tour.
closed={
1:'Réservé aux voyageurs qui ont une réservation.',
2:'L’application tourne sur les télés des logements.',
3:'Réservé aux gérants de The Landlord.',
4:'Réservé à l’équipe de terrain.',
5:'Réservé aux propriétaires.',
6:'Projet archivé, sans version en ligne.',
7:'Projet archivé, sans version en ligne.',
8:'Projet archivé, sans version en ligne.',
9:'Projet archivé, sans version en ligne.',
10:'Projet archivé, sans version en ligne.',
11:'Projet archivé, sans version en ligne.',
12:'Projet archivé, sans version en ligne.',
14:'Mon assistant personnel, sans accès public.',
15:'Une application pour Mac, à compiler depuis son code.',
17:'En développement, pas encore ouvert.',
18:'Prêt pour la production, pas encore en ligne.',
25:'Un monde 3D à lancer depuis son code.',
28:'En développement, pas encore ouvert.'
}
