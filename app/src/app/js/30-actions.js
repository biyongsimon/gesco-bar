/* ═══════════════ Actions ═══════════════ */
const A = {};
async function run(fn) {
  if (V.busy) return; V.busy = true; render();
  try { await fn(); } catch (e) { if (e.auth) { await logout(true); } if (e instanceof TypeError || e instanceof ReferenceError || e instanceof RangeError) reportErr(e); toast(e.message || String(e), "err"); }
  finally { V.busy = false; render(); }
}
const ask = (title, text, ok, a, d, danger) => { V.menu = false; V.modal = { type: "confirm", title, text, ok, a, d, danger }; render(); };
const num = k => { const v = String(V.f[k] ?? "").replace(/\s/g, ""); return v === "" ? null : Math.trunc(+v); };

A.theme = () => { THEME = { system: "light", light: "dark", dark: "system" }[THEME]; LS.set("gesco-theme", THEME); applyTheme(THEME); toast(THEMES[THEME]); };
A.ltab = d => { V.ltab = d.v; render(); };
A.loadStaff = () => run(async () => { const code = (V.f.code ?? V.code ?? "").trim().toUpperCase(); if (!code) throw bizErr("Saisissez le code du bar.");
  V.list = await B.staffList(code); V.code = code; LS.set("gesco-code", code); V.pick = null; V.pin = ""; });
A.changeBar = () => { V.list = null; V.pick = null; V.pin = ""; V.f.code = V.code; render(); };
A.pick = d => { V.pick = V.list.staff.find(s => s.id === d.id); V.pin = ""; render(); };
A.unpick = () => { V.pick = null; V.pin = ""; render(); };
/* Clavier PIN : vibration + poussière magique arc-en-ciel, sans redessiner l'écran (le clavier ne bouge plus) */
function padFx(el) {
  try { navigator.vibrate && navigator.vibrate(14); } catch (e) {}
  if (!el || !el.getBoundingClientRect) return;
  el.classList.remove("zap"); void el.offsetWidth; el.classList.add("zap");
  const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let L = document.getElementById("fxl"); if (!L) { L = document.createElement("div"); L.id = "fxl"; document.body.appendChild(L); }
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, n = calm ? 6 : 18, h0 = Math.random() * 360;
  for (let i = 0; i < n; i++) {
    const p = document.createElement("i"), a = Math.random() * Math.PI * 2, dist = (calm ? 18 : 28) + Math.random() * (calm ? 14 : 46), sz = 3 + Math.random() * 5, hue = (h0 + i * (360 / n)) % 360;
    p.style.cssText = `left:${cx}px;top:${cy}px;width:${sz}px;height:${sz}px;background:hsl(${hue} 95% 62%);box-shadow:0 0 ${sz * 2}px hsl(${hue} 95% 60%)`;
    if (i % 3 === 0) p.className = "st";
    L.appendChild(p);
    const dx = Math.cos(a) * dist, dy = Math.sin(a) * dist - (calm ? 0 : 14);
    const an = p.animate([{ transform: "translate(-50%,-50%) scale(.4)", opacity: 1 }, { transform: `translate(calc(-50% + ${dx * .6}px), calc(-50% + ${dy * .6}px)) scale(1.15) rotate(90deg)`, opacity: 1, offset: .45 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + 18}px)) scale(.2) rotate(200deg)`, opacity: 0 }], { duration: 650 + Math.random() * 350, easing: "cubic-bezier(.2,.7,.3,1)" });
    an.onfinish = () => p.remove();
  }
}
function pinDots(cls, len, err) { const d = document.querySelector(cls); if (!d) return false;
  const n = Math.max(4, len), on = cls === ".dots" ? "on" : "f";
  d.innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i < len ? on : ""}"></i>`).join(""); d.classList.toggle("shake", !!err);
  d.setAttribute("aria-label", `PIN saisi : ${len} chiffre(s)`); return true; }
