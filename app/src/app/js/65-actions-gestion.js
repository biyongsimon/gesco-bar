/* ═══════════════ Actions : menu, recherche, planning, présences, paie ═══════════════ */
A.menu = () => { V.menu = !V.menu; if (V.menu) V.menuT = Date.now(); render(); };
A.ntfClose = () => { V.ntf = null; render(); };
A.notifOn = async () => { LS.set("gesco-ntf-ask", 1); if (/iPhone|iPad/.test(navigator.userAgent) && !("PushManager" in window)) return toast("Sur iPhone : installez d’abord GesCo (Partager → « Sur l’écran d’accueil »), ouvrez-le depuis l’icône, puis activez les notifications.", "err");
  if (!("Notification" in window)) return toast("Notifications système indisponibles ici : le son et l’alerte restent actifs dans l’application.", "err");
  if (Notification.permission === "denied") { V.menu = false; V.modal = { type: "ntfHelp" }; return render(); }
  try { const p = await Notification.requestPermission(); chime("ok"); if (p === "granted") { pushSub(); toast("Notifications activées : elles arrivent même application fermée."); }
    else if (p === "denied") { V.menu = false; V.modal = { type: "ntfHelp" }; }
    else toast("Vous avez fermé la demande sans choisir. Touchez à nouveau « Activer les notifications » puis « Autoriser ».", "err"); } catch (e) { toast("Notifications système indisponibles ici : le son et l’alerte restent actifs dans l’application.", "err"); } render(); };
// Notifications bloquées sur cet appareil : le navigateur ne redemande plus, il faut les autoriser dans les réglages
function ntfHelpView() {
  const ua = navigator.userAgent, ios = /iPhone|iPad/.test(ua), and = /Android/.test(ua), app = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone, edge = /Edg\//.test(ua), host = location.host;
  const steps = ios ? ["Ouvrez les <b>Réglages</b> de l’iPhone.", "Touchez <b>Notifications</b> puis <b>GesCo</b>.", "Activez <b>Autoriser les notifications</b>."]
    : and && app ? ["Faites un <b>appui long sur l’icône GesCo</b> de l’écran d’accueil, puis touchez <b>ⓘ Infos sur l’appli</b>.", "Touchez <b>Notifications</b> et activez-les.", `Si c’est déjà activé : ouvrez <b>Chrome</b> → menu <b>⋮</b> → <b>Paramètres</b> → <b>Paramètres des sites</b> → <b>Notifications</b> → <b>${esc(host)}</b> → <b>Autoriser</b>.`]
    : and ? ["Touchez l’icône <b>à gauche de l’adresse</b> (réglages ou cadenas), en haut de l’écran.", "Touchez <b>Autorisations</b> (ou <b>Paramètres du site</b>) puis <b>Notifications</b>.", "Choisissez <b>Autoriser</b>."]
    : [`Cliquez sur l’icône <b>à gauche de l’adresse</b> dans ${edge ? "Edge" : "Chrome"}.`, "À la ligne <b>Notifications</b>, choisissez <b>Autoriser</b>.", `Sous Windows, vérifiez aussi <b>Paramètres → Système → Notifications</b> : ${edge ? "Microsoft Edge" : "Google Chrome"} doit être activé.`];
  return `<h2>Débloquer les notifications</h2>
    <p style="margin:0">Les notifications de GesCo sont <b>bloquées sur cet appareil</b> : il ne pose plus la question, il faut les autoriser une fois dans ses réglages.</p>
    <ol class="stack" style="margin:0;padding-left:20px;gap:8px">${steps.map(x => `<li>${x}</li>`).join("")}</ol>
    <p class="mu" style="margin:0">Revenez ensuite dans GesCo : l’activation se fait toute seule. Le réglage vaut pour toutes les personnes qui se connectent sur cet appareil.</p>
    <div class="row"><button class="btn ghost grow" data-a="close">Plus tard</button><button class="btn grow" data-a="ntfRecheck">C’est fait : vérifier</button></div>`;
}
A.ntfRecheck = () => { if ("Notification" in window && Notification.permission === "granted") { V.modal = null; pushSub(); toast("Notifications activées : elles arrivent même application fermée."); render(); }
  else toast("Toujours bloquées sur cet appareil. Suivez les étapes, puis revenez dans GesCo.", "err"); };
