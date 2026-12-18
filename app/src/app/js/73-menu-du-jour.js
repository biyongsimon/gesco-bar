/* ═══════════════ Menu du jour : composé par le cuisinier, suivi par toute l'équipe ═══════════════
   Tant qu'aucun menu n'est posé pour la journée, tous les plats de la carte se commandent comme avant.
   Dès qu'il y a un menu : seuls ses plats du service en cours s'affichent à la prise de commande,
   les portions se décomptent, et un plat à zéro passe « épuisé » tout seul. */
const MSV = [["matin", "Petit-déjeuner"], ["midi", "Déjeuner"], ["soir", "Soir"]];
const MSV_L = Object.fromEntries(MSV);
const BREAKFAST = /omelette|beignet|bouillie|caf[eé]|th[eé]\b|chocolat|lait|pain|croissant|tartine|sandwich|spaghetti omelette|petit[- ]d[eé]j/i;
const menuItems = () => (S && S.menu && S.menu.items) || [];
const menuOn = () => !!(S && S.bar && S.bar.kitchen_on && menuItems().length);
const menuHours = () => { const h = S && S.menu && S.menu.hours; return Array.isArray(h) && h.length === 3 && h.every(x => +x >= 0 && +x <= 23) ? h.map(Number) : [6, 11, 17]; };
const menuSvc = (d = new Date()) => { const h = d.getHours(), [a, b, c] = menuHours(); return h >= c || h < a ? "soir" : h >= b ? "midi" : "matin"; };
const menuIt = pid => menuItems().find(i => i.product_id === pid);
const menuLeft = it => it && it.portions != null ? Math.max(0, it.portions - (it.used || 0)) : null;
const menuOut = it => !!it && (!!it.epuise || (it.portions != null && (it.used || 0) >= it.portions));
const svList = sv => sv.map(s => MSV_L[s]).join(" · ");
const hh = h => `${h} h`;
// Prise de commande : null = plat libre (pas de menu) ; sinon { ok, hide, why, left }
function dishAvail(p) {
  if (!menuOn() || !isDishP(p)) return null; const it = menuIt(p.id);
  if (!it) return { ok: false, hide: true, why: `${p.name} n’est pas au menu du jour.` };
  if (menuOut(it)) return { ok: false, why: `${p.name} est épuisé pour aujourd’hui.`, it };
  if (!it.services.includes(menuSvc())) return { ok: false, hide: true, why: `${p.name} est au menu du ${svList(it.services).toLowerCase()}.`, it };
  return { ok: true, left: menuLeft(it), it };
}
const menuDishInfo = av => av.left == null ? "au menu du jour" : `<span class="${av.left <= 3 ? "warn-t" : ""}">${av.left} portion${av.left > 1 ? "s" : ""}</span>`;

