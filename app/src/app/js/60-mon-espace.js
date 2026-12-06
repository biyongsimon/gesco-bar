/* ═══════════════ Mon espace (tous sauf PDG) ═══════════════ */
function vMoi() {
  const me = S.me.id, td = today(), m = curMonth(), att = (S.attendance || []).filter(a => a.staff_id === me).sort((a, b) => a.day < b.day ? 1 : -1), mA = att.filter(a => a.day.slice(0, 7) === m);
  const lv = (S.leaves || []).filter(l => l.staff_id === me), sal = (S.salaries || []).find(x => x.staff_id === me), pays = (S.payroll || []).filter(p => p.staff_id === me);
  const LST = { en_attente: ["warn", "En attente"], acceptee: ["ok", "Acceptée"], refusee: ["bad", "Refusée"] };
  return `<div class="stack">${shiftBanner()}${waCard()}${printCard()}
    <div class="kpis" style="margin:0">${kpi("Présences ce mois", mA.filter(a => ["present", "retard"].includes(a.status)).length)}
      ${kpi("Retards", mA.filter(a => a.status === "retard").length, mA.some(a => a.status === "retard") ? "hl" : "", `${sum(mA, a => a.late_minutes)} min au total`)}
      ${kpi("Absences", mA.filter(a => a.status === "absent").length, mA.some(a => a.status === "absent") ? "alert" : "")}${kpi("Permissions", mA.filter(a => a.status === "permission").length)}</div>
    <div class="card stack"><h3>Demander une permission</h3>
      <div class="row"><label class="f grow" for="lv_from">Du<input id="lv_from" type="date" data-k="lv_from" value="${esc(V.f.lv_from || td)}" min="${td}"></label>
      <label class="f grow" for="lv_to">Au<input id="lv_to" type="date" data-k="lv_to" value="${esc(V.f.lv_to || V.f.lv_from || td)}" min="${td}"></label></div>
      <label class="f" for="lv_r">Motif<input id="lv_r" data-k="lv_r" value="${val("lv_r")}" placeholder="Ex. rendez-vous à l’hôpital, deuil, examen…"></label>
      <button class="btn" data-a="leaveReq">Envoyer la demande ${ROLE() === "directeur" ? "au PDG" : "au directeur"}</button></div>
    <div class="card"><h3>Mes demandes</h3><div class="list">${lv.map(l => `<div class="li"><div class="grow"><b>${dfr(l.day_from)}${l.day_to !== l.day_from ? " → " + dfr(l.day_to) : ""}</b><div class="mu">${esc(l.reason)}</div></div><span class="pill ${LST[l.status][0]}">${LST[l.status][1]}</span></div>`).join("") || '<div class="empty">Aucune demande pour le moment.</div>'}</div></div>
    <div class="card"><h3>Mon historique de présence</h3><div class="list">${att.slice(0, 14).map(a => `<div class="between" style="padding:9px 0"><span>${dfr(a.day, { weekday: "long", day: "numeric", month: "short" })}${a.arrived_at ? `<br><span class="mu">arrivée ${hm(a.arrived_at)}${a.left_at ? ", départ " + hm(a.left_at) : ""}</span>` : ""}</span>${attPill(a)}</div>`).join("") || '<div class="empty">Aucun pointage enregistré.</div>'}</div></div>
    ${sal || pays.length ? `<div class="card stack"><h3>Ma paie</h3>${sal ? `<div class="between"><span class="mu">Salaire de base</span><b class="num">${F(sal.salary)}</b></div>` : ""}
      <div class="list">${pays.map(p => `<div class="li"><div class="grow"><b>${monthName(p.month)}</b><div class="mu">Payé le ${new Date(p.paid_at).toLocaleDateString("fr-FR")} · ${METH[p.method]}</div></div><b class="num">${F(p.net)}</b><button class="btn soft sm" data-a="slip" data-id="${p.id}">Fiche de paie</button></div>`).join("") || '<div class="empty">Aucun paiement enregistré pour le moment.</div>'}</div></div>` : ""}</div>`;
}