const padBtn = (a, k) => document.querySelector(`.pad [data-a="${a}"][data-k="${k}"]`);
A.pinKey = (d, el) => { if (d.k === "del") V.pin = V.pin.slice(0, -1); else if (V.pin.length < 6) V.pin += d.k; padFx(el || padBtn("pinKey", d.k)); if (!pinDots(".pin-dots", V.pin.length)) render(); };
A.pinGo = () => run(async () => { if (V.pin.length < 4) throw bizErr("Le PIN contient au moins 4 chiffres.");
  const id = V.pick.id, pin = V.pin; try { await B.pinLogin(V.code, id, pin); } catch (e) { V.pin = ""; throw e; } LS.set(LKH, await pinHash(id, pin)); await enterApp(); });
/* ── Verrouillage après 1 minute d'inactivité : chacun retape son PIN ── */
const IDLE_MS = 60000, LKH = "gesco-lk";
let lastAct = Date.now();
async function pinHash(id, pin) { const t = "gesco|" + id + "|" + pin;
  try { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""); }
  catch (e) { let h = 5381; for (const c of t) h = ((h << 5) + h + c.charCodeAt(0)) | 0; return "d" + (h >>> 0).toString(16); } }
const touchAct = () => { if (!V.locked) { lastAct = Date.now(); if (!touchAct.t || lastAct - touchAct.t > 10000) { touchAct.t = lastAct; LS.set("gesco-la", lastAct); } } };
["pointerdown", "keydown", "touchstart", "wheel", "scroll"].forEach(ev => addEventListener(ev, touchAct, { passive: true, capture: true }));
// Application rouverte après plus d'une minute en arrière-plan : retour à la première rubrique de l'espace
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") { V.hidAt = Date.now(); return; }
  if (V.screen === "app" && S && V.hidAt && Date.now() - V.hidAt > 60000 && !kdsActive() && !(V.modal && /^(qr|momo)/.test(V.modal.type || ""))) {
    const first = navFor()[0]; if (V.tab !== first) { V.tab = first; V.secT = Date.now(); V.menu = false; lazyLoad(); render(); try { scrollTo({ top: 0 }); } catch (e) {} } }
  V.hidAt = 0; });
function lockNow() { if (V.screen !== "app" || !S || V.locked) return; V.locked = true; V.lpin = ""; V.ltries = 0; V.menu = false; V.modal = null; render(); }
setInterval(() => { if (V.screen === "app" && S && !V.locked && !kdsActive() && Date.now() - lastAct > IDLE_MS) lockNow(); }, 5000);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && V.screen === "app" && !kdsActive() && Date.now() - lastAct > IDLE_MS) lockNow(); });
function vLock() {
  return `<div class="lockv lockpin"><div class="avatar big">${esc(S.me.name[0])}</div><h1>${esc(S.me.name)}</h1>
    <p class="mu">${ROLES[ROLE()]} · ${esc(S.bar.name)}<br>Session verrouillée après 1 minute d’inactivité. Tapez votre PIN pour continuer.</p>
    <div class="dots ${V.lerr ? "shake" : ""}" aria-label="PIN saisi : ${V.lpin.length} chiffre(s)">${[0, 1, 2, 3, 4, 5].slice(0, Math.max(4, V.lpin.length)).map(i => `<i class="${i < V.lpin.length ? "on" : ""}"></i>`).join("")}</div>
    <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => `<button data-a="lkKey" data-k="${k}">${k}</button>`).join("")}
      <button class="k2" data-a="lkKey" data-k="del" aria-label="Effacer">Effacer</button><button data-a="lkKey" data-k="0">0</button>
      <button class="k2 go" data-a="lkGo" ${V.busy ? "disabled" : ""}>${V.busy ? '<span class="spin"></span>' : "OK"}</button></div>
    <button class="btn ghost sm" data-a="lkOut">Ce n’est pas moi · se déconnecter</button></div>`;
}
A.lkKey = (d, el) => { V.lerr = false; if (d.k === "del") V.lpin = V.lpin.slice(0, -1); else if (V.lpin.length < 6) V.lpin += d.k; padFx(el || padBtn("lkKey", d.k)); if (!pinDots(".dots", V.lpin.length)) render(); if (V.lpin.length === 6) A.lkGo(); };
A.lkOut = () => { V.locked = false; logout(); };
A.lkGo = async () => { if (V.busy || V.lpin.length < 4) return; const pin = V.lpin, h = LS.get(LKH, null); let ok = false;
  if (h) ok = (await pinHash(S.me.id, pin)) === h;
  else { V.busy = true; render(); try { await B.pinLogin(S.bar.code, S.me.id, pin); ok = true; LS.set(LKH, await pinHash(S.me.id, pin)); } catch (e) { ok = false; } V.busy = false; }
  if (ok) { V.locked = false; V.lpin = ""; V.ltries = 0; lastAct = Date.now(); render(); refresh(); return; }
  V.ltries = (V.ltries || 0) + 1; V.lpin = ""; V.lerr = true;
  if (V.ltries >= 5) { V.locked = false; await logout(true); toast("5 PIN incorrects : vous avez été déconnecté.", "err"); return; }
  toast(`PIN incorrect. ${5 - V.ltries} essai(s) restant(s).`, "err"); render(); };
