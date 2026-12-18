/* ═══════════════ Outils ═══════════════ */
const CFG = window.GESCO_CONFIG;
const APP_BUILD = "__BUILD__";
/* Remontée des erreurs inattendues vers la console éditeur (jamais les messages métier, réseau ou de session) */
const ERR_SEEN = {};
function reportErr(e, kind) {
  try {
    const msg = String((e && e.message) || e || "").slice(0, 500);
    if (!msg || (e && (e.biz || e.net || e.auth)) || /^Script error\.?$|ResizeObserver loop|Failed to fetch|NetworkError|Load failed|network/i.test(msg)) return;
    const k = msg.slice(0, 120); if (ERR_SEEN[k] && Date.now() - ERR_SEEN[k] < 600000) return; if (Object.keys(ERR_SEEN).length > 40) return; ERR_SEEN[k] = Date.now();
    const v = typeof V !== "undefined" ? V : {};
    if (typeof B !== "undefined" && B && B.logError) B.logError({ p_message: (kind ? kind + " : " : "") + msg, p_stack: String((e && e.stack) || "").slice(0, 2000), p_source: "app",
      p_url: location.pathname, p_tab: String(v.tab || v.screen || ""), p_version: APP_BUILD, p_ua: navigator.userAgent.slice(0, 200) });
  } catch (x) {}
}
addEventListener("error", ev => { if (ev.error || ev.message) reportErr(ev.error || ev.message); });
addEventListener("unhandledrejection", ev => reportErr(ev.reason, "Promesse"));
// Hors réseau : l'erreur est gardée sur l'appareil (20 au plus) et envoyée dès le retour du réseau
function errKeep(a) { try { const q = JSON.parse(localStorage.getItem("gesco-errq") || "[]");
  q.push(Object.assign({}, a, { p_stack: "Survenue hors réseau le " + new Date().toLocaleString("fr-FR") + "\n" + (a.p_stack || "") }));
  localStorage.setItem("gesco-errq", JSON.stringify(q.slice(-20))); } catch (e) {} }
function errFlush() { try { if (!navigator.onLine || typeof B === "undefined" || !B || !B.logError) return; const q = JSON.parse(localStorage.getItem("gesco-errq") || "[]"); if (!q.length) return;
  localStorage.removeItem("gesco-errq"); q.forEach(a => B.logError(a)); } catch (e) {} }
addEventListener("online", () => setTimeout(errFlush, 3000));
setTimeout(errFlush, 6000);
const $app = document.getElementById("app");
const F = n => Math.round(Number(n) || 0).toLocaleString("fr-FR").replace(/[  ]/g, " ") + " FCFA";
const Fs = n => Math.round(Number(n) || 0).toLocaleString("fr-FR").replace(/[  ]/g, " ");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() :
  "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c == "x" ? r : (r & 3 | 8)).toString(16); }));
