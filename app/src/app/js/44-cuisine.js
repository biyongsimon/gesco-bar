/* ═══════════════ Module Cuisine : écran cuisine, bons, retrait par la bonne serveuse, recettes ═══════════════ */
const isDishP = p => !!(S && S.bar && S.bar.kitchen_on && p && (p.category === "Cuisine" || ["plat", "portion"].includes(p.unit)));
const KST = { attente: "en attente", prep: "en préparation", pret: "PRÊT à récupérer", servi: "servi ✓" };
const kHue = s => [...String(s || "?")].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 17);
function kStrip(t) {
  if (ROLE() === "caisse") return "";   // la caissière suit l'argent des plats (rubrique Plats), pas leur avancement en cuisine
  const ks = (S.kitchen || []).filter(o => o.ticket_id === t.id && ["attente", "prep", "pret", "servi"].includes(o.status)); if (!ks.length) return "";
  return `<div class="kstrip">${ks.map(o => `<span class="kchip ${o.status}">${ico("kitchen")}<b>${o.qty}× ${esc(prodName(o.product_id))}</b> · bon ${o.bon} · ${KST[o.status]}</span>${o.status === "pret" && o.waitress_id === S.me.id ? `<button class="btn amber sm" data-a="kPick" data-id="${o.id}">Je l’ai récupéré</button>` : ""}`).join("")}</div>`;
}
// Plats gardés (revente) disponibles pour le même plat : le cuisinier décide de les servir
const keptFor = o => (S.kitchen || []).filter(k => k.status === "revente" && k.product_id === o.product_id && Date.now() - new Date(k.decided_at) < 6 * 3600e3);
function kCard(o) {
  const p = S.products.find(x => x.id === o.product_id) || { name: "?" }, ref = o.status === "pret" ? (o.ready_at || o.created_at) : o.created_at;
  const mins = Math.max(0, Math.floor((Date.now() - new Date(ref)) / 60000)), late = o.status !== "pret" && mins >= 15, can = ROLE() === "cuisine";
  const kept = ["attente", "prep"].includes(o.status) ? keptFor(o) : [];
  const acts = o.status === "attente" ? `<button class="btn soft grow" data-a="kStep" data-id="${o.id}" data-v="prep">Commencer</button><button class="btn grow" data-a="kStep" data-id="${o.id}" data-v="pret">Prêt ✓</button>`
    : o.status === "prep" ? `<button class="btn ghost sm" data-a="kStep" data-id="${o.id}" data-v="attente" aria-label="Remettre en attente">↩</button><button class="btn grow" data-a="kStep" data-id="${o.id}" data-v="pret">Prêt ✓</button>`
    : `<span class="mu grow">Attend ${esc(staffName(o.waitress_id))}</span><button class="btn ghost sm" data-a="kStep" data-id="${o.id}" data-v="prep" aria-label="Remettre en préparation">↩</button>`;
  return `<div class="kcard ${late ? "late" : ""} ${kept.length ? "haskept" : ""}" style="--h:${kHue(staffName(o.waitress_id))}"><div class="kband"><b class="kbon">BON ${o.bon}</b><span class="kwho">${esc(staffName(o.waitress_id))}</span></div>
    <div class="kbody"><span class="pthumb">${pImg(p)}</span><div class="grow" style="min-width:0"><div class="kdish"><b>${o.qty}×</b> ${esc(p.name)}</div>
      <div class="ktab">${esc(o.label || "")}${o.ticket_no ? ` · ticket N°${o.ticket_no}` : ""}</div><div class="ktime ${late ? "bad-t" : ""}">${o.status === "pret" ? `prêt depuis ${mins} min` : `commandé il y a ${mins} min${late ? " ⚠" : ""}`}${o.note ? ` · ${esc(o.note)}` : ""}</div></div></div>
    ${kept.length ? `<div class="kreuse"><span>♻ <b>${sum(kept, k => k.qty)} ${esc(p.name)}</b> gardé${sum(kept, k => k.qty) > 1 ? "s" : ""} (bon ${kept.map(k => k.bon).join(", ")}, depuis ${hm(kept[0].decided_at)})</span>${can ? `<button class="btn amber sm" data-a="kReuse" data-id="${o.id}" data-k="${kept[0].id}">Servir le plat gardé</button>` : ""}</div>` : ""}
    ${can ? `<div class="row">${acts}</div>` : `<div class="kview">${{ attente: "En attente de la cuisine", prep: "En préparation", pret: "Prêt : attend " + esc(staffName(o.waitress_id)) }[o.status] || ""}</div>`}</div>`;
}
const KDS_OK = () => ROLE() === "cuisine"; // l'écran mural sert au cuisinier : le PDG et le directeur suivent la cuisine sans l'ouvrir
const kdsActive = () => !!(V.kds && V.screen === "app" && S && V.tab === "kitchen" && KDS_OK());
function vKitchen() {
  if (!S.bar.kitchen_on) return `<div class="card stack"><h3>Module Cuisine</h3><p class="mu" style="margin:0">Le module Cuisine n’est pas activé. ${isPdg() ? "Activez-le dans Réglages." : "Le PDG l’active dans Réglages (formule Snack-Restaurant et plus)."}</p></div>`;
  if (V.kds) return kdsView();
  const ks = (S.kitchen || []).filter(o => o.status !== "annule"), by = st => ks.filter(o => o.status === st).sort((a, b) => a.created_at < b.created_at ? -1 : 1);
  const L = { attente: by("attente"), prep: by("prep"), pret: by("pret") }, T = [["attente", "À préparer"], ["prep", "En cours"], ["pret", "Prêts"]];
  const served = ks.filter(o => o.status === "servi").sort((a, b) => (a.served_at || "") < (b.served_at || "") ? 1 : -1).slice(0, 6);
  const wall = KDS_OK() && tier() >= MURAL_TIER ? `<div class="card kwall"><div class="grow" style="min-width:0"><b>Écran mural de la cuisine</b><div class="mu">Pour la TV ou la tablette fixée en cuisine : tous les bons en très grand, lisibles de loin, sans verrouillage ni mise en veille. Ouvrez-le sur la TV ou la tablette avec votre compte de cuisinier, puis faites avancer les bons depuis votre téléphone.</div></div><button class="btn" data-a="kdsOn">${ico("kitchen")} Ouvrir l’écran mural</button></div>` : "";
  let board;
  if (innerWidth < 900) { const tab = V.kt && L[V.kt] ? V.kt : (T.find(([k]) => L[k].length) || T[0])[0];
    board = `<div class="seg ktabs">${T.map(([k, l]) => `<button class="${tab === k ? "on" : ""}" data-a="kTab" data-v="${k}" aria-pressed="${tab === k}">${l} <b class="num">${L[k].length}</b></button>`).join("")}</div>
      <div class="stack" style="margin-top:10px">${L[tab].map(kCard).join("") || `<div class="empty">${{ attente: "Aucune commande en attente.", prep: "Rien sur le feu.", pret: "Aucun plat en attente de retrait." }[tab]}</div>`}</div>`; }
  else board = `<div class="kboard">${T.map(([st, title]) => `<section class="kcol ${st}"><h3>${title} <span class="pill ${st === "pret" ? "ok" : st === "prep" ? "warn" : ""}">${L[st].length}</span></h3>${L[st].map(kCard).join("") || `<div class="empty">${{ attente: "Aucune commande en attente.", prep: "Rien sur le feu.", pret: "Aucun plat en attente de retrait." }[st]}</div>`}</section>`).join("")}</div>`;
  const cooks = S.staff.filter(x => x.active && x.role === "cuisine").length;
  const roleNote = ROLE() === "cuisine" ? "" : !cooks ? `<div class="note warn" style="margin-bottom:14px">Aucun cuisinier dans l’équipe : ajoutez-en un (Équipe → rôle « Cuisine ») pour que les bons avancent. Seule la cuisine marque un plat commencé ou prêt.</div>`
    : `<div class="note info" style="margin-bottom:14px">Vous suivez la cuisine en direct pour vos comptes. C’est le cuisinier qui fait avancer les bons ; la serveuse confirme le retrait de ses plats.</div>`;
  return `${roleNote}${kDecide()}${board}${kProd()}
    <p class="mu" style="margin:6px 4px 12px">Chaque bon porte la couleur et le nom de sa serveuse : seule elle est prévenue quand le plat est prêt, et elle confirme le retrait.</p>${wall}
    ${served.length ? `<div class="card"><h3>Derniers plats servis</h3><div class="list">${served.map(o => `<div class="li"><div class="grow"><b>${o.qty}× ${esc(prodName(o.product_id))}</b><div class="mu">Bon ${o.bon} · ${esc(o.label || "")} · ${esc(staffName(o.waitress_id))}</div></div><span class="mu">${o.served_at ? hm(o.served_at) : ""}</span></div>`).join("")}</div></div>` : ""}`;
}
// Écran mural : plein écran, gros caractères, horloge, son, jamais verrouillé
function kdsView() {
  const ks = (S.kitchen || []), by = st => ks.filter(o => o.status === st).sort((a, b) => a.created_at < b.created_at ? -1 : 1);
  const dec = ks.filter(o => o.status === "a_decider").length, late = ks.filter(o => ["attente", "prep"].includes(o.status) && Date.now() - new Date(o.created_at) > 9e5).length;
  const d = new Date(), clock = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  return `<div class="kds"><header class="kds-h"><b class="kds-brand">${ico("kitchen")} ${esc(S.bar.name)} · Cuisine</b>
      <span class="kds-stat">${by("attente").length} à préparer · ${by("prep").length} en cours · ${by("pret").length} prêt(s)${late ? ` · <b class="bad-t">${late} en retard</b>` : ""}</span>
      <span class="kds-clock num">${clock}</span><button class="btn ghost sm" data-a="kdsOff">Quitter l’écran mural</button></header>
    ${dec ? `<div class="kds-alert">${dec} plat(s) annulé(s) après préparation : la caisse ou le cuisinier choisit revendre, repas du personnel ou perte.</div>` : ""}
    <div class="kds-cols">${[["attente", "À PRÉPARER"], ["prep", "EN PRÉPARATION"], ["pret", "PRÊTS À SERVIR"]].map(([st, t]) => `<section class="kds-col ${st}"><h2>${t} <span>${by(st).length}</span></h2>${by(st).map(kCard).join("") || `<div class="kds-empty">—</div>`}</section>`).join("")}</div></div>`;
}
let wakeLock = null;
const kdsWake = async () => { try { if (kdsActive() && "wakeLock" in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request("screen"); wakeLock.addEventListener("release", () => { wakeLock = null; }); } } catch (e) {} };
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") kdsWake(); });
A.kdsOn = () => { if (!KDS_OK()) return; V.kds = true; LS.set("gesco-kds", 1); V.tab = "kitchen"; lastAct = Date.now(); render(); try { scrollTo({ top: 0 }); } catch (e) {} try { document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}); } catch (e) {} kdsWake();
  toast("Écran mural : il reste allumé et ne se verrouille pas. Touchez « Quitter l’écran mural » pour revenir."); };
