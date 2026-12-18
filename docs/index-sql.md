# Index SQL (généré)

Fichier produit par `python3 tools/index_sql.py` à partir de `supabase/migrations/`. Ne pas modifier à la main.
Pour lire le code actuel et exact d'une fonction : `supabase/schema.sql` (instantané complet de la base),
ou la **dernière** migration indiquée ci-dessous, ou dans la base `select pg_get_functiondef('public.gb_xxx'::regproc);`.
Un astérisque (*) signale une modification par injection (la migration retouche le texte existant de la fonction
au lieu de le réécrire en entier) : le texte exact se lit alors dans la base.

## Migrations

| Fichier | Objet |
|---|---|
| `001_gesco_bar.sql` | GesCo Bar · schéma multi-bars (SaaS B2B) |
| `002_carte_comptoir.sql` | GesCo Bar · v2 : carte libre (vins, spiritueux, vente au verre) et ventes au comptoir par la caisse |
| `003_seuil_stock.sql` | GesCo Bar · v2.1 : seuil d'alerte de stock par produit (une cave à vin n'a pas le même rythme qu'un casier de bière) |
| `004_controle_caisse_identite.sql` | GesCo Bar · v2.2 (appliquée dans Supabase sous le nom « controle_caisse_identite_bar ») |
| `005_comptabilite.sql` | GesCo Bar · v2.3 (appliquée dans Supabase sous le nom « comptabilite_mensuelle ») |
| `006_roles_planning_presence_paie.sql` | GesCo Bar · v3 : PDG, Directeur, Caissière, Serveuse ; planning, présences, permissions, paie, suivi du service |
| `007_paiements_qr_abonnement.sql` | GesCo Bar · v3.2 : permissions hiérarchiques, paiement marchand (QR + demande par numéro), abonnements |
| `008_souscription_numero_personnel.sql` | GesCo Bar · v3.3 : souscription par transfert sur le numéro personnel de BISMO Agency |
| `009_espace_editeur.sql` | GesCo Bar · v4 : espace éditeur BISMO Agency, blocage à l'expiration, limites des formules |
| `010_assistance_ia.sql` | 010 : Assistant IA d'assistance (fils de discussion, quota, contexte du bar, console éditeur) |
| `011_essai_gratuit.sql` | 011 : formule « Essai gratuit » (durée limitée, toutes fonctions, blocage automatique à la fin) |
| `011b_essai_message_blocage.sql` |  |
| `012_avis.sql` | 012 : espace Avis (chaque membre de l'équipe note le logiciel et donne son point de vue ; lecture dans la console éditeur) |
| `013_abonnement_notchpay.sql` | 013 : paiement direct des abonnements par Mobile Money via le compte Notch Pay de l'éditeur |
| `014_qr_paiement_automatique.sql` | 014 : QR de paiement automatique (lien de paiement Notch Pay du bar) : le ticket passe « payé » tout seul dès que le client valide |
| `015_photos_produits.sql` | 015 · Photos des produits : image de la photothèque GesCo (« c:castel ») ou photo prise par le bar (stockage « produits ») |
| `016_reappro_bons_commande.sql` | 016 · Réapprovisionnement intelligent et bons de commande |
| `017_regles_reappro.sql` | 017 · Règles de réapprovisionnement par produit : stock minimum à garder et taille du casier/pack |
| `018_module_cuisine.sql` | 018 · Module Cuisine (inclus à partir de Snack Gold) |
| `019_cuisine_reappro_planning_auto.sql` | 019 : plats hors réapprovisionnement (leurs ingrédients comptent), coût des plats par la recette, planning automatique |
| `020_cheffe_releve_cuisine_marche.sql` | 020 : cheffe de salle et transfert de tables, relève de caisse (jour / nuit), plats annulés après préparation |
| `021_cuisine_plat_garde_au_choix.sql` | 021 : le plat gardé n'est plus repris automatiquement ; le cuisinier est alerté et choisit « Servir le plat gardé ». |
| `022_notifications_push.sql` | 022 : vraies notifications push (application fermée) : abonnements par appareil, envoi par le serveur à chaque événement |
| `023_roles_cuisine_commande_close.sql` | 023 : chacun son rôle en cuisine (seul le cuisinier commence, termine, sert un plat gardé ou décide d'un plat annulé ; |
| `024_formule_test_cachee.sql` | 024 : formule test cachée. Un prix de test réglé par l'éditeur (SQL uniquement) pour un bar précis : |
| `025_reactivation_suspension.sql` | 025 : bar suspendu → motif visible, demande de réactivation à BISMO Agency avec preuves (photos, PDF), |
| `026_remontee_erreurs.sql` | 026 : remontée des erreurs de l'application (téléphones, ordinateurs, console) vers la console éditeur. |
| `027_alertes_editeur.sql` | 027 : alertes de l'éditeur (BISMO Agency) sur son téléphone ou son ordinateur, même console fermée : |
| `028_caisse_plats_tiroir.sql` | 028 : la caissière ne suit plus la cuisine, elle suit l'argent des plats. |
| `029_rappel_versement.sql` | 029 : rappel automatique de versement des espèces (application fermée comprise). |
| `030_logo_rapport_pdf.sql` | 030 : logo du snack (en-tête des PDF : rapport de clôture, bon de commande), téléphone affiché sur les documents, |
| `031_production_cuisine.sql` | 031 : production de la cuisine et coût matière, jour par jour (cuisinier, directeur, PDG). |
| `032_ardoise.sql` | 032 : ardoise (crédit client) et options du bar. |
| `033_emballages.sql` | 033 : emballages consignés (casiers et bouteilles vides). |
| `034_lounge.sql` | 034 : fonctions lounge et boîte de nuit (chacune activable dans Options du bar). |
| `035_formules_par_etablissement.sql` | 035 : formules par type d'établissement, appliquées par le serveur. |
| `035b_formule_qr_auto.sql` | 035b : le QR automatique Notch Pay (paiement confirmé tout seul) suit la même règle que le paiement par numéro : Snack-Restaurant et plus. |
| `036_factures.sql` | 036 : facture automatique après chaque abonnement payé ou renouvelé. |
| `036b_titre_document.sql` | 036b : intitulé du document réglable (« Reçu de paiement » tant que le régime fiscal du vendeur n'est pas professionnel, puis « Facture ») |
| `036c_factures_images.sql` | 036c : la signature et le cachet de l'éditeur sont gardés dans le stockage privé « factures » (dossier _bismo), jamais sur le site public. |
| `036d_factures_conservation.sql` | 036d : un reçu ou une facture se conserve dix ans (pièce comptable), même si le bar ou le paiement est supprimé. |
| `037_recu_notification.sql` | 037 : dès que le reçu PDF est prêt, notification au PDG (et à la personne qui a payé, si c'est le directeur), |
| `038_durcissement.sql` | 038 · Durcissement (audit du 5 décembre 2026, conseils de sécurité et de performance Supabase) |
| `039_hors_ligne_caisse_cuisine.sql` | 039 · Caisse et cuisine hors ligne : gestes rejouables sans doublon |
| `040_bilan_semaine.sql` | 040 · Bilan intelligent de la semaine pour le PDG |
| `040b_bilan_correctif.sql` | 040b · Correctif de la migration 040 : dans week_stats, l'alias de sous-requête « x » entrait en conflit avec la |
| `041_bon_livraison_photo.sql` | 041 · Bon de livraison en photo. |
| `042_vigilance.sql` | 042 · Contrôle : indicateurs de vigilance par serveuse et anomalies du bar. |
| `043_multi_etablissements.sql` | 043 · Plusieurs établissements pour un même patron. |
| `044_whatsapp.sql` | 044 · Agent WhatsApp de GesCo, sur le numéro de BISMO Agency (coexistence avec l'application WhatsApp Business). |
| `044b_whatsapp_interrupteur.sql` | 044b · Interrupteur de l'agent WhatsApp : « Relier mon WhatsApp » n'apparaît dans GesCo qu'une fois le numéro branché |
| `045_roles_formules_marche.sql` | 045 · Chaque outil chez la bonne personne, chaque fonction dans la bonne formule (v4.37) |
| `046_console_sante_ia.sql` | 046 · Console éditeur (v4.38) : état de l'IA, répartition par formule et conversion des essais, santé de chaque bar |
| `047_menu_du_jour.sql` | 047 · Menu du jour |

## Tables (58)

| Table | Créée dans | Dernière modification de la définition |
|---|---|---|
| `gb_private.admin_alerts` | 027_alertes_editeur | 027_alertes_editeur |
| `gb_private.admin_push` | 027_alertes_editeur | 027_alertes_editeur |
| `gb_private.ai_health` | 046_console_sante_ia | 046_console_sante_ia |
| `gb_private.assist_usage` | 010_assistance_ia | 010_assistance_ia |
| `gb_private.invoice_counters` | 036_factures | 036b_titre_document |
| `gb_private.pay_keys` | 007_paiements_qr_abonnement | 007_paiements_qr_abonnement |
| `gb_private.platform_admins` | 009_espace_editeur | 009_espace_editeur |
| `gb_private.platform_setup` | 009_espace_editeur | 009_espace_editeur |
| `gb_private.push_config` | 022_notifications_push | 022_notifications_push |
| `gb_private.remit_alerts` | 029_rappel_versement | 029_rappel_versement |
| `gb_private.staff_pins` | 001_gesco_bar | 001_gesco_bar |
| `public.attendance` | 006_roles_planning_presence_paie | 006_roles_planning_presence_paie |
| `public.audit_log` | 001_gesco_bar | 001_gesco_bar |
| `public.bar_groups` | 043_multi_etablissements | 043_multi_etablissements |
| `public.bars` | 001_gesco_bar | 001_gesco_bar |
| `public.cash_handovers` | 020_cheffe_releve_cuisine_marche | 020_cheffe_releve_cuisine_marche |
| `public.client_errors` | 026_remontee_erreurs | 026_remontee_erreurs |
| `public.credit_clients` | 032_ardoise | 032_ardoise |
| `public.credit_moves` | 032_ardoise | 032_ardoise |
| `public.daily_menu` | 047_menu_du_jour | 047_menu_du_jour |
| `public.delivery_scans` | 041_bon_livraison_photo | 041_bon_livraison_photo |
| `public.door_entries` | 034_lounge | 034_lounge |
| `public.feedback` | 012_avis | 012_avis |
| `public.holdings` | 001_gesco_bar | 001_gesco_bar |
| `public.invoices` | 036_factures | 036_factures |
| `public.kept_bottles` | 034_lounge | 034_lounge |
| `public.kitchen_orders` | 018_module_cuisine | 018_module_cuisine |
| `public.leave_requests` | 006_roles_planning_presence_paie | 006_roles_planning_presence_paie |
| `public.market_advances` | 045_roles_formules_marche | 045_roles_formules_marche |
| `public.momo_requests` | 007_paiements_qr_abonnement | 007_paiements_qr_abonnement |
| `public.packaging_moves` | 033_emballages | 033_emballages |
| `public.packagings` | 033_emballages | 033_emballages |
| `public.payroll` | 006_roles_planning_presence_paie | 006_roles_planning_presence_paie |
| `public.platform_config` | 007_paiements_qr_abonnement | 007_paiements_qr_abonnement |
| `public.platform_log` | 009_espace_editeur | 009_espace_editeur |
| `public.products` | 001_gesco_bar | 001_gesco_bar |
| `public.purchase_orders` | 016_reappro_bons_commande | 016_reappro_bons_commande |
| `public.push_subscriptions` | 022_notifications_push | 022_notifications_push |
| `public.recipes` | 018_module_cuisine | 018_module_cuisine |
| `public.remittances` | 001_gesco_bar | 001_gesco_bar |
| `public.reservations` | 034_lounge | 034_lounge |
| `public.service_days` | 001_gesco_bar | 001_gesco_bar |
| `public.shifts` | 006_roles_planning_presence_paie | 006_roles_planning_presence_paie |
| `public.staff` | 001_gesco_bar | 001_gesco_bar |
| `public.staff_salaries` | 006_roles_planning_presence_paie | 006_roles_planning_presence_paie |
| `public.stock_moves` | 001_gesco_bar | 001_gesco_bar |
| `public.subscriptions` | 007_paiements_qr_abonnement | 007_paiements_qr_abonnement |
| `public.support_messages` | 010_assistance_ia | 010_assistance_ia |
| `public.support_threads` | 010_assistance_ia | 010_assistance_ia |
| `public.ticket_items` | 001_gesco_bar | 001_gesco_bar |
| `public.tickets` | 001_gesco_bar | 001_gesco_bar |
| `public.vouchers` | 001_gesco_bar | 001_gesco_bar |
| `public.wa_contacts` | 044_whatsapp | 044_whatsapp |
| `public.wa_link_codes` | 044_whatsapp | 044_whatsapp |
| `public.wa_links` | 044_whatsapp | 044_whatsapp |
| `public.wa_messages` | 044_whatsapp | 044_whatsapp |
| `public.wa_outbox` | 044_whatsapp | 044_whatsapp |
| `public.weekly_reports` | 040_bilan_semaine | 040_bilan_semaine |

## Fonctions (252)

### API de l'application (appelées par B.rpc, contrôle du rôle à l'intérieur) (101)

| Fonction | Créée dans | Dernière version dans |
|---|---|---|
| `public.gb_appro` | 001_gesco_bar | 001_gesco_bar |
| `public.gb_attendance_set` | 006_roles_planning_presence_paie | 006_roles_planning_presence_paie |
| `public.gb_bar_logo` | 030_logo_rapport_pdf | 030_logo_rapport_pdf |
| `public.gb_bar_opts` | 029_rappel_versement | 036_factures * |
| `public.gb_bar_update` | 001_gesco_bar | 001_gesco_bar |
| `public.gb_bl_apply` | 041_bon_livraison_photo | 041_bon_livraison_photo |
| `public.gb_bl_link_po` | 041_bon_livraison_photo | 041_bon_livraison_photo |
| `public.gb_bl_start` | 041_bon_livraison_photo | 041_bon_livraison_photo |
| `public.gb_change_given` | 001_gesco_bar | 039_hors_ligne_caisse_cuisine |
| `public.gb_clock_in` | 006_roles_planning_presence_paie | 006_roles_planning_presence_paie |
| `public.gb_clock_out` | 006_roles_planning_presence_paie | 020_cheffe_releve_cuisine_marche |
| `public.gb_credit_client_save` | 032_ardoise | 032_ardoise |
| `public.gb_credit_history` | 032_ardoise | 032_ardoise |
| `public.gb_credit_list` | 032_ardoise | 032_ardoise |
| `public.gb_credit_repay` | 032_ardoise | 032_ardoise |
| `public.gb_credit_validate` | 032_ardoise | 032_ardoise |
| `public.gb_day_close` | 001_gesco_bar | 034_lounge |
| `public.gb_door_cancel` | 034_lounge | 034_lounge |
| `public.gb_door_sell` | 034_lounge | 039_hors_ligne_caisse_cuisine |
| `public.gb_dotation` | 001_gesco_bar | 001_gesco_bar |
| `public.gb_feedback_send` | 012_avis | 012_avis |
| `public.gb_fill_missing` | 001_gesco_bar | 001_gesco_bar |
| `public.gb_group_overview` | 043_multi_etablissements | 043_multi_etablissements |
| `public.gb_group_rename` | 043_multi_etablissements | 043_multi_etablissements |
| `public.gb_handover` | 020_cheffe_releve_cuisine_marche | 028_caisse_plats_tiroir |
| `public.gb_handover_confirm` | 020_cheffe_releve_cuisine_marche | 020_cheffe_releve_cuisine_marche |
| `public.gb_keep_add` | 034_lounge | 034_lounge |
| `public.gb_keep_close` | 034_lounge | 034_lounge |
| `public.gb_kitchen_decide` | 020_cheffe_releve_cuisine_marche | 039_hors_ligne_caisse_cuisine |
| `public.gb_kitchen_reuse` | 021_cuisine_plat_garde_au_choix | 023_roles_cuisine_commande_close |
| `public.gb_kitchen_stats` | 031_production_cuisine | 031_production_cuisine |
| `public.gb_kitchen_step` | 018_module_cuisine | 039_hors_ligne_caisse_cuisine |
| `public.gb_kitchen_toggle` | 018_module_cuisine | 035_formules_par_etablissement * |
| `public.gb_leave_decide` | 006_roles_planning_presence_paie | 007_paiements_qr_abonnement |
| `public.gb_leave_request` | 006_roles_planning_presence_paie | 006_roles_planning_presence_paie |
| `public.gb_log_error` | 026_remontee_erreurs | 027_alertes_editeur |
| `public.gb_market_add` | 020_cheffe_releve_cuisine_marche | 045_roles_formules_marche |
| `public.gb_market_advance` | 045_roles_formules_marche | 045_roles_formules_marche |
| `public.gb_market_advance_close` | 045_roles_formules_marche | 045_roles_formules_marche |
| `public.gb_market_delete` | 020_cheffe_releve_cuisine_marche | 045_roles_formules_marche |
| `public.gb_market_list` | 020_cheffe_releve_cuisine_marche | 045_roles_formules_marche |
| `public.gb_menu_clear` | 047_menu_du_jour | 047_menu_du_jour |
| `public.gb_menu_copy` | 047_menu_du_jour | 047_menu_du_jour |
| `public.gb_menu_hours` | 047_menu_du_jour | 047_menu_du_jour |
| `public.gb_menu_set` | 047_menu_du_jour | 047_menu_du_jour |
| `public.gb_menu_stats` | 047_menu_du_jour | 047_menu_du_jour |
| `public.gb_menu_today` | 047_menu_du_jour | 047_menu_du_jour |
| `public.gb_momo_confirm` | 001_gesco_bar | 001_gesco_bar |
| `public.gb_open_bottle` | 002_carte_comptoir | 002_carte_comptoir |
| `public.gb_pack_move` | 033_emballages | 033_emballages |
| `public.gb_pack_save` | 033_emballages | 033_emballages |
| `public.gb_pack_state` | 033_emballages | 033_emballages |
| `public.gb_pay` | 006_roles_planning_presence_paie | 035_formules_par_etablissement * |
| `public.gb_pay_cancel` | 006_roles_planning_presence_paie | 035_formules_par_etablissement * |
| `public.gb_pay_config` | 007_paiements_qr_abonnement | 007_paiements_qr_abonnement |
| `public.gb_plan_load` | 019_cuisine_reappro_planning_auto | 019_cuisine_reappro_planning_auto |
| `public.gb_po_cancel` | 016_reappro_bons_commande | 016_reappro_bons_commande |
| `public.gb_po_create` | 016_reappro_bons_commande | 016_reappro_bons_commande |
| `public.gb_po_empties` | 033_emballages | 033_emballages |
| `public.gb_po_receive` | 016_reappro_bons_commande | 016_reappro_bons_commande |
| `public.gb_product_image` | 015_photos_produits | 015_photos_produits |
| `public.gb_product_night` | 034_lounge | 034_lounge |
| `public.gb_product_save` | 001_gesco_bar | 002_carte_comptoir |
| `public.gb_product_set_alert` | 003_seuil_stock | 003_seuil_stock |
| `public.gb_push_register` | 022_notifications_push | 022_notifications_push |
| `public.gb_push_unregister` | 022_notifications_push | 022_notifications_push |
| `public.gb_reactivation_send` | 025_reactivation_suspension | 025_reactivation_suspension |
| `public.gb_reactivation_state` | 025_reactivation_suspension | 025_reactivation_suspension |
| `public.gb_reappro` | 016_reappro_bons_commande | 040_bilan_semaine |
| `public.gb_recipe_set` | 018_module_cuisine | 019_cuisine_reappro_planning_auto |
| `public.gb_remit` | 001_gesco_bar | 039_hors_ligne_caisse_cuisine |
| `public.gb_report_request` | 040_bilan_semaine | 040_bilan_semaine |
| `public.gb_resa_save` | 034_lounge | 034_lounge |
| `public.gb_resa_status` | 034_lounge | 034_lounge |
| `public.gb_revenue` | 001_gesco_bar | 001_gesco_bar |
| `public.gb_salary_set` | 006_roles_planning_presence_paie | 035_formules_par_etablissement * |
| `public.gb_shift_bulk` | 019_cuisine_reappro_planning_auto | 019_cuisine_reappro_planning_auto |
| `public.gb_shift_copy_week` | 006_roles_planning_presence_paie | 006_roles_planning_presence_paie |
| `public.gb_shift_set` | 006_roles_planning_presence_paie | 006_roles_planning_presence_paie |
| `public.gb_staff_head` | 020_cheffe_releve_cuisine_marche | 020_cheffe_releve_cuisine_marche |
| `public.gb_staff_set_pin` | 001_gesco_bar | 006_roles_planning_presence_paie |
| `public.gb_staff_stats` | 006_roles_planning_presence_paie | 006_roles_planning_presence_paie |
| `public.gb_staff_update` | 001_gesco_bar | 009_espace_editeur |
| `public.gb_sub_request` | 007_paiements_qr_abonnement | 035_formules_par_etablissement * |
| `public.gb_ticket_cash` | 001_gesco_bar | 018_module_cuisine |
| `public.gb_ticket_create` | 001_gesco_bar | 001_gesco_bar |
| `public.gb_ticket_credit` | 032_ardoise | 032_ardoise |
| `public.gb_ticket_delete` | 001_gesco_bar | 001_gesco_bar |
| `public.gb_ticket_reject_cancel` | 001_gesco_bar | 001_gesco_bar |
| `public.gb_ticket_reopen` | 001_gesco_bar | 023_roles_cuisine_commande_close |
| `public.gb_ticket_send` | 001_gesco_bar | 018_module_cuisine |
| `public.gb_ticket_served` | 006_roles_planning_presence_paie | 006_roles_planning_presence_paie |
| `public.gb_ticket_set_qty` | 001_gesco_bar | 047_menu_du_jour |
| `public.gb_ticket_transfer` | 020_cheffe_releve_cuisine_marche | 020_cheffe_releve_cuisine_marche |
| `public.gb_vigilance` | 042_vigilance | 042_vigilance |
| `public.gb_voucher_check` | 001_gesco_bar | 001_gesco_bar |
| `public.gb_voucher_issue` | 001_gesco_bar | 001_gesco_bar |
| `public.gb_voucher_use` | 001_gesco_bar | 001_gesco_bar |
| `public.gb_wa_link_start` | 044_whatsapp | 044b_whatsapp_interrupteur |
| `public.gb_wa_settings` | 044_whatsapp | 044_whatsapp |
| `public.gb_wa_status` | 044_whatsapp | 045_roles_formules_marche |

### Console éditeur BISMO (need_admin) (29)

| Fonction | Créée dans | Dernière version dans |
|---|---|---|
| `public.gb_pf_ai` | 046_console_sante_ia | 046_console_sante_ia |
| `public.gb_pf_ai_check` | 046_console_sante_ia | 046_console_sante_ia |
| `public.gb_pf_bar_set` | 009_espace_editeur | 035_formules_par_etablissement * |
| `public.gb_pf_bars` | 009_espace_editeur | 046_console_sante_ia |
| `public.gb_pf_contact` | 025_reactivation_suspension | 025_reactivation_suspension |
| `public.gb_pf_error_resolve` | 026_remontee_erreurs | 026_remontee_erreurs |
| `public.gb_pf_errors` | 026_remontee_erreurs | 026_remontee_erreurs |
| `public.gb_pf_feedback` | 012_avis | 012_avis |
| `public.gb_pf_feedback_seen` | 012_avis | 012_avis |
| `public.gb_pf_invoice_make` | 036_factures | 036_factures |
| `public.gb_pf_invoice_resend` | 036_factures | 036_factures |
| `public.gb_pf_invoices` | 036_factures | 036_factures |
| `public.gb_pf_kyc` | 009_espace_editeur | 009_espace_editeur |
| `public.gb_pf_overview` | 009_espace_editeur | 035_formules_par_etablissement * |
| `public.gb_pf_plans` | 046_console_sante_ia | 046_console_sante_ia |
| `public.gb_pf_push_register` | 027_alertes_editeur | 027_alertes_editeur |
| `public.gb_pf_push_state` | 027_alertes_editeur | 027_alertes_editeur |
| `public.gb_pf_push_test` | 027_alertes_editeur | 027_alertes_editeur |
| `public.gb_pf_push_unregister` | 027_alertes_editeur | 027_alertes_editeur |
| `public.gb_pf_settings` | 009_espace_editeur | 009_espace_editeur |
| `public.gb_pf_sub_decide` | 009_espace_editeur | 009_espace_editeur |
| `public.gb_pf_sub_push` | 013_abonnement_notchpay | 013_abonnement_notchpay |
| `public.gb_pf_subs` | 009_espace_editeur | 009_espace_editeur |
| `public.gb_pf_support_list` | 010_assistance_ia | 010_assistance_ia |
| `public.gb_pf_support_reply` | 010_assistance_ia | 010_assistance_ia |
| `public.gb_pf_support_seen` | 010_assistance_ia | 010_assistance_ia |
| `public.gb_pf_suspend` | 025_reactivation_suspension | 025_reactivation_suspension |
| `public.gb_pf_trial_days` | 011_essai_gratuit | 011_essai_gratuit |
| `public.gb_pf_whoami` | 009_espace_editeur | 009_espace_editeur |

### Appelées par les fonctions serveur (service role uniquement) (41)

| Fonction | Créée dans | Dernière version dans |
|---|---|---|
| `public.gb_admin_add_staff` | 001_gesco_bar | 018_module_cuisine |
| `public.gb_admin_ai_health` | 046_console_sante_ia | 046_console_sante_ia |
| `public.gb_admin_assist_context` | 010_assistance_ia | 010_assistance_ia |
| `public.gb_admin_assist_quota` | 010_assistance_ia | 010_assistance_ia |
| `public.gb_admin_bar_pdg` | 043_multi_etablissements | 043_multi_etablissements |
| `public.gb_admin_bl_done` | 041_bon_livraison_photo | 041_bon_livraison_photo |
| `public.gb_admin_caller` | 001_gesco_bar | 001_gesco_bar |
| `public.gb_admin_check_pin` | 001_gesco_bar | 001_gesco_bar |
| `public.gb_admin_claim_setup` | 009_espace_editeur | 009_espace_editeur |
| `public.gb_admin_create_bar` | 001_gesco_bar | 011_essai_gratuit |
| `public.gb_admin_group_link` | 043_multi_etablissements | 045_roles_formules_marche |
| `public.gb_admin_group_new_bar` | 043_multi_etablissements | 043_multi_etablissements |
| `public.gb_admin_group_target` | 043_multi_etablissements | 043_multi_etablissements |
| `public.gb_admin_invoice_claim` | 036_factures | 036_factures |
| `public.gb_admin_invoice_done` | 036_factures | 037_recu_notification |
| `public.gb_admin_momo_get` | 007_paiements_qr_abonnement | 014_qr_paiement_automatique |
| `public.gb_admin_momo_link_set` | 014_qr_paiement_automatique | 014_qr_paiement_automatique |
| `public.gb_admin_momo_link_start` | 014_qr_paiement_automatique | 035b_formule_qr_auto * |
| `public.gb_admin_momo_start` | 007_paiements_qr_abonnement | 035_formules_par_etablissement * |
| `public.gb_admin_momo_update` | 007_paiements_qr_abonnement | 007_paiements_qr_abonnement |
| `public.gb_admin_push_admins` | 027_alertes_editeur | 027_alertes_editeur |
| `public.gb_admin_push_admins_done` | 027_alertes_editeur | 027_alertes_editeur |
| `public.gb_admin_push_config` | 022_notifications_push | 022_notifications_push |
| `public.gb_admin_push_set_vapid` | 022_notifications_push | 022_notifications_push |
| `public.gb_admin_report_claim` | 040_bilan_semaine | 043_multi_etablissements |
| `public.gb_admin_report_done` | 040_bilan_semaine | 044_whatsapp |
| `public.gb_admin_setup_open` | 009_espace_editeur | 009_espace_editeur |
| `public.gb_admin_staff_list` | 001_gesco_bar | 001_gesco_bar |
| `public.gb_admin_sub_get` | 013_abonnement_notchpay | 013_abonnement_notchpay |
| `public.gb_admin_sub_push_done` | 013_abonnement_notchpay | 024_formule_test_cachee |
| `public.gb_admin_sub_push_ref` | 013_abonnement_notchpay | 013_abonnement_notchpay |
| `public.gb_admin_sub_push_start` | 013_abonnement_notchpay | 035_formules_par_etablissement * |
| `public.gb_admin_sub_validate` | 007_paiements_qr_abonnement | 007_paiements_qr_abonnement |
| `public.gb_admin_wa_claim` | 044_whatsapp | 044_whatsapp |
| `public.gb_admin_wa_echo` | 044_whatsapp | 044_whatsapp |
| `public.gb_admin_wa_history` | 044_whatsapp | 044_whatsapp |
| `public.gb_admin_wa_inbound` | 044_whatsapp | 044_whatsapp |
| `public.gb_admin_wa_lead` | 044_whatsapp | 044_whatsapp |
| `public.gb_admin_wa_out` | 044_whatsapp | 044_whatsapp |
| `public.gb_admin_wa_sent` | 044_whatsapp | 044_whatsapp |
| `public.gb_admin_wa_snapshot` | 044_whatsapp | 044_whatsapp |

### Fonctions internes (gb_private) : contrôles, déclencheurs, tâches planifiées (81)

| Fonction | Créée dans | Dernière version dans |
|---|---|---|
| `gb_private.advance_spent` | 045_roles_formules_marche | 045_roles_formules_marche |
| `gb_private.ai_kick` | 046_console_sante_ia | 046_console_sante_ia |
| `gb_private.bar` | 001_gesco_bar | 001_gesco_bar |
| `gb_private.bar_block` | 009_espace_editeur | 011b_essai_message_blocage |
| `gb_private.bar_health` | 046_console_sante_ia | 046_console_sante_ia |
| `gb_private.bar_summary` | 043_multi_etablissements | 043_multi_etablissements |
| `gb_private.bars_keep_prev_until` | 036_factures | 036_factures |
| `gb_private.bars_tier_guard` | 035_formules_par_etablissement | 035_formules_par_etablissement |
| `gb_private.biz_date` | 001_gesco_bar | 001_gesco_bar |
| `gb_private.bl_cleanup` | 041_bon_livraison_photo | 041_bon_livraison_photo |
| `gb_private.cancel_ticket` | 001_gesco_bar | 020_cheffe_releve_cuisine_marche |
| `gb_private.check_pin_format` | 001_gesco_bar | 001_gesco_bar |
| `gb_private.check_staff_limit` | 009_espace_editeur | 035_formules_par_etablissement |
| `gb_private.credit_balance` | 032_ardoise | 032_ardoise |
| `gb_private.ctx` | 001_gesco_bar | 009_espace_editeur |
| `gb_private.current_day` | 001_gesco_bar | 001_gesco_bar |
| `gb_private.fcfa` | 022_notifications_push | 022_notifications_push |
| `gb_private.group_attach` | 043_multi_etablissements | 043_multi_etablissements |
| `gb_private.group_caller` | 043_multi_etablissements | 043_multi_etablissements |
| `gb_private.invoice_create` | 036_factures | 043_multi_etablissements |
| `gb_private.invoice_kick` | 036_factures | 036_factures |
| `gb_private.invoice_retry` | 036_factures | 036_factures |
| `gb_private.is_caisse` | 001_gesco_bar | 006_roles_planning_presence_paie |
| `gb_private.is_dish` | 018_module_cuisine | 018_module_cuisine |
| `gb_private.is_head` | 020_cheffe_releve_cuisine_marche | 020_cheffe_releve_cuisine_marche |
| `gb_private.is_manager` | 006_roles_planning_presence_paie | 006_roles_planning_presence_paie |
| `gb_private.is_pdg` | 006_roles_planning_presence_paie | 006_roles_planning_presence_paie |
| `gb_private.is_platform_admin` | 009_espace_editeur | 009_espace_editeur |
| `gb_private.kitchen_reduce` | 018_module_cuisine | 018_module_cuisine |
| `gb_private.kitchen_release` | 018_module_cuisine | 018_module_cuisine |
| `gb_private.kitchen_send` | 018_module_cuisine | 018_module_cuisine |
| `gb_private.kitchen_take` | 018_module_cuisine | 021_cuisine_plat_garde_au_choix |
| `gb_private.log` | 001_gesco_bar | 001_gesco_bar |
| `gb_private.me` | 001_gesco_bar | 001_gesco_bar |
| `gb_private.menu_check` | 047_menu_du_jour | 047_menu_du_jour |
| `gb_private.menu_used` | 047_menu_du_jour | 047_menu_du_jour |
| `gb_private.my_role` | 018_module_cuisine | 018_module_cuisine |
| `gb_private.need_admin` | 009_espace_editeur | 009_espace_editeur |
| `gb_private.need_caisse` | 001_gesco_bar | 045_roles_formules_marche * |
| `gb_private.need_manager` | 006_roles_planning_presence_paie | 006_roles_planning_presence_paie |
| `gb_private.need_opt` | 032_ardoise | 035_formules_par_etablissement |
| `gb_private.need_pack` | 033_emballages | 033_emballages |
| `gb_private.need_pdg` | 006_roles_planning_presence_paie | 006_roles_planning_presence_paie |
| `gb_private.need_stock` | 045_roles_formules_marche | 045_roles_formules_marche |
| `gb_private.need_tier` | 035_formules_par_etablissement | 035_formules_par_etablissement |
| `gb_private.opt_tier` | 035_formules_par_etablissement | 035_formules_par_etablissement |
| `gb_private.pack_theo` | 033_emballages | 033_emballages |
| `gb_private.pct` | 040_bilan_semaine | 040_bilan_semaine |
| `gb_private.plan_price` | 035_formules_par_etablissement | 035_formules_par_etablissement |
| `gb_private.plan_tier` | 035_formules_par_etablissement | 035_formules_par_etablissement |
| `gb_private.po_empties_out` | 033_emballages | 033_emballages |
| `gb_private.price_now` | 034_lounge | 034_lounge |
| `gb_private.push` | 022_notifications_push | 022_notifications_push |
| `gb_private.push_admins` | 027_alertes_editeur | 027_alertes_editeur |
| `gb_private.push_dayclose` | 022_notifications_push | 030_logo_rapport_pdf |
| `gb_private.push_handover` | 022_notifications_push | 022_notifications_push |
| `gb_private.push_kitchen` | 022_notifications_push | 023_roles_cuisine_commande_close |
| `gb_private.push_leave` | 022_notifications_push | 022_notifications_push |
| `gb_private.push_tickets` | 022_notifications_push | 032_ardoise |
| `gb_private.rand_code` | 001_gesco_bar | 001_gesco_bar |
| `gb_private.real_mail` | 043_multi_etablissements | 043_multi_etablissements |
| `gb_private.reappro` | 040_bilan_semaine | 040_bilan_semaine |
| `gb_private.remit_reminders` | 029_rappel_versement | 029_rappel_versement |
| `gb_private.report_kick` | 040_bilan_semaine | 040_bilan_semaine |
| `gb_private.report_retry` | 040_bilan_semaine | 040_bilan_semaine |
| `gb_private.report_weekly` | 040_bilan_semaine | 040_bilan_semaine |
| `gb_private.role` | 006_roles_planning_presence_paie | 006_roles_planning_presence_paie |
| `gb_private.seed_products` | 001_gesco_bar | 002_carte_comptoir |
| `gb_private.staff_of` | 022_notifications_push | 022_notifications_push |
| `gb_private.tier_of` | 035_formules_par_etablissement | 035_formules_par_etablissement |
| `gb_private.tiroir_out` | 028_caisse_plats_tiroir | 045_roles_formules_marche |
| `gb_private.vigilance` | 042_vigilance | 042_vigilance |
| `gb_private.wa_cleanup` | 044_whatsapp | 044_whatsapp |
| `gb_private.wa_enqueue` | 044_whatsapp | 044_whatsapp |
| `gb_private.wa_kick` | 044_whatsapp | 044_whatsapp |
| `gb_private.wa_morning` | 044_whatsapp | 045_roles_formules_marche |
| `gb_private.wa_param` | 044_whatsapp | 044_whatsapp |
| `gb_private.wa_phone` | 044_whatsapp | 044_whatsapp |
| `gb_private.wa_subscription` | 044_whatsapp | 044_whatsapp |
| `gb_private.wa_who` | 044_whatsapp | 045_roles_formules_marche |
| `gb_private.week_stats` | 040_bilan_semaine | 040b_bilan_correctif |
