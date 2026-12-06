/* ═══════════════ Bilan intelligent de la semaine (PDG et directeur) ═══════════════ */
// Les chiffres viennent de la base (gb_private.week_stats, migration 040) ; le commentaire est rédigé par l'IA
// et vérifié par la fonction edge gesco-rapport (aucun chiffre absent des données). Formules Snack-Restaurant et Lounge.
const BILAN = (() => { /*BILAN_JS*/ ; return { resumeCalcule, chiffresInconnus, normaliserBilan, fcfa, dateFr }; })(); // supabase/functions/gesco-rapport/bilan.js
const BILAN_TIER = 2;
const bilanSel = () => { const r = S.reports || []; return r.find(x => x.id === V.bilanId) || r[0] || null; };
const bilanPartiel = r => !!(r.stats && r.stats.periode && !r.stats.periode.complete);
const bilanPeriode = r => `${bilanPartiel(r) ? "Semaine en cours" : "Semaine"} du ${BILAN.dateFr(r.week_start)} au ${BILAN.dateFr(r.week_end)}`;
const bilanList = (titre, items, cls) => items && items.length ? `<div class="card bil-${cls}"><h3>${titre}</h3><ul class="bil-ul">${items.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>` : "";

function bilanText(r) { // texte pour WhatsApp : le commentaire et les chiffres principaux
  const s = r.summary || {}, v = (r.stats || {}).ventes || {};
  return [`*Bilan GesCo · ${(r.stats || {}).bar || S.bar.name}*`, bilanPeriode(r), "", s.resume || "",
    `Ventes : ${F(v.total)}${v.evol_pct != null ? ` (${v.evol_pct > 0 ? "+" : ""}${v.evol_pct} %)` : ""} · ${v.tickets || 0} tickets`,
    ...(s.alertes && s.alertes.length ? ["", "*À surveiller*", ...s.alertes.map(x => "• " + x)] : []),
    ...(s.actions && s.actions.length ? ["", "*À faire cette semaine*", ...s.actions.map(x => "• " + x)] : [])].join("\n");
}