A.ownerGo = () => run(async () => { await B.ownerLogin(String(V.f.email || "").replace(/\s+/g, "").toLowerCase(), V.f.pw || ""); V.f.pw = ""; LS.del(LKH); await enterApp(); });
A.register = () => run(async () => {
  const f = { bar_name: V.f.r_bar, city: V.f.r_city, owner_name: V.f.r_name, email: String(V.f.r_email || "").replace(/\s+/g, "").toLowerCase(), password: V.f.r_pw, pin: V.f.r_pin };
  if (!f.bar_name || !f.owner_name || !f.email || !f.password || !f.pin) throw bizErr("Remplissez tous les champs.");
  const niu = (V.f.r_niu || "").replace(/\s/g, "").toUpperCase();
  if (niu && !/^[PM]\d{12}[A-Z]$/.test(niu)) throw bizErr("NIU invalide : 14 caractères, P ou M, 12 chiffres, puis une lettre (ex. M012345678901A). Laissez vide si vous ne l’avez pas.");
  const r = await B.register(f); V.code = r.code; LS.set("gesco-code", r.code); V.regDone = r.code; V.f.r_pw = ""; await enterApp(); if (S) LS.set(LKH, await pinHash(S.me.id, f.pin));
  if ((V.f.r_legal || "").trim() || niu) { try { await B.rpc("gb_bar_identity", { p_legal_name: V.f.r_legal || "", p_niu: niu, p_doc_path: null }); await refresh(); } catch (e) { toast(e.message, "err"); } }
  V.modal = { type: "welcome", code: r.code };
});
A.logout = () => ask("Se déconnecter ?", V.outbox.length ? `${V.outbox.length} action(s) ne sont pas encore synchronisées et seront perdues.` : "Vous devrez saisir à nouveau votre PIN.", "Se déconnecter", "logoutGo", {}, !!V.outbox.length);
A.logoutGo = () => logout();
A.close = () => { V.modal = null; render(); };
A.okModal = () => { const m = V.modal; V.modal = null; render(); if (m && A[m.a]) A[m.a](m.d || {}); };
A.go = d => { if (["day", "plats", "kitchen"].includes(d.v)) V.mk = undefined; if (d.v === "stock") V.pk = undefined; if (d.v === "kitchen") V.ks = undefined; V.menu = false; V.modal = null; V.f.gq = ""; if (V.tab !== d.v) { V.tab = d.v; V.secT = Date.now(); V.top = 1; } lazyLoad(); render(); if (V.top) { V.top = 0; try { scrollTo({ top: 0 }); } catch (e) {} } };
A.tab = A.go;
function lazyLoad() { const k = V.tab; if (k === "stock" && (!V.rea || !V.rea.at || Date.now() - V.rea.at > 60000)) A.reaLoad(); if ((k === "rev" || k === "home") && isPdg()) A.loadRev(); if (k === "acc") A.loadAcc(); if ((k === "pres" || k === "paie") && isMgr()) A.loadStats();
  if ((k === "ctrl" || k === "home" || k === "sup") && isMgr() && tier() >= 2 && (!V.vig || Date.now() - V.vig.at > 300000)) A.vigLoad();
  if (k === "groupe" && ROLE() === "pdg" && tier() >= 2 && (!V.grp || Date.now() - V.grp.at > 60000)) A.grpLoad(); }
