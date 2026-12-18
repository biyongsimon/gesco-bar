/* ═══════════════ État de l'application ═══════════════ */
const B = CFG.mode === "live" ? LiveBackend() : DemoBackend();
/* Reçus / factures d'abonnement : même mise en page que le serveur (gesco-factures/render.js, inséré à la construction) */
const FACT = (() => { /*FACTURE_RENDER*/ ; return { renderInvoice }; })();
async function pdfLibLoad() { if (window.PDFLib) return window.PDFLib;
  for (const src of [(CFG.mode === "demo" ? "web/lib/" : "/lib/") + "pdf-lib-1.17.1.min.js", "https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js"]) { try { await loadJs(src); if (window.PDFLib) return window.PDFLib; } catch (e) {} }
  throw bizErr("Impossible de préparer le PDF : vérifiez la connexion puis réessayez."); }
const bismoPng = () => Uint8Array.from(atob(LOGO.split(",")[1]), c => c.charCodeAt(0));
const DEMO_SELLER = { nom: "Biyong Biyong Simon Steve", statut: "Entrepreneur individuel", enseigne: "BISMO AGENCY", niu: "P019718058368X", rccm: "En cours d'immatriculation", adresse: "Ngousso, Yaoundé, Cameroun",
  email: "biyongsimonsteve@gmail.com", telephone: "+237 691 46 81 75", telephone2: "+237 673 38 39 51", site: "gescobar-cm.pages.dev", titre: "Reçu de paiement", prefixe: "R" };
function demoInvoice(db, x, prev, { uuid, now }) {
  db.invoices = db.invoices || []; if (db.invoices.some(i => i.subscription_id === x.id)) return;
  const pdg = db.staff.find(s => s.role === "pdg") || {}, payer = db.staff.find(s => s.id === x.requested_by) || {}, today = new Date().toLocaleDateString("sv-SE"), yr = today.slice(0, 4);
  if (!x.is_test) db.invSeq = (db.invSeq || 0) + 1;
  db.invoices.unshift({ id: uuid(), subscription_id: x.id, number: x.is_test ? "TEST-" + x.id.replace(/-/g, "").slice(0, 8).toUpperCase() : `${DEMO_SELLER.prefixe}-${yr}-${String(db.invSeq).padStart(4, "0")}`,
    title: DEMO_SELLER.titre, issued_at: now(), plan: x.plan, plan_label: planName(x.plan), months: x.months, amount: x.amount, unit_price: (PLANS[x.plan] || [0, 0])[1],
    period_from: prev && prev > today ? prev : today, period_to: db.bar.plan_until, seller: DEMO_SELLER, is_test: !!x.is_test,
    client: { bar: db.bar.name, code: db.bar.code, ville: db.bar.city, raison_sociale: db.bar.legal_name, niu: db.bar.niu, pdg: pdg.name, email: "pdg@demo.gescobar", telephone: (db.bar.opts || {}).phone },
    payer: { nom: payer.name, role: payer.role, telephone: x.payer_phone, methode: x.method, canal: x.channel || "transfert", reference: x.reference, paye_le: x.decided_at || now() },
    email_to: ["pdg@demo.gescobar"].concat((db.bar.opts || {}).billing_email ? [db.bar.opts.billing_email] : []), email_status: "envoye", email_at: now(), pdf_path: "demo" });
}
/* Formules : ce que la formule ne comprend pas est coupé côté écran (le serveur refuse de toute façon) */
function demoTier(bar, min, label) { if (tier(bar) < min) throw bizErr(`${label} est inclus à partir de la formule ${TIER_NAME[min]} (rubrique Abonnement).`); }
function demoStaffLimit(bar, staff, role) { const t = tier(bar); if (t >= 3) return; const lim = { serveuse: t === 1 ? 5 : 10, caisse: t, cuisine: t === 1 ? 0 : 2, directeur: t === 1 ? 0 : 1 }[role];
  if (lim == null || staff.filter(s => s.active && s.role === role).length < lim) return;
  if (!lim) throw bizErr(role === "cuisine" ? "Le module Cuisine est inclus à partir de la formule Snack-Restaurant (rubrique Abonnement)." : "La formule Snack-Bar ne comprend pas de directeur : passez à Snack-Restaurant.");
  throw bizErr(`La formule ${t === 1 ? "Snack-Bar" : "Snack-Restaurant"} comprend ${lim} ${{ serveuse: "serveuse", caisse: "caisse", cuisine: "cuisinier", directeur: "directeur" }[role]}${lim > 1 ? "s" : ""} : passez à la formule supérieure pour en ajouter.`); }
