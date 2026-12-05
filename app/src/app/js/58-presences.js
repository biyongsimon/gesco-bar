/* ═══════════════ Présences (directeur, PDG) ═══════════════ */
const monthOpts = () => Array.from({ length: 12 }, (_, i) => { const d = new Date(Date.now() - 6 * 3600e3); d.setDate(1); d.setMonth(d.getMonth() - i); return d.toLocaleDateString("sv-SE").slice(0, 7); });
const monthSel = () => `<select id="mo" data-k="mo" aria-label="Mois" style="width:auto;max-width:100%">${monthOpts().map(m => `<option value="${m}" ${m === (V.f.mo || curMonth()) ? "selected" : ""}>${monthName(m)}</option>`).join("")}</select>`;
const statRows = () => { const mo = V.f.mo || curMonth(); return V.stats && V.stats.m === mo ? V.stats.rows : null; };
function mPres() {
  const td = today(), day = V.f.pd || td, crew = crewOf(), mo = V.f.mo || curMonth(), st = statRows();
  const pend = leavesToDecide(), done = (S.leaves || []).filter(l => l.status !== "en_attente" && l.staff_id !== S.me.id).slice(0, 8);
  const STS = [["present", "Présent"], ["retard", "Retard"], ["absent", "Absent"], ["permission", "Permission"], ["repos", "Repos"]], dA = crew.map(x => attOf(x.id, day));
  const LST = { acceptee: ["ok", "Acceptée"], refusee: ["bad", "Refusée"] };
  const share = st ? `*Bilan de présence · ${S.bar.name} · ${monthName(mo)}*\n\n` + st.filter(r => r.role !== "pdg" && r.active).map(r => `• ${r.name} : ${r.presents} présence(s), ${r.retards} retard(s)${r.minutes_retard ? ` (${r.minutes_retard} min)` : ""}, ${r.absences} absence(s), ${r.permissions} permission(s)`).join("\n") : "";
  return `<div class="stack">
    <div class="card stack"><div class="wkbar"><button class="ib" data-a="pday" data-d="-1" aria-label="Jour précédent">${ico("left")}</button>
      <div class="grow" style="text-align:center"><b>${day === td ? "Aujourd’hui" : dfr(day, { weekday: "long" })}</b><div class="mu">${dfr(day, { day: "numeric", month: "long", year: "numeric" })}</div></div>
      <button class="ib" data-a="pday" data-d="1" aria-label="Jour suivant" ${day >= td ? "disabled" : ""}>${ico("right")}</button></div>
      <div class="chips" style="justify-content:center">${["present", "retard", "absent", "permission"].map(k => `<span class="pill ${ATT[k][0]}">${ATT[k][1]} · ${dA.filter(a => a && a.status === k).length}</span>`).join("")}<span class="pill">Non pointé · ${dA.filter(a => !a).length}</span></div></div>
    ${pend.length ? `<div class="card"><h3>Demandes de permission · ${pend.length}</h3><div class="list">${pend.map((l, i) => `<div class="li rise" style="--i:${i}"><div class="grow"><b>${esc(staffName(l.staff_id))}</b>${(S.staff.find(x => x.id === l.staff_id) || {}).role === "directeur" ? ' <span class="pill night">Directeur</span>' : ""} · ${dfr(l.day_from)}${l.day_to !== l.day_from ? " → " + dfr(l.day_to) : ""}<div class="mu">${esc(l.reason)} · demandée il y a ${ago(l.created_at)}</div></div>
      <div class="row"><button class="btn sm" data-a="leaveOk" data-id="${l.id}">Accepter</button><button class="btn ghost sm" data-a="leaveNo" data-id="${l.id}">Refuser</button></div></div>`).join("")}</div></div>` : ""}
    <div class="card"><h3>Pointage du ${dfr(day, { day: "numeric", month: "long" })}</h3><div class="list">${crew.map((x, i) => { const sh = shiftOf(x.id, day), a = attOf(x.id, day);
      return `<div class="stack rise" style="padding:12px 0;gap:8px;--i:${i}"><div class="between"><div style="min-width:0"><b>${esc(x.name)}</b> <span class="mu">· ${ROLES[x.role]}</span>
        <div class="mu">Planning : ${shTxt(sh)}${a && a.arrived_at ? ` · arrivée ${hm(a.arrived_at)}` : ""}${a && a.left_at ? ` · départ ${hm(a.left_at)}` : ""}${a && a.note ? ` · « ${esc(a.note)} »` : ""}</div></div>${attPill(a)}</div>
        <div class="segs" role="group" aria-label="Statut de ${esc(x.name)}">${STS.map(([k, lb]) => `<button class="${a && a.status === k ? "on " + ATT[k][0] : ""}" data-a="att" data-s="${x.id}" data-st="${k}" data-day="${day}" aria-pressed="${!!(a && a.status === k)}">${lb}</button>`).join("")}
        ${a ? `<button data-a="att" data-s="${x.id}" data-st="aucun" data-day="${day}" aria-label="Effacer le pointage">Effacer</button>` : ""}</div></div>`; }).join("") || '<div class="empty">Aucun employé actif.</div>'}</div></div>
    <div class="card stack"><div class="row" style="justify-content:space-between"><h3>Bilan du mois</h3>${monthSel()}</div>
      ${st ? `<div class="scroll"><table><tr><th>Employé</th><th>Prévus</th><th>Présent</th><th>Retards</th><th>Absences</th><th>Perm.</th><th>Ventes</th></tr>
        ${st.filter(r => r.role !== "pdg" && r.active).map(r => `<tr><td>${esc(r.name)}<br><span class="mu">${ROLES[r.role]}</span></td><td>${r.jours_prevus}</td><td>${r.presents}</td><td class="${r.retards ? "warn-t" : ""}">${r.retards}${r.minutes_retard ? ` (${r.minutes_retard} min)` : ""}</td><td class="${r.absences ? "bad-t" : ""}">${r.absences}</td><td>${r.permissions}</td><td>${r.role === "serveuse" ? F(r.ventes) : "—"}</td></tr>`).join("")}</table></div>`
        : `<div class="empty"><span class="spin"></span> Calcul du bilan…</div>`}
      <div class="row"><button class="btn soft sm" data-a="loadStats">Actualiser</button>${st ? `<a class="btn soft sm" href="https://wa.me/?text=${encodeURIComponent(share)}" target="_blank" rel="noopener">${ico("share")} Envoyer sur WhatsApp</a>` : ""}</div></div>
    ${done.length ? `<div class="card"><h3>Permissions traitées</h3><div class="list">${done.map(l => `<div class="li"><div class="grow"><b>${esc(staffName(l.staff_id))}</b> · ${dfr(l.day_from)}${l.day_to !== l.day_from ? " → " + dfr(l.day_to) : ""}<div class="mu">${esc(l.reason)}</div></div><span class="pill ${LST[l.status][0]}">${LST[l.status][1]}</span></div>`).join("")}</div></div>` : ""}</div>`;
}