A.kdsOff = () => { V.kds = false; LS.del("gesco-kds"); try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {} try { wakeLock && wakeLock.release(); } catch (e) {} wakeLock = null; render(); };
A.kTab = d => { V.kt = d.v; render(); };
A.kReuse = d => run(async () => { await B.rpc("gb_kitchen_reuse", { p_order: d.id, p_kept: d.k }); await refresh(); toast("Plat gardé servi : le bon passe en « Prêt », la serveuse est prévenue."); });
setInterval(() => { if (kdsActive() && !V.modal && document.visibilityState === "visible") { lastAct = Date.now(); render(); } }, 15000);
A.kStep = d => run(async () => { await call("gb_kitchen_step", { p_id: d.id, p_status: d.v });
  if (d.v === "pret") toast(V.online ? "Plat prêt : la serveuse est prévenue." : "Plat prêt. Hors ligne : appelez la serveuse, son téléphone sera prévenu au retour du réseau."); });
A.kPick = d => run(async () => { await call("gb_kitchen_step", { p_id: d.id, p_status: "servi" }); toast("Plat récupéré : servez-le à la bonne table." + offNote()); });
A.kitchenToggle = () => run(async () => { const on = !S.bar.kitchen_on; await B.rpc("gb_kitchen_toggle", { p_on: on }); await refresh();
  toast(on ? "Module Cuisine activé : ajoutez vos plats (catégorie Cuisine) et un cuisinier dans Équipe." : "Module Cuisine désactivé."); });