A.wf = d => { V.wf = d.v; render(); };
A.tog = d => { V.open[d.id] = !V.open[d.id]; render(); };
A.togSales = d => { V.salesOpen[d.id] = !V.salesOpen[d.id]; render(); };
A.newT = () => { const c = (V.f.client || "").trim(); if (!c) return toast("Indiquez le nom du client ou un repère de table.", "err");
  const id = uuid(); V.f.client = ""; V.open[id] = true; V.wf = "open"; call("gb_ticket_create", { p_id: id, p_client: c }); };
A.qty = d => { const t = S.tickets.find(x => x.id === d.t); if (!t) return; const cur = (t.items.find(i => i.product_id === d.p) || { qty: 0 }).qty;
  if (cur + (+d.d) < 0) return; if (+d.d > 0) { const p = S.products.find(x => x.id === d.p), av = p && dishAvail(p);
    if (av && (!av.ok || (av.left != null && av.left < +d.d))) return toast(av.ok ? `${p.name} : plus aucune portion disponible.` : av.why, "err"); }
  V.bump = { t: d.t, p: d.p, d: +d.d, at: Date.now() }; try { navigator.vibrate && navigator.vibrate(+d.d > 0 ? 12 : [8, 30, 8]); } catch (e) {}
  call("gb_ticket_set_qty", { p_ticket: d.t, p_product: d.p, p_qty: Math.max(0, cur + (+d.d)) }); };
A.send = d => { V.open[d.t] = false; call("gb_ticket_send", { p_ticket: d.t }); toast("Commande envoyée à la caisse."); };
A.bill = d => { V.f["rcv_" + d.t] = d.v; render(); };
A.cash = d => { const t = S.tickets.find(x => x.id === d.t); const r = num("rcv_" + d.t) ?? t.total;
  if (r < t.total) return toast(`Le montant reçu est inférieur au total (${F(t.total)}).`, "err");
  delete V.f["rcv_" + d.t]; V.open[d.t] = false; call("gb_ticket_cash", { p_ticket: d.t, p_method: "cash", p_received: r });
  toast(r > t.total ? `Encaissé. Reliquat de ${F(r - t.total)} à rendre au client.` : "Encaissé en espèces."); };
A.momo = d => { V.open[d.t] = false; call("gb_ticket_cash", { p_ticket: d.t, p_method: "momo", p_received: null }); toast("Paiement Mobile Money déclaré à la caisse."); };
A.del = d => { const t = S.tickets.find(x => x.id === d.t);
  const hasDish = (S.kitchen || []).some(o => o.ticket_id === t.id && ["prep", "pret"].includes(o.status));
  const txt = isCaisse() ? `Le ticket « ${t.client_label} » (${F(t.total)}) sera supprimé et les bouteilles rendues à ${staffName(t.waitress_id)}.${hasDish ? " Les plats déjà commencés en cuisine passeront « à décider » (revendre, repas du personnel ou perte)." : ""} L’action reste visible dans le journal.`
    : t.status === "draft" ? `Le ticket « ${t.client_label} » sera supprimé et ses bouteilles reviendront dans vos bouteilles en main.`
    : `La commande a déjà été envoyée. La caisse doit valider l’annulation du ticket « ${t.client_label} ».`;
  ask(isCaisse() || t.status === "draft" ? "Supprimer ce ticket ?" : "Demander l’annulation ?", txt, isCaisse() || t.status === "draft" ? "Supprimer" : "Demander l’annulation", "delGo", d, true); };
