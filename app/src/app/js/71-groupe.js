/* ═══════════════ Mes établissements : vue d'ensemble et passage d'un bar à l'autre (PDG) ═══════════════ */
// Chaque bar garde son équipe, son stock, sa caisse et son abonnement. Le groupe (migration 043) permet au patron
// de voir tous ses bars d'un coup d'œil (gb_group_overview) et d'entrer dans l'un d'eux sans mot de passe
// (fonction gesco-groupe). Toutes les formules : chaque établissement paie son propre abonnement.

A.grpLoad = async () => {
  if (!S || ROLE() !== "pdg" || V.grpBusy) return; V.grpBusy = true;
  try { V.grp = { data: await B.rpc("gb_group_overview", {}), at: Date.now() }; } catch (e) { V.grp = { err: e.message, at: Date.now() }; }
  V.grpBusy = false; if (V.tab === "groupe") render();
};
const grpBars = () => (V.grp && V.grp.data && V.grp.data.bars) || [];
const grpAlerts = b => { const v = b.vigilance || {}, r = VIG.classement(v.serveuses || []);
  return { verifier: r.filter(w => w.niveau === "verifier"), graves: (v.anomalies || []).filter(a => a.niveau === "rouge"), anomalies: (v.anomalies || []).length }; };
const grpEvol = (a, b) => (b > 0 ? Math.round((a - b) * 100 / b) : null);

function pGroupe() {
  const g = V.grp || {}, d = g.data;
  if (!d) return `<div class="card"><div class="mu">${g.err ? esc(g.err) + ` <button class="btn soft sm" data-a="grpRetry">Réessayer</button>` : '<span class="spin"></span> Chargement de vos établissements…'}</div></div>`;
  const bars = d.bars || [], plusieurs = bars.length > 1;
  const head = d.groupe
    ? `<div class="card stack"><div class="between"><div style="min-width:0"><h3 style="margin:0">${esc(d.groupe.nom)}</h3><span class="mu">${bars.length} établissement(s) · chacun garde son équipe, son stock, sa caisse et son abonnement</span></div>
        <button class="btn ghost sm" data-a="grpRename">Renommer</button></div>
        ${V.grpRen ? `<div class="row"><label class="f grow" for="grp_nom">Nom du groupe<input id="grp_nom" data-k="grp_nom" maxlength="60" value="${esc(V.f.grp_nom ?? d.groupe.nom)}"></label><button class="btn" data-a="grpRenameGo" style="align-self:flex-end">Enregistrer</button></div>` : ""}</div>`
    : `<div class="card stack"><h3 style="margin:0">Mes établissements</h3><p class="mu" style="margin:0">Vous avez plusieurs bars, snacks ou restaurants ? Regroupez-les ici : vous voyez les chiffres de tous vos établissements sur un seul écran et vous passez de l’un à l’autre sans retaper de mot de passe. Chaque établissement garde son équipe, son stock, sa caisse et son propre abonnement.</p></div>`;
  let tot = "";
  if (plusieurs) {
    const s = k => bars.reduce((a, b) => a + (b[k] || 0), 0), al = bars.map(grpAlerts), ev = grpEvol(s("mois"), s("mois_prec"));
    const nv = al.reduce((a, x) => a + x.verifier.length, 0), ng = al.reduce((a, x) => a + x.graves.length, 0);
    tot = `<div class="kpis" style="margin:0">${kpi("Aujourd’hui, tous vos bars", F(s("aujourdhui")), "hl", `${s("tickets_jour")} ticket(s)`)}
      ${kpi("Ce mois-ci", F(s("mois")), "", ev == null ? "Pas de comparaison" : `${ev >= 0 ? "+" : ""}${ev} % sur le mois dernier à la même date`)}
      ${kpi("Chez les serveuses", F(s("chez_serveuses")), s("chez_serveuses") ? "hl" : "", "Encaissé, pas encore versé")}
      ${kpi("À surveiller", nv || ng ? `${nv + ng}` : "Rien", nv || ng ? "hl" : "", nv || ng ? `${nv} serveuse(s) à vérifier · ${ng} anomalie(s) grave(s)` : "Aucune alerte")}</div>`;
  }
  return `<div class="stack">${head}${V.grpNew ? grpNewCard() : ""}${tot}<div class="grp-list">${bars.map(b => grpCard(b, b.id === d.ici)).join("")}</div>${grpForms()}</div>`;
}

