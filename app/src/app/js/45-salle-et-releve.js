/* ═══════════════ Cheffe de salle et transfert de tables ═══════════════ */
const isHead = () => !!(S && S.me && S.me.head && ROLE() === "serveuse");
const headsNow = () => { const h = S.staff.filter(x => x.active && x.head && x.role === "serveuse"), td = today();
  const on = h.filter(x => (shiftOf(x.id, td) || {}).kind === "travail" && !["absent", "permission"].includes((attOf(x.id, td) || {}).status)); return on.length ? on : h; };
const headTag = id => (S.staff.find(x => x.id === id) || {}).head ? ` <span class="hbadge" title="Cheffe de salle">★ Cheffe</span>` : "";
const headLine = () => { const h = headsNow(); return h.length ? `<div class="headline">${ico("star")}<span>Cheffe de salle : <b>${h.map(x => esc(x.name)).join(" · ")}</b></span></div>` : ""; };
function salleList() {
  const ws = S.staff.filter(x => x.active && x.role === "serveuse");
  const open = S.tickets.filter(t => t.waitress_id !== S.me.id && ["draft", "sent", "cashed"].includes(t.status) && !isCounter(t) && t.total > 0);
  if (!open.length) return `<div class="empty">Aucune autre table ouverte dans la salle.</div>`;
  return ws.map(w => [w, open.filter(t => t.waitress_id === w.id)]).filter(([, l]) => l.length).map(([w, l]) => `<div class="card stack salle"><div class="between"><b>${esc(w.name)}${headTag(w.id)}</b><span class="mu">${l.length} table(s) · ${F(sum(l, t => t.total))}</span></div>
    ${l.map(t => { const ks = (S.kitchen || []).filter(o => o.ticket_id === t.id && ["attente", "prep", "pret"].includes(o.status)), late = t.status === "sent" && !t.served_at && Date.now() - new Date(t.sent_at || t.created_at) > 6e5;
      return `<div class="sl"><div class="grow" style="min-width:0"><b>${esc(t.client_label)}</b> <span class="mu">· N°${t.number || "—"} · ${F(t.total)}</span>
        <div class="mu">${t.status === "draft" ? "Pas encore envoyée" : t.status === "sent" ? (t.served_at ? "Servie ✓" : `Envoyée il y a ${ago(t.sent_at || t.created_at)}`) : "Encaissée, argent à verser"}${late ? ' · <b class="bad-t">pas encore servie</b>' : ""}</div>
        ${ks.length ? `<div class="chips" style="margin-top:4px">${ks.map(o => `<span class="kchip ${o.status}">${o.qty}× ${esc(prodName(o.product_id))} · ${KST[o.status]}</span>`).join("")}</div>` : ""}</div>
        ${["draft", "sent"].includes(t.status) ? `<div class="row" style="flex:none"><button class="btn soft sm" data-a="tkTake" data-t="${t.id}">Prendre</button><button class="btn ghost sm" data-a="tkGive" data-t="${t.id}">Confier à…</button></div>` : ""}</div>`; }).join("")}</div>`).join("");
}
function vGive(m) {
  const t = S.tickets.find(x => x.id === m.t) || {}, td = today();
  const ws = S.staff.filter(x => x.active && x.role === "serveuse" && x.id !== t.waitress_id).map(x => { const a = attOf(x.id, td) || {};
    return { x, on: (shiftOf(x.id, td) || {}).kind === "travail", here: !!a.arrived_at && !a.left_at }; }).sort((a, b) => (b.here - a.here) || (b.on - a.on) || a.x.name.localeCompare(b.x.name));
  return `<h2>Confier « ${esc(t.client_label || "")} »</h2><p class="mu" style="margin:0">Ticket N°${t.number || "—"} · ${F(t.total || 0)} · actuellement à ${esc(staffName(t.waitress_id))}. Le client ne voit rien : la table et ses plats en cuisine passent à la nouvelle serveuse ; le journal garde la trace.</p>
    <div class="list">${ws.map(({ x, on, here }) => `<button class="li gpick" data-a="tkGiveGo" data-s="${x.id}"><div class="grow" style="text-align:left"><b>${esc(x.name)}</b>${headTag(x.id)}<div class="mu">${here ? "Présente maintenant" : on ? "Planifiée aujourd’hui" : "Pas planifiée aujourd’hui"}</div></div>${here ? '<span class="pill ok">En service</span>' : ""}</button>`).join("") || '<div class="empty">Aucune autre serveuse active.</div>'}</div>
    <button class="btn ghost" data-a="close">Annuler</button>`;
}
A.tkTake = d => run(async () => { await B.rpc("gb_ticket_transfer", { p_ticket: d.t, p_to: S.me.id }); await refresh(); toast("Table reprise : elle est maintenant dans vos tickets."); });
A.tkGive = d => { V.modal = { type: "give", t: d.t }; render(); };
A.tkGiveGo = d => run(async () => { const t = S.tickets.find(x => x.id === V.modal.t) || {}; await B.rpc("gb_ticket_transfer", { p_ticket: V.modal.t, p_to: d.s }); V.modal = null; await refresh();
  toast(`${t.client_label || "Table"} confiée à ${staffName(d.s)}.`); });