function bilanChiffres(st) {
  const v = st.ventes || {}, c = st.caisse || {}, d = st.depenses || {}, mx = Math.max(1, ...(st.jours || []).map(j => j.total));
  const tab = (rows, cols) => rows.length ? `<div class="scroll"><table><thead><tr>${cols.map(c2 => `<th>${c2[0]}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${cols.map(c2 => `<td>${c2[1](r)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : '<div class="empty">Rien à signaler.</div>';
  return `<div class="kpis" style="margin:0">${kpi("Ventes", F(v.total), "hl", v.evol_pct == null ? "Pas de semaine à comparer" : `${v.evol_pct > 0 ? "+" : ""}${v.evol_pct} % sur la semaine précédente`)}
      ${kpi("Tickets", String(v.tickets || 0), "", v.panier_moyen ? `Panier moyen ${F(v.panier_moyen)}` : "")}
      ${kpi("Boissons / cuisine", F(v.boissons), "", v.plats ? `Cuisine ${F(v.plats)}` : "Pas de cuisine")}
      ${v.marge_brute != null ? kpi("Marge brute", F(v.marge_brute), "", "Ventes moins prix d’achat") : kpi("Écart de caisse", F(c.ecart_clotures || 0), (c.ecart_clotures || 0) < 0 ? "alert" : "", `${c.journees_cloturees || 0} / ${c.journees || 0} journée(s) clôturée(s)`)}</div>
    <div class="card"><h3>Jour par jour</h3><div class="bil-jours">${(st.jours || []).map(j => `<div class="bil-j"><span class="bil-bar" style="height:${Math.round(j.total / mx * 100)}%" title="${F(j.total)}"></span><b>${esc(j.jour.slice(0, 3))}</b><small class="num">${j.total ? Math.round(j.total / 1000) + "k" : "–"}</small></div>`).join("")}</div></div>
    <div class="card"><h3>À commander</h3>${tab(st.a_commander || [], [["Produit", r => esc(r.nom) + (r.rupture ? ' <span class="pill bad">Rupture</span>' : "")], ["Stock", r => r.stock], ["Jours restants", r => r.jours_restants == null ? "–" : r.jours_restants], ["Conseil", r => r.conseil_qte || "–"]])}
      <p class="mu" style="margin:8px 0 0">Même calcul que Stock → Réapprovisionnement : rythme de vente des 14 derniers jours, pour tenir 7 jours.</p></div>
    <div class="card"><h3>Ce qui rapporte le plus</h3>${(st.top_produits || []).length ? "" : '<div class="empty">Pas de détail par produit pour cette période.</div>'}${(st.top_produits || []).length ? tab(st.top_produits, [["Produit", r => esc(r.nom)], ["Vendus", r => r.qte], ["Montant", r => `<b class="num">${F(r.montant)}</b>`]]) : ""}</div>
    <div class="card"><h3>Serveuses</h3>${tab(st.serveuses || [], [["Nom", r => esc(r.nom)], ["Ventes", r => `<b class="num">${F(r.ventes)}</b>`], ["Écart versé", r => `<span class="${r.ecart < 0 ? "bad-t" : ""}">${F(r.ecart)}</span>`], ["Retards", r => r.retards], ["Annulés", r => r.annulations], ["Corrections", r => r.corrections]])}
      <p class="mu" style="margin:8px 0 0">Retard : espèces versées plus de 45 minutes après l’encaissement. Un écart n’est pas une preuve de vol : vérifiez avec la personne.</p></div>
    <div class="grid"><div class="card"><h3>Dépenses</h3><div class="between"><span>Total de la semaine</span><b class="num">${F(d.total || 0)}</b></div>${(d.principales || []).map(x => `<div class="between mu"><span>${esc(x.libelle)}</span><span class="num">${F(x.montant)}</span></div>`).join("")}</div>
      ${st.cuisine ? `<div class="card"><h3>Cuisine</h3><div class="between"><span>Bons envoyés</span><b>${st.cuisine.bons}</b></div><div class="between"><span>Plats perdus ou offerts</span><b>${st.cuisine.pertes_n}${st.cuisine.pertes_valeur ? ` · ${F(st.cuisine.pertes_valeur)}` : ""}</b></div>${st.cuisine.attente_moy_min != null ? `<div class="between"><span>Préparation moyenne</span><b>${st.cuisine.attente_moy_min} min</b></div>` : ""}</div>` : ""}
      ${st.ardoise ? `<div class="card"><h3>Ardoise</h3><div class="between"><span>Reste dû par les clients</span><b class="num">${F(st.ardoise.encours)}</b></div><div class="between mu"><span>Nouvelles dettes / remboursements</span><span class="num">${F(st.ardoise.nouvelles_dettes)} / ${F(st.ardoise.remboursements)}</span></div></div>` : ""}
      ${st.lounge ? `<div class="card"><h3>Entrées</h3><div class="between"><span>${st.lounge.entrees} entrée(s)</span><b class="num">${F(st.lounge.montant)}</b></div></div>` : ""}</div>`;
}

function pBilan() {
  if (tier() < BILAN_TIER) return lockCard(BILAN_TIER, "Bilan intelligent de la semaine", "Chaque lundi matin, un bilan écrit comme par un gérant expérimenté : ventes, ruptures à venir, écarts de caisse, quoi commander. Sur votre téléphone et par e-mail.");
  const list = S.reports || [], r = bilanSel(), wait = list.some(x => x.status === "en_attente");
  const head = `<div class="card stack"><div class="bil-head"><div class="grow"><h3 style="margin:0">Bilan de la semaine</h3><span class="mu">Prêt chaque lundi matin. Vous pouvez aussi demander celui de la semaine en cours.</span></div>
      <button class="btn ${wait ? "soft" : "primary"}" data-a="bilanAsk"${wait ? " disabled" : ""}>${wait ? "Préparation…" : "Bilan de la semaine en cours"}</button></div>
    ${list.length > 1 ? `<div class="chips">${list.map(x => `<button class="chip pick${r && x.id === r.id ? " on" : ""}" data-a="bilanPick" data-id="${x.id}">${BILAN.dateFr(x.week_start)}${bilanPartiel(x) ? " (en cours)" : ""}</button>`).join("")}</div>` : ""}</div>`;
  if (!r) return `<div class="stack">${head}<div class="card empty">Pas encore de bilan. Le premier arrivera lundi matin, ou touchez « Bilan de la semaine en cours ».</div></div>`;
  if (r.status === "en_attente") return `<div class="stack">${head}<div class="card empty">Le bilan est en préparation : les chiffres sont prêts, le commentaire arrive dans quelques secondes.</div>${bilanChiffres(r.stats || {})}</div>`;
  const s = r.summary || BILAN.resumeCalcule(r.stats || {}), ia = r.source === "ia";
  return `<div class="stack">${head}
    <div class="card bil-resume"><b>${esc(bilanPeriode(r))}</b><p class="bil-p">${esc(s.resume)}</p>
      <div class="between"><span class="mu">${ia ? "Commentaire rédigé par l’IA à partir de vos chiffres, vérifiés par GesCo." : "Bilan rédigé automatiquement à partir de vos chiffres."}</span>
      <a class="btn soft sm" href="https://wa.me/?text=${encodeURIComponent(bilanText({ ...r, summary: s }))}" target="_blank" rel="noopener">${ico("share")} WhatsApp</a></div></div>
    ${bilanList("À surveiller", s.alertes, "alert")}${bilanList("À faire cette semaine", s.actions, "todo")}${bilanList("Ce qui marche", s.points_forts, "ok")}
    ${bilanChiffres(r.stats || {})}</div>`;
}

A.bilanPick = d => { V.bilanId = d.id; render(); };
A.bilanAsk = () => run(async () => {
  if (!V.online) throw bizErr("Le bilan a besoin du réseau : réessayez quand la connexion revient.");
  V.bilanId = await B.rpc("gb_report_request"); await refresh(); toast("Bilan demandé : les chiffres sont prêts, le commentaire arrive dans quelques secondes.");
  // Suivi rapproché jusqu'à ce que le commentaire soit prêt (une minute au plus)
  let n = 0; const tick = async () => { n++; await refresh().catch(() => {}); const r = bilanSel(); if (r && r.status === "en_attente" && n < 12) setTimeout(tick, 5000); };
  setTimeout(tick, 5000);
});