const TIER_OF = { bar: 1, simple: 1, premium: 1, resto: 2, gold: 2, lounge: 3 };
const tierOf = p => TIER_OF[p] || 9;
function tier(b0) { const b = b0 || (S && S.bar); if (!b) return 9; const tr = b.plan_trial_until && new Date(b.plan_trial_until) > Date.now() && b.trial_plan;
  return tierOf(tr ? b.trial_plan : b.plan); }
const OPT_TIER = { f_recettes: 2, f_nuit: 3, f_vip: 3, f_porte: 3, f_garde: 3 };
const MURAL_TIER = 3; // écran mural de la cuisine : formule Lounge, ouvert par le cuisinier seulement
const TIER_NAME = { 2: "Snack-Restaurant", 3: "Lounge" };
function gateS(x) { if (x && x.bar) { const b = x.bar, t = tier(b);
    if (b.kitchen_raw === undefined) b.kitchen_raw = !!b.kitchen_on; if (b.push_raw === undefined) b.push_raw = !!b.push_enabled;
    b.kitchen_on = b.kitchen_raw && t >= 2; b.push_enabled = b.push_raw && t >= 2; } return x; }
{ const _ld = B.load.bind(B); B.load = async (...a) => gateS(await _ld(...a)); }
const lockCard = (min, what, why) => `<div class="card stack lockc"><div class="between"><h3>${what}</h3><span class="pill warn">${TIER_NAME[min]}</span></div>
  <p class="mu" style="margin:0">${why}</p><p style="margin:0">Cette fonction est incluse à partir de la formule <b>${TIER_NAME[min]}</b>.</p>
  ${isPdg() ? `<button class="btn" data-a="aboPick" data-v="${min === 2 ? "resto" : "lounge"}">Voir la formule ${TIER_NAME[min]}</button>` : `<p class="mu" style="margin:0">Parlez-en au PDG : il change de formule depuis la rubrique Abonnement.</p>`}</div>`;
const OBX = "gesco-outbox", SNAP = "gesco-snapshot";
let S = null;
const V = { screen: "boot", ltab: "staff", code: LS.get("gesco-code", CFG.mode === "demo" ? "DEMO" : ""), list: null, pick: null, pin: "",
  tab: LS.get("gesco-tab", "direct"), wf: "open", open: {}, f: {}, modal: null, toast: null, busy: false, rev: null, vres: null,
  online: navigator.onLine, outbox: LS.get(OBX, []), regDone: null, salesOpen: {}, menu: false, menuT: 0, wk: 0, secT: Date.now(), stats: null };
const val = k => esc(V.f[k] ?? "");
const prodName = id => (S.products.find(p => p.id === id) || { name: "Produit retiré" }).name;
const staffName = id => (S.staff.find(s => s.id === id) || { name: "—" }).name;
const ROLES = { pdg: "PDG", directeur: "Directeur", caisse: "Caisse", serveuse: "Serveuse", cuisine: "Cuisine" };
const RO = { pdg: 0, directeur: 1, caisse: 2, serveuse: 3, cuisine: 4 };
const roleSort = (a, b) => (RO[a.role] - RO[b.role]) || a.name.localeCompare(b.name);
const ROLE = () => S ? S.me.role : "";
const isCaisse = () => ROLE() === "caisse"; // gestes de caisse : la caissière seulement
const isMgr = () => ["directeur", "pdg"].includes(ROLE());
const isPdg = () => ROLE() === "pdg";
const isCounter = t => (S.staff.find(s => s.id === t.waitress_id) || {}).role === "caisse"; // vente au comptoir par la caisse
const unitOf = p => p && p.unit && p.unit !== "bouteille" ? p.unit : "";
const sold = t => t.status === "cashed" || t.status === "paid";
const cashOf = t => t.received ?? t.total;
// Rappel de versement : délais (minutes) réglés par le PDG ; âge du plus ancien encaissement en espèces non versé
const remitR = () => { const o = (S && S.bar && S.bar.opts) || {}; return [o.remit_r1 ?? 20, o.remit_r2 ?? 45, o.remit_r3 ?? 90]; };
const remitAge = ts => { const c = ts.filter(t => t.status === "cashed" && t.pay_method === "cash"); if (!c.length) return null;
  return Math.floor((Date.now() - Math.min(...c.map(t => new Date(t.cashed_at || t.updated_at || t.created_at).getTime()))) / 60000); };