A.headTog = d => run(async () => { const x = S.staff.find(y => y.id === d.s); await B.rpc("gb_staff_head", { p_staff: d.s, p_on: !x.head }); await refresh();
  toast(!x.head ? `${x.name} est cheffe de salle : elle voit toute la salle et peut prendre ou confier une table.` : `${x.name} n’est plus cheffe de salle.`); });
// Départ d'une serveuse : rien d'ouvert derrière elle
A.clockOut = () => { const mine = S.tickets.filter(t => t.waitress_id === S.me.id && ["draft", "sent"].includes(t.status) && t.total > 0), cash = S.tickets.filter(t => t.waitress_id === S.me.id && t.status === "cashed");
  if (ROLE() === "serveuse" && (mine.length || cash.length)) { V.modal = { type: "depart" }; render(); return; }
  run(async () => { await call("gb_clock_out", {}); toast("Départ pointé. Bonne fin de journée !"); await refresh(); }); };
function vDepart() {
  const mine = S.tickets.filter(t => t.waitress_id === S.me.id && ["draft", "sent"].includes(t.status) && t.total > 0), cash = S.tickets.filter(t => t.waitress_id === S.me.id && t.status === "cashed");
  const hold = S.holdings.filter(h => h.waitress_id === S.me.id && h.qty > 0);
  return `<h2>Avant de partir</h2><p class="mu" style="margin:0">Pour que l’équipe suivante reprenne sans trou, réglez ces points puis pointez votre départ.</p>
    ${mine.length ? `<div class="stack" style="gap:6px"><b>1. Confiez vos tables ouvertes (${mine.length})</b>${mine.map(t => `<div class="li"><div class="grow"><b>${esc(t.client_label)}</b><div class="mu">N°${t.number || "—"} · ${F(t.total)}</div></div><button class="btn soft sm" data-a="tkGive" data-t="${t.id}">Confier à…</button></div>`).join("")}</div>` : ""}
    ${cash.length ? `<div class="note warn"><b>${mine.length ? "2" : "1"}. Versez vos espèces à la caisse</b> : ${cash.length} ticket(s), ${F(sum(cash, cashOf))}. La caissière valide le versement.</div>` : ""}
    ${hold.length ? `<div class="note info">Bouteilles encore en main : ${hold.map(h => `${h.qty} × ${esc(prodName(h.product_id))}`).join(", ")}. Rendez-les à la caisse.</div>` : ""}
    <button class="btn ghost" data-a="close">Fermer</button>`;
}

