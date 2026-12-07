/* ═══════════════ Directeur : supervision ═══════════════ */
function salesBars(DT) {
  const ws = S.staff.filter(x => x.role === "serveuse" && (x.active || DT.some(t => t.waitress_id === x.id))).map(x => [x, sum(DT.filter(t => sold(t) && t.waitress_id === x.id), t => t.total)]).sort((a, b) => b[1] - a[1]);
  const mx = Math.max(1, ...ws.map(x => x[1]));
  return `<div class="bars" style="margin-top:10px">${ws.map(([x, v], i) => `<div class="bar"><span>${esc(x.name)}</span><div class="tr"><div class="fl gx" style="width:${v / mx * 100}%;--i:${i}"></div></div><b class="num">${F(v)}</b></div>`).join("") || '<span class="mu">Aucune serveuse dans l’équipe.</span>'}</div>`;
}
// Le directeur ne paie pas l'abonnement : il est seulement prévenu de la fin pour alerter le PDG
function dirAboNote() { if (typeof planState !== "function") return ""; const ps = planState(); if (ps.beta || ps.provisional) return "";
  if (ps.expired) return `<div class="note bad"><b>${ps.essai ? "L’essai gratuit est terminé." : "L’abonnement est expiré."}</b> Prévenez le PDG : lui seul renouvelle depuis la rubrique Abonnement.</div>`;
  return ps.days != null && ps.days <= 7 ? `<div class="note warn"><b>${ps.essai ? "L’essai gratuit" : "L’abonnement"} se termine dans ${ps.days} jour(s).</b> Prévenez le PDG : lui seul renouvelle depuis la rubrique Abonnement.</div>` : ""; }
function dSup() {
  const td = today(), DT = dayT(), crew = crewOf();
  const sent = S.tickets.filter(t => t.status === "sent" && !isCounter(t)).sort((a, b) => (a.sent_at || a.created_at) < (b.sent_at || b.created_at) ? -1 : 1);
  const late = lateOrders(), planned = crew.filter(x => (shiftOf(x.id, td) || {}).kind === "travail"), here = crew.filter(x => { const a = attOf(x.id, td); return a && ["present", "retard"].includes(a.status); });
  const pend = leavesToDecide();
  const row = (t, i) => { const m = Math.round((Date.now() - new Date(t.sent_at || t.created_at)) / 60000), cls = t.served_at ? "ok" : m > 20 ? "bad" : m > 10 ? "warn" : "";
    return `<div class="li rise" style="--i:${i}"><div class="grow"><b>${esc(t.client_label)}</b> <span class="mu">· N°${t.number || "—"} · ${esc(staffName(t.waitress_id))}</span>
      <div class="mu">${t.items.map(x => `${x.qty} ${esc(prodName(x.product_id))}`).join(", ") || "—"} · ${F(t.total)}</div></div>
      <div class="row"><span class="pill ${cls}">${t.served_at ? `Servie ✓ ${hm(t.served_at)}` : `Pas encore servie · ${ago(t.sent_at || t.created_at)}`}</span>${t.cancel_requested ? '<span class="pill bad">Annulation demandée</span>' : ""}</div></div>`; };
  return `<div class="stack">${shiftBanner()}${dirAboNote()}
    <div class="kpis" style="margin:0">${kpi("Équipe présente", `${here.length} / ${planned.length}`, here.length < planned.length ? "hl" : "", "présents / planifiés aujourd’hui")}
      ${kpi("Commandes en cours", sent.length, "", `${sent.filter(t => t.served_at).length} déjà servie(s)`)}
      ${kpi("Service en retard", late.length, late.length ? "alert" : "", "Plus de 10 min sans être servie")}
      ${kpi("Ventes du jour", F(sum(DT.filter(sold), t => t.total)), "", `${DT.filter(sold).length} ticket(s)`)}</div>
    ${pend.length ? `<button class="note warn between banner-btn" data-a="go" data-v="pres"><span><b>${pend.length} demande(s) de permission</b> à traiter</span><span>Ouvrir ›</span></button>` : ""}
    <div class="card"><div class="between"><h3>Commandes à surveiller</h3><span class="row mu" style="gap:6px"><span class="live-dot"></span>En direct</span></div>
      <p class="mu" style="margin:4px 0 0">Vous vous assurez que chaque commande est prise et servie. La validation des paiements reste à la caisse.</p>
      <div class="list">${sent.map(row).join("") || '<div class="empty">Aucune commande en cours.</div>'}</div></div>
    <div class="card"><div class="between"><h3>Équipe aujourd’hui</h3><button class="btn ghost sm" data-a="go" data-v="pres">Toutes les présences</button></div><div class="list">${crew.map((x, i) => { const sh = shiftOf(x.id, td), a = attOf(x.id, td);
      return `<div class="li rise" style="--i:${i}"><div class="grow"><b>${esc(x.name)}</b> <span class="mu">· ${ROLES[x.role]}</span><div class="mu">${shTxt(sh)}${a && a.arrived_at ? ` · arrivée ${hm(a.arrived_at)}` : ""}</div></div>
        <div class="row">${a ? attPill(a) : sh && sh.kind === "travail" ? `<button class="btn sm" data-a="att" data-s="${x.id}" data-st="present">Présent</button><button class="btn ghost sm" data-a="att" data-s="${x.id}" data-st="retard">Retard</button><button class="btn bad sm" data-a="att" data-s="${x.id}" data-st="absent">Absent</button>` : attPill(a)}</div></div>`; }).join("") || '<div class="empty">Ajoutez votre équipe dans Équipe.</div>'}</div></div>
    <div class="card"><h3>Ventes par serveuse aujourd’hui</h3>${salesBars(DT)}</div>
    </div>`;
}