function grpCard(b, ici) {
  const al = grpAlerts(b), ev = grpEvol(b.mois, b.mois_prec), td = today();
  const fin = b.plan_until && b.plan !== "beta" ? Math.round((new Date(b.plan_until) - new Date(td)) / 864e5) : null;
  const notes = [b.suspendu ? ["bad", "Abonnement suspendu : le bar ne peut plus travailler."] : null,
    fin != null && fin < 0 && !b.suspendu ? ["bad", `Abonnement expiré depuis le ${dfr(b.plan_until, { day: "numeric", month: "long" })}.`] : null,
    fin != null && fin >= 0 && fin <= 7 ? ["warn", `Abonnement : fin le ${dfr(b.plan_until, { day: "numeric", month: "long" })}.`] : null,
    al.verifier.length ? ["warn", `${al.verifier.length} serveuse(s) à vérifier : ${al.verifier.map(w => w.nom).join(", ")}.`] : null,
    al.graves.length ? ["bad", al.graves[0].texte + (al.graves.length > 1 ? ` (+${al.graves.length - 1})` : "")] : null,
    b.ruptures ? ["warn", `${b.ruptures} produit(s) en rupture de stock.`] : null].filter(Boolean);
  return `<div class="card stack grp-bar${ici ? " ici" : ""}"><div class="between"><div style="min-width:0"><h3 style="margin:0;text-transform:none;letter-spacing:0;font-size:17px">${esc(b.nom)}</h3>
      <span class="mu">${[b.ville, "code " + b.code].filter(Boolean).map(esc).join(" · ")}</span></div>
      <span class="pill ${ici ? "ok" : b.journee === "open" ? "" : "warn"}">${ici ? "Vous êtes ici" : b.journee === "open" ? "Journée ouverte" : "Journée fermée"}</span></div>
    <div class="grp-num"><div><span class="mu">Aujourd’hui</span><b class="num">${F(b.aujourdhui)}</b><small class="mu">${b.tickets_jour} ticket(s)${b.en_service ? ` · ${b.en_service} en service` : ""}</small></div>
      <div><span class="mu">Ce mois-ci</span><b class="num">${F(b.mois)}</b><small class="mu">${ev == null ? "&nbsp;" : `${ev >= 0 ? "+" : ""}${ev} % sur le mois dernier`}</small></div>
      <div><span class="mu">Chez les serveuses</span><b class="num">${F(b.chez_serveuses)}</b><small class="mu">${b.equipe} personne(s) dans l’équipe</small></div></div>
    ${notes.length ? `<div class="stack" style="gap:6px">${notes.map(([c, t]) => `<div class="note ${c === "bad" ? "warn" : "info"} grp-n ${c}">${esc(t)}</div>`).join("")}</div>` : `<p class="mu" style="margin:0">Rien à signaler.</p>`}
    ${ici ? "" : `<div class="row"><button class="btn grow" data-a="grpGo" data-id="${b.id}">Ouvrir ${esc(b.nom)}</button></div>`}</div>`;
}

function grpNewCard() {
  const n = V.grpNew;
  return `<div class="card stack" style="border-color:var(--ok)"><h3 style="margin:0">${esc(n.nom)} est prêt</h3>
    <p style="margin:0">Code du bar : <b class="num" style="font-size:20px;letter-spacing:2px">${esc(n.code)}</b></p>
    <p class="mu" style="margin:0">Sur place, l’équipe se connecte avec ce code. Vous, vous y entrez d’ici avec « Ouvrir », ou sur un appareil du bar avec ce code et le PIN que vous venez de choisir. Ouvrez-le pour ajouter l’équipe et la carte.</p>
    <div class="row"><button class="btn ghost" data-a="grpNewX">Fermer</button><span class="grow"></span><button class="btn" data-a="grpGo" data-id="${esc(n.id)}">Ouvrir ${esc(n.nom)}</button></div></div>`;
}