A.delGo = d => { call("gb_ticket_delete", { p_ticket: d.t }); };
A.served = d => { call("gb_ticket_served", { p_ticket: d.t }); toast("Commande marquée servie : le directeur le voit."); };
A.showV = d => { const v = S.vouchers.find(x => x.id === d.v); if (v) { V.menu = false; V.modal = { type: "voucher", v }; render(); } };

// Caisse
A.remit = d => run(async () => { const r = num("rem_" + d.w); if (r == null || r < 0) throw bizErr("Saisissez le montant reçu.");
  // Seuls les tickets affichés à la caissière entrent dans ce versement (même hors ligne, même si la serveuse encaisse entre-temps)
  const ts = S.tickets.filter(t => t.waitress_id === d.w && t.status === "cashed" && t.pay_method === "cash");
  if (!ts.length) throw bizErr("Aucune espèce à recevoir de cette serveuse.");
  const diff = r - sum(ts, cashOf);
  await call("gb_remit", { p_waitress: d.w, p_received: r, p_tickets: ts.map(t => t.id), p_id: uuid() }); delete V.f["rem_" + d.w];
  toast((diff === 0 ? `Versement validé : ${F(r)}.` : `Versement validé avec un écart de ${F(diff)}.`) + offNote(), diff < 0 ? "err" : ""); });
A.momoOk = d => run(async () => { await call("gb_momo_confirm", { p_ticket: d.t }); toast("Paiement Mobile Money confirmé."); await refresh(); });
A.changeGiven = d => run(async () => { await call("gb_change_given", { p_ticket: d.t }); toast("Monnaie remise à la serveuse." + offNote()); });
A.voucher = d => run(async () => {
  if (!V.online) throw bizErr("Le bon de reliquat a besoin du réseau pour créer un code vérifiable. Gardez le reliquat en attente : vous pourrez remettre la monnaie ou émettre le bon au retour du réseau.");
  const v = await call("gb_voucher_issue", { p_ticket: d.t }); await refresh(); V.modal = { type: "voucher", v: S.vouchers.find(x => x.id === v.id) || v }; });
A.rejectCancel = d => run(async () => { await call("gb_ticket_reject_cancel", { p_ticket: d.t }); toast("Annulation refusée." + offNote()); });
A.acceptCancel = d => run(async () => { await B.rpc("gb_ticket_delete", { p_ticket: d.t }); toast("Ticket annulé, bouteilles rendues à la serveuse."); await refresh(); });
A.reopen = d => ask("Rouvrir ce ticket ?", "Le paiement sera annulé et le ticket redeviendra modifiable. Un bon éventuel sera invalidé.", "Rouvrir", "reopenGo", d);
A.reopenGo = d => run(async () => { await call("gb_ticket_reopen", { p_ticket: d.t }); V.open[d.t] = true; toast("Ticket rouvert."); await refresh(); });
A.dot = d => run(async () => { const w = V.f.dw || (S.staff.find(s => s.role === "serveuse" && s.active) || {}).id, p = V.f.dp || (S.products.find(x => x.active) || {}).id, q = num("dq");
  if (!q) throw bizErr("Indiquez une quantité (négative pour reprendre).");
  await call("gb_dotation", { p_waitress: w, p_product: p, p_qty: q }); V.f.dq = ""; toast(q > 0 ? `${q} × ${prodName(p)} remis à ${staffName(w)}.` : `${-q} × ${prodName(p)} repris à ${staffName(w)}.`); await refresh(); });
A.fill = d => run(async () => { const n = await call("gb_fill_missing", { p_waitress: d.w }); toast(n ? `${n} bouteille(s) remise(s) à ${staffName(d.w)}.` : "Stock insuffisant pour compléter.", n ? "" : "err"); await refresh(); });
A.appro = () => run(async () => { const q = num("aq"), p = V.f.ap || (S.products[0] || {}).id; if (!q || q <= 0) throw bizErr("Indiquez une quantité positive.");
  const uc = num("auc"); await call("gb_appro", { p_product: p, p_qty: q, p_unit_cost: uc });
  V.f.aq = ""; V.f.auc = ""; toast(`+${q} × ${prodName(p)} ajoutés au stock${uc ? ` (achat ${F(q * uc)})` : ""}.`); await refresh(); });
