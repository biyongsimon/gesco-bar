/* ═══════════════ Ardoise (crédit client) : la serveuse demande, la caisse valide, la direction ouvre les ardoises ═══════════════ */
const opt = k => !!(S && S.bar && S.bar.opts && S.bar.opts[k]) && tier() >= (OPT_TIER[k] || 1);
const credName = id => ((S.credit || []).find(c => c.id === id) || (V.cr || []).find(c => c.id === id) || { name: "Client" }).name;
const crLoad = force => { if (force || V.cr === undefined) { V.cr = V.cr || null; B.rpc("gb_credit_list", {}).then(r => { V.cr = r || []; render(); }).catch(e => { V.cr = []; toast(e.message, "err"); }); } };
function credBox(t) {
  if (!opt("f_ardoise") || ROLE() !== "serveuse") return "";
  const cl = (S.credit || []).filter(c => c.active); if (!cl.length) return "";
  if (V.credT !== t.id) return `<button class="btn ghost grow" data-a="credPick" data-t="${t.id}">${ico("ardoise")} Mettre à l’ardoise d’un client</button>`;
  return `<div class="sub stack"><b>Mettre à l’ardoise</b><p class="mu" style="margin:0">Seulement pour un client autorisé par la direction. La caisse doit valider : si elle refuse, faites payer le client.</p>
    <label class="f" for="cr_${t.id}">Client<select id="cr_${t.id}" data-k="cr_${t.id}"><option value="">Choisir le client…</option>${cl.map(c => `<option value="${c.id}" ${V.f["cr_" + t.id] === c.id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label>
    <div class="row"><button class="btn ghost grow" data-a="credPick" data-t="">Annuler</button><button class="btn grow" data-a="credReq" data-t="${t.id}">Demander l’ardoise à la caisse</button></div></div>`;
}
A.credPick = d => { V.credT = d.t || null; render(); };
A.credReq = d => run(async () => { const c = V.f["cr_" + d.t]; if (!c) throw bizErr("Choisissez le client.");
  await B.rpc("gb_ticket_credit", { p_ticket: d.t, p_client: c }); V.credT = null; await refresh(); toast(`Ardoise demandée pour ${credName(c)} : la caisse valide.`); });
A.credOk = d => run(async () => { const r = await B.rpc("gb_credit_validate", { p_ticket: d.t, p_ok: true }); await refresh(); V.cr = undefined; toast(`Ardoise validée : ${credName(d.c)} doit maintenant ${F(r.balance)}.`); });
A.credNo = d => run(async () => { await B.rpc("gb_credit_validate", { p_ticket: d.t, p_ok: false }); await refresh(); toast("Ardoise refusée : la serveuse est prévenue."); });
const crRow = t => `<div class="li"><div class="grow"><b>Ardoise demandée</b> · ${esc(staffName(t.waitress_id))}<div class="mu">${esc(credName(t.credit_client))} · ${esc(t.client_label)} · N°${t.number} · ${F(t.total)}</div></div><div class="row"><button class="btn sm" data-a="credOk" data-t="${t.id}" data-c="${t.credit_client}">Valider l’ardoise</button><button class="btn ghost sm" data-a="credNo" data-t="${t.id}">Refuser</button></div></div>`;
function vArdoise() {
  if (!opt("f_ardoise")) return `<div class="card"><p class="mu" style="margin:0">L’ardoise n’est pas activée. ${isPdg() ? "Activez-la dans Réglages → Options du bar." : "Le PDG l’active dans Réglages."}</p></div>`;
  crLoad(); const L = V.cr, mg = isMgr(), f = V.crEdit;
  if (!L) return `<div class="empty"><span class="spin"></span> Chargement des ardoises…</div>`;
  const owed = L.filter(c => c.balance > 0), tot = sum(owed, c => c.balance), over = owed.filter(c => c.balance > c.limit).length;
  const form = mg && f ? `<div class="card stack"><h3>${f.id ? "Modifier l’ardoise" : "Ouvrir une ardoise"}</h3>
      <div class="row"><label class="f grow" for="crn">Nom du client<input id="crn" data-k="crn" value="${esc(V.f.crn ?? f.name ?? "")}" placeholder="Ex. Papa Joseph"></label>
      <label class="f grow" for="crp">Téléphone (WhatsApp)<input id="crp" type="tel" inputmode="tel" data-k="crp" value="${esc(V.f.crp ?? f.phone ?? "")}" placeholder="6XX XX XX XX"></label></div>
      <div class="row"><label class="f grow" for="crl">Plafond (FCFA)<input id="crl" type="text" inputmode="numeric" pattern="[0-9]*" data-k="crl" value="${esc(V.f.crl ?? f.limit ?? 20000)}"></label>
      <label class="f grow" for="cro">Note (facultatif)<input id="cro" data-k="cro" value="${esc(V.f.cro ?? f.note ?? "")}" placeholder="Ex. paie le 30 du mois"></label></div>
      ${f.id ? `<label class="mu" style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-a="crAct" ${(V.f.cra ?? f.active) ? "checked" : ""}> Ardoise ouverte (décochez pour la fermer)</label>` : ""}
      <div class="row"><button class="btn ghost grow" data-a="crEditX">Annuler</button><button class="btn grow" data-a="crSave">Enregistrer</button></div></div>` : "";
  const wait = S.tickets.filter(t => t.status === "cashed" && t.pay_method === "credit");
  return `${wait.length ? `<div class="card" style="margin-bottom:14px"><h3>En attente de validation · ${wait.length}</h3><div class="list">${wait.map(crRow).join("")}</div>
      <p class="mu" style="margin:6px 0 0">Au-delà du plafond, seuls le directeur et le PDG peuvent valider.</p></div>` : ""}<div class="kpis">${kpi("Total dû par les clients", F(tot), tot ? "hl" : "", `${owed.length} client(s)`)}${kpi("Plafond dépassé", over, over ? "alert" : "", over ? "à régler en priorité" : "aucun")}</div>
    ${form}${mg && !f ? `<div class="row" style="margin-bottom:12px"><button class="btn" data-a="crEdit">+ Ouvrir une ardoise</button></div>` : ""}
    <div class="stack">${L.map(c => { const pc = c.limit ? Math.min(100, Math.round(c.balance / c.limit * 100)) : 100, rp = V.crPay === c.id;
      const msg = `Bonjour ${c.name}, votre ardoise chez ${S.bar.name} est de ${F(c.balance)}${c.last_debt ? ` (dernière consommation le ${new Date(c.last_debt).toLocaleDateString("fr-FR")})` : ""}. Merci de passer la régler. Bonne journée !`;
      return `<div class="card stack" style="gap:8px"><div class="between" style="flex-wrap:wrap;gap:6px"><div><b>${esc(c.name)}</b>${c.active ? "" : ` <span class="pill">Fermée</span>`}<div class="mu">${c.phone ? esc(c.phone) + " · " : ""}plafond ${F(c.limit)}${c.note ? " · " + esc(c.note) : ""}</div></div>
          <b class="num ${c.balance > c.limit ? "bad-t" : c.balance ? "warn-t" : "ok-t"}" style="font-size:18px">${F(c.balance)}</b></div>
        <div class="tr" style="height:6px;border-radius:4px;background:var(--sunk);overflow:hidden"><div style="height:100%;width:${pc}%;background:${c.balance > c.limit ? "var(--bad)" : pc > 70 ? "var(--warn)" : "var(--ok)"}"></div></div>
        ${rp ? `<div class="sub stack"><div class="row"><label class="f grow" for="crm">Montant remboursé<input id="crm" type="text" inputmode="numeric" pattern="[0-9]*" data-k="crm" value="${val("crm")}" placeholder="${Fs(c.balance)}"></label></div>
          <div class="segs">${[["cash", "Espèces (dans le tiroir)"], ["momo", "Mobile Money"]].map(([k, l]) => `<button class="${(V.f.crw || "cash") === k ? "on" : ""}" data-a="setF" data-k2="crw" data-v="${k}">${l}</button>`).join("")}</div>
          <div class="row"><button class="btn ghost grow" data-a="crPay" data-id="">Annuler</button><button class="btn grow" data-a="crPayGo" data-id="${c.id}">Enregistrer le remboursement</button></div></div>` : ""}
        <div class="row">${c.balance && isCaisse() && !rp ? `<button class="btn sm" data-a="crPay" data-id="${c.id}">Remboursement</button>` : ""}${c.balance && c.phone ? `<a class="btn soft sm" href="${waLink(c.phone, msg)}" target="_blank" rel="noopener">${ico("send")} Rappel WhatsApp</a>` : ""}
          <button class="btn ghost sm" data-a="crHist" data-id="${c.id}">Historique</button>${mg ? `<button class="btn ghost sm" data-a="crEdit" data-id="${c.id}">Modifier</button>` : ""}</div></div>`; }).join("") || `<div class="empty">Aucune ardoise ouverte. ${mg ? "Ouvrez-en une pour chaque client de confiance, avec un plafond." : "La direction ouvre les ardoises."}</div>`}</div>
    <p class="mu" style="margin:10px 4px">La serveuse demande l’ardoise sur le ticket, la caisse valide. Au-delà du plafond, seuls le directeur et le PDG peuvent valider. Un remboursement en espèces entre dans le tiroir et compte dans les espèces attendues.</p>`;
}
A.crEdit = d => { const c = d.id ? (V.cr || []).find(x => x.id === d.id) : {}; ["crn", "crp", "crl", "cro", "cra"].forEach(k => delete V.f[k]); V.crEdit = { ...c }; render(); try { scrollTo({ top: 0, behavior: "smooth" }); } catch (e) {} };
A.crEditX = () => { V.crEdit = null; render(); };
A.crAct = () => { V.f.cra = !(V.f.cra ?? V.crEdit.active); render(); };
A.crSave = () => run(async () => { const f = V.crEdit || {}, lim = num("crl") ?? f.limit ?? 20000;
  await B.rpc("gb_credit_client_save", { p_id: f.id || null, p_name: V.f.crn ?? f.name ?? "", p_phone: V.f.crp ?? f.phone ?? "", p_limit: lim, p_active: f.id ? (V.f.cra ?? f.active) : true, p_note: V.f.cro ?? f.note ?? "" });
  V.crEdit = null; V.cr = undefined; S.credit = null; await refresh(); toast("Ardoise enregistrée."); });
A.crPay = d => { V.crPay = d.id || null; delete V.f.crm; render(); };
A.crPayGo = d => run(async () => { const m = num("crm"); if (!m) throw bizErr("Indiquez le montant remboursé.");
  const r = await B.rpc("gb_credit_repay", { p_client: d.id, p_amount: m, p_method: V.f.crw || "cash" }); V.crPay = null; delete V.f.crm; V.cr = undefined; await refresh();
  toast(r.balance ? `Remboursement enregistré : il reste ${F(r.balance)}.` : "Ardoise soldée ✓"); });
A.crHist = d => run(async () => { const h = await B.rpc("gb_credit_history", { p_client: d.id }); V.modal = { type: "crHist", c: (V.cr || []).find(x => x.id === d.id) || {}, h }; render(); });
function crHistView(m) {
  return `<h2>Ardoise de ${esc(m.c.name || "")}</h2><div class="between"><span class="mu">Reste à payer</span><b class="num" style="font-size:18px">${F(m.c.balance || 0)}</b></div>
    <div class="list">${(m.h || []).map(x => `<div class="li"><div class="grow"><b>${x.kind === "dette" ? `Consommation${x.ticket ? " · ticket N°" + x.ticket : ""}` : `Remboursement · ${x.method === "momo" ? "Mobile Money" : "espèces"}`}</b>
      <div class="mu">${new Date(x.at).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}${x.label ? " · " + esc(x.label) : ""}${x.by ? " · " + esc(x.by) : ""}</div></div><b class="num ${x.kind === "dette" ? "bad-t" : "ok-t"}">${x.kind === "dette" ? "+" : "−"} ${F(x.amount)}</b></div>`).join("") || '<div class="empty">Aucun mouvement.</div>'}</div>
    <button class="btn" data-a="close">Fermer</button>`;
}

/* Production de la cuisine (cuisinier) et coût matière (courses du marché / plats vendus) */
function kProd() {
  if (!S.day || !["cuisine", "pdg", "directeur"].includes(ROLE())) return "";
  if (V.ks === undefined) { V.ks = null; B.rpc("gb_kitchen_stats", { p_days: 7 }).then(r => { V.ks = r || []; render(); }).catch(() => { V.ks = []; }); }
  mkLoad();
  const DT = dayT(), byId = new Map(DT.map(t => [t.id, t])), K = (S.kitchen || []).filter(o => byId.has(o.ticket_id)), out = K.filter(o => ["pret", "servi"].includes(o.status));
  const price = o => { const it = (byId.get(o.ticket_id).items || []).find(i => i.product_id === o.product_id); return it ? it.unit_price : ((S.products.find(p => p.id === o.product_id) || {}).price || 0); };
  const P = {}; out.forEach(o => { const x = P[o.product_id] = P[o.product_id] || { n: prodName(o.product_id), q: 0, m: 0 }; x.q += o.qty; x.m += o.qty * price(o); });
  const rows = Object.values(P).sort((a, b) => b.q - a.q), q = sum(rows, x => x.q), m = sum(rows, x => x.m);
  const wip = sum(K.filter(o => ["attente", "prep"].includes(o.status)), o => o.qty), lost = sum(K.filter(o => ["perte", "personnel"].includes(o.status)), o => o.qty);
  const T = platStats().tot, sold = T.paidM + T.cashedM, crs = V.mk ? sum(V.mk.items || [], x => x.amount) : 0, ratio = sold ? Math.round(crs / sold * 100) : null;
  const rc = r => r == null ? "" : r <= 35 ? "ok" : r <= 45 ? "warn" : "bad";
  const wk = (V.ks || []).filter(d => d.sortis || d.vendus || d.courses), wS = sum(wk, d => d.montant), wC = sum(wk, d => d.courses), wR = wS ? Math.round(wC / wS * 100) : null;
  return `<div class="card stack" style="margin-top:14px"><div class="between" style="flex-wrap:wrap;gap:4px 10px"><h3>${ROLE() === "cuisine" ? "Ma production du jour" : "Production de la cuisine"}</h3><b class="num">${q} plat${q > 1 ? "s" : ""} · ${F(m)}</b></div>
    ${rows.length ? `<div class="scroll"><table class="ptab"><tr><th>Plat</th><th>Sortis</th><th>Valeur (FCFA)</th></tr>${rows.map(x => `<tr><td>${esc(x.n)}</td><td class="num">${x.q}</td><td class="num">${Fs(x.m)}</td></tr>`).join("")}</table></div>` : `<div class="empty">Aucun plat sorti de la cuisine aujourd’hui.</div>`}
    <div class="chips">${wip ? `<span class="pill warn">${wip} en cours</span>` : ""}${lost ? `<span class="pill bad">${lost} perdu(s) ou repas du personnel</span>` : ""}</div>
    <p class="mu" style="margin:0">Plats prêts ou servis, au prix du ticket.</p></div>
  <div class="card stack"><div class="between"><h3>Coût matière</h3>${ratio != null ? `<span class="pill ${rc(ratio)}">${ratio} %</span>` : ""}</div>
    <div class="list">${[["Courses du marché aujourd’hui", F(crs)], ["Plats vendus (payés) aujourd’hui", F(sold)]].map(([l, v]) => `<div class="between" style="padding:6px 0"><span class="mu">${l}</span><b class="num">${v}</b></div>`).join("")}</div>
    ${wk.length ? `<div class="scroll"><table class="ptab"><tr><th>Jour</th><th>Plats</th><th>Ventes</th><th>Courses</th><th>Coût</th></tr>${wk.map(d => { const r = d.montant ? Math.round(d.courses / d.montant * 100) : null;
      return `<tr><td>${dfr(d.jour, { weekday: "short", day: "numeric" })}</td><td class="num">${d.vendus}</td><td class="num">${Fs(d.montant)}</td><td class="num">${Fs(d.courses)}</td><td class="num ${r == null ? "" : r > 45 ? "bad-t" : r > 35 ? "warn-t" : "ok-t"}">${r == null ? "—" : r + " %"}</td></tr>`; }).join("")}
      <tr class="tot"><td><b>7 jours</b></td><td class="num"><b>${sum(wk, d => d.vendus)}</b></td><td class="num"><b>${Fs(wS)}</b></td><td class="num"><b>${Fs(wC)}</b></td><td class="num"><b>${wR == null ? "—" : wR + " %"}</b></td></tr></table></div>` : ""}
    <p class="mu" style="margin:0">Part des ventes de plats dépensée au marché. Repère : 30 à 35 % est sain ; au-delà de 45 %, cherchez le gaspillage ou des plats sortis sans passer par la caisse. Les achats se font souvent la veille : regardez la semaine plutôt qu’un seul jour.</p></div>`;
}

/* Plats du jour (caissière) : l'argent des plats, pas la progression en cuisine */
function platStats() {
  const DT = dayT(), byId = new Map(DT.map(t => [t.id, t])), P = id => S.products.find(p => p.id === id);
  const rows = new Map(), add = (k, f, q, v) => { k[f] += q; k[f + "M"] += v; };
  const tot = { paid: 0, paidM: 0, cashed: 0, cashedM: 0, sent: 0, sentM: 0 };
  DT.filter(t => ["sent", "cashed", "paid"].includes(t.status)).forEach(t => (t.items || []).forEach(i => {
    const p = P(i.product_id); if (!isDishP(p) || !(i.qty > 0)) return;
    const key = i.product_id + "|" + i.unit_price, r = rows.get(key) || { name: p.name, price: i.unit_price, paid: 0, paidM: 0, cashed: 0, cashedM: 0, sent: 0, sentM: 0 };
    add(r, t.status, i.qty, i.qty * i.unit_price); add(tot, t.status, i.qty, i.qty * i.unit_price); rows.set(key, r); }));
  const K = (S.kitchen || []).filter(o => byId.has(o.ticket_id)), out = K.filter(o => ["pret", "servi"].includes(o.status));
  const unpaid = {}; out.forEach(o => { const t = byId.get(o.ticket_id); if (t.status !== "sent") return; const u = unpaid[t.id] = unpaid[t.id] || { t, items: [], m: 0, q: 0 }; u.q += o.qty;
    const it = (t.items || []).find(i => i.product_id === o.product_id); u.items.push(o.qty + "× " + prodName(o.product_id)); u.m += o.qty * (it ? it.unit_price : ((P(o.product_id) || {}).price || 0)); });
  const odd = out.filter(o => byId.get(o.ticket_id).status === "cancelled");
  const lost = (S.kitchen || []).filter(o => ["perte", "personnel"].includes(o.status) && S.day && o.decided_at && new Date(o.decided_at) >= new Date(S.day.opened_at));
  return { rows: [...rows.values()].sort((a, b) => (b.paidM + b.cashedM + b.sentM) - (a.paidM + a.cashedM + a.sentM)), tot, out: sum(out, o => o.qty),
    unpaid: Object.values(unpaid), unpaidQ: sum(Object.values(unpaid), u => u.q), odd, oddQ: sum(odd, o => o.qty), lost, lostV: sum(lost, o => o.qty * ((P(o.product_id) || {}).cost || 0)), dec: (S.kitchen || []).filter(o => o.status === "a_decider").length };
}
function vPlats() {
  if (!S.bar.kitchen_on) return `<div class="card"><p class="mu" style="margin:0">Le module Cuisine n’est pas activé.</p></div>`;
  if (!S.day) return `<div class="card stack"><h3>Plats du jour</h3><p class="mu" style="margin:0">Aucune journée ouverte. Les plats commandés apparaîtront ici dès le premier ticket.</p></div>`;
  const x = platStats(), T = x.tot, payQ = T.paid + T.cashed, payM = T.paidM + T.cashedM, n = q => `${q} plat${q > 1 ? "s" : ""}`;
  return `<div class="kpis">${kpi("Plats payés", F(payM), "", `${n(payQ)}${T.cashed ? ` · ${F(T.cashedM)} pas encore en caisse` : ""}`)}${kpi("Reste à encaisser", F(T.sentM), T.sent ? "hl" : "", `${n(T.sent)} servis ou en cours, pas encore payés`)}${kpi("Total des plats commandés", F(payM + T.sentM), "", n(payQ + T.sent))}</div>
    <div class="card"><h3 style="margin-bottom:2px">Relevé des plats du jour</h3><div class="mu" style="margin-bottom:8px">${dfr(S.day.business_date, { weekday: "long", day: "numeric", month: "long" })} · montants en FCFA</div>
      ${x.rows.length ? `<div class="scroll"><table class="ptab"><tr><th>Plat</th><th>Prix</th><th>Qté</th><th>Montant</th></tr>${x.rows.map(r => { const q = r.paid + r.cashed + r.sent, m = r.paidM + r.cashedM + r.sentM;
        return `<tr><td><b>${esc(r.name)}</b>${r.sent ? `<div class="mu">dont ${r.sent} à encaisser</div>` : ""}</td><td class="num">${Fs(r.price)}</td><td class="num">${q}</td><td class="num">${Fs(m)}</td></tr>`; }).join("")}
        <tr class="tot"><td><b>Total</b></td><td></td><td class="num"><b>${payQ + T.sent}</b></td><td class="num"><b>${Fs(payM + T.sentM)}</b></td></tr></table></div>
        <p class="mu" style="margin:8px 0 0">Prix enregistré sur chaque ticket. « Payés » = le client a payé (espèces versées ou à verser par la serveuse, Mobile Money).</p>` : `<div class="empty">Aucun plat commandé pour le moment.</div>`}</div>
    <div class="card stack"><h3>Contrôle cuisine / caisse</h3>
      <div class="list">${[["Plats sortis de la cuisine", x.out], ["Sortis et déjà payés", x.out - x.unpaidQ - x.oddQ], ["Sortis mais pas encore payés", x.unpaidQ]]
        .map(([l, v]) => `<div class="between" style="padding:6px 0"><span class="mu">${l}</span><b class="num">${v}</b></div>`).join("")}</div>
      ${x.unpaid.length ? `<div class="list">${x.unpaid.map(u => `<div class="li"><div class="grow"><b>${esc(staffName(u.t.waitress_id))}</b> · ${esc(u.t.client_label || "")}<div class="mu">${u.items.map(esc).join(" · ")}</div></div><b class="num">${F(u.m)}</b></div>`).join("")}</div>
        <p class="mu" style="margin:0">Ces plats sont déjà chez le client : vérifiez que la serveuse les fait payer avant la fin du service.</p>` : x.out ? `<div class="note ok">Tous les plats sortis de la cuisine sont payés.</div>` : ""}
      ${x.odd.length ? `<div class="note bad">${x.odd.length} plat(s) sorti(s) de la cuisine sur une commande annulée : ${x.odd.map(o => esc(o.qty + "× " + prodName(o.product_id) + " · " + staffName(o.waitress_id))).join(", ")}. Demandez des explications.</div>` : ""}
      ${x.dec ? `<div class="note info">${x.dec} plat(s) annulé(s) après préparation : le cuisinier décide s’ils sont revendus, servis au personnel ou perdus.</div>` : ""}</div>
    ${x.lost.length ? `<div class="card"><div class="between"><h3>Pertes et repas du personnel</h3><b class="num">${F(x.lostV)}</b></div><div class="list">${x.lost.map(o => `<div class="li"><div class="grow">${o.qty}× ${esc(prodName(o.product_id))} <span class="mu">· ${o.status === "perte" ? "perte" : "repas du personnel"}${o.note ? " · " + esc(o.note) : ""}</span></div><span class="num">${F(o.qty * ((S.products.find(p => p.id === o.product_id) || {}).cost || 0))}</span></div>`).join("")}</div>
      <p class="mu" style="margin:6px 0 0">Valeur au coût de revient : ces plats ne rapportent rien à la caisse.</p></div>` : ""}`;
}
function platsPanel() {
  if (!S.day) return ""; const x = platStats(), T = x.tot;
  return `<div class="card stack kpanel"><div class="between"><h3>Plats du jour</h3><button class="btn ghost sm" data-a="go" data-v="plats">Ouvrir</button></div>
    <div class="list">${[["Payés", `${T.paid + T.cashed} plat(s) · ${F(T.paidM + T.cashedM)}`], ["Reste à encaisser", `${T.sent} plat(s) · ${F(T.sentM)}`], ["Total commandé", `<b>${F(T.paidM + T.cashedM + T.sentM)}</b>`]]
      .map(([l, v]) => `<div class="between" style="padding:5px 0"><span class="mu">${l}</span><span class="num">${v}</span></div>`).join("")}</div>
    ${x.unpaid.length ? `<span class="pill warn">${x.unpaid.length} table(s) servie(s) pas encore payée(s)</span>` : ""}</div>`;
}
function kPanel() {
  if (!S.bar.kitchen_on) return ""; if (ROLE() === "caisse") return platsPanel(); const K2 = S.kitchen || [], ready = K2.filter(o => o.status === "pret"), late = K2.filter(o => ["attente", "prep"].includes(o.status) && Date.now() - new Date(o.created_at) > 9e5);
  const dec = K2.filter(o => o.status === "a_decider").length, wait = K2.filter(o => ["attente", "prep"].includes(o.status)).length;
  return `<div class="card stack kpanel"><div class="between"><h3>Cuisine en direct</h3><button class="btn ghost sm" data-a="go" data-v="kitchen">Ouvrir</button></div>
    <div class="chips"><span class="pill">${wait} en cours</span><span class="pill ok">${ready.length} prêt(s)</span>${late.length ? `<span class="pill bad">${late.length} en retard</span>` : ""}${dec ? `<span class="pill warn">${dec} à décider</span>` : ""}</div>
    ${ready.length ? `<div class="list">${ready.map(o => `<div class="li"><div class="grow"><b>${o.qty}× ${esc(prodName(o.product_id))}</b><div class="mu">Bon ${o.bon} · ${esc(o.label || "")} · attend ${esc(staffName(o.waitress_id))} depuis ${ago(o.ready_at || o.created_at)}</div></div></div>`).join("")}</div>` : `<span class="mu">Aucun plat en attente de retrait.</span>`}</div>`;
}
document.addEventListener("keydown", e => {
  if (!desk() || V.screen !== "app" || V.locked || e.ctrlKey || e.metaKey || e.altKey) return;
  const el = document.activeElement, typing = el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable);
  if (e.key === "Escape" && (V.modal || V.menu)) { V.modal = null; V.menu = false; render(); return; }
  if (typing || V.modal) return;
  if (e.key === "/") { e.preventDefault(); A.search(); return; }
  if ((e.key === "n" || e.key === "N") && ROLE() === "caisse") { e.preventDefault(); if (V.tab !== "direct") A.go({ v: "direct" }); setTimeout(() => { const i = document.getElementById("cclient"); if (i) { i.scrollIntoView({ block: "center" }); i.focus(); } }, 80); return; }
  if (/^[1-9]$/.test(e.key)) { const k = navFor()[+e.key - 1]; if (k) { e.preventDefault(); A.go({ v: k }); } }
});
function payBox(t) {
  const r = num("rcv_" + t.id), bills = [...new Set([t.total, ...[500, 1000, 2000, 5000, 10000].map(b => Math.ceil(t.total / b) * b)])].filter(b => b >= t.total).sort((a, b) => a - b).slice(0, 5);
  const ch = r != null && r >= t.total ? r - t.total : null;
  return `<div class="sub stack"><h3>Encaisser</h3>
    <div class="bills">${bills.map(b => `<button data-a="bill" data-t="${t.id}" data-v="${b}" class="${r === b ? "on" : ""}">${b === t.total ? "Compte exact" : Fs(b)}</button>`).join("")}</div>
    <label class="f" for="rcv_${t.id}">Billet reçu du client (FCFA)<input id="rcv_${t.id}" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" data-k="rcv_${t.id}" value="${val("rcv_" + t.id)}" placeholder="${Fs(t.total)}"></label>
    ${ch ? `<div class="note warn between"><span>Reliquat à rendre au client</span><b class="num">${F(ch)}</b></div>` : r != null && r < t.total ? `<div class="note bad">Montant inférieur au total.</div>` : ""}
    <div class="row"><button class="btn amber grow" data-a="cash" data-t="${t.id}">Encaisser en espèces</button><button class="btn soft grow" data-a="momo" data-t="${t.id}">Mobile Money</button></div>
    ${ROLE() === "serveuse" ? `<button class="btn grow qrbtn" data-a="qrFor" data-t="${t.id}">${ico("qr")} QR code ou numéro du client</button>` : ""}${credBox(t)}</div>`;
}
function ticket(t, opts = {}) {
  const open = !!V.open[t.id], editable = ["draft", "sent"].includes(t.status) && t.waitress_id === S.me.id;
  const meta = `${t.number ? "N°" + t.number : "Nouveau"} · ${opts.who ? esc(staffName(t.waitress_id)) + " · " : ""}${t.items.reduce((a, i) => a + i.qty, 0)} article(s)${t.served_at ? " · servi ✓" : ""}${t._local && V.outbox.length ? " · en cours d’envoi" : ""}`;
  const servedBtn = t.waitress_id === S.me.id && !isCounter(t) && ["sent", "cashed", "paid"].includes(t.status) && !t.served_at ? `<button class="btn amber sm" data-a="served" data-t="${t.id}">Commande servie au client</button>` : "";
  let body = "";
  if (open) {
    if (editable) {
      const compact = t.status === "sent" && !(V.more && V.more[t.id]);
      body = (compact ? lines(t) + `<div class="row"><button class="btn soft sm" data-a="more" data-t="${t.id}">+ Ajouter ou corriger un article</button></div>`
        : editor(t) + (t.status === "sent" ? `<div class="row"><button class="btn sm" data-a="more" data-t="${t.id}">Terminer : n’afficher que la commande</button></div>` : "")) + `<div class="total"><span class="mu">Total</span><b>${F(t.total)}</b></div>`;
      if (!isCounter(t) && t.number && t.total > 0) body += `<div class="row"><button class="btn ghost sm" data-a="tkGive" data-t="${t.id}">Confier cette table à une collègue</button></div>`;
      if (t.cancel_requested) body += `<div class="note bad">Annulation demandée : en attente de la caisse.</div>`;
      if (t.status === "draft" && isCounter(t)) body += (t.total ? payBox(t) : "") + `<div class="row"><span class="mu grow">Vente au comptoir : le paiement est validé directement.</span><button class="btn bad sm" data-a="del" data-t="${t.id}">Supprimer</button></div>`;
      else if (t.status === "draft") body += `<div class="row"><button class="btn grow" data-a="send" data-t="${t.id}" ${t.total ? "" : "disabled"}>Envoyer à la caisse</button><button class="btn bad" data-a="del" data-t="${t.id}">Supprimer</button></div>`;
      else { body += servedBtn + prBtn(t, "addition"); if (!t.cancel_requested) body += payBox(t); body += `<div class="row"><span class="mu grow">Le client change d’avis ? Corrigez les quantités : chaque correction est tracée.</span>${t.cancel_requested && !isCaisse() ? "" : `<button class="btn bad sm" data-a="del" data-t="${t.id}">${isCaisse() ? "Supprimer" : "Annuler la commande"}</button>`}</div>`; }
    } else {
      body = lines(t) + (t.status !== "cancelled" ? `<div class="row">${prBtn(t, sold(t) ? "recu" : "addition")}</div>` : "") + `<div class="total"><span class="mu">Total${t.pay_method ? " · " + (t.pay_method === "momo" ? "Mobile Money" : t.pay_method === "credit" ? "ardoise de " + esc(credName(t.credit_client)) : "espèces") : ""}</span><b>${F(t.total)}</b></div>` + changeBlock(t) + servedBtn;
      if (ROLE() === "directeur" && !isCounter(t)) body += `<div class="note info">${t.served_at ? `Servie au client à ${hm(t.served_at)}.` : `Envoyée ${ago(t.sent_at || t.created_at)}, pas encore marquée servie.`} La validation reste à la caisse.</div>`;
      if (isCaisse() && t.status === "sent" && !isCounter(t)) body += `<div class="note info">Commande de ${esc(staffName(t.waitress_id))}. Seule la serveuse peut la modifier ; la caisse suit son évolution ici.</div>`;
      if (["caisse", "directeur", "pdg"].includes(ROLE()) && ["draft", "sent"].includes(t.status) && !isCounter(t)) body += `<div class="row"><button class="btn ghost sm" data-a="tkGive" data-t="${t.id}">Confier la table à une autre serveuse</button></div>`;
      if (sold(t) && t.status !== "cancelled") body += `<div class="note info">Commande payée : elle est close. Une nouvelle consommation, même à la même table, se fait sur un nouveau ticket.</div>`;
      if (isCaisse() && t.status !== "cancelled") body += `<div class="row"><button class="btn bad sm" data-a="del" data-t="${t.id}">Supprimer</button></div>`;
    }
  }
  return `<div class="tk ${open ? "open" : ""}"><button class="tk-h" data-a="tog" data-id="${t.id}" aria-expanded="${open}">${chev}<span class="nm"><b>${esc(t.client_label)}</b><span class="mu">${meta}</span></span>
    <span style="text-align:right"><span class="tt">${F(t.total)}</span><br>${statusPill(t)}</span></button>${kStrip(t)}${open ? `<div class="tk-b">${body}</div>`
      : opts.who && ["sent", "cashed"].includes(t.status) && prBtn(t, "addition") ? `<div class="tk-pr">${prBtn(t, "addition")}</div>` : ""}</div>`;
}