/* ── La rubrique ── */
function vMenu() {
  if (!S.bar.kitchen_on) return `<div class="card stack"><h3>Menu du jour</h3><p class="mu" style="margin:0">Le menu du jour fait partie du module Cuisine. ${isPdg() ? "Activez-le dans Réglages (formule Snack-Restaurant et plus)." : "Le PDG l’active dans Réglages (formule Snack-Restaurant et plus)."}</p></div>`;
  const cook = ROLE() === "cuisine", sv = menuSvc(), H = menuHours(), its = menuItems(), day = (S.menu && S.menu.day) || today();
  const outN = its.filter(menuOut).length, porN = its.filter(i => i.portions != null), left = porN.reduce((n, i) => n + menuLeft(i), 0);
  const head = `<div class="card mhead"><div class="between" style="flex-wrap:wrap;gap:10px"><div><b class="mdate">${esc(dfr(day, { weekday: "long", day: "numeric", month: "long" }))}</b>
      <div class="mu">${MSV.map(([k, l], i) => `<span class="${k === sv ? "mnow" : ""}">${l} dès ${hh(H[i])}</span>`).join(" · ")}</div></div>
      <span class="pill ok mpill">${ico("clock")} En cours : ${MSV_L[sv]}</span></div>
    ${its.length ? `<div class="kpis mk3"><div class="kpi"><span>Plats au menu</span><b class="v num">${its.length}</b></div><div class="kpi"><span>Portions restantes</span><b class="v num">${porN.length ? left : "∞"}</b></div><div class="kpi ${outN ? "bad" : ""}"><span>Épuisés</span><b class="v num">${outN}</b></div></div>` : ""}
    <div class="row" style="flex-wrap:wrap">${its.some(i => !menuOut(i)) ? `<button class="btn mshare" data-a="menuImg">${ico("share")} Partager le menu sur WhatsApp</button>` : ""}${cook || isPdg() ? `<button class="btn ghost sm" data-a="menuHrs">${ico("clock")} Heures des services</button>` : ""}</div></div>`;
  return head + (cook ? menuCook(its, sv) : menuView(its, sv)) + (cook || isMgr() ? menuStats() : "");
}
// Vue de l'équipe : les plats par service, ce qui reste, ce qui est épuisé
function menuView(its, sv) {
  if (!its.length) return `<div class="note info">La cuisine n’a pas encore posé le menu d’aujourd’hui : tous les plats de la carte peuvent être commandés.${ROLE() === "serveuse" ? "" : " Le cuisinier le compose dans sa rubrique « Menu du jour »."}</div>`;
  return MSV.map(([k, l]) => { const L = its.filter(i => i.services.includes(k)).map(i => [i, S.products.find(p => p.id === i.product_id)]).filter(([, p]) => p)
      .sort(([a], [b]) => menuOut(a) - menuOut(b)); if (!L.length) return "";
    return `<div class="card msec ${k === sv ? "now" : ""}"><div class="between"><h3>${l}</h3>${k === sv ? `<span class="pill ok">En cours</span>` : ""}</div><div class="list">${L.map(([i, p]) => { const o = menuOut(i), r = menuLeft(i);
      return `<div class="li mli ${o ? "out" : ""}"><span class="mph">${pImg(p)}</span><div class="grow"><b>${esc(p.name)}</b><div class="mu num">${F(p.price)}</div></div>
        ${o ? `<span class="pill bad">Épuisé${i.sold_out_at ? " à " + hm(i.sold_out_at) : ""}</span>` : r != null ? `<span class="pill ${r <= 3 ? "warn" : ""} num">Reste ${r}</span>` : `<span class="pill ok">Disponible</span>`}</div>`; }).join("")}</div></div>`; }).join("");
}
// Vue du cuisinier : composer le menu en quelques touches
function menuCook(its, sv) {
  const dishes = S.products.filter(p => isDishP(p) && p.active).sort((a, b) => a.name.localeCompare(b.name, "fr"));
  if (!dishes.length) return `<div class="note warn">Aucun plat dans la carte. La caisse ou le directeur ajoute les plats (catégorie « Cuisine », vente au plat) ; ils apparaîtront ici.</div>`;
  const on = its.map(i => [i, dishes.find(p => p.id === i.product_id)]).filter(([, p]) => p), rest = dishes.filter(p => !menuIt(p.id));
  const dw = dfr(dAdd(today(), -7), { weekday: "long" });
  const empty = !on.length ? `<div class="card stack mempty"><h3>Le menu d’aujourd’hui n’est pas encore posé</h3><p class="mu" style="margin:0">Tant qu’il n’y a pas de menu, les serveuses voient tous les plats de la carte. Reprenez un menu déjà fait, ou touchez les plats préparés aujourd’hui plus bas.</p>
      <div class="row" style="flex-wrap:wrap"><button class="btn" data-a="menuCopy" data-v="1">${ico("copy")} Reprendre le menu d’hier</button><button class="btn soft" data-a="menuCopy" data-v="7">Reprendre le menu de ${esc(dw)} dernier</button></div></div>` : "";
  const row = ([i, p]) => { const o = menuOut(i), r = menuLeft(i), u = i.used || 0;
    return `<div class="mrow ${o ? "out" : ""}" id="mr_${p.id}"><span class="mph">${pImg(p)}</span><div class="grow" style="min-width:0">
      <div class="between" style="gap:8px"><b class="mname">${esc(p.name)}</b><span class="num mu" style="white-space:nowrap">${F(p.price)}</span></div>
      <div class="msv" role="group" aria-label="Services de ${esc(p.name)}">${MSV.map(([k, l]) => `<button type="button" class="mchip ${i.services.includes(k) ? "on" : ""}" data-a="menuSv" data-p="${p.id}" data-v="${k}" aria-pressed="${i.services.includes(k)}">${l}</button>`).join("")}</div>
      <div class="mpor"><span class="mu">Portions</span><button type="button" class="mstep" data-a="menuPor" data-p="${p.id}" data-d="-1" aria-label="Une portion de moins" ${i.portions == null || i.portions <= 0 ? "disabled" : ""}>−</button>
        <button type="button" class="mpn num" data-a="menuPorEd" data-p="${p.id}" aria-label="Nombre de portions : ${i.portions == null ? "sans limite" : i.portions}">${i.portions == null ? "∞" : i.portions}</button>
        <button type="button" class="mstep" data-a="menuPor" data-p="${p.id}" data-d="1" aria-label="Une portion de plus">+</button>
        <span class="mleft ${o ? "bad-t" : r != null && r <= 3 ? "warn-t" : ""}">${u} commandé${u > 1 ? "s" : ""}${r != null ? ` · reste ${r}` : ""}</span></div></div>
      <div class="mact">${i.epuise ? `<button class="btn sm" data-a="menuOut" data-p="${p.id}" data-v="0">Remettre en vente</button>`
        : o ? `<button class="btn sm" data-a="menuPorEd" data-p="${p.id}">Ajouter des portions</button>` : `<button class="btn ghost sm" data-a="menuOut" data-p="${p.id}" data-v="1">Épuisé</button>`}
        <button class="btn ghost sm mrm" data-a="menuRm" data-p="${p.id}" aria-label="Retirer ${esc(p.name)} du menu">${ico("x")}</button></div></div>`; };
  return empty + (on.length ? `<div class="card stack"><div class="between"><h3>Au menu aujourd’hui <span class="pill">${on.length}</span></h3><button class="btn ghost sm" data-a="menuClear">Vider le menu</button></div>
      <p class="mu" style="margin:0">Touchez un service pour l’allumer ou l’éteindre. Les portions sont facultatives (∞ = sans limite) : à zéro, le plat passe « épuisé » tout seul chez les serveuses.</p>
      <div class="mlist">${on.sort(([a], [b]) => menuOut(a) - menuOut(b)).map(row).join("")}</div></div>` : "")
    + (rest.length ? `<div class="card stack"><h3>${on.length ? "Ajouter un plat préparé aujourd’hui" : "Les plats de la carte"}</h3><p class="mu" style="margin:0">Touchez un plat pour le mettre au menu. Il part au petit-déjeuner s’il en a l’air, sinon au déjeuner et au soir ; ajustez ensuite.</p>
      <div class="chips">${rest.map(p => `<button class="chip dishchip" data-a="menuAdd" data-p="${p.id}">${pImg(p).replace("<img ", '<img class="chipdish" ').replace("<svg ", '<svg class="chipdish" ')}${esc(p.name)}</button>`).join("")}</div></div>` : "");
}
// Bilan des 7 derniers jours (cuisine, directeur, PDG)
function menuStats() {
  const st = V.mst; if (!st || Date.now() - st.at > 60000) { if (!V.mstBusy) { V.mstBusy = true; B.rpc("gb_menu_stats", { p_days: 7 }).then(r => { V.mst = { at: Date.now(), rows: r || [] }; }).catch(() => { V.mst = { at: Date.now(), rows: [] }; }).finally(() => { V.mstBusy = false; if (V.tab === "menu") render(); }); }
    if (!st) return ""; }
  const td = today(), rows = st.rows.filter(r => r.day !== td); if (!rows.length) return "";
  const by = {}; rows.forEach(r => { const b = by[r.name] = by[r.name] || { name: r.name, days: 0, used: 0, unsold: 0, outs: [], price: r.price };
    b.days++; b.used += r.used || 0; if (r.portions != null) b.unsold += Math.max(0, r.portions - (r.used || 0));
    if (r.sold_out_at || (r.portions != null && r.used >= r.portions)) b.outs.push(r.sold_out_at); });
  const L = Object.values(by).sort((a, b) => b.used - a.used), avgH = xs => { const v = xs.filter(Boolean).map(x => { const d = new Date(x); return d.getHours() + d.getMinutes() / 60; }); if (!v.length) return "";
    const m = v.reduce((a, b) => a + b, 0) / v.length; return `${Math.floor(m)} h ${String(Math.round(m % 1 * 60)).padStart(2, "0")}`; };
  const short = b => b.outs.length >= Math.max(2, b.days / 2);
  const tips = [...L.filter(short).map(b => `<li><b>${esc(b.name)}</b> est épuisé ${b.outs.length} jour${b.outs.length > 1 ? "s" : ""} sur ${b.days}${avgH(b.outs) ? `, vers ${avgH(b.outs)}` : ""} : préparez-en un peu plus.</li>`),
    ...L.filter(b => !short(b) && b.unsold >= Math.max(5, b.days * 2)).map(b => `<li><b>${esc(b.name)}</b> : ${b.unsold} portions restées sans client sur la semaine (${F(b.unsold * (b.price || 0))} de ventes prévues) : préparez-en moins.</li>`)];
  return `<div class="card stack"><h3>Bilan du menu · 7 derniers jours</h3>${tips.length ? `<ul class="mtips">${tips.join("")}</ul>` : `<p class="mu" style="margin:0">Les quantités préparées collent bien aux commandes.</p>`}
    <div class="scroll"><table class="ptab"><tr><th>Plat</th><th>Jours</th><th>Commandés</th><th>Invendus</th><th>Épuisé</th></tr>
    ${L.map(b => `<tr><td>${esc(b.name)}</td><td class="num">${b.days}</td><td class="num">${b.used}</td><td class="num">${b.unsold || "—"}</td><td class="num">${b.outs.length ? `${b.outs.length}×${avgH(b.outs) ? ` · ${avgH(b.outs)}` : ""}` : "—"}</td></tr>`).join("")}</table></div></div>`;
}

