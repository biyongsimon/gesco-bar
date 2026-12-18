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
const kDecGo = (id, v, note) => run(async () => { await call("gb_kitchen_decide", { p_id: id, p_choice: v, p_note: note }); V.modal = null;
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
// Courses du marché : saisies par le cuisinier (sur l'argent reçu de la caisse, son argent ou Mobile Money)
const mkOpen = () => ((V.mk && V.mk.avances) || []).find(a => a.statut === "ouverte" && a.cook_id === S.me.id);
function marketCard() {
  if (ROLE() !== "cuisine") return "";
  mkLoad(); const m = V.mk, lines = V.mkl || (V.mkl = [{}]), o = mkOpen();
  return `<div class="card stack"><div class="between" style="flex-wrap:wrap;gap:6px"><h3>Courses du marché</h3>${m ? `<span class="mu">Aujourd’hui <b class="num">${F(sum(m.items, x => x.amount))}</b> · 7 jours ${F(m.week || 0)}</span>` : ""}</div>
    ${o ? `<div class="mk-adv"><div><span class="mu">Argent reçu de la caisse</span><b class="num">${F(o.montant)}</b></div><div><span class="mu">Achats saisis</span><b class="num">${F(o.achats)}</b></div><div><span class="mu">À rendre à la caisse</span><b class="num">${F(o.montant - o.achats)}</b></div></div>`
      : `<p class="mu" style="margin:0">Avant de partir au marché, demandez l’argent à la caissière : elle l’enregistre et vos achats se déduisent tout seuls. À votre retour, rendez-lui la monnaie.</p>`}
    <div class="chips">${MK_QUICK.map(a => `<button class="chip" data-a="mkQuick" data-v="${a}">${a}</button>`).join("")}</div>
    ${lines.map((l, i) => `<div class="row mkrow"><input class="grow" id="mk_a${i}" data-k="mk_a${i}" value="${esc(V.f["mk_a" + i] ?? l.a ?? "")}" placeholder="Article" aria-label="Article">
      <input style="flex:1 1 120px" id="mk_q${i}" data-k="mk_q${i}" value="${esc(V.f["mk_q" + i] ?? l.q ?? "")}" placeholder="Quantité (2 seaux)" aria-label="Quantité">
      <input style="flex:1 1 110px" id="mk_m${i}" type="number" inputmode="numeric" data-k="mk_m${i}" value="${esc(V.f["mk_m" + i] ?? l.m ?? "")}" placeholder="Montant FCFA" aria-label="Montant en FCFA">
      ${lines.length > 1 ? `<button class="btn ghost sm" data-a="mkDel" data-i="${i}" aria-label="Retirer la ligne">×</button>` : ""}</div>`).join("")}
    <div class="row" style="align-items:center"><button class="btn ghost sm" data-a="mkAdd">+ Ligne</button><span class="grow"></span>
      <div class="segs" role="group" aria-label="Payé avec">${mkMeths().map(([k, l]) => `<button class="${mkPm() === k ? "on" : ""}" data-a="setF" data-k2="mk_pm" data-v="${k}" aria-pressed="${mkPm() === k}">${l}</button>`).join("")}</div>
      <button class="btn" data-a="mkSave">Enregistrer les courses</button></div>
    ${m && m.items.length ? `<div class="list">${m.items.map(x => `<div class="li"><div class="grow">${esc(x.label)}<div class="mu">${esc(x.by || "")} · ${hm(x.at)} · ${MK_METH[x.method] || ""}</div></div><b class="num">${F(x.amount)}</b>${x.by === S.me.name ? `<button class="btn ghost sm" data-a="mkRm" data-id="${x.id}" aria-label="Retirer ${esc(x.label)}">×</button>` : ""}</div>`).join("")}</div>` : ""}</div>`;
}
const MK_METH = { avance: "argent de la caisse", cash: "son argent", momo: "Mobile Money", tiroir: "tiroir de la caisse", banque: "banque" };
// Rechargé à l'ouverture de la rubrique, puis toutes les 45 s tant qu'elle est affichée (l'argent remis par la caisse apparaît chez le cuisinier)
const mkLoad = () => { const stale = V.mk && Date.now() - (V.mkAt || 0) > 45000 && !V.mkBusy;
  if (V.mk === undefined || stale) { if (!stale) V.mk = null; V.mkBusy = 1; V.mkAt = Date.now();
    B.rpc("gb_market_list", {}).then(r => { V.mk = r; V.mkBusy = 0; render(); }).catch(() => { V.mkBusy = 0; if (!V.mk) V.mk = { items: [], week: 0, tiroir_jour: 0, avances: [] }; }); } };
const mkTiroir = () => { mkLoad(); return (V.mk && V.mk.tiroir_jour) || 0; };
const mkMeths = () => [...(mkOpen() ? [["avance", "Argent de la caisse"]] : []), ["cash", "Mon argent"], ["momo", "Mobile Money"]];
const mkPm = () => { const ok = mkMeths().map(([k]) => k), v = V.f.mk_pm; return ok.includes(v) ? v : ok[0]; };
A.mkAdd = () => { mkSync().push({}); render(); };
A.mkDel = d => { mkSync().splice(+d.i, 1); render(); };
A.mkQuick = d => { const l = mkSync(), e = l.find(x => !(x.a || "").trim()); if (e) e.a = d.v; else l.push({ a: d.v }); render(); };
A.mkSave = () => run(async () => { const l = mkSync().filter(x => (x.a || "").trim() || x.m); if (!l.length) throw bizErr("Ajoutez au moins un article.");
  const items = l.map(x => ({ a: (x.a || "").trim(), q: (x.q || "").trim(), m: Math.round(+String(x.m || "").replace(/\s/g, "")) || 0 }));
  const n = await B.rpc("gb_market_add", { p_items: items, p_method: mkPm() }); V.mkl = [{}]; V.mk = await B.rpc("gb_market_list", {}); toast(`${n} achat(s) enregistré(s) dans les dépenses.`); });
A.mkRm = d => run(async () => { await B.rpc("gb_market_delete", { p_id: d.id }); V.mk = await B.rpc("gb_market_list", {}); toast("Achat retiré."); });

// Argent du marché côté caisse : remettre l'argent au cuisinier (sort du tiroir), puis recevoir la monnaie
function mkCaisseCard() {
  if (ROLE() !== "caisse" || !S.bar.kitchen_on) return "";
  mkLoad(); const m = V.mk || { avances: [], items: [] }, cooks = S.staff.filter(x => x.active && x.role === "cuisine"), av = m.avances || [];
  const open = av.filter(a => a.statut === "ouverte"), done = av.filter(a => a.statut === "soldee"), free = cooks.filter(k => !open.some(a => a.cook_id === k.id));
  const ck = V.f.mka_c && free.some(k => k.id === V.f.mka_c) ? V.f.mka_c : (free[0] || {}).id;
  return `<div class="card stack"><h3>Argent du marché</h3>
    <p class="mu" style="margin:0">Le cuisinier part au marché : remettez-lui l’argent, il sort du tiroir. Il saisit ses achats ; à son retour, recevez la monnaie. Votre comptage tombe juste.</p>
    ${!cooks.length ? `<div class="note warn">Aucun cuisinier dans l’équipe.</div>` : !S.day ? `<div class="note info">Ouvrez la journée pour remettre l’argent du marché.</div>` : free.length ? `<div class="row" style="align-items:end">
      ${free.length > 1 ? `<label class="f grow" for="mka_c">Cuisinier<select id="mka_c" data-k="mka_c">${free.map(k => `<option value="${k.id}" ${k.id === ck ? "selected" : ""}>${esc(k.name)}</option>`).join("")}</select></label>` : `<div class="grow"><span class="mu">Cuisinier</span><div><b>${esc(free[0].name)}</b></div></div>`}
      <label class="f" style="flex:1 1 140px" for="mka_m">Montant remis<input id="mka_m" type="number" inputmode="numeric" data-k="mka_m" value="${val("mka_m")}" placeholder="Ex. 20000"></label>
      <button class="btn" data-a="mkAdv" data-c="${ck}">Remettre l’argent</button></div>` : ""}
    ${open.map(a => { const rest = a.montant - a.achats, lines = (m.items || []).filter(x => x.advance_id === a.id);
      return `<div class="sub stack mk-open"><div class="between"><b>${esc(a.cuisinier)}</b><span class="pill warn">Au marché depuis ${hm(a.le)}</span></div>
        <div class="mk-adv"><div><span class="mu">Remis</span><b class="num">${F(a.montant)}</b></div><div><span class="mu">Achats saisis</span><b class="num">${F(a.achats)}</b></div><div><span class="mu">Monnaie attendue</span><b class="num">${F(rest)}</b></div></div>
        ${lines.length ? `<div class="list">${lines.map(x => `<div class="li"><div class="grow">${esc(x.label)}</div><span class="num">${F(x.amount)}</span></div>`).join("")}</div>` : `<span class="mu">Le cuisinier n’a encore saisi aucun achat.</span>`}
        <div class="row" style="align-items:end"><label class="f grow" for="mkr_${a.id}">Monnaie reçue<input id="mkr_${a.id}" type="number" inputmode="numeric" data-k="mkr_${a.id}" value="${esc(V.f["mkr_" + a.id] ?? "")}" placeholder="${rest}"></label>
          <button class="btn soft" data-a="mkClose" data-id="${a.id}" data-r="${rest}">Recevoir la monnaie</button></div></div>`; }).join("")}
    ${done.length ? `<div class="list">${done.map(a => `<div class="li"><div class="grow"><b>${esc(a.cuisinier)}</b><div class="mu">remis ${F(a.montant)} · achats ${F(a.achats)} · rendu ${F(a.rendu)}</div></div><span class="pill ${a.ecart < 0 ? "bad" : "ok"}">${a.ecart < 0 ? "Manque " + F(-a.ecart) : a.ecart > 0 ? "+" + F(a.ecart) : "Juste"}</span></div>`).join("")}</div>` : ""}</div>`;
}
A.mkAdv = d => run(async () => { const m = Math.round(+String(V.f.mka_m || "").replace(/\s/g, "")); if (!(m >= 100)) throw bizErr("Indiquez le montant remis (au moins 100 FCFA).");
  await B.rpc("gb_market_advance", { p_cook: V.f.mka_c || d.c, p_amount: m }); V.f.mka_m = ""; V.mk = await B.rpc("gb_market_list", {}); await refresh(); toast(`${F(m)} remis pour le marché : retiré des espèces attendues.`); });
A.mkClose = d => run(async () => { const raw = V.f["mkr_" + d.id], r = raw === undefined || raw === "" ? +d.r : Math.round(+raw);
  const x = await B.rpc("gb_market_advance_close", { p_id: d.id, p_returned: r }); delete V.f["mkr_" + d.id]; V.mk = await B.rpc("gb_market_list", {}); await refresh();
  toast(x.ecart < 0 ? `Monnaie reçue. Il manque ${F(-x.ecart)} : voyez-le avec le cuisinier.` : "Monnaie reçue : le compte est juste.", x.ecart < 0 ? "err" : undefined); });

/* Catalogue de plats */
const DISHES = [["Petit-déjeuner", ["Omelette spaghetti", "Omelette nature", "Beignets haricots bouillie", "Beignets de farine", "Bouillie de maïs", "Pain omelette", "Spaghetti sautés", "Café au lait", "Thé au lait", "Chocolat chaud"]], ["Plats camerounais", ["Poulet DG", "Ndolé", "Eru", "Mbongo tchobi", "Koki", "Okok", "Taro sauce jaune", "Poisson braisé", "Bar braisé", "Poisson frit", "Porc braisé", "Poulet braisé", "Soya (brochettes)", "Kondre", "Sauce arachide"]],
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

