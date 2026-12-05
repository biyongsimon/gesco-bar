/* ═══════════════ Caisse ═══════════════ */
function cKpis() {
  const DT = dayT(), act = S.tickets.filter(t => t.status !== "cancelled"), toRecv = act.filter(t => t.status === "cashed" && t.pay_method !== "credit"), pend = act.filter(t => t.change_status === "pending"), vAct = S.vouchers.filter(v => v.status === "active");
  return `<div class="kpis">${kpi("Ventes du jour", F(sum(DT.filter(sold), t => t.total)), "", `${DT.filter(sold).length} ticket(s)`)}
    ${kpi("Payé et validé", F(sum(DT.filter(t => t.status === "paid"), t => t.total)))}
    ${kpi("À recevoir", F(sum(toRecv, cashOf)), toRecv.length ? "hl" : "", "Espèces et MoMo chez les serveuses")}
    ${kpi("En service", F(sum(act.filter(t => t.status === "sent"), t => t.total)), "", `${act.filter(t => t.status === "sent").length} commande(s) envoyée(s)`)}
    ${kpi("Reliquats à rendre", pend.length ? F(sum(pend, t => t.change_due)) : "0", pend.length ? "alert" : "", pend.length ? `${pend.length} client(s)` : "")}
    ${kpi("Bons en circulation", F(sum(vAct, v => v.amount)), "", `${vAct.length} bon(s)`)}</div>`;
}
function cOps() {
  const act = S.tickets.filter(t => t.status !== "cancelled"), toRecv = act.filter(t => t.status === "cashed"), pend = act.filter(t => t.change_status === "pending");
  return cKpis() + cDirect(act, toRecv, pend, act.filter(t => t.cancel_requested), toRecv.filter(t => t.pay_method === "momo"), toRecv.filter(t => t.pay_method === "credit"));
}