document.addEventListener("visibilitychange", () => { try { if (document.visibilityState === "visible" && S && "Notification" in window && Notification.permission === "granted" && !V.pushOk) { pushSub(); if (V.modal && V.modal.type === "ntfHelp") { V.modal = null; toast("Notifications activées : elles arrivent même application fermée."); render(); } } } catch (e) {} });
A.notifLater = () => { LS.set("gesco-ntf-ask", 1); render(); };
A.notifTest = () => notify("ok", "Test du générique", "Voici le son de vos notifications GesCo Bar.");
A.menuClose = () => { V.menu = false; V.f.gq = ""; render(); };
A.search = () => { V.menu = true; V.menuT = Date.now(); render(); setTimeout(() => { const i = document.getElementById("gq"); if (i) i.focus(); }, 40); };
A.openTk = d => { V.menu = false; V.open[d.t] = true; V.modal = { type: "tk", t: d.t }; render(); };
A.openP = d => { A.go({ v: "stock" }); V.open["p_" + d.p] = true; render(); setTimeout(() => { const e = document.getElementById("prod_" + d.p); if (e) e.scrollIntoView({ block: "center", behavior: "smooth" }); }, 60); };
A.staffCard = d => { V.menu = false; V.modal = { type: "staff", s: d.s }; render(); };
A.setF = d => { V.f[d.k2] = d.v; render(); };
A.wk = d => { V.wk = +d.d === 0 ? 0 : (V.wk || 0) + (+d.d); V.secT = Date.now(); render(); };
A.pday = d => { const n = dAdd(V.f.pd || today(), +d.d); if (n > today()) return; V.f.pd = n; render(); };
A.clockIn = () => run(async () => { const r = await call("gb_clock_in", {}); await refresh();
  toast(r.deja ? "Arrivée déjà pointée aujourd’hui." : r.status === "retard" ? `Arrivée pointée avec ${r.late} min de retard.` : "Arrivée pointée. Bon service !", r.status === "retard" && !r.deja ? "err" : ""); });
const attGo = (sid, day, st, late) => run(async () => { await call("gb_attendance_set", { p_staff: sid, p_day: day, p_status: st, p_late: late || 0, p_note: V.f.att_note || "" });
  V.f.att_note = ""; V.modal = null; toast(st === "aucun" ? "Pointage effacé." : `${staffName(sid)} : ${ATT[st][1].toLowerCase()}${st === "retard" ? ` de ${late} min` : ""}.`); await refresh(); });
A.att = d => { const day = d.day || today(); if (d.st === "retard") { V.f.late_min = ""; V.f.att_note = ""; V.modal = { type: "late", s: d.s, day }; render(); return; } attGo(d.s, day, d.st, 0); };
A.lateGo = () => { const m = V.modal, n = num("late_min"); if (!n || n < 1) return toast("Indiquez les minutes de retard.", "err"); attGo(m.s, m.day, "retard", n); };
A.leaveReq = () => run(async () => { const f = V.f.lv_from || today(), t = V.f.lv_to || f; await call("gb_leave_request", { p_from: f, p_to: t, p_reason: V.f.lv_r || "" });
  ["lv_from", "lv_to", "lv_r"].forEach(k => delete V.f[k]); toast(ROLE() === "directeur" ? "Demande envoyée au PDG." : "Demande envoyée. Le directeur va la traiter."); await refresh(); });
A.leaveOk = d => run(async () => { await call("gb_leave_decide", { p_id: d.id, p_accept: true }); toast("Permission accordée. Les jours sont marqués « Permission »."); await refresh(); if (statRows()) A.loadStats(); });
A.leaveNo = d => run(async () => { await call("gb_leave_decide", { p_id: d.id, p_accept: false }); toast("Permission refusée."); await refresh(); });
A.loadStats = () => run(async () => { const m = V.f.mo || curMonth(); V.stats = { m, rows: await call("gb_staff_stats", { p_month: m }) }; });
A.shiftEd = d => { const sh = shiftOf(d.s, d.d); V.f.sh_s = (sh && sh.kind === "travail" && t5(sh.start_time)) || "18:00"; V.f.sh_e = (sh && sh.kind === "travail" && t5(sh.end_time)) || "02:00";
  V.f.sh_n = (sh && sh.note) || ""; V.f.sh_all = ""; V.modal = { type: "shift", s: d.s, d: d.d }; render(); };
