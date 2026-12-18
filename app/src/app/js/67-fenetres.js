/* ═══════════════ Fenêtres ═══════════════ */
function voucherText(v) { return `${S.bar.name}\nBON DE RELIQUAT ${v.number}\nClient : ${v.client_label}\nMontant dû : ${F(v.amount)}\nServeuse : ${staffName(v.waitress_id)}\nÉmis le : ${new Date(v.issued_at).toLocaleString("fr-FR")}\nCode de vérification : ${v.code}\nÀ présenter en caisse. Valable une seule fois.`; }
function vModal() {
  const m = V.modal; if (!m) return "";
  let c = "";
  if (m.type === "ntfHelp") c = ntfHelpView();
  if (m.type === "confirm") c = `<h2>${esc(m.title)}</h2><p style="margin:0">${esc(m.text)}</p><div class="row"><button class="btn ghost grow" data-a="close">Annuler</button><button class="btn grow ${m.danger ? "bad" : ""}" data-a="okModal">${esc(m.ok)}</button></div>`;
  if (m.type === "voucher") { const v = m.v;
    c = `<h2>Bon de reliquat</h2><div class="receipt printable"><div class="c"><b>${esc(S.bar.name)}</b>${S.bar.city ? `<br>${esc(S.bar.city)}` : ""}</div><hr><div class="c"><b>BON DE RELIQUAT</b><br>N° ${esc(v.number)}</div><hr>
      <div>Client : ${esc(v.client_label)}</div><div>Montant dû : <b>${F(v.amount)}</b></div><div>Serveuse : ${esc(staffName(v.waitress_id))}</div><div>Émis le : ${new Date(v.issued_at).toLocaleString("fr-FR")}</div><hr>
      <div class="c">Code de vérification</div><div class="k">${esc(v.code)}</div><div class="qr">${qrSvg("GESCOBAR:" + S.bar.code + ":" + v.code, 3)}</div>
      <div class="c" style="font-size:12px">À présenter en caisse avec ce code. Valable une seule fois.</div></div>
      ${v.status !== "active" ? `<div class="note bad">Ce bon est ${v.status === "used" ? "déjà utilisé" : "annulé"}.</div>` : ""}
      ${isCaisse() && v.status === "active" ? `<p class="mu" style="margin:0">Imprimez le bon et remettez-le à ${esc(staffName(v.waitress_id))} : elle le donne au client.</p>` : ""}
      <div class="row">${isCaisse() && v.status === "active" ? `<button class="btn grow" data-a="prV" data-v="${v.id}">🖨 Imprimer le bon</button>` : ""}<button class="btn soft grow" data-a="copyV">Copier le texte</button>
      <a class="btn soft grow" href="https://wa.me/?text=${encodeURIComponent(voucherText(v))}" target="_blank" rel="noopener">Envoyer par WhatsApp</a></div><button class="btn ghost" data-a="close">Fermer</button>`; }
  if (m.type === "crHist") c = crHistView(m);
  if (m.type === "blPhoto") c = `<h2>Photo du bon de livraison</h2><img src="${esc(m.url)}" alt="Photo du bon de livraison" style="width:100%;border-radius:10px;border:1px solid var(--line)">
      <div class="row"><a class="btn soft grow" href="${esc(m.url)}" target="_blank" rel="noopener">Ouvrir en grand</a><button class="btn ghost grow" data-a="close">Fermer</button></div>`;
  if (m.type === "summary") { const s = m.s || {};
    c = `<h2>Rapport du ${s.date ? dfr(s.date, { weekday: "long", day: "numeric", month: "long" }) : "jour"}</h2>
      <div class="list">${[["Ventes", F(s.ventes)], ...(s.plats && s.plats.qte ? [["· dont boissons", F(s.boissons)], ["· dont plats", `${F(s.plats.montant)} <span class="mu">(${s.plats.qte} plat${s.plats.qte > 1 ? "s" : ""})</span>`]] : []),
        ["Tickets vendus", s.tickets], ["Annulés", s.annules], ["Espèces versées", F(s.especes_versees)], ["Monnaie rendue", F(s.monnaie_rendue)], ...(s.entrees && s.entrees.n ? [[`Entrées à la porte (${s.entrees.n})`, F(s.entrees.montant)]] : []), ...(s.ardoise ? [["Ventes à l’ardoise (à encaisser plus tard)", F(s.ardoise)]] : []), ...(s.ardoise_remb ? [["Ardoises remboursées", F(s.ardoise_remb)]] : []), ...(s.depenses_caisse ? [["Courses payées avec le tiroir", "− " + F(s.depenses_caisse)]] : []), ["Mobile Money", F(s.mobile_money)],
        ["Bons émis", F(s.bons_emis)], ["Espèces attendues", F(s.attendu)], ["Espèces comptées", F(s.compte)], ["Écart de caisse", `<b class="${s.ecart < 0 ? "bad-t" : s.ecart > 0 ? "ok-t" : ""}">${F(s.ecart)}</b>`]]
        .map(([l, v]) => `<div class="between" style="padding:6px 0"><span class="mu">${l}</span><span class="num">${v}</span></div>`).join("")}</div>
      <h3>Par serveuse</h3><div class="scroll"><table><tr><th>Serveuse</th><th>Ventes</th><th>Tickets</th><th>Corr.</th><th>Écart</th><th>Btl.</th></tr>
        ${(s.serveuses || []).map(w => `<tr><td>${esc(w.nom)}</td><td>${F(w.ventes)}</td><td>${w.tickets}</td><td>${w.corrections}</td><td class="${w.ecart_versements < 0 ? "bad-t" : ""}">${F(w.ecart_versements)}</td><td>${w.bouteilles_en_main}</td></tr>`).join("")}</table></div>
      <p class="mu" style="margin:0">Btl. : bouteilles encore en main au moment de la clôture.</p>
      ${s.plats && (s.plats.detail || []).length ? `<h3>Plats vendus</h3><div class="scroll"><table><tr><th>Plat</th><th>Qté</th><th>Prix</th><th>Montant</th></tr>${s.plats.detail.map(x => `<tr><td>${esc(x.plat)}</td><td>${x.qte}</td><td>${F(x.prix)}</td><td>${F(x.montant)}</td></tr>`).join("")}<tr><td><b>Total</b></td><td><b>${s.plats.qte}</b></td><td></td><td><b>${F(s.plats.montant)}</b></td></tr></table></div>` : ""}
      ${(s.services || []).length ? `<h3>Services (relèves de caisse)</h3><div class="list">${s.services.map(x => `<div class="between" style="padding:5px 0"><span>${esc(x.caisse || "")}${x.relaye_par ? " → " + esc(x.relaye_par) : ""} <span class="mu">· ${x.heure ? hm(x.heure) : ""}</span></span><span class="num">${F(x.ventes || 0)} · écart ${F(x.ecart_service || 0)}</span></div>`).join("")}</div>` : ""}
      ${(s.cuisine_pertes || []).length ? `<h3>Cuisine : pertes et repas du personnel</h3><div class="list">${s.cuisine_pertes.map(x => `<div class="between" style="padding:5px 0"><span>${x.qte}× ${esc(x.plat)} <span class="mu">· ${x.issue === "perte" ? "perte" : "personnel"}${x.note ? " · " + esc(x.note) : ""}</span></span><span class="num">${F(x.valeur || 0)}</span></div>`).join("")}</div>` : ""}
      <div class="row"><button class="btn grow" data-a="repPdf" data-wa="1">${ico("send")} Envoyer le PDF sur WhatsApp</button><button class="btn soft grow" data-a="repPdf">Télécharger le PDF</button></div>
      <button class="btn ghost" data-a="close">Fermer</button>`; }
  if (m.type === "report") c = `${reportHtml(m.r)}<div class="row noprint">${CFG.mode === "live" ? `<button class="btn grow" data-a="printReport">Enregistrer en PDF ou imprimer</button>` : `<p class="mu" style="margin:0">Le PDF s’enregistre depuis l’application en ligne : bouton « Enregistrer en PDF », puis choisissez « Enregistrer au format PDF » comme imprimante.</p>`}<button class="btn ghost grow" data-a="close">Fermer</button></div>`;
  if (m.type === "inventory") { const r = m.r || {};
    c = `<h2>Inventaire enregistré</h2><p style="margin:0">${r.ecarts ? `${r.ecarts} produit(s) corrigé(s).` : "Aucun écart : le stock compté correspond."}</p>
      ${(r.details || []).length ? `<div class="scroll"><table><tr><th>Produit</th><th>Prévu</th><th>Compté</th><th>Écart</th></tr>${r.details.map(d => `<tr><td>${esc(d.produit)}</td><td>${d.attendu}</td><td>${d.compte}</td><td class="${d.ecart < 0 ? "bad-t" : "ok-t"}">${d.ecart > 0 ? "+" : ""}${d.ecart}</td></tr>`).join("")}</table></div>` : ""}
      ${r.manquant_valeur ? `<div class="note bad between"><span>Valeur des bouteilles manquantes</span><b class="num">${F(r.manquant_valeur)}</b></div>` : ""}<button class="btn" data-a="close">Fermer</button>`; }
  if (m.type === "poster") c = `<div class="poster printable"><div class="brandmark" style="font-size:30px">GesCo<span> Bar</span></div><h2 style="margin:8px 0">${esc(S.bar.name)}</h2>
      <p>Serveuses : scannez ce code avec l’appareil photo de votre téléphone pour ouvrir l’application de caisse.</p>
      <div class="qr" style="max-width:300px;margin:0 auto">${qrSvg(joinUrl(), 8)}</div><div class="code-big num">${esc(S.bar.code)}</div><p class="mu">${esc(APP_URL)}</p></div>
      <div class="row"><button class="btn grow" data-a="print">Imprimer</button><button class="btn ghost grow" data-a="close">Fermer</button></div>`;
  if (m.type === "welcome") c = `<h2>Votre bar est créé</h2><p style="margin:0">Donnez ce code à vos serveuses pour qu’elles se connectent :</p><div class="code-big num">${esc(m.code)}</div>
    <p class="mu" style="margin:0">Étapes suivantes : ajoutez votre directeur, votre caissière et vos serveuses dans Équipe, ajustez les prix dans Stock, puis faites publier le planning de la semaine.</p><button class="btn" data-a="close">Commencer</button>`;
  if (m.type === "tk") { const t = S.tickets.find(x => x.id === m.t); V.open[m.t] = true;
    c = t ? `<h2>Ticket ${t.number ? "N°" + t.number : ""} · ${esc(staffName(t.waitress_id))}</h2>${ticket(t, { who: 1 })}<button class="btn ghost" data-a="close">Fermer</button>` : `<h2>Ticket introuvable</h2><button class="btn" data-a="close">Fermer</button>`; }
  if (m.type === "staff") { const x = S.staff.find(y => y.id === m.s) || { name: "—", role: "serveuse" }, days = weekDays(), td = today(), a = attOf(x.id, td);
    c = `<div class="who"><div class="avatar">${esc(x.name[0])}</div><div><b style="font-size:18px">${esc(x.name)}</b><span class="mu" style="display:block">${ROLES[x.role]}${x.active ? "" : " · désactivé"}</span></div></div>
      ${isMgr() || x.id === S.me.id ? `<div class="between"><span class="mu">Aujourd’hui</span>${attPill(a)}</div>` : ""}
      <h3>Semaine du ${dfr(days[0], { day: "numeric", month: "long" })}</h3>
      <div class="list">${days.map((d, i) => { const sh = shiftOf(x.id, d); return `<div class="between" style="padding:7px 0"><span class="${d === td ? "ok-t" : ""}"><b>${DOW[i]}</b> ${+d.slice(8)}</span><span class="pill ${{ morning: "amber", afternoon: "sky", night: "night", off: "", none: "" }[period(sh)]}">${shTxt(sh)}</span></div>`; }).join("")}</div>
      <div class="row">${isMgr() ? `<button class="btn soft grow" data-a="go" data-v="pres">Présences</button>` : ""}${isPdg() && x.role !== "pdg" ? `<button class="btn soft grow" data-a="go" data-v="paie">Paie</button>` : ""}<button class="btn ghost grow" data-a="close">Fermer</button></div>`; }
  if (m.type === "late") { const x = S.staff.find(y => y.id === m.s) || {};
    c = `<h2>Retard de ${esc(x.name)}</h2><p class="mu" style="margin:0">${dfr(m.day, { weekday: "long", day: "numeric", month: "long" })} · planning : ${shTxt(shiftOf(m.s, m.day))}</p>
      <div class="bills">${[5, 10, 15, 30, 45, 60].map(n => `<button data-a="setF" data-k2="late_min" data-v="${n}" class="${String(V.f.late_min) === String(n) ? "on" : ""}">${n} min</button>`).join("")}</div>
      <label class="f" for="late_min">Minutes de retard<input id="late_min" type="number" inputmode="numeric" data-k="late_min" value="${val("late_min")}" data-enter="lateGo"></label>
      <label class="f" for="att_note">Note (facultatif)<input id="att_note" data-k="att_note" value="${val("att_note")}" placeholder="Ex. problème de transport"></label>
      <div class="row"><button class="btn ghost grow" data-a="close">Annuler</button><button class="btn amber grow" data-a="lateGo">Enregistrer le retard</button></div>`; }
  if (m.type === "shift") { const x = S.staff.find(y => y.id === m.s) || {}, sh = shiftOf(m.s, m.d);
    c = `<h2>${esc(x.name)} · ${dfr(m.d, { weekday: "long", day: "numeric", month: "long" })}</h2><div class="mu">Actuellement : ${shTxt(sh)}</div>
      <div class="bills">${PRESETS.map(([l, a, b]) => `<button data-a="preset" data-s="${a}" data-e="${b}" class="${V.f.sh_s === a && V.f.sh_e === b ? "on" : ""}">${l}<br><small class="num">${a} – ${b}</small></button>`).join("")}</div>
      <div class="row"><label class="f grow" for="sh_s">Début<input id="sh_s" type="time" data-k="sh_s" value="${val("sh_s")}"></label><label class="f grow" for="sh_e">Fin<input id="sh_e" type="time" data-k="sh_e" value="${val("sh_e")}"></label></div>
      <label class="f" for="sh_n">Note visible par l’employé (facultatif)<input id="sh_n" data-k="sh_n" value="${val("sh_n")}" placeholder="Ex. inventaire à 17 h"></label>
      <button class="tgl ${V.f.sh_all ? "on" : ""}" data-a="shAll" role="switch" aria-checked="${!!V.f.sh_all}"><i></i><span>Appliquer cet horaire du lundi au dimanche</span></button>
      <div class="row"><button class="btn grow" data-a="shiftSave" data-k="travail">Enregistrer l’horaire</button><button class="btn soft grow" data-a="shiftSave" data-k="repos">Jour de repos</button></div>
      <div class="row">${sh ? `<button class="btn bad sm" data-a="shiftSave" data-k="aucun">Effacer la case</button>` : ""}<span class="grow"></span><button class="btn ghost sm" data-a="close">Fermer</button></div>`; }
  if (m.type === "pimg") c = vPimg(m);
  if (m.type === "autoplan") c = vAutoPlan();
  if (m.type === "give") c = vGive(m);
  if (m.type === "depart") c = vDepart();
  if (m.type === "hov") c = vHov(m);
  if (m.type === "kloss") c = vKloss();
  if (m.type === "menupor") c = vMenuPor(); if (m.type === "menuh") c = vMenuHrs(); if (m.type === "menuimg") c = vMenuImg();
  if (m.type === "plan") c = `<h2>Planning de la semaine</h2>${m.url ? `<img class="planimg" src="${m.url}" alt="Planning de la semaine du ${dfr(wkStart(), { day: "numeric", month: "long" })}">` : `<div class="note bad">Image indisponible sur cet appareil.</div>`}
      <div class="row">${m.url ? `<button class="btn grow" data-a="planShare">${ico("share")} Partager l’image</button><button class="btn soft grow" data-a="planDl">${ico("dl")} Télécharger</button>` : ""}</div>
      <a class="btn soft wide" href="https://wa.me/?text=${encodeURIComponent(planText())}" target="_blank" rel="noopener">Envoyer le planning en texte sur WhatsApp</a>
      <p class="mu" style="margin:0">Sur téléphone, « Partager l’image » ouvre la liste des applications : choisissez WhatsApp puis le groupe de l’équipe.</p><button class="btn ghost" data-a="close">Fermer</button>`;
  if (m.type === "avisAsk") return `<div class="scrim" data-self="1"><div class="sheet" role="dialog" aria-modal="true" aria-label="Donner mon avis">${vAvisAsk()}</div></div>`;
  if (m.type === "avis") return `<div class="scrim" data-a="close" data-self="1"><div class="sheet" role="dialog" aria-modal="true" aria-label="Donner mon avis">${vAvis()}</div></div>`;
  if (m.type === "help") return `<div class="scrim help-scrim" data-a="close" data-self="1"><div class="sheet helpsheet" role="dialog" aria-modal="true" aria-label="Aide">${vHelp()}</div></div>`;
  if (m.type === "subRecu") { const x = (S.subs || []).find(y => y.id === m.id) || {}, P = S.platform || {};
    const txt = `REÇU D’ABONNEMENT GESCO BAR\n${S.bar.legal_name || S.bar.name}\nFormule : ${planName(x.plan)} · ${x.months} mois\nMontant : ${F(x.amount)}\nPayé le ${new Date(x.created_at).toLocaleDateString("fr-FR")} par ${x.method === "orange" ? "Orange Money" : "MTN MoMo"}\nRéférence : ${x.reference}\nBISMO Agency`;
    c = `<div class="slip printable"><div class="between" style="align-items:flex-start"><div><b style="font-size:16px">BISMO Agency</b><div>Ngousso, Yaoundé</div><div>${esc(P.holder_name || "")}</div></div><img src="${LOGO}" alt="BISMO Agency" style="width:84px"></div>
      <h2 style="margin:14px 0 2px">Reçu d’abonnement GesCo Bar</h2><div>${esc(S.bar.legal_name || S.bar.name)}${S.bar.niu ? " · NIU " + esc(S.bar.niu) : ""}</div><hr>
      <div class="kv"><span>Formule</span><span>${planName(x.plan)} · ${x.months} mois</span></div><div class="kv"><span>Mode</span><span>${x.method === "orange" ? "Orange Money" : "MTN MoMo"}</span></div>
      <div class="kv"><span>Référence</span><span>${esc(x.reference || "")}</span></div><div class="kv"><span>Date</span><span>${new Date(x.created_at).toLocaleDateString("fr-FR")}</span></div><hr>
      <div class="kv"><b>Montant payé</b><b>${F(x.amount)}</b></div></div>
      <div class="row">${CFG.mode === "live" ? `<button class="btn grow" data-a="print">Imprimer</button>` : ""}<a class="btn soft grow" href="https://wa.me/?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener">Envoyer par WhatsApp</a></div><button class="btn ghost" data-a="close">Fermer</button>`; }
  if (m.type === "slip") { const p = (S.payroll || []).find(x => x.id === m.id);
    if (!p) c = `<h2>Fiche introuvable</h2><button class="btn" data-a="close">Fermer</button>`;
    else { const x = S.staff.find(y => y.id === p.staff_id) || { name: "—", role: "" }, kv = (l, v, b) => `<div class="kv"><span>${b ? `<b>${l}</b>` : l}</span>${b ? `<b>${v}</b>` : `<span>${v}</span>`}</div>`;
      c = `<div class="slip printable"><div class="between" style="align-items:flex-start"><div><b style="font-size:16px">${esc(S.bar.legal_name || S.bar.name)}</b>${S.bar.city ? `<div>${esc(S.bar.city)}</div>` : ""}${S.bar.niu ? `<div>NIU ${esc(S.bar.niu)}</div>` : ""}</div><img src="${LOGO}" alt="BISMO Agency" style="width:84px"></div>
        <h2 style="margin:14px 0 2px">Fiche de paie · ${monthName(p.month)}</h2><div>${esc(x.name)} · ${ROLES[x.role] || ""}</div><hr>
        ${kv("Salaire de base", F(p.base))}${kv("Prime", "+ " + F(p.bonus))}${kv("Retenue", "− " + F(p.deduction))}<hr>${kv("Net payé", F(p.net), 1)}
        ${kv("Mode de paiement", METH[p.method])}${kv("Date du paiement", new Date(p.paid_at).toLocaleDateString("fr-FR"))}${p.note ? kv("Note", esc(p.note)) : ""}
        <p style="font-size:11px;margin:12px 0 0;color:#555">Document généré par GesCo Bar. Signature de l’employé : ______________</p></div>
        <div class="row">${CFG.mode === "live" ? `<button class="btn grow" data-a="print">Imprimer</button>` : ""}<a class="btn soft grow" href="https://wa.me/?text=${encodeURIComponent(slipText(p, x))}" target="_blank" rel="noopener">Envoyer par WhatsApp</a></div><button class="btn ghost" data-a="close">Fermer</button>`; } }
  return `<div class="scrim" data-a="${m.type === "confirm" ? "close" : ""}" data-self="1"><div class="sheet" role="dialog" aria-modal="true">${c}</div></div>`;
}