const sum = (a, f) => a.reduce((x, y) => x + (f(y) || 0), 0);
const dayT = () => S.tickets.filter(t => S.day && t.day_id === S.day.id);

let toastTimer = null;
function toast(msg, kind) { msg = String(msg || "").replace(/^ACCES_BLOQUE:\s*/, ""); V.toast = { msg, kind, t: Date.now() }; clearTimeout(toastTimer); toastTimer = setTimeout(() => { V.toast = null; render(); }, kind === "err" ? 5200 : 2600); render(); }

/* File d'attente hors ligne : les gestes de service (serveuse, caisse, cuisine) sont appliqués tout de suite à l'écran,
   gardés sur l'appareil, puis envoyés dans l'ordre au retour du réseau. Chaque fonction serveur de cette liste accepte
   d'être rejouée sans compter deux fois le même geste (identifiants créés par l'appareil, migration 039 pour la caisse
   et la cuisine). applyLocal() est rejouée après chaque rechargement : elle doit rester sans effet si le serveur a déjà le geste. */
const QUEUE = new Set(["gb_ticket_create", "gb_ticket_set_qty", "gb_ticket_send", "gb_ticket_cash", "gb_ticket_delete", "gb_ticket_served",
  "gb_remit", "gb_change_given", "gb_ticket_reject_cancel", "gb_kitchen_step", "gb_kitchen_decide", "gb_door_sell"]);