A.preset = d => { V.f.sh_s = d.s; V.f.sh_e = d.e; render(); };
A.shAll = () => { V.f.sh_all = V.f.sh_all ? "" : "1"; render(); };
A.shiftSave = d => run(async () => { const m = V.modal, kind = d.k, days = kind === "travail" && V.f.sh_all ? [...Array(7)].map((_, i) => dAdd(monday(m.d), i)) : [m.d];
  if (kind === "travail" && (!V.f.sh_s || !V.f.sh_e)) throw bizErr("Indiquez l’heure de début et de fin.");
  for (const day of days) await call("gb_shift_set", { p_staff: m.s, p_day: day, p_kind: kind, p_start: kind === "travail" ? V.f.sh_s : null, p_end: kind === "travail" ? V.f.sh_e : null, p_note: V.f.sh_n || "" });
  V.modal = null; toast(kind === "aucun" ? "Case effacée." : kind === "repos" ? "Jour de repos enregistré." : `Horaire enregistré${days.length > 1 ? " pour toute la semaine" : ""}.`); await refresh(); });
A.copyWeek = () => ask("Copier la semaine précédente ?", `Les horaires de la semaine précédente remplaceront ceux de la semaine du ${dfr(wkStart(), { day: "numeric", month: "long" })}.`, "Copier", "copyWeekGo", {});
A.copyWeekGo = () => run(async () => { const to = wkStart(), n = await call("gb_shift_copy_week", { p_from: dAdd(to, -7), p_to: to }); V.secT = Date.now();
  toast(n ? `${n} créneau(x) copiés sur cette semaine.` : "La semaine précédente est vide : rien à copier.", n ? "" : "err"); await refresh(); });
A.planImg = () => { let url = ""; try { url = planCanvas().toDataURL("image/png"); } catch (e) {} V.modal = { type: "plan", url }; render(); };
A.planDl = () => { if (CFG.mode !== "live") return toast("Dans la démo, le téléchargement est bloqué : appuyez longuement sur l’image pour l’enregistrer.", "err");
  const a = document.createElement("a"); a.href = V.modal.url; a.download = planFile(); document.body.appendChild(a); a.click(); a.remove(); toast("Image du planning téléchargée."); };
A.planShare = async () => { try { const file = new File([dataBlob(V.modal.url)], planFile(), { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: "Planning " + S.bar.name, text: "Planning de la semaine" }); return; } }
  catch (e) { if (e && e.name === "AbortError") return; }
  toast("Partage d’image indisponible sur cet appareil : téléchargez l’image puis envoyez-la dans WhatsApp, ou envoyez le planning en texte.", "err"); };
A.salSet = d => run(async () => { const v = num("sal_" + d.s); if (v == null || v < 0) throw bizErr("Indiquez un salaire valide.");
  await call("gb_salary_set", { p_staff: d.s, p_salary: v }); delete V.f["sal_" + d.s]; toast(`Salaire de ${staffName(d.s)} enregistré.`); await refresh(); });
A.pay = d => { const mo = V.f.mo || curMonth(), base = ((S.salaries || []).find(x => x.staff_id === d.s) || {}).salary || 0, net = base + (num("pb_" + d.s) || 0) - (num("pd_" + d.s) || 0);
  ask(`Payer ${staffName(d.s)} ?`, `${F(net)} pour ${monthName(mo)}, payé par ${METH[V.f["pm_" + d.s] || "cash"]}. Le paiement sera enregistré dans la comptabilité (Salaires).`, "Confirmer le paiement", "payGo", d); };
A.payGo = d => run(async () => { const r = await call("gb_pay", { p_staff: d.s, p_month: V.f.mo || curMonth(), p_bonus: num("pb_" + d.s) || 0, p_deduction: num("pd_" + d.s) || 0, p_method: V.f["pm_" + d.s] || "cash", p_note: "" });
  ["pb_", "pd_", "pm_"].forEach(k => delete V.f[k + d.s]); await refresh(); V.modal = { type: "slip", id: r.id }; toast(`Salaire payé : ${F(r.net)}.`); });
A.payCancel = d => ask("Annuler ce paiement ?", "Le salaire repassera « à payer » et la dépense sera retirée de la comptabilité. L’action reste dans le journal.", "Annuler le paiement", "payCancelGo", d, true);
A.payCancelGo = d => run(async () => { await call("gb_pay_cancel", { p_id: d.id }); toast("Paiement annulé."); await refresh(); });
A.slip = d => { V.modal = { type: "slip", id: d.id }; render(); };
function slipText(p, x) { return `${S.bar.legal_name || S.bar.name}\nFICHE DE PAIE · ${monthName(p.month)}\nEmployé : ${x.name} (${ROLES[x.role] || ""})\nSalaire de base : ${F(p.base)}\nPrime : ${F(p.bonus)}\nRetenue : ${F(p.deduction)}\nNET PAYÉ : ${F(p.net)}\nPayé le ${new Date(p.paid_at).toLocaleDateString("fr-FR")} par ${METH[p.method]}`; }

