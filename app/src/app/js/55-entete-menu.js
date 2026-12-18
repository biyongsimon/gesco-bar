/* ═══════════════ En-tête, barre du bas, menu latéral, recherche, vue principale et bandeau du service ═══════════════ */
function badges() {
  const act = S.tickets.filter(t => t.status !== "cancelled"), b = {};
  const alerts = act.filter(t => t.cancel_requested || (t.status === "cashed" && t.pay_method === "momo") || t.change_status === "pending").length;
  const pend = leavesToDecide().length;
  b.direct = ROLE() === "caisse" ? alerts : 0; b.stock = V.rea && V.rea.urgent || 0;
  b.kitchen = (S.kitchen || []).filter(o => o.status === "attente").length; b.service = (S.kitchen || []).filter(o => o.status === "pret" && o.waitress_id === S.me.id).length; b.pres = isMgr() ? pend : 0;
  b.sup = lateOrders().length + pend; b.home = pend;
  if (isPdg() && typeof planState === "function") { const ps = planState(); b.abo = ps.expired || (ps.days != null && ps.days <= 7) ? 1 : 0; }
  const sh = shiftOf(S.me.id, today()), a = attOf(S.me.id, today());
  b.moi = sh && sh.kind === "travail" && !(a && (a.arrived_at || ["absent", "permission", "repos"].includes(a.status))) ? 1 : 0;
  return b;
}
const leavesToDecide = () => (S.leaves || []).filter(l => l.status === "en_attente" && l.staff_id !== S.me.id && (isPdg() || (ROLE() === "directeur" && ["caisse", "serveuse"].includes((S.staff.find(x => x.id === l.staff_id) || {}).role))));
const lateOrders = () => S.tickets.filter(t => t.status === "sent" && !t.served_at && !isCounter(t) && Date.now() - new Date(t.sent_at || t.created_at) > 6e5);

