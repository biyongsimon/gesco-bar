/* ═══════════════ Cuisine : plats annulés après préparation, courses du marché ═══════════════ */
Object.assign(KST, { a_decider: "annulé : à décider", revente: "à revendre", reutilise: "revendu", personnel: "repas du personnel", perte: "perte" });
function kDecide() {
  if (!["cuisine", "caisse", "pdg", "directeur"].includes(ROLE())) return ""; const ck = ROLE() === "cuisine";
  const K2 = S.kitchen || [], dec = K2.filter(o => o.status === "a_decider"), rv = K2.filter(o => o.status === "revente" && Date.now() - new Date(o.decided_at) < 6 * 3600e3);
  const lost = K2.filter(o => ["perte", "personnel"].includes(o.status) && S.day && o.decided_at && new Date(o.decided_at) >= new Date(S.day.opened_at));
  const valO = o => o.qty * ((S.products.find(p => p.id === o.product_id) || {}).cost || 0);
  let h = "";
  if (dec.length) h += `<div class="card stack kdec"><h3>Plats annulés après préparation · ${dec.length}</h3><p class="mu" style="margin:0">Un plat commencé ne revient jamais en stock comme une bière. Décidez ce qu’il devient :</p>
    ${dec.map(o => `<div class="stack" style="gap:8px;padding-top:10px;border-top:1px solid var(--line)"><div><b>${o.qty}× ${esc(prodName(o.product_id))}</b> <span class="mu">· bon ${o.bon} · ${esc(o.label || "")} · ${esc(staffName(o.waitress_id))}${o.note ? " · " + esc(o.note) : ""}</span></div>
      ${ck ? `<div class="row"><button class="btn sm" data-a="kDec" data-id="${o.id}" data-v="revente">Revendre</button><button class="btn soft sm" data-a="kDec" data-id="${o.id}" data-v="personnel">Repas du personnel</button><button class="btn bad sm" data-a="kDec" data-id="${o.id}" data-v="perte">Perte</button></div>` : `<span class="mu">Le cuisinier décide : revendre, repas du personnel ou perte.</span>`}</div>`).join("")}</div>`;
  if (rv.length) h += `<div class="card stack"><h3>Plats gardés pour la revente · ${rv.length}</h3><p class="mu" style="margin:0">Quand une serveuse commande le même plat, son bon est signalé ♻ : touchez « Servir le plat gardé » pour le donner tout de suite. Après 6 h, ils ne sont plus proposés.</p>
    <div class="list">${rv.map(o => `<div class="li"><div class="grow"><b>${o.qty}× ${esc(prodName(o.product_id))}</b><div class="mu">gardé depuis ${hm(o.decided_at)} · bon ${o.bon}</div></div>${ck ? `<button class="btn ghost sm" data-a="kDec" data-id="${o.id}" data-v="personnel">Personnel</button><button class="btn ghost sm" data-a="kDec" data-id="${o.id}" data-v="perte">Perte</button>` : ""}</div>`).join("")}</div></div>`;
  if (lost.length) h += `<div class="card"><div class="between"><h3>Pertes et repas du personnel (journée)</h3><b class="num">${F(sum(lost, valO))}</b></div><div class="list">${lost.map(o => `<div class="li"><div class="grow">${o.qty}× ${esc(prodName(o.product_id))} <span class="mu">· ${o.status === "perte" ? "perte" : "repas du personnel"}${o.note ? " · " + esc(o.note) : ""}</span></div><span class="mu num">${valO(o) ? F(valO(o)) : ""}</span></div>`).join("")}</div></div>`;
  return h;
}
const kDecGo = (id, v, note) => run(async () => { await B.rpc("gb_kitchen_decide", { p_id: id, p_choice: v, p_note: note }); V.modal = null; await refresh();
  toast(v === "revente" ? "Plat gardé : il sera proposé (♻) dès qu’une serveuse commande le même plat." : v === "personnel" ? "Noté : repas du personnel." : "Perte enregistrée avec son coût."); });
A.kDec = d => { if (d.v === "perte") { V.f.kd_note = ""; V.modal = { type: "kloss", id: d.id }; render(); return; } kDecGo(d.id, d.v, ""); };
A.kLossGo = () => kDecGo(V.modal.id, "perte", V.f.kd_note || "");
const vKloss = () => `<h2>Plat perdu</h2><p class="mu" style="margin:0">Le coût du plat (prix de revient) est compté dans les pertes du jour.</p>
  <div class="bills">${["Brûlé", "Tombé", "Refroidi", "Client parti", "Erreur de commande"].map(r => `<button data-a="setF" data-k2="kd_note" data-v="${r}" class="${V.f.kd_note === r ? "on" : ""}">${r}</button>`).join("")}</div>
  <label class="f" for="kd_note">Motif<input id="kd_note" data-k="kd_note" value="${val("kd_note")}" placeholder="Ex. brûlé"></label>
  <div class="row"><button class="btn ghost grow" data-a="close">Annuler</button><button class="btn bad grow" data-a="kLossGo">Enregistrer la perte</button></div>`;