/* ═══════════════ Relève de caisse (équipe de jour → équipe de nuit) ═══════════════ */
const curHand = () => (S.handovers || []).filter(h => S.day && h.day_id === S.day.id);
const hovPending = () => curHand().find(h => !h.confirmed_at);
function relCard(exp) {
  const hs = curHand(), pend = hovPending(), r = ROLE(), cnt = num("hov_c");
  const rows = hs.map(h => { const s = h.summary || {}; return `<div class="li"><div class="grow"><b>Service de ${esc(staffName(h.from_staff))}</b> · ${hm(h.period_start)} → ${hm(h.created_at)}
     <div class="mu">Ventes ${F(s.ventes || 0)} · ${s.tickets || 0} ticket(s) · compté ${F(h.counted)}${h.to_staff ? ` · relayée par ${esc(staffName(h.to_staff))}` : " · en attente de la caisse suivante"}</div></div>
     <span class="pill ${(s.ecart_service || 0) === 0 ? "ok" : "bad"}">Écart ${F(s.ecart_service || 0)}</span></div>`; }).join("");
  let act = "";
  if (pend && ["caisse", "pdg"].includes(r)) act = pend.from_staff === S.me.id && r === "caisse"
    ? `<div class="note info">Relève enregistrée. La caissière qui prend le service confirme le fond de caisse de <b>${F(pend.counted)}</b> sur son téléphone.</div>`
    : `<div class="note warn stack" style="gap:8px"><span><b>${esc(staffName(pend.from_staff))}</b> vous passe la caisse avec <b>${F(pend.counted)}</b> comptés. Recomptez avant de confirmer.</span><button class="btn" data-a="hovOk" data-id="${pend.id}">Je prends le service : fond de caisse vérifié</button></div>`;
  else if (!pend && r === "caisse") act = `<p class="mu" style="margin:0">Fin de votre service (équipe de jour → équipe de nuit) : comptez le tiroir et passez la main. Votre bilan est enregistré ; la clôture de la journée reste à la fin de la nuit.</p>
      <div class="row"><label class="f grow" for="hov_c">Espèces comptées dans le tiroir<input id="hov_c" type="number" inputmode="numeric" data-k="hov_c" value="${val("hov_c")}" placeholder="Attendu : ${F(exp)}"></label>
      <label class="f grow" for="hov_n">Note (facultatif)<input id="hov_n" data-k="hov_n" value="${val("hov_n")}" placeholder="Ex. 2 bouteilles cassées"></label></div>
      ${cnt != null ? `<div class="note ${cnt - exp === 0 ? "ok" : "bad"} between"><span>Écart à ce moment</span><b class="num">${F(cnt - exp)}</b></div>` : ""}
      <button class="btn soft" data-a="hovGo">Passer la main à la caisse suivante</button>`;
  if (!rows && !act) return "";
  return `<div class="card stack"><div class="between"><h3>Relève de caisse</h3><span class="pill">${hs.length} service(s) passé(s)</span></div>${rows ? `<div class="list">${rows}</div>` : ""}${act}</div>`;
}
const hovBanner = () => { const p = hovPending(); return p && ROLE() === "caisse" && p.from_staff !== S.me.id
  ? `<div class="note warn between" style="margin-bottom:14px;flex-wrap:wrap;gap:8px"><span><b>Relève :</b> ${esc(staffName(p.from_staff))} vous passe la caisse avec ${F(p.counted)}.</span><button class="btn sm" data-a="hovOk" data-id="${p.id}">Fond vérifié : je prends le service</button></div>` : ""; };
A.hovGo = () => run(async () => { const n = num("hov_c"); if (n == null) throw bizErr("Saisissez les espèces comptées dans le tiroir.");
  const s = await B.rpc("gb_handover", { p_counted: n, p_note: V.f.hov_n || "" }); V.f.hov_c = ""; V.f.hov_n = ""; await refresh(); V.modal = { type: "hov", s }; });
A.hovOk = d => run(async () => { await B.rpc("gb_handover_confirm", { p_id: d.id }); await refresh(); toast("Relève confirmée : vous êtes responsable de la caisse."); });
function vHov(m) { const s = m.s || {};
  return `<h2>Bilan de votre service</h2><p class="mu" style="margin:0">${s.debut ? `De ${hm(s.debut)} à ${hm(s.fin)}` : ""}. La caissière suivante doit confirmer le fond de caisse.</p>
    <div class="list">${[["Ventes du service", F(s.ventes || 0)], ["Tickets", s.tickets || 0], ["Espèces versées par les serveuses", F(s.especes_versees || 0)], ["Mobile Money", F(s.mobile_money || 0)],
      ...(s.depenses_caisse ? [["Courses payées avec le tiroir", "− " + F(s.depenses_caisse)]] : []), ["Espèces attendues dans le tiroir", F(s.attendu || 0)], ["Espèces comptées", F(s.compte || 0)], ["Écart de votre service", `<b class="${(s.ecart_service || 0) < 0 ? "bad-t" : ""}">${F(s.ecart_service || 0)}</b>`]]
      .map(([l, v]) => `<div class="between" style="padding:6px 0"><span class="mu">${l}</span><span class="num">${v}</span></div>`).join("")}</div>
    ${(s.serveuses || []).length ? `<h3>Par serveuse</h3><div class="list">${s.serveuses.map(w => `<div class="between" style="padding:5px 0"><span>${esc(w.nom)}</span><span class="num">${F(w.ventes)} · ${w.tickets} ticket(s)</span></div>`).join("")}</div>` : ""}
    <button class="btn" data-a="close">Fermer</button>`; }

