// GesCo Bar · bon de livraison lu en photo : règles communes au serveur (gesco-bons) et à l'application (démo, tests).
// L'IA recopie ce qu'elle lit ; ici, du code ordinaire convertit (casiers → bouteilles, prix par casier → prix par
// bouteille), relie chaque ligne à un produit du bar et signale tout ce qui doit être vérifié par une personne.
// Rien n'entre dans le stock sans validation : la caisse corrige puis touche « Ajouter au stock ».

export const UNITES_LOT = ["casier", "carton", "pack", "fardeau"];

// « 12 000 », « 12.000 », « 12,5 » → nombre ; tout le reste → null
export function nombre(v) {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  let s = String(v ?? "").replace(/[\s  ]/g, "").replace(/(fcfa|frs?|f)$/i, "");
  if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  s = s.replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

// Liste envoyée à l'IA : des repères courts (P1, P2…) au lieu des identifiants internes, impossibles à recopier sans faute
export function catalogueIA(produits) {
  return produits.map((p, i) => ({ ref: "P" + (i + 1), nom: p.name, categorie: p.category, ...(p.pack ? { bouteilles_par_casier: p.pack } : {}) }));
}

// Réponse de l'IA → lignes à vérifier. produits : [{ id, name, category, pack, cost }] dans l'ordre de catalogueIA.
export function lignesBon(rep, produits) {
  const parRef = new Map(produits.map((p, i) => ["P" + (i + 1), p]));
  const brutes = Array.isArray(rep?.lignes) ? rep.lignes.slice(0, 80) : [];
  let emballages = 0, montantEmballages = 0;
  const lignes = [];
  for (const l of brutes) {
    if (!l || typeof l !== "object") continue;
    const texte = String(l.texte ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
    if (l.emballage) { emballages++; montantEmballages += Math.max(0, nombre(l.montant) ?? 0); continue; }
    const p = parRef.get(String(l.produit ?? "").trim().toUpperCase()) ?? null;
    const unite = String(l.unite ?? "").toLowerCase().trim();
    const lot = UNITES_LOT.includes(unite);
    const nb = nombre(l.quantite), pu = nombre(l.prix_unitaire), mt = nombre(l.montant), luPar = nombre(l.par_unite);
    const per = lot ? (luPar && luPar > 0 ? Math.round(luPar) : (p?.pack || null)) : 1;
    const q = nb && nb > 0 && per ? Math.round(nb * per) : null;
    let c = null;
    if (pu && pu > 0 && per) c = Math.round(pu / per);
    else if (mt && mt > 0 && q) c = Math.round(mt / q);
    const montant = mt && mt > 0 ? Math.round(mt) : (pu && nb ? Math.round(pu * nb) : null);
    const doutes = [];
    if (!p) doutes.push("produit à choisir");
    if (!q) doutes.push(lot && !per ? `nombre de bouteilles par ${unite} à indiquer` : "quantité illisible");
    if (lot && luPar && p?.pack && Math.round(luPar) !== p.pack) doutes.push(`${Math.round(luPar)} par ${unite} sur le bon, ${p.pack} dans GesCo`);
    if (pu && nb && mt && Math.abs(pu * nb - mt) > Math.max(5, mt * 0.01)) doutes.push("prix × quantité ne donne pas le montant du bon");
    if (c && p?.cost > 0 && (c > p.cost * 1.6 || c < p.cost / 1.6)) doutes.push(`prix d'achat très différent de l'habituel (${p.cost} FCFA)`);
    if (l.doute) doutes.push("écriture peu lisible");
    if (!texte && !q) continue;
    lignes.push({ texte, p: p?.id ?? null, nom: p?.name ?? null, nb, unite: lot ? unite : "bouteille", per, q, c, montant, doutes });
  }
  const somme = lignes.reduce((s, l) => s + (l.montant || 0), 0);
  const total = nombre(rep?.total);
  const ecart = total && total > 0 && somme ? Math.round(total - somme - montantEmballages) : 0;
  const txt = v => (v == null || v === "" ? null : String(v).replace(/\s+/g, " ").trim().slice(0, 80));
  return {
    lisible: rep?.lisible !== false && lignes.length > 0,
    fournisseur: txt(rep?.fournisseur), numero: txt(rep?.numero), date: /^\d{4}-\d{2}-\d{2}$/.test(String(rep?.date ?? "")) ? rep.date : null,
    total: total && total > 0 ? Math.round(total) : null, somme, emballages, montant_emballages: montantEmballages,
    ecart: Math.abs(ecart) > 5 ? ecart : 0, remarque: txt(rep?.remarque), lignes,
  };
}

// Ligne → article pour gb_bl_apply / gb_po_receive ({ p, q, c }), ou null si la personne l'a écartée
export function article(l) {
  const q = Math.round(Number(l?.q));
  if (!l?.p || !Number.isFinite(q) || q <= 0) return null;
  const c = l.c == null || l.c === "" ? null : Math.round(Number(l.c));
  return { p: l.p, q, c: Number.isFinite(c) && c >= 0 ? c : null };
}
