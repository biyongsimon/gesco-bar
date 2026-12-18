# Historique des versions

Les changements les plus récents en haut. Chaque entrée dit ce qui change pour l'utilisateur, puis les migrations et fonctions concernées.

## v4.45 — Menu du jour, et l'application aux couleurs de la page de présentation (18 décembre 2026)
- **Menu du jour** (Snack-Restaurant et plus, nouvelle rubrique) : le cuisinier, seul, compose chaque jour le menu du petit-déjeuner, du déjeuner et du soir en touchant les plats préparés. Portions facultatives (∞ = sans limite) : chaque plat commandé décompte une portion, à zéro le plat passe « Épuisé » tout seul. Boutons « Épuisé », « Remettre en vente », « Ajouter des portions », « Reprendre le menu d'hier » (ou du même jour la semaine dernière), « Vider le menu », heures des services (6 h, 11 h, 17 h par défaut, réglables par le cuisinier ou le PDG).
- **Chez la serveuse** : à la prise de commande, seuls les plats du service en cours s'affichent, avec les portions restantes ; un plat épuisé est grisé et ne se commande plus ; elle et la caisse sont prévenues quand le menu est publié et quand un plat s'épuise. Sans menu posé, tout fonctionne comme avant.
- **Partager le menu sur WhatsApp** : image soignée (logo, plats disponibles et prix par service) ou texte, pour le statut, un client ou un groupe.
- **Bilan du menu** (cuisinier, directeur, PDG) : sur 7 jours, plats épuisés trop tôt (avec l'heure moyenne) et portions invendues, avec le conseil « préparez-en plus / moins ».
- Catalogue de plats : nouvelle famille « Petit-déjeuner » (omelette spaghetti, beignets haricots bouillie, bouillie, café au lait…).
- **Nouveau style de l'application**, harmonisé avec la page de présentation : fond crème, vert GesCo et ambre, cartes et boutons en dégradé, titres soulignés, apparitions en cascade, chiffres qui défilent, notifications animées ; thème sombre adapté.
- Base : migration 047 (`daily_menu`, `gb_menu_today`, `gb_menu_set`, `gb_menu_copy`, `gb_menu_clear`, `gb_menu_hours`, `gb_menu_stats`, contrôle dans `gb_ticket_set_qty`). Tests serveur du menu (une vingtaine de vérifications) et test d’interface (41 au total).

## v4.44 — Assistant mieux formaté et plus complet, clavier qui ne surgit plus, page protégée (18 décembre 2026)
- **Assistant IA** : réponses en texte simple (plus d'astérisques) ; l'application affiche proprement le gras et les listes si besoin. Réponses plus longues possibles (plus de réponse coupée au milieu d'une phrase). Base de connaissances déployée avec une rubrique « Suivre l'activité de chaque serveuse » (Supervision, Contrôle, rapport par serveuse, Présences), les nouvelles formules et la nouvelle adresse.
- **Clavier** : après une réponse de l'assistant, le curseur ne revient plus dans la saisie sur téléphone (le clavier s'ouvrait tout seul) ; il y revient seulement sur ordinateur.
- **Page de présentation protégée** : plus de sélection ni de copie du texte, pas de clic droit ni d'appui long pour enregistrer les images, vidéo sans bouton de téléchargement ni image dans l'image.
- Tests : assistant (mise en forme, clavier) et protection de la page (40 au total).

## v4.43 — Vidéo en motion design, photos réelles de service, démo avec les photos des produits (18 décembre 2026)
- **Nouvelle vidéo de présentation (52 s)** en motion design : chaque phrase de la voix off est montrée à l'écran avec les vrais écrans de l'application filmés (la serveuse touche les bouteilles et les plats puis envoie, le ticket part vers la caisse, la caissière valide le Mobile Money et le reliquat, la cuisine passe le plat « Prêt » et seule Brigitte est prévenue, le patron suit tout à 12 km, le service continue sans internet).
- **Accroche** : photo de Florence, serveuse de snack-bar, avec l'interface GesCo incrustée sur sa tablette.
- **Section Lounges** avec la photo de Marie-Claire : prix de nuit, réservations VIP, entrées payantes, bouteilles gardées.
- **Démo de la page** : boissons et plats présentés avec leurs photos, comme dans l'application.

## v4.42 — Vidéo de présentation sur la page (18 décembre 2026)
- **Section « Voir GesCo Bar en action »** : vidéo de 41 s (voix off, musique, vrais écrans de l'application), verticale sur téléphone et horizontale sur ordinateur. Elle ne se charge qu'au toucher de « Lire » pour ne pas consommer les données des visiteurs. Données structurées `VideoObject` pour Google.
- Le bouton « Voir la vidéo (41 s) » de l'accroche mène à la vidéo.
- Photo d'ambiance passée en 1280 px.

## v4.41 — Page de présentation : vraie ambiance, cuisine mise en avant, WhatsApp flottant (18 décembre 2026)
- **Accroche** : photo d'ambiance d'un snack-bar de Yaoundé le soir (image générée, sans marque), avec léger mouvement ; le téléphone change d'écran tout seul (serveuse, caissière, cuisine, patron) et la notification suit.
- **Section Cuisine** : bons à la couleur de la serveuse, « Prêt » qui prévient la bonne serveuse, courses du marché sur l'argent de la caisse, coût matière, écran mural ; vraie capture de l'écran du cuisinier ; formules concernées.
- **Démo à trois écrans** : boissons et plats ; le ticket va à la caisse, les plats à la cuisine ; « Commencer » puis « Prêt » prévient la serveuse ; encaissement et clôture.
- **Bulle WhatsApp flottante** avec message prêt et info-bulle ; **bouton retour en haut** qui montre l'avancement de la lecture.
- Les animations restent visibles quand le téléphone est en économie de batterie (seul le bandeau qui défile ralentit).

## v4.40 — Page de présentation lumineuse et animée, écran de connexion centré sur ordinateur (17 décembre 2026)
- **Page de présentation refaite** en thème clair permanent (crème, vert bouteille, ambre bière), même quand le téléphone est en mode sombre : bulles de mousse qui montent, téléphone qui flotte, bon de reliquat qui « s'imprime », notification de commande, bandeau des types d'établissement et des villes qui défile, apparitions au défilement, cartes qui se soulèvent au survol, bouton principal qui brille.
- **Démo interactive** sur la page : le visiteur compose un ticket de serveuse, l'envoie à la caisse et l'encaisse (espèces avec reliquat, ou Mobile Money) ; la clôture du soir se met à jour avec un écart de 0.
- **Tarifs par mois ou à l'année** avec un interrupteur (12 mois payés = 10 facturés).
- **Application en mode ordinateur** : l'écran de connexion et l'écran verrouillé sont centrés ; la place du menu latéral n'est réservée qu'une fois connecté (`body.has-nav`).
- Tests : démo de la page de présentation et centrage sur ordinateur (39 au total).

## v4.39 — Page de présentation, application sous /app/ (17 décembre 2026)
- **Page de présentation** à la racine du site : accroche, problèmes du patron, fonctionnement en 3 étapes, captures réelles de l'application (serveuse, caisse, patron), rôles, 3 formules et leurs prix, installation sur Android et iPhone, questions fréquentes, contact (appel et WhatsApp). Texte lisible par Google, données structurées (logiciel, prix en FCFA, questions fréquentes), aperçu de partage pour WhatsApp et Facebook, `robots.txt` et `sitemap.xml`. Thème clair et sombre.
- **L'application passe sous `/app/`** avec son manifeste et son service worker. Les anciens liens (QR du bar, e-mails, notifications, liens de connexion, application installée) sont renvoyés automatiquement vers `/app/` ; les paramètres de campagne (`utm_`, `gclid`, `fbclid`) restent sur la page de présentation. « Essai gratuit » ouvre directement « Créer mon bar » (`/app/?creer=1`).
- Le service worker de la racine ne met plus rien en cache : il garde seulement les notifications de la console et efface les anciens caches de l'application.
- Tests : scénario de la page de présentation (38 au total) ; la surveillance vérifie la page de présentation, l'application sous `/app/` et la console.

## v4.38 — Console éditeur : état de l'IA, formules, santé des bars (17 décembre 2026)
- **État de l'IA** : la fonction `gesco-ia` pose toutes les 6 h une question d'un mot à Anthropic et classe la réponse (opérationnelle, crédit épuisé, clé refusée ou absente, saturation). Bandeau rouge sur la vue d'ensemble avec « Recharger » et « Vérifier », alerte sur le téléphone de l'éditeur quand l'IA tombe ou repart, utilisation du mois (questions à l'assistant, messages WhatsApp, bilans, bons en photo), dernier échec et bars qui l'utilisent le plus.
- **Formules** : nombre de bars et revenu mensuel par formule, essais en cours et qui finissent dans 7 jours, taux d'essais devenus payants.
- **Santé de chaque bar** (score sur 100 sur les 7 derniers jours) : jours avec des ventes, journées clôturées, tickets par jour, serveuses qui utilisent GesCo, carte, stock suivi, QR. Niveau « Bien parti / À accompagner / En danger » dans la liste des bars (avec un filtre), carte « Bars à accompagner » sur la vue d'ensemble et conseils concrets dans la fiche du bar.
- Migration 046 (`gb_private.ai_health`, `gb_admin_ai_health`, `gb_pf_ai`, `gb_pf_ai_check`, `gb_private.bar_health`, `gb_pf_plans`, tâche `gesco-ia-etat`). Tests : `tests/ia.mjs`, tests serveur.

## v4.37 — Chaque outil chez la bonne personne, chaque fonction dans la bonne formule (7 décembre 2026)
- **Argent du marché** : la caissière remet l'argent au cuisinier (Journée → « Argent du marché ») ; il sort du tiroir. Le cuisinier saisit ses achats sur cet argent (« Argent de la caisse », « Mon argent » ou Mobile Money) et voit ce qu'il doit rendre ; ses achats ne peuvent pas dépasser l'argent reçu. À son retour, la caissière saisit la monnaie reçue : « Juste » ou le manque, tracé au journal. Les espèces attendues tombent justes.
- **Rôles** : le PDG n'a plus l'écran Cuisine ni le formulaire des courses ; le directeur suit la cuisine sans saisir de courses et gère désormais le **Stock** (inventaire, commandes aux fournisseurs, bon de livraison en photo, carte et prix) ; la caissière ne saisit plus la liste du marché.
- **Abonnement : le PDG seul** paie et change la formule. Le directeur voit la fin approcher dans Supervision et prévient le PDG ; à l'expiration, il voit l'écran de blocage comme le reste de l'équipe.
- **Formules** : contrôle anti-vol, vue plusieurs établissements, bon de livraison en photo et agent WhatsApp passent dans Snack-Restaurant (cadenas « inclus à partir de Snack-Restaurant » en Snack-Bar, refus côté serveur). Snack-Bar reste sans cuisine ni directeur. Textes des formules, conditions, base de connaissances de l'assistant mis à jour.
- Migration 045 (`market_advances`, `expenses.advance_id`, `gb_market_advance`, `gb_market_advance_close`, `need_stock`, vérifications de formule). Tests : nouveaux scénarios d'interface (37 au total) et tests serveur (argent du marché, formules, rôles).

## v4.36 — Agent WhatsApp de GesCo (6 décembre 2026)
- **Relier mon WhatsApp** (PDG dans Réglages, directeur dans Mon espace) : GesCo donne un code, la personne envoie « GESCO 123456 » depuis son WhatsApp au numéro de GesCo, et c'est relié. Délier ou couper les alertes à tout moment.
- Le PDG et le directeur reliés **posent leurs questions sur WhatsApp** (« ventes d'aujourd'hui ? », « quoi commander ? », « quelle serveuse vérifier ? ») ; les réponses viennent uniquement des chiffres de GesCo, jamais inventés.
- **Bilan du lundi, alertes du matin** (ruptures, serveuse à vérifier, anomalie grave) et **rappel de fin d'abonnement** envoyés sur WhatsApp par des modèles validés par Meta.
- **Support et prospects** : les bars posent leurs questions d'utilisation, les inconnus reçoivent la présentation de GesCo ; une demande humaine ou un prospect intéressé est signalé à BISMO Agency. Quand BISMO répond elle-même depuis son téléphone, l'agent se tait 12 h avec cette personne.
- Tout reste éteint tant que le numéro n'est pas branché chez Meta (`platform_config.wa_on`) : la carte n'apparaît pas avant.
- Migrations 044 et 044b (`wa_links`, `wa_link_codes`, `wa_contacts`, `wa_messages`, `wa_outbox`, `gb_wa_status`, `gb_wa_link_start`, `gb_wa_settings`, tâches `gesco-wa-*`), fonction edge `gesco-whatsapp`. Tests : `tests/whatsapp.mjs`, scénario d'interface (36 au total), tests serveur (interrupteur, liaison, doublons, pause, droits).

## v4.35 — Plusieurs établissements pour un même patron (6 décembre 2026)
- Nouvelle rubrique **Établissements** (PDG, toutes formules). On y voit tous ses bars sur un écran : aujourd'hui, ce mois-ci et l'évolution sur le mois dernier, argent chez les serveuses, serveuses à vérifier, anomalies graves, ruptures, fin d'abonnement ; puis les totaux de tous les bars.
- **« Ouvrir »** fait entrer dans un autre bar du groupe sans mot de passe ; l'application repart sur ce bar.
- **Nouvel établissement** depuis le groupe (nom, ville, PIN) : carte de base, période d'essai, code et abonnement propres ; reçus et bilans envoyés à l'adresse du patron. **Relier un bar existant** : code du bar + PIN de son PDG (5 essais puis blocage).
- Chaque bar garde son équipe, son stock, sa caisse et son abonnement ; le directeur et l'équipe ne voient que leur bar. 10 établissements par groupe au plus.
- Migration 043 (`bar_groups`, `bars.group_id`, `gb_group_overview`, `gb_group_rename`, fonctions serveur du groupe ; reçus et bilans jamais envoyés à une adresse créée par GesCo), fonction edge `gesco-groupe`. Tests : scénario d'interface (35 au total), tests serveur (création, passage, cloisonnement, droits).

## v4.34 — Contrôle : anomalies du bar et score de vigilance des serveuses (6 décembre 2026)
- Nouvelle rubrique **Contrôle** (PDG et directeur, toutes formules), sur 7, 14 ou 30 jours.
- **Anomalies du bar** : clôture avec de l'argent en moins, ticket déjà encaissé supprimé, inventaire avec marchandise manquante, journée aux ventes anormalement basses par rapport aux mêmes jours des 4 semaines précédentes.
- **Score de vigilance par serveuse** (0 à 100) : versements incomplets, commandes jamais envoyées à la caisse (servies sans être encaissées), corrections à la baisse et annulations après envoi, versements tardifs. Chaque signal est expliqué avec ses chiffres et une action concrète. RAS / à surveiller / à vérifier ; « peu d'activité » sous 5 tickets. Toujours présenté comme un indicateur, pas une preuve.
- Le PDG est prévenu sur l'accueil quand une serveuse est « à vérifier » ou qu'une anomalie grave apparaît.
- Migration 042 (`gb_vigilance`, `gb_private.vigilance`) ; règles partagées `app/src/regles/vigilance.js`. Tests : `tests/vigilance.mjs`, scénario d'interface « Contrôle » (34 au total), tests serveur (droits, commande jamais envoyée).

## v4.33 — Bon de livraison en photo ; impression par la caisse ; écran mural réservé au cuisinier (6 décembre 2026)
- **Bon de livraison en photo** (caisse et PDG, toutes formules) : Stock → Approvisionnement → « Photo du bon de livraison ». GesCo lit les produits, quantités et prix ; les casiers deviennent des bouteilles, le prix par casier un prix par bouteille ; chaque ligne douteuse est en jaune (produit à choisir, chiffre peu lisible, prix inhabituel, nombre par casier différent, total qui ne correspond pas). La caisse corrige puis « Ajouter au stock » : rien n'entre avant, et un bon ne s'ajoute qu'une fois. Les lignes de consigne restent hors du stock.
- Bon de commande : « Remplir avec la photo du bon » remplit les quantités et prix reçus ; la photo est jointe à la livraison.
- La photo est gardée comme justificatif (compartiment privé), visible du PDG et du directeur depuis le Journal. 20 photos par bar et par jour. Sans internet ou sans IA, la saisie à la main reste possible avec un message clair.
- **Impression par la caisse, dans toutes les formules** : dès qu'une commande arrive, « Imprimer l'addition du client » (détail et total à payer) dans Commandes en cours, même ticket replié ; reçu après paiement ; **bon de reliquat imprimé** sur l'imprimante de tickets (code de vérification). La caissière remet le papier à la serveuse, qui le donne au client. Les serveuses n'impriment plus. Plus d'option « Imprimante de tickets » à activer.
- **Écran mural de la cuisine réservé au cuisinier** (formule Lounge) : le PDG et le directeur suivent la cuisine sans pouvoir l'ouvrir ; plus d'option à activer.
- Fonction edge `gesco-bons`, module partagé `gesco-bons/lecture.js`, migration 041, tâche `gesco-bons-menage`. Tests : règles du bon sans IA (`tests/lecture.mjs`), scénario d'interface du bon (33 au total), impression en caisse, écran mural ; tests serveur du bon (droits, validation unique, produit d'un autre bar).
- Politique de confidentialité : lecture des bons et bilan par Anthropic mentionnés.
- Base de connaissances de l'assistant (`gesco-admin/kb.ts`) mise à jour dans le code : à déployer avec la prochaine mise à jour de `gesco-admin` (l'assistant est à l'arrêt tant que le crédit IA n'est pas rechargé).