setInterval(() => { if (V.screen === "app" && V.tab === "kitchen" && !V.modal && document.visibilityState === "visible") render(); }, 30000);
// Recette d'un plat
const fnum = k => { const v = String(V.f[k] ?? "").replace(",", ".").trim(); return v === "" ? null : +v; };
function recipeBox(p) {
  const ings = S.products.filter(x => x.id !== p.id && !isDishP(x) && x.category !== "Cuisine");
  const rows = V.rec && V.rec.p === p.id ? V.rec.items : (S.recipes || []).filter(r => r.dish_id === p.id).map(r => ({ i: r.ingredient_id, q: +r.qty }));
  return `<div class="sub stack"><b>Recette (facultatif) : ce qui se compte, pour 1 ${esc(unitOf(p) || "plat")}</b><p class="mu" style="margin:0">Utile pour ce qui se compte à la pièce : poisson, poulet, gigot, paquets de spaghetti… Le reste (tomate, oignons, piment, condiments) passe par les courses du marché. Ces quantités sortent du stock à l’envoi ; plat annulé avant d’être commencé : elles reviennent.</p>
    ${rows.map((r, k) => { const ip = S.products.find(x => x.id === r.i) || {}; return `<div class="row" style="align-items:center;flex-wrap:nowrap"><span class="grow" style="min-width:0">${esc(ip.name || "?")}</span>
      <input style="flex:0 0 96px" type="number" inputmode="decimal" step="any" min="0" id="rc_${p.id}_${k}" data-k="rc_${p.id}_${k}" value="${esc(V.f["rc_" + p.id + "_" + k] ?? r.q)}" aria-label="Quantité de ${esc(ip.name || "")}">
      <span class="mu" style="flex:0 0 42px">${esc(unitOf(ip) || "u.")}</span><button class="btn ghost sm" data-a="recDel" data-p="${p.id}" data-k="${k}" aria-label="Retirer ${esc(ip.name || "")}">×</button></div>`; }).join("") || `<span class="mu">Aucun ingrédient pour l’instant.</span>`}
    <div class="row"><select class="grow" id="recAdd_${p.id}" data-k="recAdd_${p.id}" aria-label="Ingrédient à ajouter"><option value="">Ajouter un ingrédient…</option>${ings.map(x => `<option value="${x.id}">${esc(x.name)}${x.category === "Ingrédients" ? "" : " · " + esc(x.category)}</option>`).join("")}</select><button class="btn soft sm" data-a="recAdd" data-p="${p.id}">Ajouter</button></div>
    ${ings.some(x => x.category === "Ingrédients") ? "" : `<p class="mu" style="margin:0;font-size:13px">Astuce : créez vos ingrédients dans « Ajouter un produit » avec la catégorie « Ingrédients » et l’unité g, ml ou pièce. Ils n’apparaissent pas chez les serveuses.</p>`}
    <button class="btn sm" data-a="recSave" data-p="${p.id}">Enregistrer la recette</button></div>`;
}
const dishInfo = p => { const rs = (S.recipes || []).filter(r => r.dish_id === p.id); if (!rs.length) return p.cost ? ` · revient ≈ ${F(p.cost)} (marge ${Math.round((p.price - p.cost) / Math.max(p.price, 1) * 100)} %)` : ` · <span class="warn-t">prix de revient à estimer</span>`;
  const c = Math.round(sum(rs, r => (+r.qty) * ((S.products.find(x => x.id === r.ingredient_id) || {}).cost || 0))); return ` · recette ${rs.length} ingrédient(s)${c ? ` · coût ≈ ${F(c)} (marge ${Math.round((p.price - c) / Math.max(p.price, 1) * 100)} %)` : ""}`; };
