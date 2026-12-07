/* ═══════════════ Bon de livraison en photo (caisse, PDG) ═══════════════ */
// La photo est réduite sur l'appareil, lue par la fonction gesco-bons (IA), puis vérifiée ici ligne par ligne :
// rien n'entre dans le stock avant « Ajouter au stock » (gb_bl_apply, migration 041). Les règles de conversion
// (casiers → bouteilles, prix par bouteille, doutes signalés) sont partagées avec le serveur.
const BON = (() => { /*BON_JS*/ ; return { lignesBon, article, nombre }; })(); // supabase/functions/gesco-bons/lecture.js
const blCan = () => ["caisse", "directeur", "pdg"].includes(ROLE()) && tier() >= 2; // bon de livraison en photo : Snack-Restaurant et plus
const blPath = id => `${S.bar.id}/${id}.jpg`;

// Réduction : 1600 px au plus, JPEG, pour un envoi rapide même en 3G (une photo de téléphone pèse souvent 4 Mo)
async function blShrink(file) {
  if (!/^image\//.test(file.type || "image/")) throw bizErr("Choisissez une photo du bon (JPEG, PNG…).");
  const src = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(bizErr("Photo illisible. Reprenez-la.")); i.src = src; });
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.round(img.naturalWidth * k)); cv.height = Math.max(1, Math.round(img.naturalHeight * k));
    const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height);
    let q = 0.85, d = cv.toDataURL("image/jpeg", q);
    while (d.length > 2200000 && q > 0.4) { q -= 0.15; d = cv.toDataURL("image/jpeg", q); }
    return d.slice(d.indexOf(",") + 1);
  } finally { URL.revokeObjectURL(src); }
}

// Bouton « photo » : pour le stock (dest vide) ou pour remplir un bon de commande reçu (dest = id du bon)
function blPick(dest) {
  if (!blCan()) return ""; const key = dest || "stock", busy = V.blBusy === key;
  return `<label class="btn ${dest ? "soft sm" : "soft"}" for="blf_${key}" style="cursor:pointer" aria-busy="${busy}">${ico("camera")} ${busy ? "Lecture du bon en cours…" : dest ? "Remplir avec la photo du bon" : "Photo du bon de livraison"}</label>
    <input id="blf_${key}" class="blf" data-for="${esc(dest || "")}" type="file" accept="image/*" hidden ${V.blBusy ? "disabled" : ""}>`;
}
document.addEventListener("change", e => { const f = e.target;
  if (!f || !f.classList || !f.classList.contains("blf") || !f.files || !f.files[0]) return;
  const file = f.files[0], dest = f.dataset.for || ""; f.value = ""; blRead(file, dest); });