/* ── Gestes du cuisinier ── */
const menuSet = (p, it, patch, msg) => run(async () => { const n = { services: it ? it.services : [], portions: it ? it.portions : null, epuise: it ? !!it.epuise : false, ...patch };
  await B.rpc("gb_menu_set", { p_product: p, p_services: n.services, p_portions: n.portions, p_epuise: n.epuise }); await refresh(); if (msg) toast(msg); });
const pName = id => (S.products.find(p => p.id === id) || {}).name || "Plat";
A.menuAdd = d => { const p = S.products.find(x => x.id === d.p); if (!p) return; menuSet(p.id, null, { services: BREAKFAST.test(p.name) ? ["matin"] : ["midi", "soir"] }, `${p.name} ajouté au menu du jour.`); };
A.menuSv = d => { const it = menuIt(d.p); if (!it) return; const s = it.services.includes(d.v) ? it.services.filter(x => x !== d.v) : [...it.services, d.v];
  if (!s.length) return toast("Gardez au moins un service, ou retirez le plat du menu avec ×.", "err"); menuSet(d.p, it, { services: s }); };
A.menuPor = d => { const it = menuIt(d.p); if (!it) return; if (it.portions == null && +d.d > 0) return A.menuPorEd(d);
  menuSet(d.p, it, { portions: Math.max(0, (it.portions || 0) + (+d.d)) }); };
