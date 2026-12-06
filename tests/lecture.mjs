// Règles du bon de livraison lu en photo (supabase/functions/gesco-bons/lecture.js), sans IA ni navigateur.
// Lancement : node tests/lecture.mjs
import { lignesBon, nombre, article, catalogueIA } from "../supabase/functions/gesco-bons/lecture.js";

let ko = 0;
const ok = (c, m) => { if (c) console.log("✔ " + m); else { ko++; console.log("✘ " + m); } };
const P = [{ id: "a", name: "Castel 65 cl", category: "Bières", pack: 12, cost: 600 }, { id: "b", name: "Coca-Cola 35 cl", category: "Sucreries", pack: 24, cost: 300 }, { id: "c", name: "Whisky JB", category: "Spiritueux", pack: null, cost: 9000 }];

ok(nombre("12 000") === 12000 && nombre("12.000") === 12000 && nombre("7 800 FCFA") === 7800 && nombre("2,5") === 2.5 && nombre("abc") === null && nombre(null) === null, "nombres écrits à la camerounaise");
ok(catalogueIA(P)[0].ref === "P1" && catalogueIA(P)[0].bouteilles_par_casier === 12 && !("bouteilles_par_casier" in catalogueIA(P)[2]), "catalogue envoyé à l'IA sans identifiants internes");

const r = lignesBon({ fournisseur: " Dépôt  SABC ", numero: "BL 12", date: "2026-12-05", total: "125 400", lignes: [
  { texte: "CASTEL 65", produit: "p1", quantite: 5, unite: "Casier", prix_unitaire: "7 800", montant: "39 000" },   // casier de 12 (pris dans GesCo)
  { texte: "COCA 35", produit: "P2", quantite: 2, unite: "casier", par_unite: 12, prix_unitaire: 6000, montant: 12000 }, // 12 écrit sur le bon ≠ 24
  { texte: "JB 75cl", produit: "P3", quantite: 3, unite: "bouteille", prix_unitaire: 25000, montant: 75000 },           // prix très différent
  { texte: "VIN INCONNU", produit: "P9", quantite: 1, unite: "carton", prix_unitaire: 30000, montant: 30000 },          // référence inventée
  { texte: "CONSIGNE", emballage: true, montant: 4000 },
  { texte: "", quantite: null },
] }, P);
const [l1, l2, l3, l4] = r.lignes;
ok(r.lignes.length === 4 && r.emballages === 1 && r.montant_emballages === 4000, "consigne mise à part, ligne vide ignorée");
ok(l1.p === "a" && l1.q === 60 && l1.c === 650 && !l1.doutes.length, "5 casiers de 12 → 60 bouteilles à 650 FCFA");
ok(l2.p === "b" && l2.q === 24 && l2.c === 500 && l2.doutes.some(d => /12 par casier sur le bon, 24/.test(d)), "nombre par casier différent de GesCo signalé");
ok(l3.q === 3 && l3.c === 25000 && l3.doutes.some(d => /très différent/.test(d)), "prix d'achat anormal signalé");
ok(l4.p === null && l4.q === null && l4.doutes.includes("produit à choisir"), "référence inconnue : produit à choisir, aucune quantité inventée");
ok(r.fournisseur === "Dépôt SABC" && r.date === "2026-12-05" && r.total === 125400 && r.somme === 156000, "en-tête du bon nettoyé");
ok(r.ecart === 125400 - 156000 - 4000, "écart entre le total du bon et les lignes lues");
ok(lignesBon({ lisible: false, lignes: [] }, P).lisible === false && lignesBon(null, P).lignes.length === 0, "photo illisible ou réponse vide");
ok(lignesBon({ lignes: [{ texte: "X", produit: "P1", quantite: 2, unite: "casier", prix_unitaire: 7200, montant: 20000 }] }, P).lignes[0].doutes.some(d => /montant/.test(d)), "prix × quantité ≠ montant signalé");
ok(article({ p: "a", q: "60", c: "650" }).q === 60 && article({ p: "", q: 5 }) === null && article({ p: "a", q: 0 }) === null && article({ p: "a", q: 3, c: "" }).c === null, "lignes écartées ou sans prix");

console.log(ko ? `\n${ko} échec(s).` : "\nRègles du bon de livraison : tout est juste.");
process.exit(ko ? 1 : 0);