function applyLocalOther(op) {
  const a = op.a, now = new Date().toISOString();
  if (op.n === "gb_remit") {
    if ((S.remits || []).some(r => r.id === a.p_id)) return true;
    const ts = S.tickets.filter(t => (a.p_tickets || []).includes(t.id) && t.status === "cashed" && t.pay_method === "cash"); if (!ts.length) return true;
    const exp = sum(ts, cashOf); ts.forEach(t => { t.status = "paid"; t.paid_at = now; t._local = 1; });
    (S.remits = S.remits || []).unshift({ id: a.p_id, day_id: S.day && S.day.id, waitress_id: a.p_waitress, expected: exp, received: a.p_received, diff: a.p_received - exp,
      ticket_count: ts.length, created_by: S.me.id, created_at: now, _local: 1 });
    return true;
  }
  if (op.n === "gb_kitchen_step" || op.n === "gb_kitchen_decide") {
    const o = (S.kitchen || []).find(x => x.id === a.p_id); if (!o) return true;
    if (op.n === "gb_kitchen_decide") { if (["a_decider", "revente"].includes(o.status) && o.status !== a.p_choice) Object.assign(o, { status: a.p_choice, decided_at: now, _local: 1 }); return true; }
    if (a.p_status === "servi") { if (o.status === "pret") Object.assign(o, { status: "servi", served_at: now, _local: 1 }); return true; }
    if (["attente", "prep", "pret"].includes(o.status) && o.status !== a.p_status)
      Object.assign(o, { status: a.p_status, started_at: ["prep", "pret"].includes(a.p_status) ? (o.started_at || now) : null, ready_at: a.p_status === "pret" ? now : null, cook_id: S.me.id, _local: 1 });
    return true;
  }
  if (op.n === "gb_door_sell") {
    if ((S.door || []).some(e => e.id === a.p_id)) return true;
    const tot = a.p_price * a.p_qty, cash = a.p_method !== "momo";
    (S.door = S.door || []).unshift({ id: a.p_id, day_id: S.day && S.day.id, label: a.p_label, qty: a.p_qty, unit_price: a.p_price, total: tot, method: cash ? "cash" : "momo",
      created_by: S.me.id, created_at: now, _local: 1 });
    if (cash && tot > 0) (S.remits = S.remits || []).unshift({ id: "porte-" + a.p_id, day_id: S.day && S.day.id, waitress_id: S.me.id, expected: tot, received: tot, diff: 0,
      ticket_count: 0, created_at: now, _local: 1 });
    return true;
  }
  return false;
}
function applyLocal(op) {
  if (applyLocalOther(op)) return;
  const a = op.a, t = S.tickets.find(x => x.id === (a.p_ticket || a.p_id));
  if (op.n === "gb_ticket_create") { if (!t) S.tickets.unshift({ id: a.p_id, number: null, client_label: a.p_client, waitress_id: S.me.id, day_id: S.day && S.day.id, status: "draft", total: 0, items: [],
    change_due: 0, change_status: "none", corrections: 0, cancel_requested: false, created_at: new Date().toISOString(), _local: 1 }); return; }
  if (!t) return; t._local = 1;
  if (op.n === "gb_ticket_set_qty") { if (!["draft", "sent"].includes(t.status)) return; const p = S.products.find(x => x.id === a.p_product); if (!p) return;
    let it = t.items.find(i => i.product_id === a.p_product); const cur = it ? it.qty : 0, d = a.p_qty - cur; if (!d) return;
    if (!a.p_qty) t.items = t.items.filter(i => i !== it); else if (!it) t.items.push({ product_id: p.id, qty: a.p_qty, unit_price: priceNow(p) }); else it.qty = a.p_qty;
    if (isDishP(p)) { const mi = menuIt(p.id); if (mi) mi.used = Math.max(0, (mi.used || 0) + d); } else if (isCounter(t)) p.stock -= d;
    else { let h = S.holdings.find(x => x.waitress_id === t.waitress_id && x.product_id === p.id); if (!h) S.holdings.push(h = { waitress_id: t.waitress_id, product_id: p.id, qty: 0 }); h.qty -= d; }
    t.total = sum(t.items, i => i.qty * i.unit_price); }
  if (op.n === "gb_ticket_send" && t.status === "draft" && t.total > 0) t.status = "sent";
  if (op.n === "gb_ticket_served" && ["sent", "cashed", "paid"].includes(t.status)) t.served_at = t.served_at || new Date().toISOString();
  if (op.n === "gb_ticket_cash" && (t.status === "sent" || (isCounter(t) && t.status === "draft" && t.total > 0))) { const r = a.p_method === "cash" ? (a.p_received ?? t.total) : t.total;
    Object.assign(t, { status: isCounter(t) ? "paid" : "cashed", pay_method: a.p_method, received: r, change_due: r - t.total, change_status: r > t.total ? "pending" : "none" }); }
  if (op.n === "gb_change_given" && t.status === "paid" && t.change_status === "pending") t.change_status = "given";
  if (op.n === "gb_ticket_reject_cancel") t.cancel_requested = false;
  if (op.n === "gb_ticket_delete") { if (isCaisse() || t.status === "draft") { t.items.forEach(i => { if (isCounter(t)) { const p = S.products.find(x => x.id === i.product_id); if (p) p.stock += i.qty; return; }
      const h = S.holdings.find(x => x.waitress_id === t.waitress_id && x.product_id === i.product_id); if (h) h.qty += i.qty; }); t.status = "cancelled"; }
    else if (t.status === "sent") t.cancel_requested = true; }
}
const saveOutbox = () => LS.set(OBX, V.outbox);
const offNote = () => V.online ? "" : " Hors ligne : envoi automatique au retour du réseau.";
let flushing = false;
async function flush() {
  if (flushing) return; flushing = true; let changed = false;
  try {
    while (V.outbox.length) {
      const op = V.outbox[0];
      try { await B.rpc(op.n, op.a); V.outbox.shift(); saveOutbox(); V.online = true; changed = true; }
      catch (e) { if (e.net) { V.online = false; break; } if (e.auth) { V.outbox = []; saveOutbox(); break; }
        // Refus du serveur à l'envoi (la situation a changé entre-temps) : le geste est abandonné et l'écran le dit
        V.outbox.shift(); saveOutbox(); changed = true; toast("Action non enregistrée : " + e.message, "err"); }
    }
  } finally { flushing = false; }
  if (changed) refreshSoon(50); else render();
}
async function call(n, a) {
  if (QUEUE.has(n)) { V.outbox.push({ n, a }); saveOutbox(); applyLocal({ n, a }); render(); flush(); return; }
  return B.rpc(n, a);
}