const PFIELDS = p => ({ p_unit: p.unit || "bouteille", p_parent: p.parent_id || null, p_doses: p.doses || null });
A.saveP = d => run(async () => { const p = S.products.find(x => x.id === d.p), k = s => "p_" + s + "_" + d.p;
  const unit = V.f[k("u")] ?? (p.unit || "bouteille"), parent = unit === "verre" ? (V.f[k("par")] ?? p.parent_id ?? "") : "";
  await call("gb_product_save", { p_id: p.id, p_name: V.f[k("n")] ?? p.name, p_category: V.f[k("c")] ?? p.category, p_price: num(k("pr")) ?? p.price, p_stock: num(k("st")) ?? p.stock, p_active: p.active,
    p_unit: unit, p_parent: parent || null, p_doses: parent ? (num(k("dz")) ?? p.doses) : null });
  if (k("co") in V.f) { const co = num(k("co")); if (co != null && co !== (p.cost || 0)) await call("gb_product_set_cost", { p_product: p.id, p_cost: co }); }
  ["n", "c", "pr", "st", "u", "par", "dz", "lo", "co"].forEach(s => delete V.f[k(s)]); V.open["p_" + d.p] = false; toast("Produit enregistré."); await refresh(); });
A.togP = d => run(async () => { const p = S.products.find(x => x.id === d.p);
  await call("gb_product_save", { p_id: p.id, p_name: p.name, p_category: p.category, p_price: p.price, p_stock: null, p_active: !p.active, ...PFIELDS(p) }); toast(p.active ? "Produit masqué de la carte." : "Produit remis sur la carte."); await refresh(); });
A.npCat = d => { V.f.np_fc = d.v; render(); };
A.npPick = d => { const c = CAT_BY[d.v]; if (!c) return; V.f.np_k = c.k; V.f.np_n = c.n; V.f.np_c = c.c; V.f.np_u = c.c === "Cuisine" ? "plat" : "bouteille"; if (c.c === "Cuisine") V.f.np_st = "0"; render();
  setTimeout(() => { const e = document.getElementById("np_pr"); if (e) { e.scrollIntoView({ block: "center", behavior: "smooth" }); e.focus({ preventScroll: true }); } }, 60); };
A.addP = () => run(async () => { const unit = V.f.np_u || "bouteille", parent = unit === "verre" ? (V.f.np_par || "") : "";
  if (unit === "verre" && !parent) throw bizErr("Choisissez la bouteille d’où sont servis les verres.");
  if (!(num("np_pr") > 0)) throw bizErr("Indiquez le prix de vente.");
  const pk = V.f.np_k && CAT_BY[V.f.np_k] && unit !== "verre" ? V.f.np_k : null;
  const nid = await call("gb_product_save", { p_id: null, p_name: V.f.np_n, p_category: V.f.np_c || "Bières", p_price: num("np_pr"), p_stock: num("np_st") || 0, p_active: true,
    p_unit: unit, p_parent: parent || null, p_doses: parent ? num("np_dz") : null });
  if (pk && nid) { try { await B.productImage(nid, "c:" + pk); } catch (e) {} }
  ["np_n", "np_pr", "np_st", "np_par", "np_dz", "np_k"].forEach(k => delete V.f[k]); toast("Produit ajouté à la carte."); await refresh(); });
A.openB = d => run(async () => { const n = await call("gb_open_bottle", { p_glass: d.p, p_count: num("ob_" + d.p) || 1 }); delete V.f["ob_" + d.p];
  toast(`${n} verre(s) de ${prodName(d.p)} ajoutés au stock.`); await refresh(); });
