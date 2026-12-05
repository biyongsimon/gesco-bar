/* Assistance : discussions de l'assistant IA, demandes transmises à BISMO */
const supNew = t => t.status === "transmis" && (!t.admin_seen_at || new Date(t.last_msg_at) > new Date(t.admin_seen_at));
const ROLE_L = { pdg: "PDG", directeur: "Directeur", caisse: "Caisse", serveuse: "Serveuse" };
const STAT = { ia: ["Assistant IA", ""], transmis: ["Transmis à BISMO", "warn"], resolu: ["Résolu", "ok"] };
function vAssistance() {
  const all = V.data.sup || [], f = V.supF || "transmis", list = all.filter(t => f === "tous" || t.status === f), t = all.find(x => x.id === V.thr);
  const cnt = k => all.filter(x => k === "tous" || x.status === k).length;
  return `<div class="ph"><div><h1>Assistance</h1><p class="mu" style="margin:4px 0 0">L’assistant IA répond 24 h/24. Les demandes qu’il ne peut pas régler arrivent ici, marquées « Transmis à BISMO ».</p></div><button class="btn soft" data-a="reload">Actualiser</button></div>
    <div class="chips sc" style="margin-bottom:14px">${[["transmis", "À traiter"], ["ia", "Réglées par l’IA"], ["resolu", "Résolues"], ["tous", "Toutes"]].map(([k, l]) => `<button class="chip ${f === k ? "on" : ""}" data-a="supF" data-v="${k}">${l} <b>${cnt(k)}</b></button>`).join("")}</div>
    <div class="sup"><div class="card supl">${list.map(x => `<button class="supi ${x.id === V.thr ? "on" : ""}" data-a="openThr" data-id="${x.id}">
        <span class="row" style="justify-content:space-between"><b>${esc(x.bar_name || "Visiteur (non connecté)")}</b>${supNew(x) ? `<span class="pill bad">Nouveau</span>` : `<span class="mu" style="font-size:12px">${ago(x.last_msg_at)}</span>`}</span>
        <span class="mu" style="font-size:13px">${x.kind === "reactivation" ? `<b style="color:var(--bad)">Réactivation</b> · ` : ""}${esc(x.staff_name ? x.staff_name + " · " + (ROLE_L[x.staff_role] || "") : x.contact || "Sans contact")}${x.urgence === "urgente" ? ` · <b style="color:var(--bad)">urgent</b>` : ""}</span>
        <span class="supd">${esc(x.summary || x.dernier || "")}</span></button>`).join("") || `<div class="empty">Aucune discussion ici.</div>`}</div>
      <div class="card stack supt">${t ? vThread(t) : `<div class="empty">Choisissez une discussion pour lire l’échange et répondre.</div>`}</div></div>`;
}
function vThread(t) {
  const who = { client: t.staff_name || "Client", ia: "Assistant IA", bismo: "BISMO Agency" };
  return `<div class="row" style="justify-content:space-between"><div><h2 style="font-size:20px">${esc(t.bar_name || "Visiteur")}${t.bar_code ? ` <span class="mu" style="font-size:14px">${esc(t.bar_code)}</span>` : ""}</h2>
      <span class="mu" style="font-size:13px">${esc([t.staff_name, ROLE_L[t.staff_role], t.contact].filter(Boolean).join(" · ") || "Sans contact")} · ouvert ${ago(t.created_at)}</span></div><span class="pill ${STAT[t.status]?.[1] || ""}">${STAT[t.status]?.[0] || esc(t.status)}</span></div>
    ${t.summary ? `<div class="kv" style="border:0;background:var(--warn-soft);border-radius:10px;padding:10px 12px"><span><b>${t.kind === "reactivation" ? "Demande de réactivation" : "Résumé de l’IA"} :</b> ${esc(t.summary)}</span></div>` : ""}
    ${(() => { const b = t.kind === "reactivation" && (V.data.bars || []).find(x => x.id === t.bar_id); return b ? `<div class="row">${b.suspended ? `<span class="pill bad">Bar suspendu</span><button class="btn ok sm" data-a="suspend" data-id="${b.id}" data-v="0" ${V.busy ? "disabled" : ""}>Réactiver l’accès</button>` : `<span class="pill ok">Accès rétabli</span>`}<button class="btn soft sm" data-a="openBar" data-id="${b.id}">Voir la fiche du bar</button></div>` : ""; })()}
    <div class="slog">${(V.msgs || []).map(m => `<div class="sm ${m.sender}"><small>${who[m.sender] || m.sender} · ${new Date(m.created_at).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</small>${esc(m.body).replace(/\n/g, "<br>")}${(m.files || []).length ? `<div class="row" style="margin-top:8px;gap:6px">${m.files.map((f, i) => `<button class="btn soft sm" data-a="proofOpen" data-p="${esc(f)}">📎 ${/\.pdf$/i.test(f) ? "PDF" : "Photo"} ${i + 1}</button>`).join("")}</div>` : ""}</div>`).join("") || `<div class="empty"><span class="spin"></span></div>`}</div>
    <label class="f">Votre réponse (le client la lit dans sa fenêtre d’aide)<textarea id="rep_${t.id}" rows="3" placeholder="Écrivez votre réponse…">${esc(V.f["rep_" + t.id] || "")}</textarea></label>
    <div class="row"><button class="btn" data-a="reply" data-id="${t.id}" ${V.busy ? "disabled" : ""}>Envoyer</button><button class="btn ok" data-a="reply" data-id="${t.id}" data-close="1" ${V.busy ? "disabled" : ""}>Envoyer et marquer résolu</button>${t.status !== "resolu" ? `<button class="btn soft" data-a="reply" data-id="${t.id}" data-close="1" data-silent="1">Marquer résolu sans répondre</button>` : ""}</div>`;
}
/* Avis des utilisateurs */
const AVT = { simple: "Facile à utiliser", rapide: "Fait gagner du temps", fiable: "Caisse plus fiable", utile: "Très utile au bar", manque: "Il manque une fonction", bug: "J’ai eu un bug", lent: "C’est lent", prix: "Le prix", autre: "Autre" };
const stars = n => `<span class="stz" aria-label="${n} sur 5">${"★".repeat(n)}<i>${"★".repeat(5 - n)}</i></span>`;
function vAvis() {
  const all = V.data.avis || [], f = V.avF || "tous", list = all.filter(a => f === "tous" || (f === "neg" ? a.rating <= 2 : f === "pos" ? a.rating >= 4 : f === "msg" ? a.message : true));
  const n = all.length, avg = n ? all.reduce((s, a) => s + a.rating, 0) / n : 0, dist = [5, 4, 3, 2, 1].map(r => [r, all.filter(a => a.rating === r).length]);
  const tc = Object.keys(AVT).map(k => [k, all.filter(a => (a.topics || []).includes(k)).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
  const ROL = { pdg: "PDG", directeur: "Directeur", caisse: "Caisse", serveuse: "Serveuse" };
  return `<div class="ph"><div><h1>Avis</h1><p class="mu" style="margin:4px 0 0">Ce que les équipes des bars pensent de GesCo Bar (menu de l’application → « Donner mon avis »).</p></div>${all.some(a => !a.admin_seen_at) ? `<button class="btn soft" data-a="avSeen">Tout marquer comme lu</button>` : ""}</div>
    <div class="grid2" style="margin-bottom:14px"><div class="card stack"><h3>Note moyenne</h3><div class="row" style="align-items:flex-end;gap:12px"><b style="font:800 44px/1 var(--display)">${n ? avg.toFixed(1).replace(".", ",") : "—"}</b><div>${stars(Math.round(avg))}<div class="mu" style="font-size:13px">${n} avis</div></div></div>
        ${dist.map(([r, c]) => `<div class="row" style="flex-wrap:nowrap;gap:8px;font-size:13px"><span style="width:28px">${r} ★</span><span class="bar-h"><i style="width:${n ? c / n * 100 : 0}%"></i></span><span class="num" style="width:24px;text-align:right">${c}</span></div>`).join("")}</div>
      <div class="card stack"><h3>Sujets les plus cités</h3>${tc.length ? tc.map(([k, c]) => `<div class="kv"><span>${AVT[k]}</span><b class="num">${c}</b></div>`).join("") : `<div class="empty">Pas encore de sujet cité.</div>`}</div></div>
    <div class="chips sc" style="margin-bottom:14px">${[["tous", "Tous"], ["neg", "1 à 2 ★"], ["pos", "4 à 5 ★"], ["msg", "Avec message"]].map(([k, l]) => `<button class="chip ${f === k ? "on" : ""}" data-a="avF" data-v="${k}">${l}</button>`).join("")}</div>
    <div class="stack">${list.map(a => `<div class="card stack" style="gap:6px${a.admin_seen_at ? "" : ";border-color:var(--brand)"}"><div class="row" style="justify-content:space-between">${stars(a.rating)}<span class="mu" style="font-size:12px">${!a.admin_seen_at ? `<span class="pill ok">Nouveau</span> ` : ""}${new Date(a.created_at).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span></div>
        <div class="mu" style="font-size:13px"><b style="color:var(--ink)">${esc(a.staff_name || "Ancien membre")}</b> · ${ROL[a.role] || ""} · ${esc(a.bar_name || "")} <span class="mu">${esc(a.bar_code || "")}</span></div>
        ${(a.topics || []).length ? `<div class="chips">${a.topics.map(t => `<span class="chip" style="font-size:12px;padding:3px 9px">${AVT[t] || esc(t)}</span>`).join("")}</div>` : ""}
        ${a.message ? `<p style="margin:0;white-space:pre-wrap;overflow-wrap:anywhere">${esc(a.message)}</p>` : ""}</div>`).join("") || `<div class="card empty">Aucun avis pour le moment. Invitez vos bars à toucher « Donner mon avis » dans le menu de l’application.</div>`}</div>`;
}
function vJournal() {
  const name = id => (V.data.bars.find(b => b.id === id) || {}).name || "";
  const L = { paiement_auto: ["Abonnement payé en direct", "spark", "ok"], paiement_valide: ["Paiement validé", "check", "ok"], paiement_refuse: ["Paiement refusé", "x", "bad"], bar_modifie: ["Bar modifié", "store", "sky"], kyc: ["Identité vérifiée ou mise à jour", "user", "night"], reglages: ["Réglages modifiés", "sliders", "warn"] };
  const day = d => { const x = new Date(d), t = new Date(), y = new Date(Date.now() - 864e5), same = (a, b) => a.toDateString() === b.toDateString(); return same(x, t) ? "Aujourd’hui" : same(x, y) ? "Hier" : x.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: x.getFullYear() === t.getFullYear() ? undefined : "numeric" }); };
  let last = "";
  const items = V.data.log.map(l => { const [lab, i, t] = L[l.action] || [l.action, "list", "sky"], dd = day(l.created_at), head = dd !== last ? `${last ? "</div>" : ""}<div class="tl-day">${dd}</div><div class="card" style="padding:4px 14px">` : ""; last = dd;
    const det = Object.entries(l.data || {}).filter(([, v]) => v != null && v !== "").map(([k, v]) => k + " : " + v).join(" · ");
    return head + `<div class="tl"><span class="tic" style="${tone(t)}">${ic(i)}</span><div class="grow"><div class="row" style="justify-content:space-between;flex-wrap:nowrap;align-items:flex-start"><b>${esc(lab)}${name(l.bar_id) ? ` <span class="mu" style="font-weight:500">· ${esc(name(l.bar_id))}</span>` : ""}</b><time>${new Date(l.created_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</time></div>${det ? `<div class="d">${esc(det)}</div>` : ""}</div></div>`; }).join("");
  return `<div class="ph"><div><h1>Journal</h1><p>Chaque action faite dans la console, de la plus récente à la plus ancienne.</p></div></div>${items ? items + "</div>" : `<div class="card empty">Aucune action pour le moment.</div>`}`;
}