A.menuPorEd = d => { const it = menuIt(d.p); if (!it) return; V.f.mpor = it.portions == null ? "" : String(it.portions); V.modal = { type: "menupor", p: d.p }; render();
  setTimeout(() => { const e = document.getElementById("mpor"); if (e) e.focus(); }, 60); };
A.menuPorQuick = d => { V.f.mpor = d.v; render(); };
A.menuPorGo = d => { const m = V.modal, it = menuIt(m.p); if (!it) return; const raw = String(V.f.mpor ?? "").trim(), v = d && d.v === "inf" ? null : raw === "" ? null : Math.trunc(+raw);
  if (v != null && !(v >= 0 && v <= 2000)) return toast("Indiquez un nombre de portions entre 0 et 2 000, ou « Sans limite ».", "err"); V.modal = null;
  menuSet(m.p, it, { portions: v, epuise: v != null && v > (it.used || 0) ? false : it.epuise }, v == null ? `${pName(m.p)} : sans limite de portions.` : `${pName(m.p)} : ${v} portion${v > 1 ? "s" : ""} au total.`); };
A.menuOut = d => { const it = menuIt(d.p); if (!it) return; const on = d.v === "1";
  menuSet(d.p, it, { epuise: on }, on ? `${pName(d.p)} marqué épuisé : les serveuses sont prévenues.` : `${pName(d.p)} remis en vente.`); };