A.invToggle = () => { V.inv = !V.inv; render(); };
A.invGo = () => run(async () => { const counts = S.products.map(p => ({ id: p.id, count: num("inv_" + p.id) })).filter(x => x.count != null);
  if (!counts.length) throw bizErr("Saisissez au moins une quantité comptée.");
  const r = await call("gb_inventory", { p_counts: counts }); S.products.forEach(p => delete V.f["inv_" + p.id]); V.inv = false;
  V.modal = { type: "inventory", r }; await refresh(); });
A.saveId = () => run(async () => { let path = null; const f = window.__idFile;
  if (f) { if (f.size > 5242880) throw bizErr("Fichier trop lourd (5 Mo maximum)."); path = await B.uploadDoc(f); window.__idFile = null; }
  await call("gb_bar_identity", { p_legal_name: V.f.id_legal ?? (S.bar.legal_name || ""), p_niu: V.f.id_niu ?? (S.bar.niu || ""), p_doc_path: path });
  ["id_legal", "id_niu"].forEach(k => delete V.f[k]); toast(path ? "Identité et pièce enregistrées." : "Identité enregistrée."); await refresh(); });
A.poster = () => { V.modal = { type: "poster" }; render(); };
A.loadAcc = () => run(async () => { const m = V.accMonth || curMonth(); V.acc = await call("gb_accounting", { p_month: m }); });
A.addExp = () => run(async () => { const amt = num("ex_amt"); if (!amt || amt <= 0) throw bizErr("Indiquez le montant de la dépense.");
  await call("gb_expense_add", { p_day: V.f.ex_day || null, p_category: V.f.ex_cat || EXP_CATS[0], p_label: V.f.ex_lbl || "", p_amount: amt, p_method: V.f.ex_m || "cash" });
  ["ex_amt", "ex_lbl"].forEach(k => delete V.f[k]); toast("Dépense enregistrée."); V.acc = await call("gb_accounting", { p_month: V.accMonth || curMonth() }); });
A.delExp = d => ask("Supprimer cette dépense ?", "Elle sera retirée de la comptabilité du mois. L’action reste visible dans le journal.", "Supprimer", "delExpGo", d, true);
A.delExpGo = d => run(async () => { await call("gb_expense_delete", { p_id: d.id }); V.acc = await call("gb_accounting", { p_month: V.accMonth || curMonth() }); toast("Dépense supprimée."); });
A.accPdf = () => { if (!V.acc) return; V.modal = { type: "report", r: V.acc }; render(); };
A.printReport = () => { document.body.classList.add("print-report"); const done = () => { document.body.classList.remove("print-report"); removeEventListener("afterprint", done); };
  addEventListener("afterprint", done); try { window.print(); } catch (e) {} setTimeout(done, 60000); };
A.accCsv = () => { if (!V.acc) return; if (CFG.mode !== "live") return toast("Le téléchargement est disponible sur l’application en ligne.", "err");
  const blob = new Blob([accCsv(V.acc)], { type: "text/csv;charset=utf-8" }), a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = `gescobar-compta-${V.acc.month}.csv`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); toast("Fichier téléchargé : ouvrez-le avec Excel ou Google Sheets."); };
A.togPe = d => { V.open["p_" + d.p] = !V.open["p_" + d.p]; render(); };
A.cat = d => { V.f["cat_" + d.t] = d.v; render(); };
A.newC = () => { const c = (V.f.cclient || "").trim() || "Comptoir"; const id = uuid(); V.f.cclient = ""; V.open[id] = true; call("gb_ticket_create", { p_id: id, p_client: c }); };
A.addS = () => run(async () => { const name = (V.f.ns_n || "").trim(), pin = (V.f.ns_pin || "").trim(); await B.staffCreate(name, V.f.ns_r || "serveuse", pin);
  ["ns_n", "ns_pin"].forEach(k => delete V.f[k]); toast(`${name} peut maintenant se connecter avec son PIN.`); await refresh(); });