/* Rafraîchissement : temps réel + filet de sécurité toutes les 25 s */
let refreshTimer = null, loading = false;
function refreshSoon(ms) { clearTimeout(refreshTimer); refreshTimer = setTimeout(refresh, ms ?? 350); }
async function refresh() {
  if (V.screen !== "app" || loading) return; loading = true;
  try { S = await B.load(); LS.set(SNAP, S); V.outbox.forEach(applyLocal); V.online = true; notifyNew(); }
  catch (e) { if (e.auth) { await logout(true); toast("Session expirée. Reconnectez-vous.", "err"); } else if (e.net) V.online = false; else toast(e.message, "err"); }
  finally { loading = false; }
  render();
}
B.onChange(() => refreshSoon());
setInterval(() => { if (V.screen === "app" && document.visibilityState === "visible") A.reaLoad(true); }, 600000);
setInterval(() => { if (V.screen === "app" && document.visibilityState === "visible") { V.outbox.length ? flush() : refresh(); } }, 25000);
addEventListener("online", () => { V.online = true; flush(); refreshSoon(10); });
addEventListener("offline", () => { V.online = false; render(); });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") refreshSoon(10); });

async function enterApp() {
  V.screen = "app"; V.pin = ""; V.pick = null; S = null; V.locked = false; lastAct = Date.now(); render();
  try { S = await B.load(); LS.set(SNAP, S); V.outbox.forEach(applyLocal); }
  catch (e) {
    const snap = LS.get(SNAP, null);
    if (e.net && snap) { S = snap; V.online = false; V.outbox.forEach(applyLocal); toast("Hors ligne : dernières données affichées. Vos gestes seront envoyés au retour du réseau."); }
    else { await logout(true); toast(e.message, "err"); return; }
  }
  V.tab = navFor()[0]; setTimeout(pushSub, 1500);
  try { const qp = new URLSearchParams(location.search); if (qp.get("kds")) LS.set("gesco-kds", 1); const qt = qp.get("tab"); if (qt && navFor().includes(qt)) V.tab = qt;
    const rp = qp.get("rapport"); if (rp && navFor().includes("day")) { V.tab = "day"; setTimeout(() => A.showDay({ id: rp }), 50); }
    if (qt || rp) history.replaceState(null, "", location.pathname); } catch (e) {}
  V.kds = !!LS.get("gesco-kds", 0) && KDS_OK() && !!S.bar.kitchen_on && tier() >= MURAL_TIER; if (V.kds) { V.tab = "kitchen"; setTimeout(kdsWake, 500); }
  V.secT = Date.now(); V.menu = false; notifyNew(); lazyLoad(); V.rea = null; A.reaLoad(true);
  render(); flush(); setTimeout(avisCheck, 6000);
  try { const sp = (S.subs || []).find(x => x.status === "en_attente" && x.channel === "notchpay"); if (sp && B.subStatus) subWatch(sp.id); } catch (e) {}
}
async function pushSub() {
  try {
    if (CFG.mode !== "live" || !("PushManager" in window) || !navigator.serviceWorker || Notification.permission !== "granted" || !S) return;
    const reg = await navigator.serviceWorker.ready; let sub = await reg.pushManager.getSubscription();
    if (!sub) { const r = await fetch(CFG.url + "/functions/v1/gesco-push", { method: "POST", headers: { "Content-Type": "application/json", apikey: CFG.key }, body: JSON.stringify({ action: "key" }) }).then(x => x.json());
      const k = r.key.replace(/-/g, "+").replace(/_/g, "/"), raw = atob(k + "=".repeat((4 - k.length % 4) % 4));
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(raw, c => c.charCodeAt(0)) }); }
    const j = sub.toJSON(); await B.rpc("gb_push_register", { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_ua: navigator.userAgent.slice(0, 200) });
    V.pushOk = true;
  } catch (e) { V.pushOk = false; console.warn("push", e); }
}
async function pushUnsub() { try { if (CFG.mode !== "live" || !navigator.serviceWorker) return; const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
  if (sub) await B.rpc("gb_push_unregister", { p_endpoint: sub.endpoint }).catch(() => {}); } catch (e) {} }
async function logout(silent) {
  await pushUnsub();
  try { await B.logout(); } catch (e) {}
  V.screen = "login"; S = null; LS.del(SNAP); LS.del(LKH); V.locked = false; ANIM.login = 0; ANIM.app = 0; V.open = {}; V.f = {}; V.modal = null; V.rev = null; V.vres = null; V.outbox = []; saveOutbox();
  V.pin = ""; V.pick = null; V.list = null; V.ltab = "staff"; V.menu = false; V.stats = null; V.acc = null; V.wk = 0; V.ntf = null; V.wa = null; V.waCode = null; SEEN = null; if (!silent) toast("Vous êtes déconnecté.");
  render();
  if (V.code && V.ltab === "staff") A.loadStaff(); // liste du personnel toujours à jour
}