function cDay(DT) {
  const d = S.day, cashIn = sum(S.remits, r => r.received), out = sum(DT.filter(t => t.change_status === "given"), t => t.change_due), tir = d ? mkTiroir() : 0, exp = cashIn - out - tir, cnt = num("cnt");
  const pending = DT.filter(t => ["draft", "sent", "cashed"].includes(t.status)).length;
  return `<div class="stack"><div class="card stack"><div class="between"><h3>Journée de service</h3>${d ? '<span class="pill ok">Ouverte</span>' : '<span class="pill">Aucune</span>'}</div>
    ${d ? `<div><b style="font-size:18px">${dfr(d.business_date, { weekday: "long", day: "numeric", month: "long" })}</b><div class="mu">Ouverte à ${hm(d.opened_at)}. Une vente après minuit compte sur cette journée jusqu’à 6 h.</div></div>
      <div class="list">${[["Espèces versées par les serveuses", F(cashIn)], ["Monnaie rendue aux clients", "− " + F(out)], ...(tir ? [["Courses payées avec le tiroir", "− " + F(tir)]] : []), ["Espèces attendues en caisse", `<b>${F(exp)}</b>`],
        ["Mobile Money confirmé", F(sum(DT.filter(t => t.status === "paid" && t.pay_method === "momo"), t => t.total))], ["Tickets non soldés", pending ? `<span class="warn-t">${pending}</span>` : "0"]].map(([l, v]) => `<div class="between" style="padding:7px 0"><span class="mu">${l}</span><span class="num">${v}</span></div>`).join("")}</div>
      ${ROLE() !== "caisse" ? `<div class="note info">La caissière clôture la journée à la fin du service. Le rapport arrive ici automatiquement, avec une notification.</div>` : `<label class="f" for="cnt">Espèces comptées dans la caisse (FCFA)<input id="cnt" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" data-k="cnt" value="${val("cnt")}" placeholder="${Fs(exp)}"></label>
      ${cnt != null ? `<div class="note ${cnt - exp === 0 ? "ok" : "bad"} between"><span>Écart de caisse</span><b class="num">${F(cnt - exp)}</b></div>` : ""}
      <button class="btn amber" data-a="close1">Clôturer la journée</button>`}`
      : `<p class="mu" style="margin:0">La journée s’ouvre automatiquement au premier ticket.</p>`}</div>
    ${d && S.bar.kitchen_on && ROLE() === "caisse" ? marketCard() : ""}${d ? relCard(exp) : ""}<div class="card"><h3>Journées clôturées</h3><div class="list">${S.days.map(x => { const e = (x.counted_cash || 0) - (x.expected_cash || 0);
      return `<div class="li"><div class="grow"><b>${dfr(x.business_date, { weekday: "long", day: "numeric", month: "long" })}</b><div class="mu">Clôturée par ${esc(staffName(x.closed_by))} · ventes ${F(x.summary && x.summary.ventes)} · écart <span class="${e < 0 ? "bad-t" : e > 0 ? "ok-t" : ""}">${F(e)}</span></div></div><button class="btn soft sm" data-a="showDay" data-id="${x.id}">Rapport</button></div>`; }).join("") || '<div class="empty">Aucune journée clôturée pour le moment.</div>'}</div></div></div>`;
}
const ACT = { ticket_supprime: "Ticket supprimé", ticket_modifie: "Ticket modifié après envoi", annulation_demandee: "Annulation demandée", annulation_refusee: "Annulation refusée", ticket_rouvert: "Ticket rouvert",
  versement: "Versement reçu", momo_confirme: "Mobile Money confirmé", monnaie_remise: "Monnaie remise", bon_emis: "Bon émis", bon_verifie: "Bon vérifié", bon_utilise: "Bon utilisé",
  approvisionnement: "Approvisionnement", produit_ajoute: "Boisson ajoutée", produit_modifie: "Boisson modifiée", produit_photo: "Photo de produit changée", bon_commande: "Bon de commande envoyé", livraison_recue: "Livraison reçue (stock mis à jour)", livraison_photo: "Livraison saisie avec la photo du bon", bon_photo_joint: "Photo du bon jointe à la livraison", bon_commande_annule: "Bon de commande annulé", regle_reappro: "Règle de réapprovisionnement", planning_auto: "Planning automatique", plat_revendu: "Plat gardé servi", cheffe_de_salle: "Cheffe de salle", table_transferee: "Table confiée", releve_caisse: "Relève de caisse", releve_confirmee: "Relève confirmée", plat_revente: "Plat gardé pour la revente", plat_personnel: "Plat : repas du personnel", plat_perte: "Plat perdu", courses_marche: "Courses du marché", courses_retirees: "Courses retirées", module_cuisine: "Module Cuisine", recette_modifiee: "Recette modifiée", equipe_modifiee: "Équipe modifiée", pin_change: "PIN modifié",
  reglages_modifies: "Réglages modifiés", journee_cloturee: "Journée clôturée", bar_cree: "Bar créé", membre_ajoute: "Membre ajouté", pin_bloque: "PIN bloqué après 5 essais", bouteille_ouverte: "Bouteille ouverte au verre", depense_ajoutee: "Dépense ajoutée", depense_supprimee: "Dépense supprimée", inventaire: "Inventaire du stock", identite_bar: "Identité légale mise à jour", presence: "Présence pointée", permission_demandee: "Permission demandée",
  permission_acceptee: "Permission acceptée", permission_refusee: "Permission refusée", planning_copie: "Planning copié", salaire_paye: "Salaire payé", salaire_annule: "Paiement de salaire annulé" };