function header(b) {
  const pend = V.outbox.length, more = navFor().slice(4).reduce((x, k) => x + (b[k] || 0), 0);
  return `<header class="top"><div class="who"><div class="avatar">${esc(S.me.name[0])}</div><div style="min-width:0"><b>${esc(S.me.name)}</b><span class="mu">${ROLES[ROLE()]} · ${esc(S.bar.name)}</span></div></div>
    <div class="row" style="flex-wrap:nowrap;gap:6px;flex:none"><span class="net ${V.online ? "" : "off"}"><i></i><span class="nt">${V.online ? (pend ? `Envoi de ${pend}…` : "En ligne") : `Hors ligne${pend ? ` · ${pend} en attente` : ""}`}</span></span>
    <button class="ib" data-a="help" aria-label="Aide">${ico("help")}</button><button class="ib" data-a="search" aria-label="Rechercher">${ico("search")}</button>
    <button class="ib" data-a="menu" aria-label="Ouvrir le menu" aria-expanded="${V.menu}">${ico("menu")}${more ? `<i class="bd">${more}</i>` : ""}</button></div></header>`;
}
function bnav(nav, b) {
  const D = desk(), prim = D ? nav : nav.slice(0, 4), more = D ? [] : nav.slice(4), mb = more.reduce((x, k) => x + (b[k] || 0), 0);
  const btn = k => `<button class="${V.tab === k ? "on" : ""}" data-a="go" data-v="${k}" ${V.tab === k ? 'aria-current="page"' : ""}>${ico(SEC[k][1])}<span>${k === "moi" ? "Moi" : SEC[k][0]}</span>${b[k] ? `<i class="bd">${b[k]}</i>` : ""}</button>`;
  return `<nav class="bnav" aria-label="Navigation principale" style="--el:${elapsed(V.secT)}ms">${D ? `<div class="sb-who"><div class="avatar">${esc(S.me.name[0])}</div><div style="min-width:0"><b>${esc(S.me.name)}</b><span class="mu">${ROLES[ROLE()]}${S.me.head ? " · ★ Cheffe" : ""} · ${esc(S.bar.name)}</span></div></div>` : ""}<div class="in">${prim.map(btn).join("")}
    <button class="${more.includes(V.tab) ? "on" : ""}" data-a="menu" aria-label="Toutes les rubriques">${ico("menu")}<span>Menu</span>${mb ? `<i class="bd">${mb}</i>` : ""}</button></div>
    ${D ? `<div class="sb-foot"><div class="between"><span class="mu">Code du bar</span><b class="num" style="letter-spacing:.12em">${esc(S.bar.code)}</b></div>
      <div class="between"><span class="mu">Connexion</span><span class="net ${V.online ? "" : "off"}"><i></i>${V.online ? "En ligne" : "Hors ligne"}${V.outbox.length ? ` · ${V.outbox.length} en attente` : ""}</span></div>
      <div class="row" style="gap:6px">${themeBtn()}<button class="btn ghost sm" data-a="notifTest">${ico("alert")} Son</button></div>
      ${window.__install ? `<button class="btn soft sm" data-a="install">${ico("dl")} Installer sur cet ordinateur</button>` : ""}
      <p class="kbd-hint">Raccourcis : <kbd>/</kbd> chercher${ROLE() === "caisse" ? " · <kbd>N</kbd> vente au comptoir" : ""} · <kbd>1</kbd>–<kbd>9</kbd> rubriques · <kbd>Échap</kbd> fermer</p>
      <button class="btn bad sm sb-out" data-a="logout">${ico("out")} Se déconnecter</button></div>` : ""}</nav>`;
}
function drawer(nav, b) {
  const q = V.f.gq || "";
  return `<div class="dscrim" data-a="menuClose" data-self="1" style="--el:${elapsed(V.menuT)}ms"></div>
  <aside class="drawer" role="dialog" aria-modal="true" aria-label="Menu" style="--el:${elapsed(V.menuT)}ms">
    <div class="between"><div class="who"><div class="avatar">${esc(S.me.name[0])}</div><div style="min-width:0"><b>${esc(S.me.name)}</b><span class="mu">${ROLES[ROLE()]} · ${esc(S.bar.name)}</span></div></div>
      <div class="row" style="flex-wrap:nowrap;gap:6px"><button class="ib" data-a="logout" aria-label="Se déconnecter" title="Se déconnecter">${ico("out")}</button><button class="ib" data-a="menuClose" aria-label="Fermer le menu">${ico("x")}</button></div></div>
    <label class="srch">${ico("search")}<input id="gq" data-k="gq" value="${esc(q)}" placeholder="Client, ticket, boisson, employé, bon…" autocomplete="off" aria-label="Rechercher dans l’application"></label>
    ${q.trim() ? searchRes(q) : `<nav class="nav-l" aria-label="Rubriques">${nav.map((k, i) => `<button class="${V.tab === k ? "on" : ""}" data-a="go" data-v="${k}" style="--i:${i}">${ico(SEC[k][1])}<span class="grow"><b>${SEC[k][0]}</b><small>${SEC[k][2]}</small></span>${b[k] ? `<i class="bd">${b[k]}</i>` : ""}</button>`).join("")}</nav>`}
    <div class="sub stack" style="gap:6px"><div class="between"><span class="mu">Code du bar</span><b class="num" style="letter-spacing:.12em">${esc(S.bar.code)}</b></div>
      <div class="between"><span class="mu">Connexion</span><span class="net ${V.online ? "" : "off"}"><i></i>${V.online ? "En ligne" : "Hors ligne"}${V.outbox.length ? ` · ${V.outbox.length} en attente` : ""}</span></div></div>
    <div class="row">${themeBtn()}<button class="btn ghost sm" data-a="notifTest">${ico("alert")} Tester le son</button>${"Notification" in window && Notification.permission !== "granted" ? `<button class="btn ghost sm" data-a="notifOn">${Notification.permission === "denied" ? "Débloquer les notifications" : "Activer les notifications"}</button>` : ""}
      ${CFG.mode === "demo" ? `<button class="btn ghost sm" data-a="resetDemo">Réinitialiser la démo</button>` : ""}</div>
    ${window.__install ? `<button class="btn wide" data-a="install">${ico("dl")} Installer GesCo sur cet appareil</button><p class="mu" style="margin:-6px 2px 0;font-size:12.5px">Sur un ordinateur Windows : GesCo s’ouvre ensuite dans sa propre fenêtre, depuis le menu Démarrer et la barre des tâches.</p>` : ""}
    <button class="btn soft wide" data-a="help">${ico("help")} Aide et assistance</button>
    <button class="btn soft wide" data-a="avis">${ico("star")} Donner mon avis</button>
    <button class="btn bad wide" data-a="logout">${ico("out")} Se déconnecter</button></aside>`;
}
function searchRes(q0) {
  const q = norm(q0.trim()), nav = navFor(), out = [];
  const add = (ic, t, sub, a) => out.push(`<button class="sr" ${a} style="--i:${out.length}">${ico(ic)}<span class="grow"><b>${t}</b><small>${sub}</small></span></button>`);
  nav.forEach(k => { if (norm(SEC[k][0] + " " + SEC[k][2]).includes(q)) add(SEC[k][1], SEC[k][0], "Rubrique · " + SEC[k][2], `data-a="go" data-v="${k}"`); });
  const nq = q.replace(/^n°?\s*/, "");
  S.tickets.filter(t => t.status !== "cancelled" && (norm(t.client_label).includes(q) || (nq && String(t.number) === nq))).slice(0, 8)
    .forEach(t => add("orders", esc(t.client_label), `Ticket N°${t.number || "—"} · ${esc(staffName(t.waitress_id))} · ${F(t.total)}`, `data-a="openTk" data-t="${t.id}"`));
  S.staff.filter(x => x.active && norm(x.name).includes(q)).forEach(x => add("user", esc(x.name), `${ROLES[x.role]} · planning de la semaine`, `data-a="staffCard" data-s="${x.id}"`));
  S.products.filter(p => (p.active || nav.includes("stock")) && norm(p.name + " " + p.category).includes(q)).slice(0, 8)
    .forEach(p => add("stock", esc(p.name), `${esc(p.category)} · ${F(p.price)}${nav.includes("stock") ? ` · stock ${p.stock}` : ""}`, nav.includes("stock") ? `data-a="openP" data-p="${p.id}"` : `data-a="menuClose"`));
  if (nav.includes("vouch")) S.vouchers.filter(v => norm(v.number + " " + v.code + " " + v.client_label).includes(q)).slice(0, 6)
    .forEach(v => add("bon", "Bon " + esc(v.number), `${esc(v.client_label)} · ${F(v.amount)} · ${v.status === "active" ? "en circulation" : v.status === "used" ? "utilisé" : "annulé"}`, `data-a="showV" data-v="${v.id}"`));
  return `<div class="sres" aria-live="polite">${out.join("") || '<div class="empty">Aucun résultat pour cette recherche.</div>'}</div>`;
}