A.menuRm = d => { const it = menuIt(d.p); if (!it) return; menuSet(d.p, it, { services: [] }, `${pName(d.p)} retiré du menu.`); };
A.menuCopy = d => run(async () => { const from = dAdd(today(), -(+d.v)), n = await B.rpc("gb_menu_copy", { p_from: from }); await refresh();
  toast(n ? `Menu du ${dfr(from, { weekday: "long", day: "numeric" })} repris : ${n} plat${n > 1 ? "s" : ""}. Ajustez les portions si besoin.` : `Pas de menu enregistré le ${dfr(from, { weekday: "long", day: "numeric" })}.`, n ? "" : "err"); });
A.menuClear = () => ask("Vider le menu du jour ?", "Tous les plats de la carte redeviendront commandables, sans décompte de portions. Les commandes déjà passées ne changent pas.", "Vider le menu", "menuClearGo", {}, true);
A.menuClearGo = () => run(async () => { await B.rpc("gb_menu_clear", {}); await refresh(); toast("Menu vidé : tous les plats de la carte se commandent de nouveau."); });
A.menuHrs = () => { const H = menuHours(); V.f.mh0 = String(H[0]); V.f.mh1 = String(H[1]); V.f.mh2 = String(H[2]); V.modal = { type: "menuh" }; render(); };
A.menuHrsGo = () => run(async () => { const h = [0, 1, 2].map(i => Math.trunc(+V.f["mh" + i]));
  if (h.some(x => !(x >= 0 && x <= 23)) || !(h[0] < h[1] && h[1] < h[2])) throw bizErr("Le petit-déjeuner commence avant le déjeuner, et le déjeuner avant le soir.");
  await B.rpc("gb_menu_hours", { p_matin: h[0], p_midi: h[1], p_soir: h[2] }); V.modal = null; await refresh(); toast("Heures des services enregistrées."); });

/* ── Fenêtres ── */
function vMenuPor() { const m = V.modal, it = menuIt(m.p) || {}, u = it.used || 0;
  return `<h2>Portions · ${esc(pName(m.p))}</h2><p class="mu" style="margin:0">Le nombre total de portions préparées aujourd’hui. ${u} déjà commandée${u > 1 ? "s" : ""}. À zéro restante, le plat passe « épuisé » tout seul.</p>
    <label class="f" for="mpor">Portions préparées aujourd’hui</label><input id="mpor" data-k="mpor" value="${val("mpor")}" inputmode="numeric" placeholder="Sans limite" aria-label="Nombre de portions" class="mporin">
    <div class="chips">${[5, 10, 15, 20, 30, 50].map(n => `<button class="chip ${String(V.f.mpor) === String(n) ? "on" : ""}" data-a="menuPorQuick" data-v="${n}">${n}</button>`).join("")}</div>
    <div class="row"><button class="btn grow" data-a="menuPorGo">Enregistrer</button><button class="btn soft grow" data-a="menuPorGo" data-v="inf">Sans limite</button></div><button class="btn ghost" data-a="close">Annuler</button>`; }
