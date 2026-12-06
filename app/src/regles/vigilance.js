// GesCo Bar · score de vigilance d'une serveuse (écran Contrôle du PDG et du directeur).
// Entrée : les faits comptés par la base (gb_private.vigilance, migration 042) ou par la démo.
// Sortie : un score de 0 à 100, un niveau, les signaux expliqués en français et une action concrète par signal.
// C'est un indicateur pour savoir où regarder, jamais une preuve : on ne traite personne de voleuse.
// Inséré dans l'application par build.py (repère /*VIGILANCE_JS*/) ; testé par tests/vigilance.mjs.

export const SEUIL_SURVEILLER = 25, SEUIL_VERIFIER = 50, MIN_TICKETS = 5;

const fcfaV = n => Math.round(n || 0).toLocaleString("fr-FR").replace(/[  ]/g, " ") + " FCFA";
const pctV = (a, b) => (b > 0 ? Math.round(a * 1000 / b) / 10 : 0).toLocaleString("fr-FR") + " %";

// m : { ventes, tickets, especes, retards, corrections, annulations, brouillons, brouillons_montant, manque, n_manques }
export function scoreServeuse(m) {
  const sig = [], add = (code, points, texte, action) => { const p = Math.round(Math.min(points, 100)); if (p > 0) sig.push({ code, points: p, texte, action }); };
  const tickets = m.tickets || 0, ventes = Math.max(m.ventes || 0, 1);
  if (m.manque > 0) {
    const pct = m.manque * 100 / ventes;
    add("manque", Math.min(45, pct * 15) + (m.n_manques >= 3 ? 10 : 0),
      `${m.n_manques} versement(s) incomplet(s) : ${fcfaV(m.manque)} manquants, soit ${pctV(m.manque, ventes)} de ses ventes.`,
      "Comptez chaque versement devant elle et faites-lui signer le manque, ou retenez-le selon votre règlement.");
  }
  if (m.brouillons > 0) {
    add("brouillons", Math.min(30, m.brouillons * 10),
      `${m.brouillons} commande(s) jamais envoyée(s) à la caisse${m.brouillons_montant ? ` (${fcfaV(m.brouillons_montant)})` : ""}.`,
      "Demandez-lui ce qu'il s'est passé : une commande servie sans être envoyée n'est jamais encaissée.");
  }
  if (m.especes > 0 && m.retards > 0) {
    add("retards", Math.min(15, m.retards / m.especes * 50),
      `${m.retards} versement(s) plus de 45 minutes après l'encaissement (sur ${m.especes} paiement(s) en espèces).`,
      "Exigez le versement à la caisse juste après chaque encaissement.");
  }
  if (tickets > 0 && m.corrections > 0) {
    add("corrections", Math.min(20, m.corrections / tickets * 100),
      `${m.corrections} correction(s) à la baisse après envoi, pour ${tickets} ticket(s) (${pctV(m.corrections, tickets)}).`,
      "Regardez ces corrections dans le Journal : un article retiré après le service peut cacher une boisson vendue.");
  }
  if (m.annulations > 0) {
    add("annulations", Math.min(20, m.annulations / (tickets + m.annulations) * 100),
      `${m.annulations} commande(s) annulée(s) après envoi.`,
      "Demandez à la caisse de confirmer chaque annulation avec la table concernée.");
  }
  sig.sort((a, b) => b.points - a.points);
  const total = Math.min(100, sig.reduce((s, x) => s + x.points, 0));
  if (tickets < MIN_TICKETS && !m.manque && !m.brouillons) return { score: null, niveau: "peu", signaux: [] };
  return { score: total, niveau: total >= SEUIL_VERIFIER ? "verifier" : total >= SEUIL_SURVEILLER ? "surveiller" : "ok", signaux: sig };
}

export const NIVEAUX = {
  verifier: ["bad", "À vérifier"], surveiller: ["warn", "À surveiller"], ok: ["ok", "RAS"], peu: ["", "Peu d'activité"],
};

// Toute l'équipe, la plus à vérifier d'abord
export function classement(serveuses) {
  return (serveuses || []).map(m => ({ ...m, ...scoreServeuse(m) }))
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || (b.ventes || 0) - (a.ventes || 0));
}
