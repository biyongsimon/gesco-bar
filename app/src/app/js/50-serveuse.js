/* ═══════════════ Rendu : serveuse ═══════════════ */
function wService() {
  const mine = S.tickets.filter(t => t.waitress_id === S.me.id && t.status !== "cancelled");
  const today = mine.filter(t => S.day && t.day_id === S.day.id);
  const cashHand = sum(mine.filter(t => t.status === "cashed" && t.pay_method === "cash"), cashOf);
  const hold = S.holdings.filter(h => h.waitress_id === S.me.id && h.qty !== 0);
  const inHand = sum(hold, h => Math.max(0, h.qty)), owe = sum(hold, h => Math.max(0, -h.qty));
  const lists = { open: mine.filter(t => ["draft", "sent"].includes(t.status)), cash: mine.filter(t => t.status === "cashed" || (t.status === "paid" && t.change_status === "pending")), done: mine.filter(t => t.status === "paid" && t.change_status !== "pending") };
  const L = lists[V.wf] || lists.open, salle = isHead() ? S.tickets.filter(t => t.waitress_id !== S.me.id && ["draft", "sent", "cashed"].includes(t.status) && !isCounter(t) && t.total > 0).length : 0;
  const age = remitAge(mine), [r1] = remitR();
  const remind = cashHand && age != null && r1 > 0 && age >= r1 ? `<div class="note warn between" style="margin-bottom:14px;flex-wrap:wrap;gap:8px" role="alert"><span>💵 <b>Pensez à verser ${F(cashHand)} à la caisse</b> : encaissé depuis ${age} min.</span></div>` : "";
  return shiftBanner() + headLine() + remind +
    `<div class="kpis">${kpi("Mes ventes du jour", F(sum(today.filter(sold), t => t.total)), "", `${today.filter(sold).length} ticket(s)`)}
    ${kpi("Espèces à remettre", F(cashHand), cashHand ? "hl" : "", cashHand ? "À verser à la caisse" : "Rien à verser")}
    ${kpi("Tickets en cours", lists.open.length)}${kpi("Bouteilles en main", inHand, owe ? "hl" : "", owe ? `${owe} à prendre à la caisse` : "")}</div>
    ${hold.length ? `<div class="card stack" style="margin-bottom:14px"><h3>Bouteilles en main</h3><div class="chips">${hold.map(h => h.qty > 0 ? `<span class="chip"><b class="num">${h.qty}</b> ${esc(prodName(h.product_id))}</span>`
      : `<span class="chip owe">À prendre à la caisse : <b class="num">${-h.qty}</b> ${esc(prodName(h.product_id))}</span>`).join("")}</div></div>` : ""}
    <div class="card" style="margin-bottom:14px"><label class="f" for="client">Nouveau ticket</label><div class="row" style="margin-top:6px"><input id="client" class="grow" data-k="client" value="${val("client")}" placeholder="Nom du client ou repère (ex. Table du fond)" data-enter="newT" autocomplete="off"><button class="btn" data-a="newT">Ouvrir le ticket</button></div></div>
    <div class="seg">${[["open", "En cours", lists.open.length], ["cash", "À remettre", lists.cash.length], ["done", "Terminés", lists.done.length], ...(isHead() ? [["salle", "Salle", salle]] : [])].map(([k, l, n]) => `<button class="${V.wf === k ? "on" : ""}" data-a="wf" data-v="${k}">${l} (${n})</button>`).join("")}</div>
    <div class="stack">${V.wf === "salle" && isHead() ? `<p class="mu" style="margin:0">Vous êtes cheffe de salle : vous voyez toutes les tables. « Prendre » une table la met dans vos tickets ; « Confier à… » la donne à une autre serveuse.</p>${salleList()}` : L.map(t => ticket(t)).join("") || `<div class="empty">${V.wf === "open" ? "Aucun ticket en cours. Saisissez le nom du client ci-dessus pour commencer." : "Rien ici pour le moment."}</div>`}</div>`;
}

