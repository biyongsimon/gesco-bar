/* ── Icônes (traits simples, couleur du texte) ── */
const IC = {
  bell: '<path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
  card: '<rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M2.5 10h19"/><path d="M6.5 15h4"/>',
  chat: '<path d="M21 14.5a2.5 2.5 0 0 1-2.5 2.5H8l-5 4V5.5A2.5 2.5 0 0 1 5.5 3h13A2.5 2.5 0 0 1 21 5.5z"/><path d="M8 9h8M8 12.5h5"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  store: '<path d="M4 9.5V20h16V9.5"/><path d="M3 9.5 4.6 4h14.8L21 9.5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0"/><path d="M9.5 20v-5h5v5"/>',
  sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1.5 14h5M9.5 8h5M17.5 16h5"/>',
  list: '<path d="M9 6h12M9 12h12M9 18h12"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
  grid: '<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/>',
  more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  logout: '<path d="M9 21H5.5A2.5 2.5 0 0 1 3 18.5v-13A2.5 2.5 0 0 1 5.5 3H9"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  moon: '<path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.6 6.6 0 0 0 9.7 9.7z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',
  refresh: '<path d="M20.5 12a8.5 8.5 0 1 1-2.6-6.1L20.5 8"/><path d="M20.5 3v5h-5"/>',
  lock: '<rect x="4" y="10.5" width="16" height="10.5" rx="2.5"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/>',
  finger: '<path d="M12 11.5v2.5a9 9 0 0 1-1.6 5.1"/><path d="M8.6 7.9A4.5 4.5 0 0 1 16.5 11v2"/><path d="M7.5 11a4.5 4.5 0 0 1 .3-1.6"/><path d="M7.5 14a13 13 0 0 1-1 4.6"/><path d="M16.3 16.5a17 17 0 0 1-.9 4"/><path d="M5.4 5.4A8.5 8.5 0 0 1 20.5 11v1.5"/><path d="M3.5 15a14 14 0 0 0 0-4 8.4 8.4 0 0 1 .5-2.9"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20.5a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M21.5 20.5a6.5 6.5 0 0 0-3.8-5.9"/>',
  trend: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  alert: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.9 18a2 2 0 0 0 1.7 3h16.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  chev: '<path d="m9 6 6 6-6 6"/>',
  del: '<path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z"/><path d="m16 9-5 6M11 9l5 6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  phone: '<rect x="6.5" y="2" width="11" height="20" rx="2.5"/><path d="M11 18h2"/>',
  cash: '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/>'
};
const ic = (n, c) => `<svg class="i ${c || ""}" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || ""}</svg>`;
const tone = t => ["gold", "brand"].includes(t) ? `--c:var(--${t});--c-soft:color-mix(in srgb,var(--${t}) 16%,transparent)` : `--c:var(--${t});--c-soft:var(--${t}-soft)`;
const hue = s => [...String(s || "?")].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
const av = (name, cls) => `<span class="av ${cls || ""}" style="--h:${hue(name)}">${esc((String(name || "?").trim()[0] || "?").toUpperCase())}</span>`;
const hello = () => { const h = new Date().getHours(); return h < 12 ? "Bonjour" : h < 18 ? "Bon après-midi" : "Bonsoir"; };
const Fk = n => F(n).replace(/ FCFA$/, '<span class="cur">FCFA</span>');
const nPend = () => (V.data.subs || []).filter(s => s.status === "en_attente" && s.channel !== "notchpay").length;
const nSup = () => (V.data.sup || []).filter(supNew).length;
const nAvis = () => (V.data.avis || []).filter(a => !a.admin_seen_at).length;
const nErr = () => (V.data.errs || []).filter(e => !e.resolved_at).length;
const devName = ua => { ua = ua || ""; const os = /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iPhone" : /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "Appareil";
  const br = /Edg\//.test(ua) ? "Edge" : /SamsungBrowser/.test(ua) ? "Samsung Internet" : /OPR\//.test(ua) ? "Opera" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : ""; return os + (br ? " · " + br : ""); };
// Alertes de l'éditeur : abonnement push de cet appareil (séparé de celui du personnel)
async function alertSub() {
  if (!("PushManager" in window) || !navigator.serviceWorker) throw new Error("Ce navigateur ne reçoit pas de notifications. Sur iPhone, installez d’abord la console sur l’écran d’accueil.");
  if (Notification.permission === "denied") throw new Error("Notifications bloquées pour ce site : autorisez-les dans les réglages du navigateur (icône à gauche de l’adresse), puis réessayez.");
  if (Notification.permission !== "granted" && (await Notification.requestPermission()) !== "granted") throw new Error("Notifications non autorisées.");
  const reg = await navigator.serviceWorker.ready; let sub = await reg.pushManager.getSubscription();
  if (!sub) { const r = await fetch(CFG.url + "/functions/v1/gesco-push", { method: "POST", headers: { "Content-Type": "application/json", apikey: CFG.key }, body: JSON.stringify({ action: "key" }) }).then(x => x.json());
    const k = r.key.replace(/-/g, "+").replace(/_/g, "/"), raw = atob(k + "=".repeat((4 - k.length % 4) % 4));
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(raw, c => c.charCodeAt(0)) }); }
  const j = sub.toJSON(); await rpc("gb_pf_push_register", { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_ua: navigator.userAgent.slice(0, 200) });
  return j.endpoint;
}
async function alertState() { try { const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); const sub = reg && await reg.pushManager.getSubscription();
  V.alerts = await rpc("gb_pf_push_state", { p_endpoint: sub ? sub.endpoint : "" }); } catch (e) { V.alerts = { ici: false, appareils: 0 }; } render(); }
