/* ═══════════════ Comptabilité automatique du propriétaire ═══════════════ */
const EXP_CATS = ["Achats de boissons (hors livraisons saisies)", "Loyer", "Électricité et eau", "Salaires", "Transport", "Impôts et taxes", "Entretien et réparations", "Téléphone et internet", "Autres"];
const monthName = m => new Date(m + "-15T12:00:00").toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
const curMonth = () => new Date(Date.now() - 6 * 3600e3).toLocaleDateString("sv-SE").slice(0, 7);
function accFigures(r) {
  const marge = r.ca - r.cogs, resultat = marge - r.charges - r.pertes, treso = r.ca - r.achats - r.charges;
  const mi = +r.month.slice(5, 7), proj = mi ? Math.round(r.ca_annee / mi * 12) : 0;
  return { marge, taux: r.ca ? Math.round(marge * 100 / r.ca) : 0, resultat, treso, proj };
}
function cAcc() {
  const months = Array.from({ length: 12 }, (_, i) => { const d = new Date(Date.now() - 6 * 3600e3); d.setDate(1); d.setMonth(d.getMonth() - i); return d.toLocaleDateString("sv-SE").slice(0, 7); });
  const sel = V.accMonth || curMonth(), r = V.acc;
  const head = `<div class="card stack"><div class="row" style="justify-content:space-between"><h3>Comptabilité du mois</h3><select id="accm" data-k="accm" aria-label="Mois" style="width:auto;max-width:100%">${months.map(m => `<option value="${m}" ${m === sel ? "selected" : ""}>${monthName(m)}</option>`).join("")}</select></div>
    <p class="mu" style="margin:0">Tout est calculé automatiquement à partir des ventes, des livraisons et des dépenses saisies. Vous n’avez rien à additionner.</p>
    <div class="row"><button class="btn grow" style="white-space:normal" data-a="accPdf" ${r ? "" : "disabled"}>Télécharger le rapport (PDF)</button><button class="btn soft grow" style="white-space:normal" data-a="accCsv" ${r ? "" : "disabled"}>Fichier pour le comptable (Excel)</button></div></div>`;
  if (!r || r.month !== sel) return `<div class="stack">${head}<div class="card empty"><span class="spin"></span> Calcul en cours…</div></div>`;
  const x = accFigures(r), line = (l, v, cls, sub) => `<div class="between" style="padding:7px 0"><span>${l}${sub ? `<br><span class="mu">${sub}</span>` : ""}</span><b class="num ${cls || ""}">${v}</b></div>`;
  const igs = r.ca_annee < 50000000 && x.proj < 50000000;
  return `<div class="stack">${head}
    ${r.demo_history ? `<div class="demo">Démo : ce mois inclut l’historique d’exemple (coût des boissons estimé à 62 % des ventes).</div>` : ""}
    ${r.sans_prix_achat.length ? `<div class="note warn">Prix d’achat manquant pour : ${r.sans_prix_achat.map(esc).join(", ")}. Le coût des ventes est sous-estimé : saisissez-le dans l’onglet Stock (bouton Modifier).</div>` : ""}
    <div class="kpis" style="margin:0">${kpi("Chiffre d’affaires", F(r.ca), "hl", `${r.tickets} ticket(s) · ${r.jours} jour(s)`)}${kpi("Marge sur les boissons", F(x.marge), "", `${x.taux} % des ventes`)}
      ${kpi("Charges du mois", F(r.charges))}${kpi("Résultat estimé", F(x.resultat), x.resultat < 0 ? "alert" : "", x.resultat < 0 ? "Perte sur le mois" : "Bénéfice sur le mois")}</div>
    <div class="grid"><div class="card"><h3>Compte de résultat simplifié</h3><div class="list">
      ${line("Ventes encaissées", F(r.ca))}${line("− Coût des boissons vendues", F(r.cogs), "", "Prix d’achat × quantités vendues")}
      ${line("= Marge brute", F(x.marge), "ok-t")}${line("− Charges (loyer, électricité, salaires…)", F(r.charges))}
      ${line("− Pertes constatées à l’inventaire", F(r.pertes), r.pertes ? "bad-t" : "")}${line("= Résultat du mois", F(x.resultat), x.resultat < 0 ? "bad-t" : "ok-t")}</div></div>
    <div class="card"><h3>Trésorerie du mois</h3><div class="list">
      ${line("Encaissé en espèces", F(r.ca_cash))}${line("Encaissé en Mobile Money", F(r.ca_momo))}
      ${line("− Livraisons payées (achats de boissons)", F(r.achats))}${line("− Dépenses payées", F(r.charges))}
      ${line("= Argent gagné ou perdu sur le mois", F(x.treso), x.treso < 0 ? "bad-t" : "ok-t")}${line("Bons de reliquat encore dus aux clients", F(r.bons_en_cours), r.bons_en_cours ? "warn-t" : "")}</div></div></div>
    <div class="card stack"><h3>Pour vos impôts</h3>
      <div class="list">${line("Chiffre d’affaires depuis janvier", F(r.ca_annee))}${line("Projection sur l’année", F(x.proj), "", "Au rythme actuel")}</div>
      <div class="note ${igs ? "info" : "warn"}">${igs ? "Avec un chiffre d’affaires annuel sous 50 millions FCFA, un bar relève en principe de l’<b>Impôt Général Synthétique (IGS)</b> : un montant forfaitaire selon la tranche de chiffre d’affaires, payable en une fois ou par trimestre (dans les 15 jours après chaque trimestre). Présentez ce rapport à votre centre des impôts."
        : "Votre chiffre d’affaires annuel risque de dépasser 50 millions FCFA : l’entreprise passe alors au <b>régime du réel simplifié</b> l’année suivante. Faites-vous accompagner par un comptable ou un centre de gestion agréé."}</div>
      <p class="mu" style="margin:0">Repères indicatifs (barème IGS 2025-2026). Vérifiez toujours auprès de votre centre des impôts (CDI/CIME) ou d’un comptable.</p></div>
    <div class="card stack"><h3>Ajouter une dépense</h3>
      <div class="row"><label class="f grow" for="ex_cat">Catégorie<select id="ex_cat" data-k="ex_cat">${EXP_CATS.map(c => `<option ${V.f.ex_cat === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select></label>
      <label class="f grow" for="ex_amt">Montant (FCFA)<input id="ex_amt" type="number" inputmode="numeric" data-k="ex_amt" value="${val("ex_amt")}"></label></div>
      <div class="row"><label class="f grow" for="ex_lbl">Détail (facultatif)<input id="ex_lbl" data-k="ex_lbl" value="${val("ex_lbl")}" placeholder="Ex. Facture ENEO d’octobre"></label>
      <label class="f" style="flex:1 1 130px" for="ex_day">Date<input id="ex_day" type="date" data-k="ex_day" value="${esc(V.f.ex_day || new Date(Date.now() - 6 * 3600e3).toLocaleDateString("sv-SE"))}"></label>
      <label class="f" style="flex:1 1 130px" for="ex_m">Payé par<select id="ex_m" data-k="ex_m">${[["cash", "Espèces"], ["momo", "Mobile Money"], ["banque", "Banque"]].map(([v, l]) => `<option value="${v}" ${(V.f.ex_m || "cash") === v ? "selected" : ""}>${l}</option>`).join("")}</select></label></div>
      <button class="btn" data-a="addExp">Enregistrer la dépense</button>
      <div class="list">${r.depenses.map(e => `<div class="li"><div class="grow"><b>${esc(e.category)}</b> · <b class="num">${F(e.amount)}</b><div class="mu">${dfr(e.day)}${e.label ? " · " + esc(e.label) : ""} · ${{ cash: "espèces", momo: "Mobile Money", banque: "banque", tiroir: "tiroir de la caisse" }[e.method] || ""}</div></div><button class="btn bad sm" data-a="delExp" data-id="${e.id}">Supprimer</button></div>`).join("") || '<div class="empty">Aucune dépense ce mois-ci.</div>'}</div></div>
    <div class="grid"><div class="card"><h3>Ventes par catégorie</h3><div class="scroll"><table><tr><th>Catégorie</th><th>Qté</th><th>Ventes</th><th>Marge</th></tr>${r.by_category.map(c => `<tr><td>${esc(c.category)}</td><td>${c.qty}</td><td>${F(c.total)}</td><td>${F(c.total - c.cost)}</td></tr>`).join("") || '<tr><td colspan="4">—</td></tr>'}</table></div></div>
    <div class="card"><h3>Livraisons du mois</h3><div class="scroll"><table><tr><th>Date</th><th>Produit</th><th>Qté</th><th>Montant</th></tr>${r.achats_detail.map(a => `<tr><td>${dfr(a.day)}</td><td>${esc(a.produit)}</td><td>${a.qty}</td><td>${F(a.total)}</td></tr>`).join("") || '<tr><td colspan="4">Aucune livraison saisie</td></tr>'}</table></div></div></div>
    <div class="card"><h3>Recettes jour par jour</h3><div class="scroll"><table><tr><th>Jour</th><th>Tickets</th><th>Espèces</th><th>MoMo</th><th>Total</th></tr>${r.by_day.map(d => `<tr><td>${dfr(d.day)}</td><td>${d.tickets}</td><td>${F(d.cash)}</td><td>${F(d.momo)}</td><td>${F(d.total)}</td></tr>`).join("") || '<tr><td colspan="5">Aucune vente ce mois-ci</td></tr>'}</table></div></div></div>`;
}
function reportHtml(r) {
  const x = accFigures(r), kv = (l, v) => `<div class="kv"><span>${l}</span><b class="num">${v}</b></div>`;
  return `<div class="report"><div class="between" style="align-items:flex-start"><div><h2>Rapport comptable · ${monthName(r.month)}</h2>
      <div><b>${esc(r.bar.legal_name || r.bar.name)}</b>${r.bar.legal_name ? ` (${esc(r.bar.name)})` : ""}${r.bar.city ? " · " + esc(r.bar.city) : ""}</div>
      <div class="mu">${r.bar.niu ? "NIU : " + esc(r.bar.niu) : "NIU : non renseigné"} · édité le ${new Date().toLocaleDateString("fr-FR")}</div></div>
      <img src="${LOGO}" alt="BISMO Agency" style="width:110px"></div>
    <h3 style="color:#333;margin-top:14px">Résultat</h3>${kv("Chiffre d’affaires (ventes encaissées)", F(r.ca))}${kv("Coût des boissons vendues", F(r.cogs))}${kv("Marge brute", F(x.marge) + ` (${x.taux} %)`)}
      ${kv("Charges", F(r.charges))}${kv("Pertes d’inventaire", F(r.pertes))}${kv("Résultat du mois", F(x.resultat))}
    <h3 style="color:#333;margin-top:14px">Trésorerie</h3>${kv("Espèces encaissées", F(r.ca_cash))}${kv("Mobile Money encaissé", F(r.ca_momo))}${kv("Livraisons payées", F(r.achats))}${kv("Dépenses payées", F(r.charges))}${kv("Solde du mois", F(x.treso))}${kv("Bons de reliquat encore dus", F(r.bons_en_cours))}
    <h3 style="color:#333;margin-top:14px">Repères fiscaux</h3>${kv("Chiffre d’affaires depuis janvier", F(r.ca_annee))}${kv("Projection annuelle", F(x.proj))}
      <p class="mu">Indicatif : sous 50 millions FCFA de chiffre d’affaires annuel, régime de l’Impôt Général Synthétique (IGS) ; au-delà, réel simplifié. À confirmer auprès du centre des impôts.</p>
    <h3 style="color:#333;margin-top:14px">Charges par catégorie</h3><table><tr><th>Catégorie</th><th>Montant</th></tr>${r.charges_by_category.map(c => `<tr><td>${esc(c.category)}</td><td>${F(c.total)}</td></tr>`).join("") || '<tr><td colspan="2">Aucune</td></tr>'}</table>
    <h3 style="color:#333;margin-top:14px">Recettes jour par jour</h3><table><tr><th>Jour</th><th>Tickets</th><th>Espèces</th><th>MoMo</th><th>Total</th></tr>${r.by_day.map(d => `<tr><td>${new Date(d.day + "T12:00:00").toLocaleDateString("fr-FR")}</td><td>${d.tickets}</td><td>${F(d.cash)}</td><td>${F(d.momo)}</td><td>${F(d.total)}</td></tr>`).join("") || '<tr><td colspan="5">Aucune vente</td></tr>'}
      <tr><th>Total</th><th>${r.tickets}</th><th>${F(r.ca_cash)}</th><th>${F(r.ca_momo)}</th><th>${F(r.ca)}</th></tr></table>
    <h3 style="color:#333;margin-top:14px">Dépenses</h3><table><tr><th>Date</th><th>Catégorie</th><th>Détail</th><th>Montant</th></tr>${r.depenses.map(e => `<tr><td>${new Date(e.day + "T12:00:00").toLocaleDateString("fr-FR")}</td><td>${esc(e.category)}</td><td>${esc(e.label || "")}</td><td>${F(e.amount)}</td></tr>`).join("") || '<tr><td colspan="4">Aucune</td></tr>'}</table>
    <p class="mu" style="margin-top:14px">Rapport généré automatiquement par GesCo Bar, un produit de BISMO Agency. Document d’aide à la gestion : il ne remplace pas les états financiers certifiés.</p></div>`;
}
function accCsv(r) {
  const rows = [["Date", "Type", "Catégorie", "Détail", "Mode de paiement", "Recette (FCFA)", "Dépense (FCFA)"]];
  r.by_day.forEach(d => { if (d.cash) rows.push([d.day, "Recette", "Ventes", `${d.tickets} ticket(s)`, "Espèces", d.cash, ""]); if (d.momo) rows.push([d.day, "Recette", "Ventes", "", "Mobile Money", d.momo, ""]); });
  r.achats_detail.forEach(a => rows.push([a.day, "Dépense", "Achats de boissons", `${a.qty} × ${a.produit}`, "", "", a.total]));
  r.depenses.forEach(e => rows.push([e.day, "Dépense", e.category, e.label || "", { cash: "Espèces", momo: "Mobile Money", banque: "Banque", tiroir: "Espèces (tiroir de la caisse)" }[e.method] || "", "", e.amount]));
  rows.sort((a, b) => a[0] === "Date" ? -1 : b[0] === "Date" ? 1 : a[0] < b[0] ? -1 : 1);
  rows.push([], ["Total recettes", "", "", "", "", r.ca, ""], ["Total dépenses", "", "", "", "", "", r.achats + r.charges]);
  return "﻿" + rows.map(l => l.map(v => { const t = String(v ?? ""); return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; }).join(";")).join("\r\n");
}