## v4.32 — Bilan intelligent de la semaine pour le PDG (6 décembre 2026)
- Nouvelle rubrique **Bilan** (PDG et directeur, formules Snack-Restaurant et Lounge) : résumé, à surveiller, à faire cette semaine, ce qui marche, puis les chiffres (ventes et évolution, jour par jour, produits, stock à commander, serveuses, dépenses, cuisine, ardoise, entrées). Partage WhatsApp en un geste.
- Prêt chaque lundi à 6 h 15 avec notification et copie par e-mail ; bouton « Bilan de la semaine en cours » (une fois toutes les 30 minutes).
- Les chiffres sont calculés par la base ; le commentaire est rédigé par Claude et **rejeté s'il cite un chiffre absent des données** (second essai, puis texte automatique). Sans IA disponible, le bilan reste complet avec un texte automatique.
- Le stock à commander du bilan utilise exactement le calcul de l'écran Stock → Réapprovisionnement (`gb_private.reappro`, extrait de `gb_reappro`).
- Fonction edge `gesco-rapport` ; module partagé `_shared/mail.ts` (Resend ou Gmail) utilisé aussi par `gesco-factures`.
- Migrations 040 et 040b ; tâches `gesco-bilan-lundi` et `gesco-bilan-reprise`. Tests : scénario d'interface « Bilan » (32 au total), tests serveur du bilan (droits, formule, double demande).