const KEYS = { numero: "N°", fournisseur: "fournisseur", produits: "produits", ticket: "N°", client: "client", total: "total", produit: "boisson", variation: "variation", serveuse: "serveuse", attendu: "attendu", recu: "reçu", ecart: "écart", tickets: "tickets",
  montant: "montant", bon: "bon", code: "code", trouve: "trouvé", quantite: "quantité", prix: "prix", prix_avant: "prix avant", stock: "stock", stock_avant: "stock avant", membre: "membre", categorie: "catégorie", verres: "verres", unite: "unité", ecarts: "écarts", manquant_valeur: "manquant", raison_sociale: "raison sociale", niu: "NIU", piece: "pièce transmise",
  nom: "nom", role: "rôle", actif: "actif", du: "du", au: "au", statut: "statut", retard_min: "retard (min)", mois: "mois", de: "de", vers: "vers", creneaux: "créneaux", date: "date", ventes: "ventes", compte: "compté", statut_avant: "statut avant", plafond_especes: "plafond", seuil_stock: "seuil" };
const MONEY = new Set(["manquant_valeur", "total", "attendu", "recu", "ecart", "montant", "prix", "prix_avant", "ventes", "compte", "plafond_especes"]);
function cLog() {
  const fmt = (k, v) => `${KEYS[k] || k} : ${MONEY.has(k) ? F(v) : typeof v === "boolean" ? (v ? "oui" : "non") : esc(v)}`;
  const KIND = { appro: "Approvisionnement", dotation: "Dotation", reprise: "Reprise", ajustement: "Ajustement", ouverture: "Bouteille ouverte au verre", vente_comptoir: "Vente comptoir", inventaire: "Inventaire" };
  return `<div class="grid"><div class="card"><h3>Journal d’audit</h3><div class="list">${S.audit.map(a => `<div style="padding:9px 0"><div class="between"><b>${ACT[a.action] || esc(a.action)}</b><span class="mu">${new Date(a.created_at).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span></div>
      <div class="mu">${esc(staffName(a.staff_id))} · ${Object.entries(a.details || {}).filter(([k, v]) => v != null && v !== "" && k !== "scan").map(([k, v]) => fmt(k, v)).join(" · ")}</div>${a.details && a.details.scan && isMgr() ? `<button class="btn ghost sm" style="margin-top:4px" data-a="blPhoto" data-id="${esc(a.details.scan)}">${ico("camera")} Photo du bon</button>` : ""}</div>`).join("") || '<div class="empty">Aucune action enregistrée.</div>'}</div></div>
    <div class="card"><h3>Mouvements de stock</h3><div class="list">${S.moves.map(m => `<div class="between" style="padding:9px 0"><span><b>${KIND[m.kind]}</b> · ${esc(prodName(m.product_id))}${m.waitress_id ? " · " + esc(staffName(m.waitress_id)) : ""}<br><span class="mu">${new Date(m.created_at).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span></span><b class="num ${m.qty < 0 ? "bad-t" : "ok-t"}">${m.qty > 0 ? "+" : ""}${m.qty}</b></div>`).join("") || '<div class="empty">Aucun mouvement.</div>'}</div></div></div>`;
}