A.saveS = d => run(async () => { const s = S.staff.find(x => x.id === d.s);
  await call("gb_staff_update", { p_staff: s.id, p_name: V.f["s_n_" + s.id] ?? s.name, p_role: V.f["s_r_" + s.id] ?? s.role, p_active: s.active });
  const pin = (V.f["s_pin_" + s.id] || "").trim(); if (pin) await call("gb_staff_set_pin", { p_staff: s.id, p_pin: pin });
  ["s_n_", "s_r_", "s_pin_"].forEach(k => delete V.f[k + s.id]); toast(pin ? "Membre et PIN enregistrés." : "Membre enregistré."); await refresh(); });
A.togS = d => { const s = S.staff.find(x => x.id === d.s); if (s.active) ask(`Désactiver ${s.name} ?`, "Ce membre ne pourra plus se connecter. Son historique reste conservé.", "Désactiver", "togSGo", d, true); else A.togSGo(d); };
A.togSGo = d => run(async () => { const s = S.staff.find(x => x.id === d.s); await call("gb_staff_update", { p_staff: s.id, p_name: s.name, p_role: s.role, p_active: !s.active });
  toast(s.active ? `${s.name} est désactivé(e).` : `${s.name} est réactivé(e).`); await refresh(); });
A.saveBar = () => run(async () => { await call("gb_bar_update", { p_name: V.f.b_n ?? S.bar.name, p_city: V.f.b_c ?? (S.bar.city || ""), p_cash_cap: null, p_low_stock: null });
  ["b_n", "b_c", "b_cap", "b_low"].forEach(k => delete V.f[k]); toast("Réglages enregistrés."); await refresh(); });
A.copy = d => { const t = d.txt; try { navigator.clipboard.writeText(t).then(() => toast("Copié."), () => toast("Copie impossible : sélectionnez le texte.", "err")); } catch (e) { toast("Copie impossible : sélectionnez le texte.", "err"); } };
A.copyV = d => { const v = (V.modal && V.modal.v) || {}; A.copy({ txt: voucherText(v) }); };
A.print = () => { try { window.print(); } catch (e) {} };
A.check = () => run(async () => { const c = (V.f.vcode || "").trim().replace(/^GESCOBAR:[A-Z0-9]+:/i, ""); if (!c) throw bizErr("Saisissez le code ou le numéro du bon.");
  const v = await call("gb_voucher_check", { p_code: c }); V.vres = { code: c.toUpperCase(), v }; });
A.useV = d => run(async () => { await call("gb_voucher_use", { p_voucher: d.v }); toast("Bon honoré et marqué utilisé."); V.vres = null; V.f.vcode = ""; await refresh(); });
A.loadRev = () => run(async () => { V.rev = await call("gb_revenue", {}); });
A.close1 = d => run(async () => { const n = num("cnt"); if (n == null) throw bizErr("Saisissez les espèces comptées dans la caisse.");
  try { const s = await call("gb_day_close", { p_counted: n, p_force: !!d.force }); V.f.cnt = ""; V.mk = undefined; V.modal = { type: "summary", s: { ...s, par: S.me.name, heure: new Date().toISOString() } }; await refresh(); }
  catch (e) { if (e.pending) { ask("Clôturer quand même ?", e.message + " Les tickets non soldés resteront ouverts sur la journée suivante.", "Forcer la clôture", "close1", { force: 1 }, true); return; } throw e; } });
A.showDay = d => { const x = S.days.find(y => y.id === d.id); if (x) { V.modal = { type: "summary", s: { ...x.summary, attendu: x.expected_cash, compte: x.counted_cash, ecart: (x.counted_cash || 0) - (x.expected_cash || 0), date: x.business_date, par: staffName(x.closed_by), heure: x.closed_at } }; render(); } };
A.resetDemo = () => ask("Réinitialiser la démo ?", "Toutes les données de démonstration de ce navigateur seront remplacées par l’exemple de départ.", "Réinitialiser", "resetDemoGo", {}, true);
A.resetDemoGo = () => { B.reset(); logout(true); toast("Démo réinitialisée."); };

