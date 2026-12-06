// GesCo Bar · bilan de la semaine : textes et contrôle des chiffres.
// Partagé tel quel par la fonction edge gesco-rapport et par l'application (build.py l'insère à la place de /*BILAN_JS*/).
// - resumeCalcule(stats) : bilan rédigé sans IA, à partir des seuls chiffres calculés par la base (secours, et démo)
// - chiffresInconnus(summary, stats) : chiffres cités par l'IA qui n'existent pas dans les données (doit être vide)
// - normaliserBilan(obj) : remet la réponse de l'IA dans la forme attendue

export const fcfa = n => (Math.round(Number(n) || 0)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " FCFA";
export const dateFr = s => { const d = String(s || "").slice(0, 10).split("-"); return d.length === 3 ? `${d[2]}/${d[1]}` : ""; };

export function resumeCalcule(st) {
  const v = st.ventes || {}, p = st.periode || {}, out = { resume: "", points_forts: [], alertes: [], actions: [] };
  const evo = v.evol_pct == null ? "" : v.evol_pct >= 0 ? `, en hausse de ${v.evol_pct} % sur la semaine précédente` : `, en baisse de ${-v.evol_pct} % sur la semaine précédente`;
  out.resume = (p.complete ? `Semaine du ${dateFr(p.du)} au ${dateFr(p.au)} : ` : `Semaine en cours, du ${dateFr(p.du)} au ${dateFr(p.au)} : `) +
    (v.total ? `${fcfa(v.total)} de ventes${evo}, ${v.tickets} tickets, panier moyen ${fcfa(v.panier_moyen)}.` : "aucune vente enregistrée.");
  if (v.total && v.plats) out.resume += ` Boissons ${fcfa(v.boissons)}, cuisine ${fcfa(v.plats)}.`;
  if (st.meilleur_jour && st.meilleur_jour.total > 0) out.points_forts.push(`Meilleur jour : ${st.meilleur_jour.jour} (${fcfa(st.meilleur_jour.total)}).`);
  const top = (st.top_produits || [])[0]; if (top) out.points_forts.push(`Produit qui rapporte le plus : ${top.nom} (${fcfa(top.montant)}, ${top.qte} vendu${top.qte > 1 ? "s" : ""}).`);
  if (v.evol_pct > 0) out.points_forts.push(`Ventes en hausse de ${v.evol_pct} %.`);
  const s1 = (st.serveuses || [])[0]; if (s1 && s1.ventes > 0) out.points_forts.push(`Meilleure vendeuse : ${s1.nom} (${fcfa(s1.ventes)}).`);
  out.alertes = (st.alertes || []).map(a => a.texte).slice(0, 5);
  for (const c of (st.a_commander || []).slice(0, 3))
    out.actions.push(c.rupture ? `Réapprovisionner ${c.nom} tout de suite : le stock est à ${c.stock}.` :
      `Commander ${c.nom}${c.conseil_qte > 0 ? ` (environ ${c.conseil_qte})` : ""} : il reste ${c.stock}${c.jours_restants == null ? "" : c.jours_restants < 1 ? ", moins d'un jour de vente" : `, soit ${c.jours_restants} jour${c.jours_restants > 1 ? "s" : ""} de vente`}.`);
  for (const s of (st.serveuses || []).filter(s => s.ecarts_negatifs >= 2).slice(0, 2))
    out.actions.push(`Recompter avec ${s.nom} à chaque versement cette semaine (${s.ecarts_negatifs} écarts${s.ecart < 0 ? `, il manque ${fcfa(-s.ecart)}` : ""}).`);
  const c = st.caisse || {}; if (c.journees > c.journees_cloturees)
    { const n = c.journees - c.journees_cloturees; out.actions.push(`Clôturer la caisse chaque soir : ${n} journée${n > 1 ? "s" : ""} sur ${c.journees} sans clôture cette semaine.`); }
  if (st.en_baisse && st.en_baisse[0]) out.actions.push(`Regarder pourquoi ${st.en_baisse[0].nom} se vend moins (${st.en_baisse[0].qte} contre ${st.en_baisse[0].qte_prec}).`);
  if (!out.actions.length) out.actions.push("Rien d'urgent : continuez à valider les versements et à clôturer chaque journée.");
  out.actions = out.actions.slice(0, 5); out.points_forts = out.points_forts.slice(0, 3);
  return out;
}

// Tous les nombres présents dans les données (montants, quantités, %, dates), sous forme d'entiers positifs
function autorises(st) {
  const ok = new Set([0, 1, 45]);   // 45 : le délai de versement en minutes, cité dans les alertes
  const add = n => { if (Number.isFinite(n)) { ok.add(Math.abs(Math.round(n))); } };
  const walk = x => {
    if (x == null) return;
    if (typeof x === "number") return add(x);
    if (typeof x === "string") { const d = x.match(/^(\d{4})-(\d{2})-(\d{2})/); if (d) { add(+d[1]); add(+d[2]); add(+d[3]); } (x.match(/\d[\d\s\u00a0\u202f]*/g) || []).forEach(m => add(+m.replace(/\D/g, ""))); return; }
    if (Array.isArray(x)) { add(x.length); return x.forEach(walk); }
    if (typeof x === "object") Object.values(x).forEach(walk);
  };
  walk(st);
  return ok;
}

/** Chiffres cités dans le texte qui ne figurent pas dans les données : la réponse de l'IA est refusée s'il y en a. */
export function chiffresInconnus(summary, st) {
  const ok = autorises(st), bad = [];
  const texte = [summary.resume, ...(summary.points_forts || []), ...(summary.alertes || []), ...(summary.actions || [])].join(" \n ");
  const t = texte.replace(/(\d)[\s\u00a0\u202f.](?=\d{3}\b)/g, "$1").replace(/(\d)[\s\u00a0\u202f.](?=\d{3}\b)/g, "$1");
  for (const m of t.matchAll(/\d+(?:[,.]\d+)?/g)) {
    const n = Number(m[0].replace(",", "."));
    if (!Number.isInteger(n) || !ok.has(n)) bad.push(m[0]);
  }
  return [...new Set(bad)];
}

/** Forme attendue : textes courts, listes limitées. Renvoie null si la réponse est inutilisable. */
export function normaliserBilan(o) {
  if (!o || typeof o !== "object") return null;
  const txt = s => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, 400);
  const list = (a, n) => (Array.isArray(a) ? a : []).map(txt).filter(Boolean).slice(0, n);
  const r = { resume: txt(o.resume), points_forts: list(o.points_forts, 3), alertes: list(o.alertes, 5), actions: list(o.actions, 5) };
  return r.resume && r.actions.length ? r : null;
}