const MK_QUICK = ["Tomate", "Oignons", "Piment", "Condiments verts", "Ail", "Gingembre", "Riz", "Spaghetti", "Huile", "Viande de bœuf", "Poulet", "Poisson", "Plantain", "Arachide", "Cubes et épices", "Gaz"];
const mkSync = () => { V.mkl = (V.mkl || [{}]).map((l, i) => ({ a: V.f["mk_a" + i] ?? l.a, q: V.f["mk_q" + i] ?? l.q, m: V.f["mk_m" + i] ?? l.m }));
  Object.keys(V.f).filter(k => /^mk_[aqm]\d+$/.test(k)).forEach(k => delete V.f[k]); return V.mkl; };
function marketCard() {
  if (!["cuisine", "caisse", "pdg", "directeur"].includes(ROLE())) return "";
  mkLoad(); const m = V.mk, lines = V.mkl || (V.mkl = [{}]);
  return `<div class="card stack"><div class="between" style="flex-wrap:wrap;gap:6px"><h3>Courses du marché</h3>${m ? `<span class="mu">Aujourd’hui <b class="num">${F(sum(m.items, x => x.amount))}</b> · 7 jours ${F(m.week || 0)}</span>` : ""}</div>
    <p class="mu" style="margin:0">Achats en gros pour la cuisine : tomate, oignons, piment, condiments, riz… Ils entrent dans les dépenses de la compta. Pas besoin de peser chaque plat.${mkMeths().some(([k]) => k === "tiroir") ? " <b>Tiroir</b> : l’argent sort de la caisse, il est retiré des espèces attendues au comptage." : ""}</p>
    <div class="chips">${MK_QUICK.map(a => `<button class="chip" data-a="mkQuick" data-v="${a}">${a}</button>`).join("")}</div>
    ${lines.map((l, i) => `<div class="row mkrow"><input class="grow" id="mk_a${i}" data-k="mk_a${i}" value="${esc(V.f["mk_a" + i] ?? l.a ?? "")}" placeholder="Article" aria-label="Article">
      <input style="flex:1 1 120px" id="mk_q${i}" data-k="mk_q${i}" value="${esc(V.f["mk_q" + i] ?? l.q ?? "")}" placeholder="Quantité (2 seaux)" aria-label="Quantité">
      <input style="flex:1 1 110px" id="mk_m${i}" type="number" inputmode="numeric" data-k="mk_m${i}" value="${esc(V.f["mk_m" + i] ?? l.m ?? "")}" placeholder="Montant FCFA" aria-label="Montant en FCFA">
      ${lines.length > 1 ? `<button class="btn ghost sm" data-a="mkDel" data-i="${i}" aria-label="Retirer la ligne">×</button>` : ""}</div>`).join("")}
    <div class="row" style="align-items:center"><button class="btn ghost sm" data-a="mkAdd">+ Ligne</button><span class="grow"></span>
      <div class="segs" role="group" aria-label="Payé avec">${mkMeths().map(([k, l]) => `<button class="${mkPm() === k ? "on" : ""}" data-a="setF" data-k2="mk_pm" data-v="${k}" aria-pressed="${mkPm() === k}">${l}</button>`).join("")}</div>
      <button class="btn" data-a="mkSave">Enregistrer les courses</button></div>
    ${m && m.items.length ? `<div class="list">${m.items.map(x => `<div class="li"><div class="grow">${esc(x.label)}<div class="mu">${esc(x.by || "")} · ${hm(x.at)}${x.method === "momo" ? " · Mobile Money" : x.method === "tiroir" ? " · tiroir de la caisse" : ""}</div></div><b class="num">${F(x.amount)}</b><button class="btn ghost sm" data-a="mkRm" data-id="${x.id}" aria-label="Retirer ${esc(x.label)}">×</button></div>`).join("")}</div>` : ""}</div>`;
}
const mkLoad = () => { if (V.mk === undefined) { V.mk = null; B.rpc("gb_market_list", {}).then(r => { V.mk = r; render(); }).catch(() => { V.mk = { items: [], week: 0, tiroir_jour: 0 }; }); } };
const mkTiroir = () => { mkLoad(); return (V.mk && V.mk.tiroir_jour) || 0; };
// Mode de paiement des courses : « tiroir » = argent pris dans la caisse pendant la journée ouverte (caisse et direction seulement)
const mkMeths = () => [...(["caisse", "pdg", "directeur"].includes(ROLE()) && S.day ? [["tiroir", "Tiroir de la caisse"]] : []), ["cash", ROLE() === "caisse" ? "Autres espèces" : "Espèces"], ["momo", "Mobile Money"]];
const mkPm = () => { const ok = mkMeths().map(([k]) => k), v = V.f.mk_pm; return ok.includes(v) ? v : ROLE() === "caisse" && ok.includes("tiroir") ? "tiroir" : "cash"; };
A.mkAdd = () => { mkSync().push({}); render(); };
A.mkDel = d => { mkSync().splice(+d.i, 1); render(); };
A.mkQuick = d => { const l = mkSync(), e = l.find(x => !(x.a || "").trim()); if (e) e.a = d.v; else l.push({ a: d.v }); render(); };
A.mkSave = () => run(async () => { const l = mkSync().filter(x => (x.a || "").trim() || x.m); if (!l.length) throw bizErr("Ajoutez au moins un article.");
  const items = l.map(x => ({ a: (x.a || "").trim(), q: (x.q || "").trim(), m: Math.round(+String(x.m || "").replace(/\s/g, "")) || 0 }));
  const n = await B.rpc("gb_market_add", { p_items: items, p_method: mkPm() }); V.mkl = [{}]; V.mk = await B.rpc("gb_market_list", {}); toast(`${n} achat(s) enregistré(s) dans les dépenses.`); });