function blRead(file, dest) {
  return run(async () => {
    if (navigator.onLine === false) throw bizErr("Pas de connexion : la lecture du bon demande internet. Saisissez la livraison à la main ou réessayez plus tard.");
    V.blBusy = dest || "stock"; render(); toast("Lecture du bon en cours : 10 à 30 secondes.");
    let r;
    try { r = await B.blRead(await blShrink(file), "image/jpeg"); } finally { V.blBusy = null; }
    if (dest) return blFillPo(dest, r);
    Object.keys(V.f).filter(k => k.startsWith("bl_")).forEach(k => delete V.f[k]);
    V.bl = r; render(); toast(`Bon lu : ${r.lignes.length} ligne(s). Vérifiez-les avant d’ajouter au stock.`);
    setTimeout(() => { const el = document.getElementById("bl_card"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 80);
  });
}

const blVal = (i, k, d) => V.f[`bl_${k}_${i}`] ?? d;
const blPl = (u, n) => n > 1 ? (u === "fardeau" ? "fardeaux" : u + "s") : u;
function blCard() {
  const r = V.bl; if (!r) return "";
  const prods = S.products.filter(p => !p.parent_id && !isDishP(p) && p.unit !== "plat");
  const rows = r.lignes.map((l, i) => {
    const p = blVal(i, "p", l.p || ""), lu = [l.nb ? `${l.nb} ${blPl(l.unite, l.nb)}${l.unite !== "bouteille" && l.per ? ` de ${l.per}` : ""}` : "", l.montant ? F(l.montant) : ""].filter(Boolean).join(" · ");
    return `<div class="blr${l.doutes.length ? " doute" : ""}${p ? "" : " off"}">
      <div class="mu">Lu sur le bon : <b>« ${esc(l.texte || "?")} »</b>${lu ? " · " + lu : ""}</div>
      <div class="blg"><label class="f" for="bl_p_${i}">Produit<select id="bl_p_${i}" data-k="bl_p_${i}"><option value="">— Ne pas ajouter —</option>${prods.map(x => `<option value="${x.id}" ${p === x.id ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></label>
        <label class="f" for="bl_q_${i}">Bouteilles reçues<input id="bl_q_${i}" type="number" inputmode="numeric" min="0" data-k="bl_q_${i}" value="${esc(blVal(i, "q", l.q ?? ""))}"></label>
        <label class="f" for="bl_c_${i}">Prix d’achat / bouteille<input id="bl_c_${i}" type="number" inputmode="numeric" min="0" data-k="bl_c_${i}" value="${esc(blVal(i, "c", l.c ?? ""))}" placeholder="FCFA"></label></div>
      ${l.doutes.length ? `<div class="warn-t" style="font-size:13px">À vérifier : ${esc(l.doutes.join(" · "))}</div>` : ""}</div>`; }).join("");
  const sel = blItems(), tot = sel.reduce((a, x) => a + x.q * (x.c ?? 0), 0);
  return `<div class="card stack" id="bl_card"><div class="between"><h3>Bon de livraison lu</h3><span class="pill${r.demo ? " warn" : ""}">${r.demo ? "Exemple (démo)" : r.lignes.length + " ligne(s)"}</span></div>
    <p class="mu" style="margin:0">Comparez chaque ligne avec le papier et corrigez si besoin. Les lignes en jaune sont à vérifier. Rien n’est ajouté au stock avant votre validation.</p>
    <div class="row"><label class="f grow" for="bl_sup">Fournisseur<input id="bl_sup" data-k="bl_sup" value="${esc(V.f.bl_sup ?? r.fournisseur ?? "")}" placeholder="Ex. Dépôt SABC"></label>
      ${r.numero || r.date ? `<div class="mu" style="align-self:flex-end;padding-bottom:10px">${r.numero ? "Bon N° " + esc(r.numero) : ""}${r.date ? " · " + dfr(r.date, { day: "numeric", month: "long" }) : ""}</div>` : ""}</div>
    <div class="stack" style="gap:10px">${rows}</div>
    ${r.emballages ? `<div class="note info">${r.emballages} ligne(s) de consigne ou d’emballages${r.montant_emballages ? " (" + F(r.montant_emballages) + ")" : ""} ne sont pas des boissons : elles ne vont pas dans le stock.${opt("f_vides") ? " Les vides se gèrent dans Emballages consignés." : ""}</div>` : ""}
    ${r.ecart ? `<div class="note warn">Le total écrit sur le bon (${F(r.total)}) ne correspond pas à la somme des lignes lues (${F(r.somme + (r.montant_emballages || 0))}) : une ligne a peut-être été mal lue ou oubliée. Vérifiez avant de valider.</div>` : ""}
    ${r.remarque ? `<p class="mu" style="margin:0">Remarque de la lecture : ${esc(r.remarque)}</p>` : ""}
    <div class="between"><span class="mu">${sel.length} produit(s) à ajouter · ${F(tot)}</span></div>
    <div class="row"><button class="btn ghost" data-a="blCancel">Annuler</button><span class="grow"></span><button class="btn" data-a="blApply" ${sel.length ? "" : "disabled"}>Ajouter au stock</button></div></div>`;
}
const blItems = () => (V.bl ? V.bl.lignes : []).map((l, i) => BON.article({ p: blVal(i, "p", l.p || ""), q: num("bl_q_" + i) ?? l.q, c: num("bl_c_" + i) ?? l.c })).filter(Boolean);
A.blCancel = () => { V.bl = null; Object.keys(V.f).filter(k => k.startsWith("bl_")).forEach(k => delete V.f[k]); render(); };
A.blApply = () => run(async () => {
  const items = blItems(); if (!items.length) throw bizErr("Choisissez au moins un produit et sa quantité.");
  const r = await B.rpc("gb_bl_apply", { p_scan: V.bl.id, p_supplier: (V.f.bl_sup ?? V.bl.fournisseur ?? "").trim(), p_items: items });
  A.blCancel(); await refresh(); if (A.reaLoad) await A.reaLoad(true);
  toast(`Livraison ajoutée au stock : ${r.produits} produit(s), ${F(r.montant)}.`); });

// Bon de commande reçu : la photo remplit les quantités et prix des produits commandés ; la personne valide comme d'habitude
function blFillPo(poId, r) {
  const po = (V.pos || []).find(x => x.id === poId); if (!po) return;
  const used = new Set(); let n = 0;
  (po.items || []).forEach((it, k) => { const ls = r.lignes.filter(l => l.p === it.p && l.q); if (!ls.length) return;
    ls.forEach(l => used.add(l)); V.f["pr_q_" + k] = String(ls.reduce((a, l) => a + l.q, 0)); const c = (ls.find(l => l.c) || {}).c; if (c) V.f["pr_c_" + k] = String(c); n++; });
  const extra = r.lignes.filter(l => !used.has(l) && (l.q || l.texte)).map(l => l.nom || l.texte);
  V.blPo = { scan: r.id, po: poId, n, extra, doutes: r.lignes.filter(l => used.has(l) && l.doutes.length).map(l => l.nom || l.texte), ecart: r.ecart };
  render(); toast(n ? `${n} produit(s) rempli(s) avec la photo : vérifiez puis validez la livraison.` : "Aucun produit du bon de commande n’a été reconnu sur la photo.");
}
function blPoNote(po) {
  const b = V.blPo; if (!b || b.po !== po.id) return "";
  return `<div class="note ${b.extra.length || b.doutes.length || b.ecart ? "warn" : "info"}">Rempli avec la photo : ${b.n} produit(s).${b.doutes.length ? ` À vérifier : ${esc(b.doutes.join(", "))}.` : ""}${b.extra.length ? ` Sur le bon mais pas dans la commande : ${esc(b.extra.join(", "))} (à ajouter ensuite par l’approvisionnement).` : ""}${b.ecart ? " Le total du bon ne correspond pas aux lignes lues." : ""}</div>`;
}
async function blLinkPo(poId) {
  const b = V.blPo; if (!b || b.po !== poId) return; V.blPo = null;
  try { await B.rpc("gb_bl_link_po", { p_scan: b.scan, p_po: poId }); } catch (e) { /* la livraison est enregistrée ; seul le lien vers la photo manque */ }
}

// Justificatif pour le PDG et le directeur : la photo du bon, depuis le journal
A.blPhoto = d => run(async () => {
  const url = await B.blPhoto(blPath(d.id));
  if (!url) throw bizErr(CFG.mode === "live" ? "Photo introuvable : elle n’a peut-être pas pu être enregistrée." : "La démo ne garde pas les photos des bons.");
  V.modal = { type: "blPhoto", url }; render(); });