const recCur = pid => { if (!V.rec || V.rec.p !== pid) V.rec = { p: pid, items: (S.recipes || []).filter(r => r.dish_id === pid).map(r => ({ i: r.ingredient_id, q: +r.qty })) };
  V.rec.items.forEach((r, k) => { const v = fnum("rc_" + pid + "_" + k); if (v != null) r.q = v; }); Object.keys(V.f).filter(k => k.startsWith("rc_" + pid)).forEach(k => delete V.f[k]); return V.rec; };
A.recAdd = d => { const id = V.f["recAdd_" + d.p]; if (!id) return toast("Choisissez un ingrédient.", "err"); const r = recCur(d.p);
  if (!r.items.some(x => x.i === id)) r.items.push({ i: id, q: 1 }); V.f["recAdd_" + d.p] = ""; render(); };
A.recDel = d => { const r = recCur(d.p); r.items.splice(+d.k, 1); render(); };
A.recSave = d => run(async () => { const r = recCur(d.p); await B.rpc("gb_recipe_set", { p_dish: d.p, p_items: r.items.filter(x => x.q > 0) }); V.rec = null; await refresh(); toast("Recette enregistrée."); });
A.more = d => { V.more = V.more || {}; V.more[d.t] = !V.more[d.t]; render(); };
