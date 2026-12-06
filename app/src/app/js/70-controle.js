/* ═══════════════ Contrôle : anomalies du bar et score de vigilance des serveuses (PDG, directeur) ═══════════════ */
// La base compte les faits (gb_vigilance, migration 042) ; le score et les conseils viennent de app/src/regles/vigilance.js.
// Toutes les formules. Un indicateur pour savoir où regarder, jamais une preuve.
const VIG = (() => { /*VIGILANCE_JS*/ ; return { scoreServeuse, classement, NIVEAUX, SEUIL_SURVEILLER, SEUIL_VERIFIER }; })(); // app/src/regles/vigilance.js

A.vigLoad = async () => {
  if (!S || !isMgr() || V.vigBusy) return; const days = (V.vig && V.vig.days) || 14; V.vigBusy = true;
  try { const r = await B.rpc("gb_vigilance", { p_days: days }); V.vig = { days, data: r, rang: VIG.classement(r.serveuses), at: Date.now() }; }
  catch (e) { V.vig = { days, err: e.message, at: Date.now() }; }
  V.vigBusy = false; if (["ctrl", "home", "sup"].includes(V.tab)) render();
};
A.vigDays = d => { V.vig = { days: +d.v, at: 0 }; render(); A.vigLoad(); };
const vigAVerifier = () => (V.vig && V.vig.rang || []).filter(w => w.niveau === "verifier");
const vigDate = d => new Date(d + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });

function pCtrl() {
  const g = V.vig || {}, days = g.days || 14, d = g.data;
  const head = `<div class="card stack"><div class="bil-head"><div class="grow"><h3 style="margin:0">Contrôle</h3>
      <span class="mu">Ce que GesCo a repéré sur les ${days} derniers jours. Ce sont des indicateurs pour savoir où regarder, pas des preuves : parlez-en avec la personne avant de conclure.</span></div>
      <div class="seg vg-per" role="group" aria-label="Période">${[7, 14, 30].map(n => `<button class="${n === days ? "on" : ""}" data-a="vigDays" data-v="${n}" aria-pressed="${n === days}">${n} j</button>`).join("")}</div></div></div>`;
  if (!d) return `<div class="stack">${head}<div class="card"><div class="mu">${g.err ? esc(g.err) + ` <button class="btn soft sm" data-a="vigDays" data-v="${days}">Réessayer</button>` : '<span class="spin"></span> Analyse en cours…'}</div></div></div>`;
  const an = d.anomalies || [], rang = g.rang || [];
  const anCard = `<div class="card stack"><div class="between"><h3>Anomalies du bar</h3><span class="pill ${an.some(a => a.niveau === "rouge") ? "bad" : an.length ? "warn" : "ok"}">${an.length || "Aucune"}</span></div>
    ${an.length ? `<div class="list">${an.map(a => `<div class="li vg-an ${a.niveau === "rouge" ? "rouge" : "orange"}"><div class="grow"><b>${esc(vigDate(a.date))}</b><div>${esc(a.texte)}</div></div></div>`).join("")}</div>`
      : `<p class="mu" style="margin:0">Rien d’anormal sur la période : clôtures justes, aucun ticket encaissé supprimé, inventaires sans manque, ventes régulières.</p>`}</div>`;
  const srvCard = `<div class="card stack"><h3>Serveuses</h3>
    ${rang.length ? `<div class="stack" style="gap:10px">${rang.map(vigRow).join("")}</div>` : '<p class="mu" style="margin:0">Aucune serveuse dans l’équipe.</p>'}
    <p class="mu" style="margin:0;font-size:13px">Le score additionne : versements incomplets (jusqu’à 55 points), commandes jamais envoyées à la caisse (30), corrections à la baisse après envoi (20), annulations après envoi (20), versements tardifs (15). Moins de ${VIG.SEUIL_SURVEILLER} : rien à signaler ; de ${VIG.SEUIL_SURVEILLER} à ${VIG.SEUIL_VERIFIER - 1} : à surveiller ; ${VIG.SEUIL_VERIFIER} et plus : à vérifier.</p></div>`;
  return `<div class="stack">${head}${anCard}${srvCard}</div>`;
}
function vigRow(w) {
  const [cls, lab] = VIG.NIVEAUX[w.niveau] || ["", ""], open = !!V.open["vg_" + w.id];
  return `<div class="vg-s ${w.niveau}"><button class="vg-h" data-a="tog" data-id="vg_${w.id}" aria-expanded="${open}">
      <span class="vg-sc num">${w.score == null ? "–" : w.score}</span>
      <span class="vg-nm"><b>${esc(w.nom)}</b>${w.actif === false ? ' <span class="mu">(partie)</span>' : ""}<span class="mu" style="display:block">${F(w.ventes)} · ${w.tickets} ticket(s)</span></span>
      <span class="pill ${cls}">${lab}</span></button>
    ${open ? `<div class="vg-b">${w.signaux.length ? w.signaux.map(s => `<div class="vg-sig"><div class="between"><b>${esc(s.texte)}</b><span class="mu num" style="white-space:nowrap">+${s.points}</span></div><div class="mu">À faire : ${esc(s.action)}</div></div>`).join("")
      : `<p class="mu" style="margin:0">${w.niveau === "peu" ? "Trop peu de tickets sur la période pour juger." : "Rien à signaler : versements complets, peu de corrections et d’annulations."}</p>`}</div>` : ""}</div>`;
}