function alertRow() {
  if (!V.alerts) { setTimeout(alertState, 0); V.alerts = { chargement: true }; }
  const a = V.alerts; if (a.chargement) return `<div class="mu">…</div>`;
  return `<div class="row" style="align-items:center;gap:10px">${a.ici ? `<span class="pill ok">${ic("check")} Activées sur cet appareil</span><button class="btn soft sm" data-a="alertTest" ${V.busy ? "disabled" : ""}>Envoyer une alerte de test</button><button class="btn ghost sm" data-a="alertOff" ${V.busy ? "disabled" : ""}>Arrêter ici</button>`
    : `<button class="btn" data-a="alertOn" ${V.busy ? "disabled" : ""}>${ic("bell")} Recevoir les alertes sur cet appareil</button>`}<span class="mu" style="font-size:13px">${a.appareils || 0} appareil(s) abonné(s)</span></div>`;
}
function vErreurs() {
  const all = V.data.errs || [], open = all.filter(e => !e.resolved_at), done = all.filter(e => e.resolved_at);
  const ROL = { pdg: "PDG", directeur: "Directeur", caisse: "Caisse", serveuse: "Serveuse", cuisine: "Cuisine" };
  const card = e => `<div class="card stack" style="gap:8px;${e.resolved_at ? "opacity:.6" : ""}">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px"><b style="font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13.5px;overflow-wrap:anywhere;min-width:0">${esc(e.message)}</b>
      ${e.resolved_at ? `<span class="pill ok">Corrigée</span>` : `<button class="btn soft sm" data-a="errDone" data-id="${e.id}" ${V.busy ? "disabled" : ""}>${ic("check")} Corrigée</button>`}</div>
    <div class="row" style="gap:6px">${e.count > 1 ? `<span class="pill bad">${e.count} fois</span>` : ""}<span class="pill">${e.source === "surveillance" ? "Surveillance du site" : e.source === "console" ? "Console éditeur" : e.bar_name ? esc(e.bar_name) + " · " + esc(e.bar_code || "") : "Écran de connexion"}</span>
      ${e.role ? `<span class="pill">${ROL[e.role] || esc(e.role)}${e.staff_name ? " · " + esc(e.staff_name) : ""}</span>` : ""}${e.tab ? `<span class="pill">Onglet ${esc(e.tab)}</span>` : ""}<span class="pill">${esc(devName(e.ua))}</span></div>
    ${/^https:\/\/github\.com\//.test(e.url || "") ? `<a href="${esc(e.url)}" target="_blank" rel="noopener" style="font-size:13px">Voir le contrôle sur GitHub</a>` : ""}
    <div class="mu" style="font-size:12.5px">Dernière fois ${ago(e.last_at)}${e.count > 1 ? ` · première fois ${ago(e.first_at)}` : ""} · version ${esc(e.version || "?")}</div>
    ${e.stack ? `<details><summary class="mu" style="cursor:pointer;font-size:13px">Détail technique</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px;margin:8px 0 0;max-height:240px;overflow:auto">${esc(e.stack)}</pre></details>` : ""}</div>`;
  const ban = V.alerts && !V.alerts.chargement && !V.alerts.ici ? `<div class="card" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:14px"><span style="flex:1 1 260px">${ic("bell")} Soyez prévenu sur cet appareil dès qu’une erreur apparaît, même console fermée.</span><button class="btn" data-a="alertOn" ${V.busy ? "disabled" : ""}>Activer les alertes</button></div>` : "";
  if (!V.alerts) setTimeout(alertState, 0);
  return ban + `<div class="ph"><div><h1>Erreurs</h1><p class="mu" style="margin:4px 0 0">Les plantages de l’application chez les bars (et dans cette console), remontés automatiquement. Une même erreur est regroupée avec son nombre d’occurrences. Les messages normaux (PIN faux, stock insuffisant, réseau coupé…) ne sont jamais remontés.</p></div>
    ${open.length ? `<button class="btn soft" data-a="errDone" ${V.busy ? "disabled" : ""}>${ic("check")} Tout marquer comme corrigé</button>` : ""}</div>
    ${open.length ? `<div class="stack">${open.map(card).join("")}</div>` : `<div class="card"><div class="empty">${ic("check")} Aucune erreur en cours. Tout fonctionne chez les bars.</div></div>`}
    ${done.length ? `<h3 style="margin:22px 0 10px">Corrigées ces 14 derniers jours</h3><div class="stack">${done.map(card).join("")}</div>` : ""}`;
}
const isDark = () => document.documentElement.dataset.theme !== "light";
const lsGet = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
const lsSet = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