A.mkRm = d => run(async () => { await B.rpc("gb_market_delete", { p_id: d.id }); V.mk = await B.rpc("gb_market_list", {}); toast("Achat retiré."); });

/* Catalogue de plats */
const DISHES = [["Plats camerounais", ["Poulet DG", "Ndolé", "Eru", "Mbongo tchobi", "Koki", "Okok", "Taro sauce jaune", "Poisson braisé", "Bar braisé", "Poisson frit", "Porc braisé", "Poulet braisé", "Soya (brochettes)", "Kondre", "Sauce arachide"]],
  ["Restaurant", ["Spaghetti bolognaise", "Tagliatelles à la carbonara", "Tranches de gigot d’agneau", "Côtelettes d’agneau", "Steak frites", "Brochettes de bœuf", "Émincé de bœuf", "Ailes de poulet", "Escalope de poulet panée", "Burger maison", "Salade composée", "Omelette garnie"]],
  ["Accompagnements", ["Riz blanc", "Riz sauté", "Frites de pommes", "Frites de plantain", "Plantain mûr frit", "Bâton de manioc", "Miondo", "Pilé pommes", "Haricots"]]];
function dishCatalog() {
  if (!S.bar.kitchen_on) return ""; const have = new Set(S.products.map(p => nrm(p.name)));
  return `<div class="card stack" id="dish_card"><h3>Ajouter un plat à la carte</h3><p class="mu" style="margin:0">Touchez un plat : le nom, la catégorie « Cuisine » et la vente au plat se remplissent. Il reste votre prix de vente, et le prix de revient estimé si vous le connaissez.</p>
    ${DISHES.map(([g, l]) => `<div class="stack" style="gap:6px"><b class="mu" style="font-size:12px;text-transform:uppercase;letter-spacing:.06em">${g}</b><div class="chips">${l.map(n => { const h = have.has(nrm(n));
      const ph = autoCat(n), im = ph && ph.ph && ph.c === "Cuisine" ? `<img class="chipdish" src="${photoUrl(ph.k)}" alt="" loading="lazy">` : "";
      return `<button class="chip dishchip ${h ? "on" : ""}" data-a="dishPick" data-v="${esc(n)}" ${h ? `disabled aria-label="${esc(n)} : déjà sur la carte"` : ""}>${im}${h ? "✓ " : ""}${esc(n)}</button>`; }).join("")}</div></div>`).join("")}</div>`;
}
A.dishPick = d => { Object.assign(V.f, { np_n: d.v, np_c: "Cuisine", np_u: "plat", np_st: "0", np_k: "" }); render();
  setTimeout(() => { const e = document.getElementById("np_pr"); if (e) { e.scrollIntoView({ block: "center", behavior: "smooth" }); e.focus(); } }, 60); toast(`${d.v} : indiquez le prix puis « Ajouter à la carte ».`); };