const bizErr = m => { const e = new Error(m); e.biz = true; return e; };
const hm = iso => iso ? new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) : "";
const dfr = (d, o) => new Date(String(d).length <= 10 ? d + "T12:00:00" : d).toLocaleDateString("fr-FR", o || { weekday: "short", day: "numeric", month: "short" });
const ago = iso => { const m = Math.max(0, Math.round((Date.now() - new Date(iso)) / 60000)); return m < 1 ? "à l’instant" : m < 60 ? m + " min" : Math.floor(m / 60) + " h " + (m % 60) + " min"; };
const APP_URL = "https://gescobar-cm.pages.dev/app/"; // adresse officielle (Cloudflare Pages)
const LOGO = "data:image/png;base64,__LOGO_B64__";
document.documentElement.style.setProperty("--logo-mask", `url("${LOGO}")`);
const THEMES = { system: "Thème automatique", light: "Thème clair", dark: "Thème sombre" };
function applyTheme(t) { const r = document.documentElement; if (t === "system") r.removeAttribute("data-theme"); else r.setAttribute("data-theme", t);
  const dark = t === "dark" || (t === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute("content", dark ? "#0c1411" : "#0f5c3c"); }
let THEME = LS.get("gesco-theme", "system"); applyTheme(THEME);
const ICON = { system: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg>',
  light: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  dark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>' };
const themeBtn = () => `<button class="btn ghost sm theme-btn" data-a="theme" aria-label="${THEMES[THEME]}, toucher pour changer" title="${THEMES[THEME]}">${ICON[THEME]}<span>${{ system: "Auto", light: "Clair", dark: "Sombre" }[THEME]}</span></button>`;
const ANIM = { login: 0, app: 0 };
const bismo = mini => { const k = mini ? "app" : "login", now = Date.now(); if (!ANIM[k]) ANIM[k] = now; const anim = now - ANIM[k] < 2500;
  if (!anim) ANIM[k] = -1; return bismoHtml(mini, anim && ANIM[k] > 0 ? now - ANIM[k] : null); };
const bismoHtml = (mini, el) => `<div class="bismo ${mini ? "mini" : ""} ${el != null ? "anim" : ""}" style="--ph:-${Date.now() % 6000}ms;${el != null ? `--el:${el}ms` : ""}">${mini ? "<small>Un produit de</small>" : ""}<div class="lg"><img src="${LOGO}" alt="BISMO Agency"></div>${mini ? "" : "<small>Un produit de BISMO Agency</small>"}</div>`;
const qrSvg = (text, cell) => { try { const q = qrcode(0, "M"); q.addData(text); q.make(); return q.createSvgTag({ cellSize: cell || 4, margin: 2, scalable: true }); } catch (e) { return ""; } };
const joinUrl = () => APP_URL + "?bar=" + encodeURIComponent(S.bar.code);
let seenSent = null;
function beep() { try { const ac = window.__ac || (window.__ac = new (window.AudioContext || window.webkitAudioContext)()); [0, 0.18].forEach(d => { const o = ac.createOscillator(), g = ac.createGain();
  o.frequency.value = 880; g.gain.setValueAtTime(0.18, ac.currentTime + d); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + d + 0.15); o.connect(g).connect(ac.destination); o.start(ac.currentTime + d); o.stop(ac.currentTime + d + 0.16); }); } catch (e) {}
  try { navigator.vibrate && navigator.vibrate([120, 60, 120]); } catch (e) {} }
let AC = null;
function audio() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume(); } catch (e) {} return AC; }
addEventListener("pointerdown", () => audio(), { passive: true }); // le son doit être débloqué par un premier toucher
const TUNES = { order: [[659, 0], [880, .13], [1175, .26]], ok: [[784, 0], [988, .12], [1319, .24], [1568, .36]], staff: [[523, 0], [659, .14], [784, .28], [1047, .42]], info: [[880, 0], [660, .16]] };
function chime(kind) { const ac = audio(); if (ac) (TUNES[kind] || TUNES.info).forEach(([f, d]) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + d;
    o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.5); });
  try { navigator.vibrate && navigator.vibrate([90, 50, 90, 50, 160]); } catch (e) {} }
function sysNotify(title, body) { try { if (!("Notification" in window) || Notification.permission !== "granted" || document.visibilityState === "visible") return;
  const o = { body, icon: "icon-192.png", badge: "icon-192.png", tag: "gesco-" + Date.now(), vibrate: [90, 50, 160] };
  if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.ready.then(r => r.showNotification(title, o)); else new Notification(title, o); } catch (e) {} }
function notify(kind, title, body) { V.ntf = { kind, title, body, t: Date.now() }; clearTimeout(window.__ntf); window.__ntf = setTimeout(() => { V.ntf = null; render(); }, 6500);
  chime(kind); sysNotify(title, body); render(); }