function vMenuHrs() { const sel = i => `<select id="mh${i}" data-k="mh${i}" aria-label="Heure de début : ${MSV[i][1]}">${[...Array(24)].map((_, h) => `<option value="${h}" ${String(V.f["mh" + i]) === String(h) ? "selected" : ""}>${h} h</option>`).join("")}</select>`;
  return `<h2>Heures des services</h2><p class="mu" style="margin:0">Chaque service commence à l’heure choisie et dure jusqu’au suivant. Les serveuses voient automatiquement les plats du service en cours.</p>
    ${MSV.map(([, l], i) => `<label class="f" for="mh${i}">${l} à partir de</label>${sel(i)}`).join("")}
    <button class="btn" data-a="menuHrsGo">Enregistrer</button><button class="btn ghost" data-a="close">Annuler</button>`; }
function vMenuImg() { const m = V.modal;
  return `<h2>Menu du jour à partager</h2>${m.url ? `<img class="planimg menuimg" src="${m.url}" alt="Menu du jour de ${esc(S.bar.name)}">` : `<div class="note bad">Image indisponible sur cet appareil.</div>`}
    <div class="row">${m.url ? `<button class="btn grow" data-a="menuShare">${ico("share")} Partager l’image</button><button class="btn soft grow" data-a="menuDl">${ico("dl")} Télécharger</button>` : ""}</div>
    <a class="btn soft wide" href="https://wa.me/?text=${encodeURIComponent(menuText())}" target="_blank" rel="noopener">Envoyer le menu en texte sur WhatsApp</a>
    <p class="mu" style="margin:0">Sur téléphone, « Partager l’image » ouvre la liste des applications : choisissez WhatsApp, puis votre statut, un client ou un groupe. Les plats épuisés n’y figurent pas.</p><button class="btn ghost" data-a="close">Fermer</button>`; }

/* ── Image et texte à partager (plats encore disponibles, par service) ── */
// Image et texte : le service en cours et les suivants (le petit-déjeuner disparaît une fois passé)
const menuShareList = () => { const from = MSV.findIndex(([k]) => k === menuSvc());
  return MSV.map(([k, l], i) => [k, l, menuHours()[i], menuItems().filter(it => it.services.includes(k) && !menuOut(it)).map(it => S.products.find(p => p.id === it.product_id)).filter(Boolean)]).filter((x, i) => i >= from && x[3].length); };
function menuText() { const day = (S.menu && S.menu.day) || today();
  return `*Menu du jour · ${S.bar.name}*\n_${dfr(day, { weekday: "long", day: "numeric", month: "long" })}_\n\n` + menuShareList().map(([, l, h, ps]) => `*${l}* (dès ${hh(h)})\n${ps.map(p => `• ${p.name} : ${Fs(p.price)} F`).join("\n")}`).join("\n\n")
    + `\n\n${[S.bar.city, (S.bar.opts || {}).phone].filter(Boolean).join(" · ")}`.trimEnd(); }