## v4.31 — La caisse et la cuisine continuent sans réseau (6 décembre 2026)
- Caisse hors ligne : valider un versement (seuls les tickets affichés à la caissière y entrent), marquer la monnaie remise, refuser une annulation, vendre des entrées à la porte en espèces. Les ventes au comptoir l'étaient déjà.
- Cuisine hors ligne : plat commencé, prêt, sort d'un plat annulé ; la serveuse confirme aussi le retrait hors ligne.
- Tout est gardé sur l'appareil et envoyé dans l'ordre au retour du réseau ; un geste envoyé deux fois n'est compté qu'une fois.
- Restent en ligne seulement : bon de reliquat (code vérifiable) et Mobile Money ; l'écran l'explique.
- Migration 039 : `gb_remit` (tickets vus, identifiant de versement), `gb_door_sell` (identifiant d'entrée), `gb_change_given`, `gb_kitchen_step`, `gb_kitchen_decide` rejouables.
- Tests : 2 scénarios d'interface avec coupure simulée (31 au total), tests serveur des gestes rejoués.

## v4.30 — Code remis en ordre pour la reprise par un développeur (5 décembre 2026)
- Code source découpé en modules : `app/src/app/` (squelette, 8 feuilles de style, 37 modules JavaScript par domaine) et `app/src/console/`, assemblés par `app/build.py` ; pages générées identiques octet pour octet à la version précédente.
- Contrôle automatique du code (ESLint) sur l'application, la console et les fonctions edge, au CI ; erreurs affichées avec le fichier source et la ligne (`dist/build-map.json`).
- `package.json` : outils aux versions figées, commandes `npm run build`, `lint`, `test`, `check`, `docs`.
- Documentation développeur : `docs/ARCHITECTURE.md`, `docs/CONTRIBUER.md`, `docs/base-de-donnees.md`, `docs/exploitation.md`, `docs/fonctionnement.md`, index SQL généré `docs/index-sql.md`, instantané complet du schéma `supabase/schema.sql`.
- Base durcie (migration 038) : `search_path` fixé sur 4 fonctions, fonctions de la console fermées au visiteur non connecté, droits de table du rôle anonyme retirés, droits par défaut resserrés pour les futures fonctions, 29 index sur les clés étrangères. Aucune alerte « WARN » de sécurité restante hors celles documentées.
- Tests serveur : droits du visiteur non connecté, RLS sur toutes les tables, `search_path` de toutes les fonctions à droits élevés.

## v4.29 — Reçus et factures d'abonnement
- Après chaque paiement validé (Notch Pay automatique ou transfert validé dans la console), le déclencheur différé `subscriptions_invoice` crée le document en fin de transaction : numéro sans trou par série et par année (`R-2026-0001` ; `TEST-…` pour les paiements de test, hors série), période exacte (ancienne date de fin gardée par `bars_keep_prev_until`), données figées (client, payeur, vendeur). Une erreur ne bloque jamais la validation du paiement (`facture_erreur` dans le journal, bouton « Créer le document » dans la console).
- Intitulé et préfixe réglables dans `platform_config.seller` (`titre` : « Reçu de paiement » tant que le régime fiscal de l'éditeur n'est pas professionnel, puis « Facture » ; `prefixe`). NIU de l'éditeur sur le document.
- Fonction `gesco-factures` (appelée par `pg_net`, en-tête `x-hook`) : PDF avec pdf-lib (`render.js`, même fichier inséré dans la démo par `build.py`), stockage privé `factures/<bar>/<numéro>.pdf`, envoi par Resend (secrets `RESEND_API_KEY`, `INVOICE_FROM`), reprise toutes les 10 minutes (`gesco-factures-reprise`). Signature et cachet de l'éditeur dans `factures/_bismo/` (privé, jamais dans le dépôt public).
- Destinataires : mail du PDG + « E-mail de facturation » facultatif (Réglages). Le directeur qui paie est indiqué sur le document. Lecture : PDG et directeur (Abonnement → Historique, « Reçu PDF »), console (PDF, renvoi). Conservation dix ans, même si le bar est supprimé (036d).
- Migrations 036, 036b, 036c, 036d.
- v4.29.1 : notification « reçu disponible » au PDG et à la personne qui a payé (037) ; envoi par Gmail en attendant un domaine (secret `GMAIL_APP_PASSWORD`, et `GMAIL_USER` si autre que l'adresse par défaut ; SMTP chiffré port 465, vérifié joignable depuis Supabase) ; Resend reste prioritaire dès que `RESEND_API_KEY` existe.

## v4.28 — Formules par type d'établissement
- Trois formules : **Snack-Bar** 10 000 (boissons : 1 caisse, 5 serveuses), **Snack-Restaurant** 20 000 (+ module Cuisine, 2 caisses, 10 serveuses, 2 cuisiniers, 1 directeur, paie, compta, paiement par numéro et QR automatique, imprimante, recettes au gramme), **Lounge** 35 000 (+ équipe illimitée, prix de nuit, réservations VIP, porte, bouteilles gardées, écran mural). Bêta et essai : tout est ouvert.
- Appliqué par le serveur (migrations 035 et 035b) : `gb_private.plan_tier`, `need_tier`, `opt_tier` ; `need_opt` vérifie aussi la formule ; `gb_bar_opts` refuse d'activer une option hors formule ; `check_staff_limit` réécrit ; contrôle ajouté dans la paie, la compta, `gb_admin_momo_start`, `gb_admin_momo_link_start`, `gb_kitchen_toggle` ; le déclencheur `bars_tier_guard` coupe la cuisine en passant à Snack-Bar. Prix centralisés dans `gb_private.plan_price`.
- Anciennes formules (simple, premium = niveau Snack-Bar ; gold = Snack-Restaurant) gardées jusqu'à leur date de fin.
- Écran : `tier()`, `gateS()` (la cuisine et le paiement par numéro sont coupés à l'affichage hors formule), carte « incluse à partir de… » pour Paie et Compta, options verrouillées avec « Voir la formule », trois cartes dans Abonnement.
- Pages légales mises à jour le 28 novembre 2026 : remboursement (paiement débité mais non activé, garantie de 7 jours sans essai gratuit préalable, formule de l'arrêt annuel avec exemple), conditions (nouvelles formules), confidentialité (données des clients du bar : ardoise, réservations, bouteilles gardées ; logo).

## v4.27 — Impression des tickets et options de cuisine
- Option « Imprimante de tickets » : addition (avant paiement) et reçu (après) sur imprimante thermique 58 mm. Trois modes par appareil (Mon espace / Réglages) : Bluetooth direct (Web Bluetooth, imprimantes BLE, Chrome Android ou ordinateur), appli RawBT (Android, toutes imprimantes Bluetooth, via `intent:` ESC/POS), impression du système. Texte sans accents (compatibilité des imprimantes bon marché), 32 colonnes.
- Écran mural de la cuisine et recettes au gramme deviennent des options (cachées par défaut, activables par le PDG). Une recette déjà saisie reste visible et appliquée.

## v4.26 — Lounge et boîte de nuit
- Options (migration 034) : **prix de nuit** (heure de début choisie, jusqu'à 6 h, prix par boisson dans Stock ; `gb_private.price_now` dans `gb_ticket_set_qty`), **réservations / tables VIP** (heure, personnes, table, minimum de consommation suivi sur le ticket ouvert par la serveuse), **entrées à la porte** (tarifs réglables, espèces dans le tiroir, annulation sous 15 min, total au rapport de clôture), **bouteilles gardées** au nom du client (étiquette, niveau, rendue).
- Catégories « Chicha » et « Cocktails », unités « chicha » et « tête ».
- Démo : soirée lounge préremplie (2 réservations, entrées, bouteille gardée, prix de nuit sur les bières).

## v4.25 — Emballages consignés (casiers et vides)
- Option du bar « Emballages consignés » (migration 033) : types d'emballage (nom, consigne par bouteille, bouteilles par casier, boissons liées).
- Vides théoriques = dernier comptage + bouteilles vendues ou ouvertes au verre depuis − vides rendus − casse (`gb_private.pack_theo`). Comptage avec écart chiffré (consigne perdue), retours au dépôt, casse.
- Bon de commande : « Vides rendus avec ce bon » (sur le message WhatsApp et le PDF), retirés automatiquement du stock de vides à la livraison (déclencheur `po_empties_out`).

## v4.24 — Ardoise (crédit client) et options du bar
- Réglages → « Options du bar » (PDG) : les fonctions s'activent selon l'établissement (`bars.opts.f_*`). Première option : l'ardoise.
- Ardoise (migration 032) : clients ouverts par le directeur ou le PDG (nom, WhatsApp, plafond, note) ; la serveuse demande « Mettre à l'ardoise » sur un ticket envoyé, la caisse valide ou refuse (notifications) ; au-delà du plafond, seuls le directeur et le PDG valident. Rubrique « Ardoise » : total dû, soldes avec jauge de plafond, remboursement (espèces → tiroir via un versement au nom de la caisse, ou Mobile Money), rappel WhatsApp prérempli, historique.
- Clôture : ventes à l'ardoise et remboursements du jour dans le rapport et le PDF.

## v4.23 — Production de la cuisine et coût matière
- Écran Cuisine : « Ma production du jour » (cuisinier) / « Production de la cuisine » (directeur, PDG) : plats sortis (prêts ou servis) par plat, valeur au prix du ticket, plats en cours, pertes.
- Carte « Coût matière » : courses du marché ÷ plats vendus (payés), du jour et des 7 derniers jours (`gb_kitchen_stats`, migration 031), repères 35 % / 45 %.

## v4.22 — Documents PDF : rapport de clôture et bon de commande
- PDF générés dans le téléphone (jsPDF 2.5.2 + AutoTable 3.8.4 hébergés dans `app/public/lib/`, gardés pour le hors-ligne ; repli cdnjs pour la démo) : en-tête avec logo, nom, raison sociale, NIU, ville et téléphone du bar, pied de page GesCo.
- Rapport de clôture : chiffres clés (ventes, espèces attendues et comptées, écart en couleur), résumé (boissons / plats, courses du tiroir…), par serveuse, plats vendus, relèves, pertes cuisine. Boutons « Envoyer le PDF sur WhatsApp » (partage du fichier sur téléphone ; sinon PDF enregistré + WhatsApp ouvert) et « Télécharger le PDF ».
- Bon de commande : tableau produits / quantités / casiers / case « Livré », prix habituels en option (indicatifs), cadres de signature et cachet.
- Le directeur a maintenant la rubrique Journée (rapports de clôture) ; la notification de clôture ouvre directement le rapport (`?tab=day&rapport=<id>`).
- Réglages → « Logo et en-tête des documents » (PDG) : logo réduit en PNG 320 px dans le stockage `produits`, téléphone des documents (migration 030 : `bars.logo_path`, `gb_bar_logo`, `opts.phone`).

## v4.21 — Rappel de versement des espèces
- Toutes les 5 minutes (pg_cron `gesco-rappel-versement` → `gb_private.remit_reminders()`, migration 029) : une serveuse qui garde des espèces encaissées non versées est prévenue après 20 min, la caisse après 45 min, le directeur (ou le PDG) après 90 min. Un seul rappel par niveau, il s'arrête dès le versement.
- Délais réglables par le PDG (Réglages → « Rappel de versement des espèces », `bars.opts`, `gb_bar_opts`), 0 coupe le rappel.
- Dans l'application : bandeau « Pensez à verser » chez la serveuse, durée affichée dans « Versements des serveuses » à la caisse.
- « Ma paie » n'apparaît dans Mon espace que si un salaire ou un paiement est enregistré pour la personne.

## v4.20 — La caissière suit l'argent des plats, courses payées avec le tiroir
- La caissière n'a plus l'écran Cuisine ni l'écran mural (le directeur et le PDG les gardent) ; ses tickets n'affichent plus l'avancement des plats.
- Nouvelle rubrique « Plats » (caissière, module Cuisine) : relevé du jour par plat (prix du ticket, quantité, montant), plats payés / reste à encaisser / total, contrôle cuisine–caisse (plats sortis et pas encore payés, avec serveuse et table), pertes au coût de revient. Sur ordinateur : colonne « Plats du jour ».
- Courses du marché dans Journée pour la caissière, avec le paiement « Tiroir de la caisse » : retiré des espèces attendues à la relève et à la clôture (migration 028, `expenses.method = 'tiroir'`, `gb_private.tiroir_out`).
- Rapport de clôture : ventes dont boissons / dont plats, tableau des plats vendus, courses payées avec le tiroir.
- Correction : en saisissant un montant (billet reçu, espèces comptées, prime, retenue, QR), le curseur revenait au début à chaque actualisation (« 00051 » au lieu de « 15000 »). Champs numériques passés en texte à clavier numérique.
- Correction : les tableaux des fenêtres (rapport de clôture « Par serveuse ») étaient écrasés à hauteur nulle sur téléphone.

## v4.19 — Photos des plats
- 36 photos d'assiettes (plats camerounais, plats de restaurant, accompagnements) générées pour GesCo, dans `app/public/produits/plat-*.webp` (384 px, WebP).
- Reconnues d'après le nom du plat (comme les bouteilles), affichées dans la prise de commande, l'écran Cuisine et le catalogue de plats (vignettes) ; un ingrédient ne prend jamais la photo d'un plat.
- Démo : 6 plats de plus (Ndolé, Eru, Plantain mûr frit, Spaghetti bolognaise, Steak frites, Burger maison) pour tester plats chauds et bières.

## v4.18 — Alertes et écran blanc
- **Erreurs hors réseau** : gardées sur l'appareil (20 au plus) et envoyées au retour du réseau.
- **Alertes de l'éditeur** : console → Réglages → « Alertes sur cet appareil ». Notification à chaque nouvelle erreur (ou erreur revenue après correction), application qui ne démarre pas, site en panne. 12 alertes par heure au plus. Abonnements séparés de ceux du personnel (`gb_private.admin_push`). Migration `027_alertes_editeur.sql`, fonction `gesco-push` (option `admins`).
- **Écran blanc** : une garde indépendante du code principal détecte un démarrage raté (bibliothèque non chargée, erreur au lancement, 25 s sans affichage), prévient l'éditeur et propose « Réessayer » / « Réparer l'application » (vide le cache et le service worker, garde les données locales).
- **Surveillance** (`.github/workflows/surveillance.yml`, `tests/surveillance.cjs`) : après chaque envoi, attend que la nouvelle version soit en ligne et vérifie qu'elle démarre ; toutes les 2 h, vérifie application, console, fonctions serveur et base. Panne → erreur « Surveillance du site » dans la console + alerte.

## v4.17 — Fiabilité : sauvegardes, tests, remontée des erreurs, confidentialité
- **Sauvegardes** (`.github/workflows/sauvegarde.yml`) : chaque nuit, copie complète (rôles, structure, données) chiffrée AES-256, gardée 30 jours comme artefact, puis restaurée dans une base vide pour la vérifier. À activer avec les secrets `SUPABASE_DB_URL` (Session pooler) et `BACKUP_PASSPHRASE`.
  Restaurer : télécharger l'artefact, `gpg -d gesco-sauvegarde.tar.gz.gpg > copie.tar.gz && tar -xzf copie.tar.gz`, puis
  `psql "<base cible>" --single-transaction -v ON_ERROR_STOP=1 -f copie/roles.sql -f copie/schema.sql -c "SET session_replication_role = replica" -f copie/data.sql`.
  Les fichiers du stockage (photos, preuves, pièces d'identité) ne sont pas dans cette copie.
- **Tests** (`.github/workflows/tests.yml`) : `node tests/ui.cjs` (15 scénarios sur la démo, chaque rôle, téléphone et ordinateur) et `tests/serveur.sql` (règles du serveur sur la vraie base, transaction annulée). Le CI vérifie aussi que `dist/` est à jour.
- **Erreurs** : les plantages de l'application et de la console remontent dans la console éditeur (onglet Erreurs), regroupés, effacés après 30 jours. Migration `026_remontee_erreurs.sql`.
- **Légal** : page `/confidentialite`, conditions générales mises à jour (paiement sur téléphone, suspension et réactivation).

## v4.16 — Suspension : motif, demande de réactivation avec preuves
- Console éditeur : motif de suspension affiché au bar (la « Note interne » reste privée) ; réactiver clôt la demande et prévient le bar ; pièces jointes visibles dans Assistance ; contact téléphone / WhatsApp affiché aux bars (Réglages).
- Écran « Accès suspendu » : motif, date ; PDG et directeur envoient la demande de réactivation (message, jusqu'à 5 photos ou PDF dans le stockage privé `preuves`, numéro WhatsApp), suivent la réponse de BISMO Agency sur le même écran ; boutons Appeler / WhatsApp. L'application se rouvre seule après réactivation.
- Notifications bloquées : bouton « Débloquer les notifications » avec les étapes selon l'appareil.
- Migration `025_reactivation_suspension.sql`.

## v4.15 — Formule test cachée
- `bars.sub_test_price` (réglé par l'éditeur en SQL uniquement, 100 à 5 000 FCFA) : le paiement sur téléphone facture ce montant pour 1 mois de la formule choisie ; le transfert et les autres durées sont masqués.
- Après un paiement réussi, le prix de test s'efface tout seul. Les paiements test sont marqués « test » dans l'historique et le journal de l'éditeur.
- Activé pour Bring win (200 FCFA). Migration `024_formule_test_cachee.sql`.

## v4.14 — Commande close après paiement, chacun son rôle en cuisine
- Une commande payée est close : plus de réouverture (même client ou même table → nouveau ticket). Erreur de saisie : la caisse supprime le ticket (trace au journal).
- Après l'envoi, le ticket n'affiche que les articles choisis ; « + Ajouter ou corriger un article » rouvre le catalogue tant que la commande n'est pas payée.
- Seul le cuisinier fait avancer les bons (Commencer, Prêt, plat gardé, décision sur un plat annulé). Caisse et direction voient la cuisine en direct, sans agir. La serveuse (ou la cheffe de salle) confirme le retrait.
- La caisse confirme toujours les paiements Mobile Money par QR des serveuses.
- Migration `023_roles_cuisine_commande_close.sql`.

## v4.13 — Notifications push (application fermée)
- Abonnement Web Push par appareil (`push_subscriptions`, `gb_push_register` / `gb_push_unregister`), clés VAPID créées et gardées côté serveur (`gb_private.push_config`), fonction `gesco-push`.
- Déclencheurs en base (pg_net) : nouvelle commande, annulation demandée, Mobile Money à vérifier, commande validée, table confiée, bon cuisine, plat gardé disponible, plat prêt, plat à décider, demande de permission, relève de caisse, journée clôturée. Jamais à la personne qui fait l'action.
- Toucher la notification ouvre la bonne rubrique ; application rouverte après plus d'une minute : PIN ou empreinte. Déconnexion = désabonnement de l'appareil. Migration 022.

## v4.12 — Écran mural cuisine, plat gardé au choix, tablettes et Windows
- Plat gardé : plus de reprise automatique ; la nouvelle commande arrive en « À préparer » avec l'alerte ♻ et le bouton « Servir le plat gardé » (`gb_kitchen_reuse`, migration 021) ; notification au cuisinier et à la caisse.
- Écran mural (KDS) : plein écran, gros caractères, horloge, son, jamais verrouillé, verrou d'écran (Wake Lock), mémorisé sur l'appareil (`?kds=1`). Téléphone du cuisinier : onglets À préparer / En cours / Prêts.
- Responsive : poste caisse dès 900 px (tablette paysage, 2 colonnes), ordinateur et grand écran (3 colonnes) ; vérifié de 360 à 1920 px pour les 5 rôles.
- Windows : application installable (PWA) via Edge / Chrome, bouton « Installer GesCo sur cet appareil » dans le menu, manifeste sans blocage en portrait, raccourcis (Commandes, Écran mural cuisine, Planning).

## v4.11 — Salle, relève jour / nuit, cuisine réaliste, poste caisse
- Cheffe de salle (`staff.head`, `gb_staff_head`) : voit toutes les tables (RLS élargie), prend ou confie une table (`gb_ticket_transfer`, les bons cuisine suivent). Badge ★ partout, bandeau « Cheffe de salle » côté caisse, direction et serveuses.
- Relève de caisse (`cash_handovers`, `gb_handover`, `gb_handover_confirm`) : bilan par service dans la même journée, confirmation par la caissière suivante, services repris dans la clôture. Départ d'une serveuse bloqué tant qu'il reste une table ouverte ou de l'argent non versé (`gb_clock_out`).
- Planning automatique : mode deux équipes (heure de relève, serveuses de jour / de nuit, alternance hebdomadaire).
- Cuisine : un plat commencé puis annulé passe « à décider » → revendre (repris automatiquement par la commande suivante du même plat, 6 h max), repas du personnel ou perte (`gb_kitchen_decide`) ; pertes dans la clôture. Courses du marché (`gb_market_add/list/delete`, dépenses « Courses du marché »), recette facultative, prix de revient estimé, catalogue de 35 plats.
- Poste caisse (écran ≥ 1200 px) : menu latéral, Commandes en 3 colonnes avec la cuisine en direct, raccourcis clavier.
- Migration 020.

## v4.10 — Planning intelligent
- Planning → « Générer la semaine automatiquement » (directeur, PDG) : horaires d'ouverture par jour (ou fermé), serveuses par jour proposées selon l'affluence réelle des 8 dernières semaines (`gb_plan_load`), 1 ou 2 repos par employé, équipe d'ouverture / de fermeture pour les soirées de plus de 9 h.
- Repos tournants et équitables (pas le même jour que la semaine d'avant, de préférence les jours calmes, directeur / caisse / cuisine pas de repos le même jour), permissions accordées respectées, une personne à la caisse et en cuisine chaque jour d'ouverture ; points à surveiller affichés.
- Aperçu avant d'appliquer ; enregistrement en une fois (`gb_shift_bulk`, réglages gardés dans `bars.plan_cfg`) ; chaque case reste modifiable.
- Mise à jour automatique de l'application et ouverture sur le premier onglet de chaque rôle.

## v4.9 — Module Cuisine (inclus à partir de Snack Gold)
- Activation par le PDG (Réglages). Plats = catégorie « Cuisine » ou unité plat/portion. Rôle « Cuisine » (Équipe), écran Cuisine en 3 colonnes (À préparer / En préparation / Prêts), bon numéroté, bande à la couleur de la serveuse, minuteur (rouge après 15 min). Caisse, directeur et PDG voient aussi l'écran.
- « Prêt » ne prévient que la serveuse de la table ; elle confirme « Je l'ai récupéré » sur son ticket.
- Recettes (Stock → plat → Recette) : ingrédients (catégorie « Ingrédients », unités g / ml / pièce) déduits à l'envoi, rendus si le plat est annulé avant d'être commencé ; un plat commencé ne peut plus être retiré par la serveuse. Le prix d'achat du plat = coût de la recette (marge affichée).
- Réapprovisionnement : les plats en sont exclus ; les ingrédients y entrent avec la consommation de la cuisine.
- Migrations 018 (`kitchen_orders`, `recipes`, `gb_kitchen_step`, `gb_kitchen_toggle`, `gb_recipe_set`, tickets réécrits) et 019.

## v4.8 — Réapprovisionnement intelligent et bons de commande
- Stock (caisse, PDG) : rythme de vente réel des 14 derniers jours (verres convertis en bouteilles), stock comptoir + bouteilles chez les serveuses → jours restants, niveau (Urgent / Bientôt / À prévoir), quantité conseillée arrondie au casier ou au pack, pour tenir 3, 7 ou 14 jours.
- Bon de commande : enregistré (`purchase_orders`), envoyé au dépôt sur WhatsApp ; « Livraison reçue » met le stock et le prix d'achat à jour automatiquement (mouvements « appro »).
- Pastille « Urgent » sur l'onglet Stock, recalcul toutes les 10 minutes. Migration 016 : `gb_reappro`, `gb_po_create`, `gb_po_receive`, `gb_po_cancel`.
- Règles par produit (migration 017) : stock minimum et taille du casier/pack, alerte rouge sous la moitié du minimum.

## v4.7 — Cartes visuelles des boissons
- Prise de commande en cartes : photo de la bouteille, catégories défilantes, recherche, toucher = +1 avec animation (rebond, badge, « +1 », vibration), bouton − sur la carte, résumé du ticket en pastilles.
- Photothèque GesCo (`app/public/produits/*.webp`, 19 photos détourées et améliorées) + bouteilles dessinées (Beaufort, Isenbeck, Tangui, Supermont, Opur, Fanta…) ; reconnaissance automatique d'après le nom du produit.
- Stock → vignette du produit : choisir une photo de la photothèque ou prendre une photo (réduite en WebP 480 px sur le téléphone, stockage public `produits/<bar>/…`).
- Migration 015 : `products.image`, `gb_product_image`, compartiment `produits`.

## v4.6 — Console éditeur modernisée et installable
- Nouveau design sombre (thème clair au choix) : accueil avec revenu mensuel, liste « À traiter », indicateurs à icônes, graphiques, classement des bars.
- Sur téléphone : barre d’onglets en bas (Accueil, Paiements, Assistance, Bars, Plus), tableaux affichés en fiches, journal en fil chronologique.
- Application installable « GesCo Console » (manifeste `console.webmanifest`, icônes `console-*.png`, portée `/console`).
- Connexion rapide propre à l’appareil : code à 4 chiffres (haché PBKDF2 en local) et empreinte (WebAuthn), demandés à l’ouverture et après 1 minute d’inactivité ; 5 erreurs → déconnexion et mot de passe obligatoire.

## v4.5 · QR de paiement vivant
- Paiement QR : anneau animé et « En attente de validation » tant que le paiement n'est pas confirmé ; à la confirmation, feux d'artifice et « Commande payée ! » clignotant, vibration et son.
- Bar avec clé Notch Pay : le QR encode un lien de paiement Notch Pay (action `momo_link`), le statut est vérifié toutes les 3,5 s et le ticket passe payé tout seul (montant contrôlé). Sans clé : QR USSD marchand, la célébration s'affiche quand la caisse confirme.
- Migration `014_qr_paiement_automatique.sql`.

## v4.4 · Abonnement payé en direct (Notch Pay de l'éditeur)
- Rubrique Abonnement → « Sur mon téléphone » : le PDG saisit son numéro, reçoit la demande Mobile Money, tape son code secret ; la formule s'active automatiquement (vérification du statut et du montant chez Notch Pay). Le transfert avec preuve reste disponible.
- Activation : secret Supabase `NOTCHPAY_SUB_KEY` (clé publique Notch Pay, sandbox pour tester puis production) + console → Réglages → « Paiement direct des abonnements ».
- Migration `013_abonnement_notchpay.sql`. Une demande non validée expire après 15 minutes.

## v4.3 · Essai gratuit et avis
- Formule **Essai gratuit** (`essai`) : toutes les fonctions jusqu'à la date de fin, puis blocage automatique (3 jours de grâce) tant qu'aucune formule n'est payée. Un paiement pendant l'essai démarre à la fin de l'essai.
- Console → Bars → fiche : boutons « Essai gratuit 14 / 30 jours dès aujourd'hui ». Console → Réglages → « Nouveaux bars » : essai automatique de N jours à l'inscription (sinon bêta illimitée).
- **Avis** : invitation automatique après 2 semaines d’utilisation (« Plus tard » = 3 jours, « Non merci » = 2 mois, puis tous les 2 mois). Menu de l'application → « Donner mon avis » (étoiles, sujets, message ; possible même bloqué ; 5 par jour et par personne). Console → rubrique **Avis** : note moyenne, répartition, sujets, filtres.
- Migrations `011_essai_gratuit.sql`, `012_avis.sql` (+ message de blocage spécifique à l'essai).
- À déployer avec l'activation de l'assistant : `kb.ts` mis à jour (essai, avis).

## v4.2 · Assistant IA d'assistance
- Bouton « Aide » (en-tête, menu, écran de connexion, écran bloqué) : fenêtre de discussion avec suggestions selon le rôle.
- Réponses par Claude (modèle `claude-haiku-5-5`) via l'action `assist` de la fonction `gesco-admin`, avec la base de connaissances `kb.ts` et le contexte du bar (formule, blocage, paiement en vérification…).
- L'assistant ne fait aucune action et ne demande jamais de PIN ni de code secret. S'il ne peut pas régler le problème, il transmet à BISMO Agency (outil `transmettre_a_bismo`) : la discussion apparaît dans la console, rubrique **Assistance**, avec un résumé et l'urgence. La réponse de BISMO s'affiche dans la fenêtre d'aide du client.
- Quotas journaliers par utilisateur et par visiteur ; migration `010_assistance_ia.sql`.
- Activation : ajouter le secret `ANTHROPIC_API_KEY` dans Supabase → Edge Functions → Secrets. Sans clé, la fenêtre indique que l'assistant n'est pas encore activé.

## v4 · Console éditeur (BISMO Agency)

- Adresse : `/console.html` sur le site. Première connexion : e-mail, mot de passe choisi et code d'installation à usage unique (table `gb_private.platform_setup`).
- Vue d'ensemble (revenu mensuel récurrent, encaissements, bars actifs, inscriptions), validation des paiements avec la capture du SMS, fiche de chaque bar (formule, date de fin, mois offerts, suspension, identité légale), réglages des numéros de réception, journal.
- Blocage automatique 3 jours après la fin de l'abonnement (sauf activation provisoire de 72 h) ; le PDG et le directeur gardent l'accès à « Abonnement » pour renouveler. Suspension manuelle possible.
- Limites des formules appliquées par le serveur : voir v4.28.

## v3.2 · Paiements et abonnement

- **QR de paiement (serveuse)** : le PDG saisit ses codes marchands Orange Money / MTN MoMo (Réglages → Paiements). Le QR, animé, contient le code USSD avec le montant du ticket (`tel:` + USSD). Les modèles USSD sont modifiables : vérifiez-les auprès de l'opérateur.
- **Paiement par numéro** : via un compte marchand Notch Pay (clé publique saisie par le PDG, gardée côté serveur dans `gb_private.pay_keys`). La fonction `gesco-admin` (actions `momo_push`, `momo_status`) envoie la demande ; le client valide sur son téléphone ; le ticket passe « payé » automatiquement.
- **Permissions** : serveuses et caisse → directeur ; directeur → PDG ; personne ne valide sa propre demande.
- **Abonnement** (directeur et PDG) : Snack-Bar 10 000, Snack-Restaurant 20 000, Lounge 35 000 FCFA/mois (voir v4.28) ; 12 mois = 10 payés. Le codes marchands de BISMO Agency se règlent dans `public.platform_config`. Validation d'un paiement : `select public.gb_admin_sub_validate('<id>', true);` (service role).