function grpForms() {
  const f = V.grpForm;
  const add = `<div class="sub stack"><b>Ajouter un nouvel établissement</b><p class="mu" style="margin:0">Il démarre avec la carte de base, sa propre période d’essai et son propre abonnement. Les reçus et bilans arrivent à votre adresse e-mail.</p>
      <label class="f" for="ga_nom">Nom de l’établissement<input id="ga_nom" data-k="ga_nom" maxlength="60" value="${esc(V.f.ga_nom ?? "")}" placeholder="Ex. Le Manguier Bastos"></label>
      <label class="f" for="ga_ville">Ville ou quartier<input id="ga_ville" data-k="ga_ville" maxlength="60" value="${esc(V.f.ga_ville ?? "")}" placeholder="Ex. Bastos, Yaoundé"></label>
      <label class="f" for="ga_pin">Votre PIN pour ce bar (4 à 6 chiffres)<input id="ga_pin" data-k="ga_pin" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password" value="${esc(V.f.ga_pin ?? "")}"></label>
      <div class="row"><button class="btn ghost" data-a="grpForm" data-v="">Annuler</button><span class="grow"></span><button class="btn" data-a="grpAdd">Créer l’établissement</button></div></div>`;
  const link = `<div class="sub stack"><b>Relier un établissement qui utilise déjà GesCo</b><p class="mu" style="margin:0">Pour prouver que vous en êtes le patron : le code de ce bar et le PIN du PDG de ce bar. Après 5 erreurs, le PIN est bloqué 5 minutes.</p>
      <label class="f" for="gl_code">Code du bar<input id="gl_code" data-k="gl_code" maxlength="10" autocapitalize="characters" value="${esc(V.f.gl_code ?? "")}" placeholder="Ex. C86YSF"></label>
      <label class="f" for="gl_pin">PIN du PDG de ce bar<input id="gl_pin" data-k="gl_pin" type="password" inputmode="numeric" maxlength="6" autocomplete="off" value="${esc(V.f.gl_pin ?? "")}"></label>
      <div class="row"><button class="btn ghost" data-a="grpForm" data-v="">Annuler</button><span class="grow"></span><button class="btn" data-a="grpLink">Relier</button></div></div>`;
  return `<div class="card stack"><h3 style="margin:0">Ajouter un établissement</h3>
    ${f === "add" ? add : f === "link" ? link : `<div class="row"><button class="btn soft grow" data-a="grpForm" data-v="add">${ico("plus")} Nouvel établissement</button><button class="btn soft grow" data-a="grpForm" data-v="link">Relier un bar existant</button></div>`}
    <p class="mu" style="margin:0;font-size:13px">Jusqu’à 10 établissements par groupe. Le directeur et l’équipe de chaque bar ne voient que leur bar.</p></div>`;
}

A.grpRetry = () => { V.grp = null; render(); A.grpLoad(); };
A.grpForm = d => { V.grpForm = d.v || null; render(); };
A.grpNewX = () => { V.grpNew = null; render(); };
A.grpRename = () => { V.grpRen = !V.grpRen; render(); };
A.grpRenameGo = () => run(async () => { await B.rpc("gb_group_rename", { p_name: (V.f.grp_nom ?? "").trim() }); V.grpRen = false; await A.grpLoad(); toast("Groupe renommé."); });
const grpOnline = () => { if (navigator.onLine === false) throw bizErr("Pas de connexion : cette action demande internet."); };
A.grpAdd = () => run(async () => { grpOnline();
  const name = (V.f.ga_nom ?? "").trim(), city = (V.f.ga_ville ?? "").trim(), pin = (V.f.ga_pin ?? "").trim();
  if (!name) throw bizErr("Indiquez le nom du nouvel établissement."); if (!/^[0-9]{4,6}$/.test(pin)) throw bizErr("Le PIN doit contenir 4 à 6 chiffres.");
  const r = await B.groupe("add", { name, city, pin });
  ["ga_nom", "ga_ville", "ga_pin"].forEach(k => delete V.f[k]); V.grpForm = null; V.grpNew = { id: r.bar_id, code: r.code, nom: name };
  await A.grpLoad(); toast(`${name} est créé.`); });
A.grpLink = () => run(async () => { grpOnline();
  const code = (V.f.gl_code ?? "").trim().toUpperCase(), pin = (V.f.gl_pin ?? "").trim();
  if (!/^[A-Z0-9]{4,10}$/.test(code)) throw bizErr("Code du bar invalide."); if (!/^[0-9]{4,6}$/.test(pin)) throw bizErr("Le PIN doit contenir 4 à 6 chiffres.");
  const r = await B.groupe("link", { code, pin }); ["gl_code", "gl_pin"].forEach(k => delete V.f[k]); V.grpForm = null;
  await A.grpLoad(); toast(`${r.nom} fait maintenant partie de vos établissements.`); });
// Entrer dans un autre bar : nouvelle session pour le compte PDG de ce bar, puis l'application repart sur ce bar
A.grpGo = d => run(async () => { grpOnline();
  if (V.outbox && V.outbox.length) throw bizErr("Des actions attendent encore d’être envoyées. Attendez la connexion avant de changer d’établissement.");
  const b = grpBars().find(x => x.id === d.id), nom = await B.switchBar(d.id);
  LS.del(SNAP); if (b) LS.set("gesco-code", b.code); // l'instantané hors ligne et le code mémorisé passent au nouveau bar
  toast(`Ouverture de ${nom}…`); setTimeout(() => location.reload(), 300); });