let SEEN = null;
function notifyNew() { // chacun est prévenu de ce qui le concerne, avec un générique sonore
  if (!S) { SEEN = null; return; }
  const r = ROLE(), me = S.me.id, td = today(), K = new Map();
  if (r === "caisse") S.tickets.filter(t => !isCounter(t) && (t.status === "sent" || t.cancel_requested || (t.status === "cashed" && t.pay_method === "momo")))
    .forEach(t => K.set(`t:${t.id}:${t.status}:${t.cancel_requested ? 1 : 0}`, ["order", t.cancel_requested ? "Annulation demandée" : t.status === "cashed" ? "Mobile Money à vérifier" : "Nouvelle commande", `${staffName(t.waitress_id)} · ${t.client_label} · ${F(t.total)}`]));
  if (r === "caisse") S.tickets.filter(t => t.status === "cashed" && t.pay_method === "credit").forEach(t => K.set("cr:" + t.id, ["order", "Ardoise demandée", `${staffName(t.waitress_id)} · ${credName(t.credit_client)} · ${F(t.total)}`]));
  if (r === "serveuse") S.tickets.filter(t => t.waitress_id === me && t.status === "paid" && t.pay_method === "credit").forEach(t => K.set("crok:" + t.id, ["ok", "Ardoise validée", `${t.client_label} · ${F(t.total)}`]));
  if (r === "caisse") S.tickets.filter(t => t.status === "paid" && t.pay_method === "momo" && !isCounter(t)).forEach(t => K.set("m:" + t.id, ["ok", "Paiement Mobile Money reçu", `${staffName(t.waitress_id)} · ${t.client_label} · ${F(t.total)}`]));
  if (r === "cuisine") (S.kitchen || []).filter(o => o.status === "a_decider").forEach(o => K.set("kd:" + o.id, ["info", "Plat annulé après préparation", `${o.qty}× ${prodName(o.product_id)} · bon ${o.bon} : revendre, repas du personnel ou perte ?`]));
  if (r === "caisse") (S.handovers || []).filter(h => !h.confirmed_at && h.from_staff !== me).forEach(h => K.set("hv:" + h.id, ["info", "Relève de caisse", `${staffName(h.from_staff)} vous passe la caisse avec ${F(h.counted)} : vérifiez et confirmez.`]));
  if (r === "cuisine") (S.kitchen || []).filter(o => ["attente", "prep"].includes(o.status) && keptFor(o).length).forEach(o => K.set("kg:" + o.id, ["order", "♻ Plat gardé disponible", `${o.qty}× ${prodName(o.product_id)} pour ${o.label || "une table"} : un plat identique est gardé, vous pouvez le servir tout de suite.`]));
  if (r === "cuisine" || (V.kds && r !== "serveuse")) (S.kitchen || []).filter(o => o.status === "attente").forEach(o => K.set("k:" + o.id, ["order", "Nouvelle commande en cuisine", `Bon ${o.bon} · ${o.qty}× ${prodName(o.product_id)} · ${o.label || ""} · ${staffName(o.waitress_id)}`]));
  if (r === "serveuse") (S.kitchen || []).filter(o => o.status === "pret" && o.waitress_id === me).forEach(o => K.set("kr:" + o.id, ["ok", "Plat prêt en cuisine 🍽", `${o.qty}× ${prodName(o.product_id)} · ${o.label || ""} · bon ${o.bon} : allez le récupérer`]));
  if (r === "serveuse") S.tickets.filter(t => t.waitress_id === me).forEach(t => {
    if (t.status === "paid") K.set("p:" + t.id, ["ok", t.pay_method === "momo" ? "Paiement Mobile Money reçu" : "Commande validée par la caisse", `${t.client_label} · ${F(t.total)}`]);
    if (t.change_status === "given") K.set("g:" + t.id, ["ok", "Monnaie prête à la caisse", `${t.client_label} · ${F(t.change_due)} à rendre au client`]);
    if (t.change_status === "voucher") K.set("v:" + t.id, ["ok", "Bon de reliquat émis", `${t.client_label} · ${F(t.change_due)}`]);
    if (t.status === "cancelled") K.set("c:" + t.id, ["info", "Ticket annulé par la caisse", t.client_label]); });
  if (["serveuse", "caisse"].includes(r) && menuOn()) { const md = S.menu.day; K.set("mn:" + md, ["info", "Menu du jour publié par la cuisine", `${menuItems().length} plat(s) au menu · en cours : ${MSV_L[menuSvc()].toLowerCase()}`]);
    menuItems().filter(menuOut).forEach(i => K.set(`mo:${md}:${i.product_id}`, ["info", "Plat épuisé", `${prodName(i.product_id)} n’est plus disponible aujourd’hui.`])); }
  if (r === "directeur" || r === "pdg") leavesToDecide().filter(l => r === "directeur" || (S.staff.find(x => x.id === l.staff_id) || {}).role === "directeur").forEach(l => K.set("l:" + l.id, ["staff", "Demande de permission", `${staffName(l.staff_id)} · ${dfr(l.day_from)}${l.day_to !== l.day_from ? " → " + dfr(l.day_to) : ""}`]));
  if (r === "directeur") (S.attendance || []).filter(a => a.day === td && a.staff_id !== me && a.recorded_by !== me).forEach(a => {
    if (a.arrived_at) K.set("a:" + a.staff_id, ["staff", "Pointage d’arrivée", `${staffName(a.staff_id)} est arrivé(e) à ${hm(a.arrived_at)}${a.status === "retard" ? ` · retard de ${a.late_minutes} min` : ""}`]);
    if (a.left_at) K.set("d:" + a.staff_id, ["staff", "Pointage de départ", `${staffName(a.staff_id)} est parti(e) à ${hm(a.left_at)}`]); });
  if (r === "pdg") (S.days || []).slice(0, 5).forEach(d => K.set("j:" + d.id, ["ok", "Journée clôturée par la caisse", `${dfr(d.business_date)} · ventes ${F(d.summary && d.summary.ventes)} · écart ${F((d.counted_cash || 0) - (d.expected_cash || 0))}`]));
  if (SEEN && r === "serveuse" && V.tab === "qr" && typeof qrPaid === "function") { const np = [...K.keys()].find(k => k.startsWith("p:") && !SEEN.has(k)); const tk = np && S.tickets.find(t => t.id === np.slice(2));
    if (tk && tk.pay_method === "momo" && !(V.qrPaid && V.qrPaid.t === tk.id)) setTimeout(() => qrPaid(tk.id), 0); }
  if (SEEN) { const fresh = [...K.keys()].filter(k => !SEEN.has(k)); if (fresh.length) { const [kind, title, body] = K.get(fresh[fresh.length - 1]); notify(kind, fresh.length > 1 ? `${title} (+${fresh.length - 1})` : title, body); } }
  SEEN = new Set(K.keys()); }
const chev = '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>';