function vApp() {
  const blk = barBlock(); if (blk && !(blk === "expire" && isPdg())) return lockView(blk);
  const nav = navFor(); if (!nav.includes(V.tab)) V.tab = nav[0];
  const b = badges(), [l, , d] = SEC[V.tab];
  const VIEW = {
    service: () => wService(), direct: () => (ROLE() === "caisse" ? shiftBanner() : "") + hovBanner() + headLine() + cOps(), sup: () => headLine() + dSup(), home: pHome,
    stock: () => cStock(), vouch: () => keepCard() + cVouch(S.vouchers.filter(v => v.status === "active")), sales: () => cSales(dayT()),
    rev: cRev, bilan: pBilan, ctrl: () => tier() >= 2 ? pCtrl() : lockCard(2, "Contrôle anti-vol", "Chaque jour, GesCo repère ce qui doit attirer votre attention : versements incomplets, commandes jamais envoyées à la caisse, suppressions, écarts d’inventaire. Chaque serveuse reçoit un score de vigilance."), groupe: () => tier() >= 2 ? pGroupe() : lockCard(2, "Plusieurs établissements", "Tous vos bars sur un seul écran : ventes du jour, alertes, et passer de l’un à l’autre sans vous reconnecter. Chaque établissement garde son propre abonnement."), acc: () => tier() >= 2 ? cAcc() : lockCard(2, "Compta du mois", "Recettes, dépenses, achats de stock et salaires réunis automatiquement chaque mois, avec le bénéfice net."), paie: () => tier() >= 2 ? pPaie() : lockCard(2, "Paie", "Salaires, primes, avances, retenues et fiches de paie de toute l’équipe."), qr: vQr, abo: vAbo, pres: mPres, planning: vPlanning, team: cTeam, day: () => cDay(dayT()), log: cLog, settings: cSettings, moi: vMoi, kitchen: () => vKitchen() + (S.bar.kitchen_on && !V.kds ? marketCard() : ""), plats: vPlats, menu: vMenu, ardoise: vArdoise, resa: vResa, porte: vPorte };
  const ask = "Notification" in window && Notification.permission === "default" && !LS.get("gesco-ntf-ask", 0) ? `<div class="note info between" style="flex-wrap:wrap;margin-bottom:12px"><span>${ico("alert")} Activez les notifications pour être prévenu(e) même quand le téléphone est en veille.</span><span class="row"><button class="btn sm" data-a="notifOn">Activer</button><button class="btn ghost sm" data-a="notifLater">Plus tard</button></span></div>` : "";
  return header(b) + `<main class="sec" style="--el:${elapsed(V.secT)}ms"><div class="ptitle"><h1>${l}</h1><p class="mu">${d}</p></div>${ask}${VIEW[V.tab]()}</main>`
    + bnav(nav, b) + (V.menu ? drawer(nav, b) : "");
}