async function menuCanvas() {
  try { await document.fonts.ready; } catch (e) {}
  const L = menuShareList(), W = 1080, rowH = 76, n = L.reduce((a, x) => a + x[3].length, 0), H = Math.max(1350, 420 + L.length * 120 + n * rowH + 170);
  const cv = document.createElement("canvas"), x = cv.getContext("2d"); cv.width = W; cv.height = H;
  x.fillStyle = "#fbf8f1"; x.fillRect(0, 0, W, H);
  const g = x.createLinearGradient(0, 0, W, 340); g.addColorStop(0, "#0f6b45"); g.addColorStop(1, "#0a4b30"); x.fillStyle = g; x.fillRect(0, 0, W, 340);
  x.fillStyle = "rgba(233,162,26,.18)"; x.beginPath(); x.arc(W - 90, 60, 220, 0, 7); x.fill();
  let tx = 72; const logo = await logoData();
  if (logo) { try { const im = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = logo; });
    x.save(); x.beginPath(); x.arc(72 + 70, 150, 70, 0, 7); x.fillStyle = "#fff"; x.fill(); x.clip(); const k = Math.min(120 / im.width, 120 / im.height); x.drawImage(im, 142 - im.width * k / 2, 150 - im.height * k / 2, im.width * k, im.height * k); x.restore(); tx = 252; } catch (e) {} }
  x.fillStyle = "#e9a21a"; x.font = "800 34px 'Bricolage Grotesque', 'Trebuchet MS', sans-serif"; x.fillText("MENU DU JOUR", tx, 112);
  x.fillStyle = "#fff"; x.font = "800 64px 'Bricolage Grotesque', 'Trebuchet MS', sans-serif"; let nm = S.bar.name; while (x.measureText(nm).width > W - tx - 60 && nm.length > 4) nm = nm.slice(0, -2) + "…"; x.fillText(nm, tx, 184);
  x.font = "500 30px Inter, sans-serif"; x.fillStyle = "rgba(255,255,255,.86)"; const day = (S.menu && S.menu.day) || today(), dl = dfr(day, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  x.fillText(dl.charAt(0).toUpperCase() + dl.slice(1), tx, 236);
  let y = 420;
  L.forEach(([, l, h, ps]) => {
    x.fillStyle = "#e9a21a"; rr(x, 72, y - 34, 10, 44, 5); x.fill();
    x.fillStyle = "#0a4b30"; x.font = "800 44px 'Bricolage Grotesque', 'Trebuchet MS', sans-serif"; x.fillText(l, 100, y); const lw = x.measureText(l).width;
    x.fillStyle = "#8a7a55"; x.font = "600 26px Inter, sans-serif"; x.fillText(`dès ${hh(h)}`, 100 + lw + 22, y); y += 70;
    ps.forEach(p => { x.font = "600 36px Inter, sans-serif"; x.fillStyle = "#13201a"; let t = p.name; const pr = `${Fs(p.price)} F`;
      x.save(); x.font = "800 36px Inter, sans-serif"; const pw = x.measureText(pr).width; x.restore();
      while (x.measureText(t).width > W - 260 - pw && t.length > 4) t = t.slice(0, -2) + "…"; x.fillText(t, 100, y); const tw = x.measureText(t).width;
      x.fillStyle = "#d6cbb1"; for (let d = 100 + tw + 18; d < W - 100 - pw - 18; d += 16) { x.beginPath(); x.arc(d, y - 10, 2.6, 0, 7); x.fill(); }
      x.fillStyle = "#0f6b45"; x.font = "800 36px Inter, sans-serif"; x.textAlign = "right"; x.fillText(pr, W - 72, y); x.textAlign = "left"; y += rowH; });
    y += 50; });
  x.fillStyle = "#0f6b45"; x.fillRect(0, H - 120, W, 120); x.fillStyle = "#fff"; x.font = "600 30px Inter, sans-serif";
  x.fillText([S.bar.city, (S.bar.opts || {}).phone].filter(Boolean).join(" · ") || "Sur place et à emporter", 72, H - 50);
  x.fillStyle = "rgba(255,255,255,.7)"; x.font = "500 22px Inter, sans-serif"; x.textAlign = "right"; x.fillText("GesCo Bar", W - 72, H - 50); x.textAlign = "left";
  return cv;
}
A.menuImg = () => run(async () => { if (!menuShareList().length) throw bizErr("Aucun plat disponible à partager pour le moment."); let url = ""; try { url = (await menuCanvas()).toDataURL("image/png"); } catch (e) {}
  V.modal = { type: "menuimg", url }; render(); });
const menuFile = () => `menu-${norm(S.bar.name).replace(/[^a-z0-9]+/g, "-")}-${(S.menu && S.menu.day) || today()}.png`;
A.menuDl = () => { if (CFG.mode !== "live") return toast("Dans la démo, le téléchargement est bloqué : appuyez longuement sur l’image pour l’enregistrer.", "err");
  const a = document.createElement("a"); a.href = V.modal.url; a.download = menuFile(); document.body.appendChild(a); a.click(); a.remove(); toast("Image du menu téléchargée."); };
A.menuShare = async () => { try { const file = new File([dataBlob(V.modal.url)], menuFile(), { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: "Menu du jour · " + S.bar.name, text: "Le menu du jour" }); return; } }
  catch (e) { if (e && e.name === "AbortError") return; }
  toast("Partage d’image indisponible sur cet appareil : téléchargez l’image puis envoyez-la dans WhatsApp, ou envoyez le menu en texte.", "err"); };
