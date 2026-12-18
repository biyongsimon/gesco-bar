# Fonctionnement de GesCo Bar

Ce que fait le logiciel, pour qui, et les règles qu'il applique. Pour le code, voir [ARCHITECTURE.md](ARCHITECTURE.md).

GesCo Bar est un logiciel par abonnement pour les bars, snacks, restaurants et lounges du Cameroun : tickets par serveuse, envoi à la caisse, encaissement espèces et Mobile Money, reliquats et bons vérifiables, stock général et bouteilles en main, cuisine, équipe, paie, comptabilité, clôture de journée. Chaque établissement ne voit que ses propres données.

## Formules

| Formule | Prix mensuel | Pour qui | Contenu |
|---|---|---|---|
| Snack-Bar | 10 000 FCFA | boissons, sans cuisine | 1 caisse, 5 serveuses, pas de directeur ; tickets, caisse, impression, stock, clôture, ventes et versements par serveuse, ardoise, emballages, planning, présences |
| Snack-Restaurant | 20 000 FCFA | boissons + cuisine | tout Snack-Bar + module Cuisine et argent du marché, 2 caisses, 10 serveuses, 2 cuisiniers, 1 directeur, contrôle anti-vol, bilan du lundi, agent WhatsApp, bon de livraison en photo, plusieurs établissements, paie, compta, paiement par numéro et QR automatique, recettes au gramme |
| Lounge | 35 000 FCFA | lounge, boîte de nuit | équipe illimitée, prix de nuit, réservations VIP, entrées à la porte, bouteilles gardées, écran mural du cuisinier |

Chaque formule contient celle du dessous ; une formule ne donne jamais les fonctions de la formule supérieure (cadenas « inclus à partir de… » à l'écran, refus côté serveur). 12 mois payés d'un coup = 10 mois facturés. Bêta et essai gratuit : tout est ouvert jusqu'à la date de fin. Les limites sont appliquées par le serveur.

## Rôles

| Rôle | Ce qu'il fait |
|---|---|
| **PDG** (créateur du bar) | Accueil d'ensemble, établissements, bilan, contrôle, paie (salaires, primes, retenues, fiches de paie), compta, revenus, réglages et identité légale, abonnement (lui seul paie) ; nomme le directeur. Pas d'écran Cuisine ni de saisie des courses. En Snack-Bar (sans directeur), il gère aussi équipe, planning et présences |
| **Directeur** (gérant, Snack-Restaurant et plus) | Supervision des commandes (prises et servies, retards de service), suivi de la cuisine, contrôle, stock (inventaire, commandes aux fournisseurs, bon de livraison en photo), présences, retards, absences, permissions, planning (téléchargeable en image et partageable sur WhatsApp), ajout des caissières, serveuses et cuisiniers. Ne valide aucun paiement, ne paie pas l'abonnement |
| **Caisse** | Commandes en direct, versements, Mobile Money, reliquats, bons, stock, inventaire, approvisionnement, vente au comptoir, argent du marché remis au cuisinier puis monnaie reçue, clôture de journée |
| **Serveuse** | Ses tickets, « commande servie », son planning, pointage, demandes de permission, ses fiches de paie |
| **Cuisine** (module Cuisine, Snack-Restaurant et plus) | Écran des bons de cuisine : à préparer, en préparation, prêts ; plats annulés ; courses du marché sur l'argent reçu de la caisse ; son planning, pointage |

Chaque espace a une barre de navigation en bas, un menu complet et une recherche (clients, tickets, boissons, employés, bons). Le planning est visible par tout le monde.

Démo : code DEMO ; PIN serveuses 1111 / 2222 / 3333, caisse 0000, directeur 5555, PDG 9999, cuisinier (Paul) 4444.

## Carte des produits

Chaque bar construit sa propre carte (onglet Stock) : bières, vins rouges, blancs et rosés, champagnes, spiritueux, liqueurs, sucreries, cuisine… La catégorie est libre.
- **Unité de vente** : bouteille, verre, canette, demi-bouteille, carafe, plat, portion, pièce.
- **Vente au verre** : un verre est rattaché à une bouteille (ex. 1 bouteille de J&B = 15 verres). Le bouton « Ouvrir une bouteille » retire 1 bouteille du stock et ajoute les verres.
- **Seuil d'alerte par produit** : 2 bouteilles pour un whisky, 12 pour une bière, etc.

## Règles métier (appliquées par le serveur)

- Toutes les écritures passent par des fonctions `gb_*` qui vérifient le rôle ; les tables sont en lecture seule pour l'application.
- Ticket : brouillon → envoyé → encaissé (serveuse) → payé (validé par la caisse). Un ticket encaissé est verrouillé ; seule la caisse peut le rouvrir.
- Suppression : la serveuse supprime un brouillon ; après envoi, elle demande l'annulation et la caisse accepte ou refuse.
- Toute correction après envoi, suppression, réouverture, versement, bon et réglage est écrite dans le journal d'audit.
- Journée de service : les ventes après minuit comptent sur la veille jusqu'à 6 h (heure de Douala).
- Connexion PIN : 5 erreurs bloquent le compte 5 minutes.
- Menu du jour (`daily_menu`, migration 047) : composé par le cuisinier seul (`gb_menu_set`, `gb_menu_copy`, `gb_menu_clear`). Sans menu posé pour la journée, tous les plats se commandent. Avec un menu : `gb_ticket_set_qty` refuse un plat absent, épuisé, ou au-delà des portions restantes (portions commandées = plats des tickets non annulés de la journée, verrou sur la ligne du menu). Le service en cours (heures `bars.opts.menu_h`) ne filtre que l'affichage.
- Vente au comptoir : la caisse peut servir un client elle-même ; le stock général et la caisse sont mis à jour tout de suite, sans versement.
- Hors ligne : l'application s'ouvre avec les dernières données connues ; les gestes de la serveuse (ticket, quantités, envoi, encaissement) sont mis en file et envoyés au retour du réseau, sans doublon.

## Avant l'ouverture commerciale

1. Passer Supabase en offre payante (l'offre gratuite met le projet en pause après une semaine sans activité et n'a pas de sauvegarde automatique ; la sauvegarde GitHub la remplace en attendant).
2. Domaine d'envoi pour les e-mails (Resend) ; en attendant, envoi par Gmail (secret `GMAIL_APP_PASSWORD`).
3. Protection de l'inscription par captcha (Cloudflare Turnstile) avant la promotion publique.
4. Tester l'installation et l'usage sur un téléphone Android d'entrée de gamme, en conditions réelles, dans un vrai bar.
5. Changement de régime fiscal de l'éditeur : passer les reçus en « Facture » (voir [exploitation.md](exploitation.md)).
