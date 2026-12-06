/* ═══════════════ PDG : accueil et paie ═══════════════ */
function pHome() {
  const td = today(), DT = dayT(), act = S.tickets.filter(t => t.status !== "cancelled"), toRecv = act.filter(t => t.status === "cashed"), cur = curMonth(), r = V.rev;
  const curM = r ? (r.months.find(m => m.month === cur) || { total: 0, tickets: 0 }) : null, crew = crewOf();
  const planned = crew.filter(x => (shiftOf(x.id, td) || {}).kind === "travail"), here = crew.filter(x => { const a = attOf(x.id, td); return a && ["present", "retard"].includes(a.status); });
  const paidM = (S.payroll || []).filter(p => p.month === cur), unpaid = crew.filter(x => !paidM.some(p => p.staff_id === x.id) && ((S.salaries || []).find(y => y.staff_id === x.id) || {}).salary);
  const pend = leavesToDecide(), alerts = act.filter(t => t.cancel_requested || (t.status === "cashed" && t.pay_method === "momo") || t.change_status === "pending");
  const h = new Date().getHours(), hello = h < 12 ? "Bonjour" : h < 18 ? "Bon après-midi" : "Bonsoir";
  const todo = [pend.length && ["check", `${pend.length} demande(s) de permission`, pend.some(l => (S.staff.find(x => x.id === l.staff_id) || {}).role === "directeur") ? "Dont une demande du directeur, à valider par vous" : "Le directeur s’en occupe, vous pouvez aussi décider", "pres"],
    alerts.length && ["orders", `${alerts.length} opération(s) de caisse en cours`, "Annulations, Mobile Money, reliquats : la caissière s’en occupe", null],
    lateOrders().length && ["alert", `${lateOrders().length} commande(s) servie(s) en retard`, "Plus de 10 minutes sans service", "sales"],
    unpaid.length && ["pay", `${unpaid.length} salaire(s) à payer`, monthName(cur), "paie"],
    (() => { const ps = planState(); return ps.essai ? (ps.expired ? ["star", "Essai gratuit terminé", "Choisissez votre formule", "abo"] : ["star", `Essai gratuit : ${ps.days} jour(s) restant(s)`, "Choisissez votre formule quand vous êtes prêt", "abo"]) : ps.expired ? ["star", "Abonnement expiré", "Renouvelez en un geste", "abo"] : ps.days != null && ps.days <= 7 ? ["star", `Abonnement : ${ps.days} jour(s) restant(s)`, "Renouvelez en un geste", "abo"] : null; })(),
    (() => { const r = (S.reports || [])[0]; return r && r.status === "pret" && r.ready_at && Date.now() - new Date(r.ready_at) < 3 * 864e5 ? ["bilan", "Bilan de la semaine prêt", (r.summary && r.summary.resume || "").slice(0, 90), "bilan"] : null; })(),
    (() => { const v = vigAVerifier(), r = (V.vig && V.vig.data && V.vig.data.anomalies || []).filter(a => a.niveau === "rouge");
      return v.length || r.length ? ["ctrl", v.length ? `Contrôle : ${v.length} serveuse(s) à vérifier` : `Contrôle : ${r.length} anomalie(s) grave(s)`,
        v.length ? v.map(w => w.nom).join(", ") + " · " + (v[0].signaux[0] || {}).texte : r[0].texte, "ctrl"] : null; })(),
    !S.bar.niu && ["gear", "Identité légale à compléter", "Raison sociale et NIU (facultatif)", "settings"]].filter(Boolean);
  return `<div class="stack"><div class="hero-pdg"><div style="min-width:0"><span class="eyebrow">${dfr(td, { weekday: "long", day: "numeric", month: "long" })}</span><h2>${hello} ${esc(S.me.name)}</h2>
      <p>${esc(S.bar.name)} · ${here.length} employé(s) présent(s) sur ${planned.length} prévu(s)</p></div><div class="hero-num"><span>Ventes du jour</span><b class="num">${F(sum(DT.filter(sold), t => t.total))}</b></div></div>
    <div class="kpis" style="margin:0">${kpi("Ce mois-ci", curM ? F(curM.total) : "…", "hl", curM ? `${curM.tickets} ticket(s)` : "Calcul…")}
      ${kpi("En service", F(sum(act.filter(t => t.status === "sent"), t => t.total)), "", `${act.filter(t => t.status === "sent").length} commande(s)`)}
      ${kpi("Chez les serveuses", F(sum(toRecv, cashOf)), toRecv.length ? "hl" : "", "Argent encaissé, pas encore versé")}
      ${kpi("Salaires payés ce mois", F(sum(paidM, p => p.net)), "", `${paidM.length} / ${crew.length} employé(s)`)}</div>
    <div class="card"><h3>À votre attention</h3><div class="list">${todo.map(([ic, t, s2, k], i) => k ? `<button class="todo rise" style="--i:${i}" data-a="go" data-v="${k}">${ico(ic)}<span class="grow"><b>${t}</b><small>${esc(s2)}</small></span>${ico("right")}</button>` : `<div class="todo rise" style="--i:${i}">${ico(ic)}<span class="grow"><b>${t}</b><small>${esc(s2)}</small></span></div>`).join("") || '<div class="empty">Tout est en ordre.</div>'}</div></div>
    <div class="grid"><div class="card"><div class="between"><h3>Équipe aujourd’hui</h3><button class="btn ghost sm" data-a="go" data-v="pres">Détails</button></div>
      <div class="list">${crew.map(x => `<div class="between" style="padding:8px 0"><span><b>${esc(x.name)}</b> <span class="mu">· ${ROLES[x.role]} · ${shTxt(shiftOf(x.id, td))}</span></span>${attPill(attOf(x.id, td))}</div>`).join("") || '<div class="empty">Ajoutez votre équipe dans Équipe.</div>'}</div></div>
      <div class="card"><h3>Ventes par serveuse aujourd’hui</h3>${salesBars(DT)}</div></div>
    ${(() => { const d0 = S.days[0]; if (!d0) return ""; const e = (d0.counted_cash || 0) - (d0.expected_cash || 0);
      return `<div class="card stack"><div class="between"><h3>Dernière journée clôturée</h3><span class="pill ${e < 0 ? "bad" : "ok"}">Écart ${F(e)}</span></div>
        <div class="between"><span><b>${dfr(d0.business_date, { weekday: "long", day: "numeric", month: "long" })}</b><br><span class="mu">Clôturée par ${esc(staffName(d0.closed_by))} à ${hm(d0.closed_at)}</span></span><b class="num" style="font:800 20px var(--display)">${F(d0.summary && d0.summary.ventes)}</b></div>
        <button class="btn soft" data-a="showDay" data-id="${d0.id}">Voir le rapport de la caisse</button></div>`; })()}
    <div class="card"><h3>Accès rapide</h3><div class="quick">${["bilan", "paie", "acc", "rev", "sales", "planning", "team", "day"].map((k, i) => `<button data-a="go" data-v="${k}" style="--i:${i}">${ico(SEC[k][1])}<span>${SEC[k][0]}</span></button>`).join("")}</div></div></div>`;
}
function pPaie() {
  const mo = V.f.mo || curMonth(), st = statRows(), paid = id => (S.payroll || []).find(p => p.staff_id === id && p.month === mo), salOf = id => ((S.salaries || []).find(x => x.staff_id === id) || {}).salary || 0;
  const crew = S.staff.filter(x => x.role !== "pdg" && (x.active || paid(x.id))).sort(roleSort);
  const mass = sum(crew.filter(x => x.active), x => salOf(x.id)), done = sum(crew, x => (paid(x.id) || {}).net || 0), rest = sum(crew.filter(x => x.active && !paid(x.id)), x => salOf(x.id));
  const kv = (l, v) => `<div class="between" style="padding:6px 0"><span class="mu">${l}</span><span class="num">${v}</span></div>`;
  return `<div class="stack"><div class="card stack"><div class="row" style="justify-content:space-between"><h3>Paie du mois</h3>${monthSel()}</div>
      <p class="mu" style="margin:0">Fixez le salaire de base, ajoutez une prime ou une retenue, puis payez. Chaque paiement entre dans la comptabilité (Salaires) et l’employé retrouve sa fiche de paie dans son application.</p></div>
    <div class="kpis" style="margin:0">${kpi("Masse salariale", F(mass), "", `${crew.filter(x => x.active).length} employé(s)`)}${kpi("Déjà payé", F(done), "", `${crew.filter(x => paid(x.id)).length} / ${crew.length}`)}${kpi("Reste à payer", F(rest), rest ? "hl" : "")}</div>
    ${crew.map((x, i) => { const p = paid(x.id), base = salOf(x.id), r = st && st.find(y => y.id === x.id), daily = Math.round(base / 26), sug = r && r.absences ? r.absences * daily : 0;
      const net = base + (num("pb_" + x.id) || 0) - (num("pd_" + x.id) || 0);
      return `<div class="card stack rise" style="--i:${i}"><div class="between"><div style="min-width:0"><b style="font-size:17px">${esc(x.name)}</b> <span class="mu">· ${ROLES[x.role]}${x.active ? "" : " · désactivé"}</span></div>
        ${p ? `<span class="pill ok">Payé · ${F(p.net)}</span>` : base ? `<span class="pill warn">À payer</span>` : `<span class="pill">Salaire à fixer</span>`}</div>
        ${r ? `<div class="chips"><span class="chip">${r.presents} présence(s) / ${r.jours_prevus} prévue(s)</span>${r.retards ? `<span class="chip">${r.retards} retard(s) · ${r.minutes_retard} min</span>` : ""}${r.absences ? `<span class="chip owe">${r.absences} absence(s)</span>` : ""}${r.permissions ? `<span class="chip">${r.permissions} permission(s)</span>` : ""}${x.role === "serveuse" ? `<span class="chip">Ventes ${F(r.ventes)}</span>` : ""}</div>` : ""}
        ${p ? `<div class="list">${kv("Salaire de base", F(p.base))}${kv("Prime", "+ " + F(p.bonus))}${kv("Retenue", "− " + F(p.deduction))}${kv("Net payé", `<b>${F(p.net)}</b>`)}${kv("Payé le", `${new Date(p.paid_at).toLocaleDateString("fr-FR")} · ${METH[p.method]}`)}</div>
          <div class="row"><button class="btn soft sm grow" data-a="slip" data-id="${p.id}">Fiche de paie</button><button class="btn bad sm" data-a="payCancel" data-id="${p.id}">Annuler le paiement</button></div>`
        : `<div class="row" style="align-items:flex-end"><label class="f grow" for="sal_${x.id}">Salaire de base mensuel (FCFA)<input id="sal_${x.id}" type="number" inputmode="numeric" data-k="sal_${x.id}" value="${esc(V.f["sal_" + x.id] ?? (base || ""))}" placeholder="Ex. 60000"></label><button class="btn soft" data-a="salSet" data-s="${x.id}">Enregistrer</button></div>
          ${base && x.active ? `<div class="row"><label class="f grow" for="pb_${x.id}">Prime<input id="pb_${x.id}" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" data-k="pb_${x.id}" value="${val("pb_" + x.id)}" placeholder="0"></label>
            <label class="f grow" for="pd_${x.id}">Retenue<input id="pd_${x.id}" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" data-k="pd_${x.id}" value="${val("pd_" + x.id)}" placeholder="0"></label>
            <label class="f grow" for="pm_${x.id}">Payé par<select id="pm_${x.id}" data-k="pm_${x.id}">${Object.entries(METH).map(([k, l]) => `<option value="${k}" ${(V.f["pm_" + x.id] || "cash") === k ? "selected" : ""}>${l[0].toUpperCase() + l.slice(1)}</option>`).join("")}</select></label></div>
            ${sug ? `<div class="note info between" style="flex-wrap:wrap"><span>Retenue suggérée : ${r.absences} absence(s) × ${F(daily)} (salaire ÷ 26 jours)</span><button class="btn soft sm" data-a="setF" data-k2="pd_${x.id}" data-v="${sug}">Appliquer ${F(sug)}</button></div>` : ""}
            <div class="between"><span class="mu">Net à payer</span><b class="num" style="font:800 22px var(--display)">${F(net)}</b></div>
            <button class="btn" data-a="pay" data-s="${x.id}" ${net > 0 ? "" : "disabled"}>Payer ${esc(x.name)} · ${F(net)}</button>` : ""}`}</div>`; }).join("") || '<div class="card empty">Ajoutez votre équipe dans Équipe.</div>'}</div>`;
}