/* Bandeau « mon service du jour » + pointage */
function shiftBanner() {
  if (isPdg()) return "";
  const d = today(), sh = shiftOf(S.me.id, d), a = attOf(S.me.id, d), nx = nextShift();
  const nxt = nx ? `Prochain service : ${dfr(nx.day, { weekday: "long", day: "numeric", month: "short" })} à ${t5(nx.start_time)}` : "";
  let main, act = "";
  if (a && a.status === "permission") main = `<b>En permission aujourd’hui</b><span>${nxt || "Bon repos."}</span>`;
  else if (sh && sh.kind === "repos") main = `<b>Jour de repos</b><span>${nxt || "Profitez-en."}</span>`;
  else if (sh) main = `<b>Aujourd’hui · ${shTxt(sh)}</b><span>${countdown(sh)}</span>`;
  else main = `<b>Pas de service planifié aujourd’hui</b><span>${nxt || "Le planning de la semaine n’est pas encore publié."}</span>`;
  if (a && ["permission", "absent", "repos"].includes(a.status)) act = attPill(a);
  else if (a && a.arrived_at) act = `<span class="pill ${a.status === "retard" ? "warn" : "ok"}">Arrivée ${hm(a.arrived_at)}${a.status === "retard" ? ` · retard ${a.late_minutes} min` : ""}</span>`
    + (a.left_at ? `<span class="pill">Départ ${hm(a.left_at)}</span>` : `<button class="btn ghost sm" data-a="clockOut">Pointer mon départ</button>`);
  else if (!(a && ["absent", "permission", "repos"].includes(a.status)) && !(sh && sh.kind === "repos")) act = `<button class="btn amber sm" data-a="clockIn">${ico("clock")} Pointer mon arrivée</button>`;
  else if (a) act = attPill(a);
  return `<div class="shb ${period(sh)}"><div class="grow" style="min-width:0">${main}</div><div class="row">${act}${V.tab !== "planning" ? `<button class="lnk" data-a="go" data-v="planning">Planning ›</button>` : ""}</div></div>`;
}

