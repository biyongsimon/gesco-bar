/* ═══════════════ Caisse et gestion : commandes en direct, ventes, revenus, bons, stock, équipe ═══════════════ */
function cDirect(act, toRecv, pend, cancels, momo, credits = []) {
  const ws = S.staff.filter(s => s.active && s.role === "serveuse");
  const todo = [...credits.map(crRow),
    ...cancels.map(t => `<div class="li"><div class="grow"><b>Annulation demandée</b> · ${esc(staffName(t.waitress_id))}<div class="mu">${esc(t.client_label)} · ${F(t.total)}</div></div><div class="row"><button class="btn sm" data-a="acceptCancel" data-t="${t.id}">Accepter</button><button class="btn ghost sm" data-a="rejectCancel" data-t="${t.id}">Refuser</button></div></div>`),
    ...momo.map(t => `<div class="li"><div class="grow"><b>Mobile Money à vérifier</b> · ${esc(staffName(t.waitress_id))}<div class="mu">${esc(t.client_label)} · N°${t.number} · ${F(t.total)}</div></div><button class="btn sm" data-a="momoOk" data-t="${t.id}">Paiement reçu</button></div>`),
    ...pend.map(t => `<div class="li"><div class="grow"><b>Reliquat de ${F(t.change_due)}</b> · ${esc(staffName(t.waitress_id))}<div class="mu">${esc(t.client_label)} · reçu ${F(t.received)} pour ${F(t.total)}</div></div>
      ${t.status === "paid" ? `<div class="row"><button class="btn sm" data-a="changeGiven" data-t="${t.id}">Monnaie remise</button><button class="btn soft sm" data-a="voucher" data-t="${t.id}">Pas de monnaie : émettre un bon</button></div>` : `<span class="mu">Validez d’abord le versement de la serveuse</span>`}</div>`)];
  const mineC = act.filter(t => t.waitress_id === S.me.id && t.status === "draft");
  const sent = act.filter(t => t.status === "sent" && !isCounter(t)).sort((a, b) => (a.sent_at || a.created_at) < (b.sent_at || b.created_at) ? -1 : 1);
  const opt = (arr, k, sel) => arr.map(x => `<option value="${x.id}" ${sel === x.id ? "selected" : ""}>${esc(x.name)}${k ? ` (stock ${x.stock})` : ""}</option>`).join("");
  const P1 = `    ${todo.length ? `<div class="card"><h3>À traiter maintenant</h3><div class="list">${todo.join("")}</div></div>` : ""}
`, P2 = `    <div class="card"><h3>Versements des serveuses</h3><div class="list">${ws.map(w => {
      const c = toRecv.filter(t => t.waitress_id === w.id && t.pay_method === "cash"), amt = sum(c, cashOf), owe = S.holdings.filter(h => h.waitress_id === w.id && h.qty < 0);
      const ag = amt ? remitAge(c) : null, [, r2, r3] = remitR(), late = ag != null && r2 > 0 && ag >= r2;
      return `<div class="li" style="align-items:flex-start"><div class="grow"><b>${esc(w.name)}</b> <span class="mu">· espèces en main</span> <b class="num">${F(amt)}</b>${late ? ` <span class="pill ${r3 > 0 && ag >= r3 ? "bad" : "warn"}">depuis ${ag} min</span>` : ""}
        ${c.map(t => `<div class="mu">N°${t.number} ${esc(t.client_label)} · total ${F(t.total)}${t.change_due ? ` · perçu ${F(t.received)}, reliquat ${F(t.change_due)}` : ""}</div>`).join("")}
        ${owe.length ? `<div class="warn-t" style="font-size:13px;margin-top:4px">À remettre : ${owe.map(h => `${-h.qty} × ${esc(prodName(h.product_id))}`).join(", ")}</div>` : ""}</div>
        <div class="stack" style="min-width:min(100%,250px)">${c.length ? `<div class="row"><input class="grow" id="rem_${w.id}" type="number" inputmode="numeric" data-k="rem_${w.id}" value="${val("rem_" + w.id)}" placeholder="Reçu : ${Fs(amt)}" aria-label="Montant reçu de ${esc(w.name)}"><button class="btn sm" data-a="remit" data-w="${w.id}">Valider</button></div>` : ""}
        ${owe.length ? `<button class="btn soft sm" data-a="fill" data-w="${w.id}">Remettre les bouteilles</button>` : ""}</div></div>`; }).join("") || '<div class="empty">Le directeur ajoute les serveuses dans Équipe.</div>'}</div></div>
`, P3 = `    <div class="card"><div class="between"><h3>Commandes en cours · ${sent.length}</h3><span class="mu">Mise à jour en direct</span></div>
      <div class="stack" style="margin-top:10px">${sent.map(t => ticket(t, { who: 1 })).join("") || '<div class="empty">Aucune commande envoyée pour le moment.</div>'}</div></div>
`, P4 = `    ${ROLE() !== "caisse" ? "" : `<div class="card stack"><h3>Vente au comptoir</h3><p class="mu" style="margin:0">Pour un client servi directement par la caisse : le stock général et la caisse sont mis à jour tout de suite.</p>
      <div class="row"><input class="grow" id="cclient" data-k="cclient" value="${val("cclient")}" placeholder="Nom du client (facultatif)" data-enter="newC" autocomplete="off"><button class="btn" data-a="newC">Nouvelle vente</button></div>
      ${mineC.map(t => ticket(t)).join("")}</div>`}
`, P5 = `    <div class="card stack"><h3>Dotation de bouteilles</h3>
      <div class="row"><select class="grow" id="dw" data-k="dw" aria-label="Serveuse">${opt(ws, 0, V.f.dw)}</select><select class="grow" id="dp" data-k="dp" aria-label="Boisson">${opt(S.products.filter(p => p.active), 1, V.f.dp)}</select></div>
      <div class="row"><input class="grow" id="dq" type="number" inputmode="numeric" data-k="dq" value="${val("dq")}" placeholder="Quantité (−3 pour reprendre 3 bouteilles)"><button class="btn" data-a="dot">Remettre</button></div></div>`;
  if (desk()) return `<div class="desk3"><div class="stack">${P1}${P2}${P5}</div><div class="stack">${P3}</div><div class="stack">${kPanel()}${P4}</div></div>`;
  return `<div class="stack">${P1}${P2}${P3}${P4}${P5}</div>`;
}
function cSales(DT) {
  const s = DT.filter(sold), agg = {};
  s.forEach(t => t.items.forEach(i => { agg[i.product_id] = agg[i.product_id] || { q: 0, m: 0 }; agg[i.product_id].q += i.qty; agg[i.product_id].m += i.qty * i.unit_price; }));
  const rows = Object.entries(agg).sort((a, b) => b[1].m - a[1].m);
  const ws = S.staff.filter(x => (x.role === "serveuse" && x.active) || DT.some(t => t.waitress_id === x.id));
  return `<div class="stack"><div class="card"><div class="between"><h3>Total de la journée</h3><span class="mu">${S.day ? dfr(S.day.business_date, { weekday: "long", day: "numeric", month: "long" }) : "Aucune journée ouverte"}</span></div>
    <div class="kpi" style="border:0;padding:6px 0"><div class="v" style="font-size:30px">${F(sum(s, t => t.total))}</div><div class="mu">${s.length} ticket(s) vendus · ${DT.filter(t => t.status === "cancelled").length} annulé(s)</div></div>
    ${rows.length ? `<div class="scroll"><table><tr><th>Boisson</th><th>Qté</th><th>Montant</th></tr>${rows.map(([p, x]) => `<tr><td>${esc(prodName(p))}</td><td>${x.q}</td><td>${F(x.m)}</td></tr>`).join("")}</table></div>` : '<div class="empty">Aucune vente encaissée aujourd’hui.</div>'}</div>
    <div class="grid">${ws.map(w => { const a = DT.filter(t => t.waitress_id === w.id), v = a.filter(sold), ag = {};
      v.forEach(t => t.items.forEach(i => ag[i.product_id] = (ag[i.product_id] || 0) + i.qty));
      const ec = sum(S.remits.filter(r => r.waitress_id === w.id), r => r.diff), hand = sum(S.holdings.filter(h => h.waitress_id === w.id), h => Math.max(0, h.qty)), op = !!V.salesOpen[w.id];
      return `<div class="card stack"><div class="between"><b style="font-size:17px">${esc(w.name)}</b><b class="num" style="font:800 19px var(--display)">${F(sum(v, t => t.total))}</b></div>
        <div class="chips">${Object.entries(ag).map(([p, q]) => `<span class="chip"><b class="num">${q}</b> ${esc(prodName(p))}</span>`).join("") || '<span class="mu">Rien vendu pour le moment.</span>'}</div>
        <div class="list" style="font-size:14px">${[["Tickets vendus", v.length], ["Payé et validé", F(sum(a.filter(t => t.status === "paid"), t => t.total))], ["À recevoir", F(sum(a.filter(t => t.status === "cashed"), cashOf))],
          ["En service", F(sum(a.filter(t => t.status === "sent"), t => t.total))], ["Corrections", sum(a, t => t.corrections)], ["Annulés", a.filter(t => t.status === "cancelled").length],
          ["Bouteilles en main", hand], ["Écart de versement", `<span class="${ec < 0 ? "bad-t" : ec > 0 ? "ok-t" : ""}">${F(ec)}</span>`]].map(([l, x]) => `<div class="between" style="padding:5px 0"><span class="mu">${l}</span><b class="num">${x}</b></div>`).join("")}</div>
        <button class="btn soft sm" data-a="togSales" data-id="${w.id}">${op ? "Masquer" : "Voir"} les tickets (${a.length})</button>
        ${op ? `<div class="stack">${a.map(t => ticket(t)).join("") || '<span class="mu">Aucun ticket.</span>'}</div>` : ""}</div>`; }).join("")}</div></div>`;
}
function cRev() {
  const r = V.rev; if (!r) return `<div class="card empty"><span class="spin"></span> Chargement des revenus…</div>`;
  const cur = new Date(Date.now() - 6 * 3600e3).toLocaleDateString("sv-SE").slice(0, 7), mx = Math.max(1, ...r.months.map(m => +m.total || 0));
  const mName = m => new Date(m + "-15T12:00:00").toLocaleDateString("fr-FR", { month: "short", year: "2-digit" });
  const curM = r.months.find(m => m.month === cur) || { total: 0, tickets: 0 }, prev = r.months.find(m => m.month < cur);
  const days = [...r.days].sort((a, b) => a.day < b.day ? -1 : 1), dmx = Math.max(1, ...days.map(d => +d.total || 0));
  const delta = prev && prev.total ? Math.round((curM.total - prev.total) / prev.total * 100) : null;
  return `<div class="stack">${r.demo_history ? `<div class="demo">Revenus calculés sur 75 jours d’<b>historique d’exemple</b> + les ventes réelles de la démo.</div>` : ""}
    <div class="kpis" style="margin:0">${kpi("Ce mois-ci", F(curM.total), "hl", `${curM.tickets} ticket(s)`)}${kpi("Mois précédent", F(prev ? prev.total : 0), "", delta != null ? `${delta >= 0 ? "+" : ""}${delta} % ce mois-ci` : "")}
    ${kpi("Moyenne par jour", F(days.length ? curM.total / days.length : 0), "", `${days.length} jour(s) d’ouverture`)}${kpi("Ticket moyen", F(curM.tickets ? curM.total / curM.tickets : 0))}</div>
    <div class="card stack"><div class="between"><h3>Revenus par mois</h3><button class="btn ghost sm" data-a="loadRev">Actualiser</button></div>
      <div class="bars">${r.months.map(m => `<div class="bar ${m.month === cur ? "cur" : ""}"><span>${mName(m.month)}</span><div class="tr"><div class="fl" style="width:${(+m.total || 0) / mx * 100}%"></div></div><b class="num">${F(m.total)}</b></div>`).join("") || '<span class="mu">Aucune vente enregistrée.</span>'}</div></div>
    <div class="card stack"><h3>Ce mois-ci, jour par jour</h3>${days.length ? `<div class="cols" role="img" aria-label="Ventes quotidiennes du mois">${days.map(d => `<div class="${d === days[days.length - 1] ? "cur" : ""}" style="height:${(+d.total || 0) / dmx * 100}%" title="${dfr(d.day)} : ${F(d.total)}"></div>`).join("")}</div>
      <div class="between mu"><span>${dfr(days[0].day)}</span><span>${dfr(days[days.length - 1].day)}</span></div>
      <div class="scroll"><table><tr><th>Jour</th><th>Tickets</th><th>Ventes</th></tr>${[...days].reverse().map(d => `<tr><td>${dfr(d.day)}</td><td>${d.tickets}</td><td>${F(d.total)}</td></tr>`).join("")}</table></div>` : '<span class="mu">Rien ce mois-ci.</span>'}</div>
    <div class="grid"><div class="card stack"><h3>Par serveuse ce mois-ci</h3><div class="list">${r.waitresses.map(w => `<div class="between" style="padding:8px 0"><span>${esc(w.name)} <span class="mu">· ${w.tickets} tickets</span></span><b class="num">${F(w.total)}</b></div>`).join("") || '<span class="mu">—</span>'}</div></div>
    <div class="card stack"><h3>Boissons les plus vendues ce mois-ci</h3><div class="list">${r.products.slice(0, 10).map(p => `<div class="between" style="padding:8px 0"><span>${esc(p.name)} <span class="mu">· ${p.qty}</span></span><b class="num">${F(p.total)}</b></div>`).join("") || '<span class="mu">—</span>'}</div></div></div></div>`;
}
function cVouch(vAct) {
  const r = V.vres;
  const res = !r ? "" : !r.v ? `<div class="note bad"><b>✗ Code inconnu.</b> Ce bon n’est pas enregistré dans ${esc(S.bar.name)}.</div>`
    : r.v.status === "used" ? `<div class="note bad"><b>✗ Bon déjà utilisé</b> (${esc(r.v.number)}, ${F(r.v.amount)}, le ${new Date(r.v.used_at).toLocaleString("fr-FR")}).</div>`
    : r.v.status === "void" ? `<div class="note bad"><b>✗ Bon annulé</b> (${esc(r.v.number)}).</div>`
    : `<div class="note ok stack"><b>✓ Bon authentique</b><div>${esc(r.v.number)} · <b class="num">${F(r.v.amount)}</b> · client : ${esc(r.v.client_label)} · serveuse : ${esc(r.v.waitress_name || staffName(r.v.waitress_id))}</div>
      <div class="mu">Émis le ${new Date(r.v.issued_at).toLocaleString("fr-FR")}</div><button class="btn" data-a="useV" data-v="${r.v.id}">Rendre ${F(r.v.amount)} et marquer utilisé</button></div>`;
  const used = S.vouchers.filter(v => v.status !== "active").slice(0, 20);
  return `<div class="stack"><div class="card stack"><h3>Vérifier ou retrouver un bon</h3><p class="mu" style="margin:0">Saisissez le code imprimé sur le bon ou son numéro. Un bon déjà utilisé ou annulé est refusé.</p><div class="row"><input class="grow" id="vcode" data-k="vcode" value="${val("vcode")}" placeholder="Code (ex. K7Q2-9M4X) ou numéro (ex. B-0001)" autocapitalize="characters" data-enter="check" autocomplete="off"><button class="btn" data-a="check">Vérifier</button></div>${res}</div>
    <div class="card"><h3>Bons en circulation · ${vAct.length} · ${F(sum(vAct, v => v.amount))}</h3><div class="list">${vAct.map(v => `<div class="li"><div class="grow"><b>${esc(v.number)}</b> · <b class="num">${F(v.amount)}</b><div class="mu">${esc(v.client_label)} · ${esc(staffName(v.waitress_id))} · ${new Date(v.issued_at).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</div></div><button class="btn soft sm" data-a="showV" data-v="${v.id}">Reçu</button></div>`).join("") || '<div class="empty">Aucun bon en circulation.</div>'}</div></div>
    ${used.length ? `<div class="card"><h3>Bons utilisés ou annulés</h3><div class="list">${used.map(v => `<div class="li"><span>${esc(v.number)} · ${esc(v.client_label)}</span><span class="row"><b class="num">${F(v.amount)}</b>${v.status === "used" ? '<span class="pill ok">Utilisé</span>' : '<span class="pill">Annulé</span>'}</span></div>`).join("")}</div></div>` : ""}</div>`;
}
const CATS = ["Bières", "Vins rouges", "Vins blancs", "Vins rosés", "Champagnes", "Spiritueux", "Liqueurs", "Cocktails", "Sucreries", "Jus", "Eaux", "Chicha", "Cuisine", "Ingrédients", "Autres"];
const UNITS = ["bouteille", "verre", "canette", "demi-bouteille", "carafe", "plat", "portion", "pièce", "chicha", "tête", "g", "ml"];
function cStock() {
  const k = (s, id) => "p_" + s + "_" + id, fv = (s, p, d) => esc(V.f[k(s, p.id)] ?? d ?? "");
  const bottles = S.products.filter(p => !p.parent_id), cats = [...new Set([...S.products.map(p => p.category)])];
  const sel = (id, opts, cur, label) => `<select id="${id}" data-k="${id}" aria-label="${label}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${cur === v ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
  const glassFields = (parId, dzId, self, unit, par, dz) => unit !== "verre" ? "" : `<div class="row"><label class="f grow" for="${parId}">Servi à partir de la bouteille${sel(parId, [["", "Choisir…"], ...bottles.filter(b => b.id !== self).map(b => [b.id, b.name])], par, "Bouteille")}</label>
    <label class="f" style="flex:1 1 130px" for="${dzId}">Verres par bouteille<input id="${dzId}" type="number" inputmode="numeric" data-k="${dzId}" value="${esc(dz ?? "")}" placeholder="Ex. 15"></label></div>`;
  const row = p => { const inh = sum(S.holdings.filter(h => h.product_id === p.id), h => Math.max(0, h.qty)), ed = !!V.open["p_" + p.id], par = p.parent_id && S.products.find(x => x.id === p.parent_id), u = unitOf(p);
    const unit = V.f[k("u", p.id)] ?? (p.unit || "bouteille");
    return `<div class="stack" id="prod_${p.id}" style="padding:12px 0;${p.active ? "" : "opacity:.6"}">
      <div class="between"><button class="pthumb" data-a="pimg" data-p="${p.id}" aria-label="Changer la photo de ${esc(p.name)}">${pImg(p)}</button><div class="grow" style="min-width:0"><b>${esc(p.name)}</b><div class="mu num">${F(p.price)}${u ? " / " + esc(u) : ""}${isDishP(p) ? dishInfo(p) : `${p.cost ? ` · achat ${F(p.cost)}` : ` · <span class="warn-t">prix d’achat à saisir</span>`} · stock <b>${p.stock}</b>`}${inh ? ` · ${inh} chez les serveuses` : ""}${p.active ? "" : " · masqué"}</div>
      ${par ? `<div class="mu">1 bouteille de ${esc(par.name)} = ${p.doses} verres (reste ${par.stock} bouteille(s))</div>` : ""}</div>
      <button class="btn ghost sm" data-a="togPe" data-p="${p.id}">${ed ? "Fermer" : "Modifier"}</button></div>
      ${par ? `<div class="row"><input style="flex:0 1 110px" id="ob_${p.id}" type="number" inputmode="numeric" data-k="ob_${p.id}" value="${val("ob_" + p.id)}" placeholder="1" aria-label="Nombre de bouteilles à ouvrir"><button class="btn soft sm grow" data-a="openB" data-p="${p.id}">Ouvrir une bouteille (+${p.doses} verres)</button></div>` : ""}
      ${ed ? `<div class="sub stack"><div class="row"><label class="f grow" for="${k("n", p.id)}">Nom<input id="${k("n", p.id)}" data-k="${k("n", p.id)}" value="${fv("n", p, p.name)}"></label>
        <label class="f" style="flex:1 1 140px" for="${k("c", p.id)}">Catégorie<input id="${k("c", p.id)}" data-k="${k("c", p.id)}" value="${fv("c", p, p.category)}" list="gb-cats"></label></div>
        <div class="row"><label class="f grow" for="${k("co", p.id)}">${isDishP(p) ? "Prix de revient estimé (1 plat)" : "Prix d’achat"}<input id="${k("co", p.id)}" type="number" inputmode="numeric" data-k="${k("co", p.id)}" value="${fv("co", p, p.cost || 0)}"></label>
        <label class="f grow" for="${k("pr", p.id)}">Prix de vente (FCFA)<input id="${k("pr", p.id)}" type="number" inputmode="numeric" data-k="${k("pr", p.id)}" value="${fv("pr", p, p.price)}"></label>
        <label class="f grow" for="${k("u", p.id)}">Vendu à la${sel(k("u", p.id), UNITS.map(x => [x, x]), unit, "Unité de vente")}</label>
        ${isDishP(p) ? "" : `<label class="f grow" for="${k("st", p.id)}">Stock général<input id="${k("st", p.id)}" type="number" inputmode="numeric" data-k="${k("st", p.id)}" value="${fv("st", p, p.stock)}"></label>`}
</div>
        ${glassFields(k("par", p.id), k("dz", p.id), p.id, unit, V.f[k("par", p.id)] ?? p.parent_id ?? "", V.f[k("dz", p.id)] ?? p.doses)}${nightField(p)}
        ${S.bar.kitchen_on && (p.category === "Cuisine" || ["plat", "portion"].includes(p.unit)) && (opt("f_recettes") || (S.recipes || []).some(r => r.dish_id === p.id)) ? recipeBox(p) : ""}
        <div class="row"><button class="btn soft sm" data-a="pimg" data-p="${p.id}">${ico("camera")} Photo</button><button class="btn ghost sm" data-a="togP" data-p="${p.id}">${p.active ? "Masquer de la carte" : "Remettre sur la carte"}</button><span class="grow"></span><button class="btn sm" data-a="saveP" data-p="${p.id}">Enregistrer</button></div></div>` : ""}</div>`; };
  const npUnit = V.f.np_u || "bouteille";
  return `<div class="stack"><datalist id="gb-cats">${[...new Set([...CATS, ...cats])].map(c => `<option value="${esc(c)}"></option>`).join("")}</datalist>
    ${["caisse", "directeur", "pdg"].includes(ROLE()) ? vReappro() : ""}${opt("f_vides") && ["caisse", "directeur", "pdg"].includes(ROLE()) ? packCard() : ""}
    <div class="card stack"><div class="between"><h3>Inventaire (frigo et réserve)</h3><button class="btn ${V.inv ? "ghost" : "soft"} sm" data-a="invToggle">${V.inv ? "Fermer" : "Faire l’inventaire"}</button></div>
      <p class="mu" style="margin:0">Comptez ce qu’il reste réellement (hors bouteilles chez les serveuses) et saisissez-le. Les écarts sont corrigés et tracés dans le journal.</p>
      ${V.inv ? `<div class="list">${S.products.filter(p => p.active).map(p => `<div class="between" style="padding:6px 0"><span>${esc(p.name)} <span class="mu">· prévu ${p.stock}</span></span>
        <input style="width:110px" id="inv_${p.id}" type="number" inputmode="numeric" min="0" data-k="inv_${p.id}" value="${val("inv_" + p.id)}" placeholder="${p.stock}" aria-label="Quantité comptée ${esc(p.name)}"></div>`).join("")}</div>
        <button class="btn amber" data-a="invGo">Valider l’inventaire</button>` : ""}</div>
    ${blCard()}<div class="card stack"><h3>Approvisionnement (livraison reçue)</h3><p class="mu" style="margin:0">Quand le fournisseur livre, ajoutez les bouteilles au stock général. Pour remplir le frigo d’une serveuse, utilisez « Dotation » dans Commandes.</p>
      ${blCan() && !V.bl ? `<div class="sub stack"><div class="row">${blPick("")}</div><p class="mu" style="margin:0">Photographiez le bon du fournisseur, bien à plat : GesCo lit les produits, les quantités et les prix. Vous vérifiez, puis vous ajoutez au stock.</p></div><p class="mu" style="margin:0">Ou saisissez produit par produit :</p>` : ""}<div class="row"><select class="grow" id="ap" data-k="ap" aria-label="Produit">${S.products.filter(p => !p.parent_id).map(p => `<option value="${p.id}" ${V.f.ap === p.id ? "selected" : ""}>${esc(p.name)} (stock ${p.stock})</option>`).join("")}</select>
      <input class="grow" id="aq" type="number" inputmode="numeric" data-k="aq" value="${val("aq")}" placeholder="Quantité reçue">
      <input class="grow" id="auc" type="number" inputmode="numeric" data-k="auc" value="${val("auc")}" placeholder="Prix d’achat unitaire (${Fs((S.products.find(p => p.id === (V.f.ap || (S.products.find(x => !x.parent_id) || {}).id)) || {}).cost || 0)} FCFA)" aria-label="Prix d’achat unitaire">
      <button class="btn" data-a="appro">Ajouter au stock</button></div><p class="mu" style="margin:0">Le prix d’achat sert à calculer automatiquement la comptabilité du PDG.</p></div>
    ${dishCatalog()}<div class="card stack" id="np_card"><h3>Ajouter un produit à la carte</h3><p class="mu" style="margin:0">Touchez une bouteille de la photothèque GesCo : le nom, la catégorie et la photo se remplissent. Il ne reste que le prix. Pour un produit absent, écrivez son nom vous-même.</p>
      ${(() => { const have = new Set(S.products.map(p => (pVis(p).c || {}).k).filter(Boolean)), LIB = CATALOG.filter(c => c.c !== "Cuisine" || S.bar.kitchen_on), cats = [...new Set(LIB.map(c => c.c))], fc = V.f.np_fc || "";
        const list = LIB.filter(c => !have.has(c.k) && (!fc || c.c === fc));
        return `<div class="catsc" role="group" aria-label="Catégories de la photothèque">${[["", "Tout"], ...cats.map(c => [c, c])].map(([v, l]) => `<button type="button" data-a="npCat" data-v="${esc(v)}" class="${fc === v ? "on" : ""}">${esc(l)}</button>`).join("")}</div>
          ${list.length ? `<div class="ptiles" style="max-height:300px">${list.map(c => `<button type="button" class="pt ${V.f.np_k === c.k ? "on" : ""}" data-a="npPick" data-v="${c.k}"><span class="pi">${c.ph ? `<img src="${photoUrl(c.k)}" alt="" loading="lazy"${c.c === "Cuisine" ? ` class="dish"` : ""}>` : drawn({ name: c.n, category: c.c }, c)}</span><small>${esc(c.n)}</small></button>`).join("")}</div>`
            : `<p class="mu" style="margin:0">Toutes les bouteilles de cette catégorie sont déjà sur votre carte.</p>`}`; })()}
      <div class="row"><label class="f grow" for="np_n">Nom<input id="np_n" data-k="np_n" value="${val("np_n")}" placeholder="Ex. Vin rouge Bordeaux, Whisky Chivas 12 ans"></label>
      <label class="f" style="flex:1 1 150px" for="np_c">Catégorie<input id="np_c" data-k="np_c" value="${val("np_c")}" list="gb-cats" placeholder="Bières"></label></div>
      <div class="row"><label class="f grow" for="np_pr">Prix (FCFA)<input id="np_pr" type="number" inputmode="numeric" data-k="np_pr" value="${val("np_pr")}"></label>
      <label class="f grow" for="np_u">Vendu à la${sel("np_u", UNITS.map(x => [x, x]), npUnit, "Unité de vente")}</label>
      ${npUnit === "verre" ? "" : `<label class="f grow" for="np_st">Stock initial<input id="np_st" type="number" inputmode="numeric" data-k="np_st" value="${val("np_st")}"></label>`}</div>
      ${glassFields("np_par", "np_dz", null, npUnit, V.f.np_par || "", V.f.np_dz)}
      <button class="btn" data-a="addP">Ajouter à la carte</button></div>
    ${cats.map(c => `<div class="card"><h3>${esc(c)}</h3><div class="list">${S.products.filter(p => p.category === c).map(row).join("")}</div></div>`).join("")}</div>`;
}
function cTeam() {
  const b = S.bar, me = ROLE(), url = joinUrl(), msg = `Bonjour, voici l’application de ${b.name}. Ouvrez ce lien sur votre téléphone, touchez votre nom et tapez votre PIN : ${url}`;
  const roleOpts = me === "pdg" ? ["directeur", "caisse", "serveuse", "cuisine"] : ["caisse", "serveuse", "cuisine"];
  const canEdit = x => x.id === S.me.id || (me === "pdg" && x.role !== "pdg") || (me === "directeur" && ["caisse", "serveuse", "cuisine"].includes(x.role));
  const ns = V.f.ns_r || "serveuse";
  const row = (x, i) => !canEdit(x) ? `<div class="li rise" style="--i:${i};${x.active ? "" : "opacity:.6"}"><div class="grow"><b>${esc(x.name)}</b>${headTag(x.id)}<div class="mu">${ROLES[x.role]}</div></div><span class="pill">${x.active ? "Actif" : "Désactivé"}</span></div>`
    : `<div class="stack rise" style="padding:12px 0;--i:${i};${x.active ? "" : "opacity:.6"}">
      <div class="row"><input class="grow" id="s_n_${x.id}" data-k="s_n_${x.id}" value="${esc(V.f["s_n_" + x.id] ?? x.name)}" aria-label="Nom">
      ${x.id === S.me.id || x.role === "pdg" ? `<span class="pill brand" style="flex:none">${ROLES[x.role]}</span>` : `<select style="flex:1 1 130px" id="s_r_${x.id}" data-k="s_r_${x.id}" aria-label="Rôle">${[...new Set([...roleOpts, x.role])].map(r => `<option value="${r}" ${(V.f["s_r_" + x.id] ?? x.role) === r ? "selected" : ""}>${ROLES[r]}</option>`).join("")}</select>`}
      <input style="flex:1 1 130px" id="s_pin_${x.id}" type="tel" inputmode="numeric" maxlength="6" data-k="s_pin_${x.id}" value="${val("s_pin_" + x.id)}" placeholder="Nouveau PIN" aria-label="Nouveau PIN"></div>
      <div class="row"><span class="mu grow">${x.id === S.me.id ? "Vous" : x.active ? "Actif" : "Désactivé"}</span>${x.role === "serveuse" && x.active && isMgr() ? `<button class="btn ${x.head ? "amber" : "ghost"} sm" data-a="headTog" data-s="${x.id}" aria-pressed="${!!x.head}">★ ${x.head ? "Cheffe de salle" : "Nommer cheffe de salle"}</button>` : ""}${x.id === S.me.id || x.role === "pdg" ? "" : `<button class="btn ghost sm" data-a="togS" data-s="${x.id}">${x.active ? "Désactiver" : "Réactiver"}</button>`}<button class="btn sm" data-a="saveS" data-s="${x.id}">Enregistrer</button></div></div>`;
  return `<div class="stack">
    <div class="card stack"><h3>Ajouter un membre</h3><p class="mu" style="margin:0">${me === "pdg" ? "Vous pouvez ajouter un directeur, une caissière ou une serveuse." : "Vous ajoutez les caissières et les serveuses. Le PDG garde le contrôle sur toute l’équipe."}</p>
      <div class="row"><input class="grow" id="ns_n" data-k="ns_n" value="${val("ns_n")}" placeholder="Prénom" aria-label="Prénom">
      <select style="flex:1 1 130px" id="ns_r" data-k="ns_r" aria-label="Rôle">${roleOpts.map(r => `<option value="${r}" ${ns === r ? "selected" : ""}>${ROLES[r]}</option>`).join("")}</select>
      <input style="flex:1 1 130px" id="ns_pin" type="tel" inputmode="numeric" maxlength="6" data-k="ns_pin" value="${val("ns_pin")}" placeholder="PIN (4 à 6 chiffres)" aria-label="PIN"></div><button class="btn" data-a="addS">Ajouter à l’équipe</button></div>
    <div class="card"><h3>Équipe · ${S.staff.filter(x => x.active).length} membre(s) actif(s)</h3><div class="list">${[...S.staff].sort(roleSort).map(row).join("")}</div></div>
    <div class="card stack"><h3>Installer l’application sur les téléphones</h3>
      <div class="qr" style="max-width:220px;margin:0 auto">${qrSvg(url, 5)}</div><div class="code-big num">${esc(b.code)}</div>
      <p class="mu" style="margin:0;text-align:center">Chaque employé scanne ce QR code avec l’appareil photo de son téléphone : l’application s’ouvre avec le bar déjà choisi. Il touche son nom, tape son PIN, puis « Ajouter à l’écran d’accueil ».</p>
      <div class="row"><button class="btn soft grow" data-a="copy" data-txt="${esc(url)}">Copier le lien</button>
      <a class="btn soft grow" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">Envoyer par WhatsApp</a>
      ${CFG.mode === "live" ? `<button class="btn grow" data-a="poster">Imprimer l’affiche</button>` : ""}</div></div></div>`;
}
