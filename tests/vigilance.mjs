// Score de vigilance des serveuses (app/src/regles/vigilance.js), sans base ni navigateur.
// Lancement : node tests/vigilance.mjs
import { scoreServeuse, classement, SEUIL_SURVEILLER, SEUIL_VERIFIER } from "../app/src/regles/vigilance.js";

let ko = 0;
const ok = (c, m) => { if (c) console.log("✔ " + m); else { ko++; console.log("✘ " + m); } };
const base = { ventes: 200000, tickets: 80, especes: 60, retards: 0, corrections: 0, annulations: 0, brouillons: 0, brouillons_montant: 0, manque: 0, n_manques: 0 };

const propre = scoreServeuse(base);
ok(propre.score === 0 && propre.niveau === "ok" && propre.signaux.length === 0, "serveuse sans incident : 0, rien à signaler");

const petit = scoreServeuse({ ...base, corrections: 2, retards: 1 });
ok(petit.score > 0 && petit.score < SEUIL_SURVEILLER && petit.niveau === "ok", "quelques corrections normales ne rendent pas suspecte (" + petit.score + ")");

const manque = scoreServeuse({ ...base, manque: 6000, n_manques: 3 });
ok(manque.niveau === "verifier" && manque.score === 55 && manque.signaux[0].code === "manque" && /6\s000 FCFA/.test(manque.signaux[0].texte) && /3 %/.test(manque.signaux[0].texte),
  "3 manques pour 3 % des ventes : à vérifier, 55 points, montant et pourcentage écrits");
ok(scoreServeuse({ ...base, manque: 1000, n_manques: 1 }).niveau === "ok", "un petit manque isolé reste « RAS »");

const brouillons = scoreServeuse({ ...base, brouillons: 2, brouillons_montant: 4500 });
ok(brouillons.score === 20 && /2 commande\(s\) jamais envoyée\(s\)/.test(brouillons.signaux[0].texte) && /4\s500 FCFA/.test(brouillons.signaux[0].texte), "commandes jamais envoyées comptées");

const tout = scoreServeuse({ ...base, manque: 20000, n_manques: 6, brouillons: 5, retards: 60, corrections: 80, annulations: 80 });
ok(tout.score === 100 && tout.signaux.every(s => s.action), "le score plafonne à 100 et chaque signal a une action");
ok(tout.signaux.map(s => s.points).join() === [...tout.signaux.map(s => s.points)].sort((a, b) => b - a).join(), "signaux du plus lourd au plus léger");

ok(scoreServeuse({ ...base, tickets: 3, corrections: 3 }).niveau === "peu", "trop peu de tickets : pas de jugement");
ok(scoreServeuse({ ...base, tickets: 2, manque: 3000, n_manques: 1, ventes: 5000 }).score !== null, "un manque est signalé même avec peu de tickets");

const corr = scoreServeuse({ ...base, tickets: 40, corrections: 8 });
ok(corr.score === 20 && corr.niveau === "ok", "20 % de corrections : 20 points (à surveiller dès qu'un autre signal s'ajoute)");
ok(scoreServeuse({ ...base, tickets: 40, corrections: 8, retards: 30, especes: 30 }).niveau === "verifier" === false
  && scoreServeuse({ ...base, tickets: 40, corrections: 8, retards: 30, especes: 30 }).score >= SEUIL_SURVEILLER, "corrections + retards : à surveiller");

const r = classement([{ ...base, id: "a", nom: "A" }, { ...base, id: "b", nom: "B", manque: 6000, n_manques: 3 }, { ...base, id: "c", nom: "C", tickets: 1 }]);
ok(r.map(x => x.nom).join() === "B,A,C" && r[0].niveau === "verifier" && SEUIL_VERIFIER === 50, "classement : la plus à vérifier d'abord, peu d'activité en dernier");

console.log(ko ? `\n${ko} échec(s).` : "\nScore de vigilance : tout est juste.");
process.exit(ko ? 1 : 0);
