/* ═══════════════ Lounge et boîte de nuit : prix de nuit, réservations, entrées, bouteilles gardées ═══════════════ */
const nightOn = o => { o = o || {}; if (!o.f_nuit || !/^\d{2}:\d{2}$/.test(o.nuit_debut || "")) return false;
  const d = new Date(Date.now() + (new Date().getTimezoneOffset() + 60) * 60000), t = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"), h = o.nuit_debut;
  return h > "06:00" ? (t >= h || t < "06:00") : (t >= h && t < "06:00"); };
const nightNow = () => nightOn(S && S.bar && S.bar.opts);
const priceNow = p => p && p.night_price != null && nightNow() ? p.night_price : (p ? p.price : 0);
A.pNight = d => run(async () => { const v = String(V.f["pn_" + d.p] ?? "").trim(); await B.rpc("gb_product_night", { p_id: d.p, p_price: v === "" ? null : Math.round(+v.replace(/\s/g, "")) || 0 }); delete V.f["pn_" + d.p]; await refresh(); toast(v === "" ? "Prix de nuit retiré." : "Prix de nuit enregistré."); });
const nightField = p => !opt("f_nuit") || isDishP(p) ? "" : `<div class="row" style="align-items:flex-end"><label class="f grow" for="pn_${p.id}">🌙 Prix de nuit (à partir de ${esc((S.bar.opts || {}).nuit_debut || "—")}, vide = même prix)<input id="pn_${p.id}" type="text" inputmode="numeric" pattern="[0-9]*" data-k="pn_${p.id}" value="${esc(V.f["pn_" + p.id] ?? (p.night_price ?? ""))}" placeholder="${p.price}"></label><button class="btn soft sm" data-a="pNight" data-p="${p.id}">Enregistrer</button></div>`;

// Réservations de tables (VIP)
const resaDay = () => V.f.rs_day || today();
function vResa() {
  if (!opt("f_vip")) return `<div class="card"><p class="mu" style="margin:0">Les réservations ne sont pas activées. ${isPdg() ? "Activez-les dans Réglages → Options du bar." : "Le PDG les active dans Réglages."}</p></div>`;
  const dd = resaDay(), L = (S.resas || []).filter(r => r.day === dd).sort((a, b) => (a.hour || "99") < (b.hour || "99") ? -1 : 1), mg = ["caisse", "pdg", "directeur"].includes(ROLE()), f = V.rsEdit;
  const spent = r => { const t = r.ticket_id && S.tickets.find(x => x.id === r.ticket_id); return t ? t.total : 0; };
  const ST = { prevue: ["", "Prévue"], arrivee: ["ok", "Arrivée"], terminee: ["", "Terminée"], annulee: ["bad", "Annulée"], absente: ["warn", "Absente"] };
  const form = mg && f ? `<div class="card stack"><h3>${f.id ? "Modifier la réservation" : "Nouvelle réservation"}</h3>
      <div class="row"><label class="f grow" for="rsn">Nom du client<input id="rsn" data-k="rsn" value="${esc(V.f.rsn ?? f.name ?? "")}" placeholder="Ex. M. Ngono"></label>
      <label class="f grow" for="rsp">Téléphone<input id="rsp" type="tel" inputmode="tel" data-k="rsp" value="${esc(V.f.rsp ?? f.phone ?? "")}" placeholder="6XX XX XX XX"></label></div>
      <div class="row"><label class="f grow" for="rsd">Date<input id="rsd" type="date" data-k="rsd" value="${esc(V.f.rsd ?? f.day ?? dd)}" min="${today()}"></label>
      <label class="f" style="flex:1 1 110px" for="rsh">Heure<input id="rsh" type="time" data-k="rsh" value="${esc(V.f.rsh ?? f.hour ?? "22:00")}"></label>
      <label class="f" style="flex:1 1 90px" for="rsg">Personnes<input id="rsg" type="text" inputmode="numeric" pattern="[0-9]*" data-k="rsg" value="${esc(V.f.rsg ?? f.people ?? "")}"></label></div>
      <div class="row"><label class="f grow" for="rst">Table / carré<input id="rst" data-k="rst" value="${esc(V.f.rst ?? f.table_label ?? "")}" placeholder="Ex. Carré VIP 2"></label>
      <label class="f grow" for="rsm">Minimum de consommation (FCFA)<input id="rsm" type="text" inputmode="numeric" pattern="[0-9]*" data-k="rsm" value="${esc(V.f.rsm ?? f.min_spend ?? "")}" placeholder="0 = aucun"></label></div>
      <label class="f" for="rso">Note<input id="rso" data-k="rso" value="${esc(V.f.rso ?? f.note ?? "")}" placeholder="Ex. anniversaire, gâteau apporté"></label>
      <div class="row"><button class="btn ghost grow" data-a="rsEditX">Annuler</button><button class="btn grow" data-a="rsSave">Enregistrer</button></div></div>` : "";
  return `<div class="row" style="margin-bottom:12px;align-items:flex-end"><label class="f grow" for="rs_day">Jour<input id="rs_day" type="date" data-k="rs_day" value="${esc(dd)}"></label>${mg && !f ? `<button class="btn" data-a="rsEdit">+ Réservation</button>` : ""}</div>
    ${form}<div class="stack">${L.map(r => { const sp = spent(r), m = r.min_spend || 0, pc = m ? Math.min(100, Math.round(sp / m * 100)) : 0, st = ST[r.status] || ["", r.status];
      return `<div class="card stack" style="gap:8px"><div class="between" style="flex-wrap:wrap;gap:6px"><div><b>${esc(r.table_label || "Table")} · ${esc(r.name)}</b>
          <div class="mu">${r.hour ? r.hour + " · " : ""}${r.people ? r.people + " pers. · " : ""}${r.phone ? esc(r.phone) : ""}${r.note ? " · " + esc(r.note) : ""}</div></div><span class="pill ${st[0]}">${st[1]}</span></div>
        ${m ? `<div class="between"><span class="mu">Minimum de consommation</span><b class="num">${F(sp)} / ${F(m)}</b></div>
          <div style="height:6px;border-radius:4px;background:var(--sunk);overflow:hidden"><div style="height:100%;width:${pc}%;background:${pc >= 100 ? "var(--ok)" : "var(--amber)"}"></div></div>
          ${r.status === "arrivee" && sp < m ? `<div class="note warn">Il manque ${F(m - sp)} pour atteindre le minimum : à consommer, ou à payer en complément avant le départ.</div>` : ""}` : ""}
        <div class="row">${r.status === "prevue" && ROLE() === "serveuse" ? `<button class="btn sm" data-a="rsOpen" data-id="${r.id}">Client arrivé : ouvrir le ticket</button>` : ""}
          ${r.status === "prevue" && mg ? `<button class="btn sm" data-a="rsSt" data-id="${r.id}" data-v="arrivee">Client arrivé</button><button class="btn ghost sm" data-a="rsSt" data-id="${r.id}" data-v="absente">Absent</button><button class="btn ghost sm" data-a="rsSt" data-id="${r.id}" data-v="annulee">Annuler</button><button class="btn ghost sm" data-a="rsEdit" data-id="${r.id}">Modifier</button>` : ""}
          ${r.status === "arrivee" && mg ? `<button class="btn ghost sm" data-a="rsSt" data-id="${r.id}" data-v="terminee">Terminée</button>` : ""}</div></div>`; }).join("") || `<div class="empty">Aucune réservation ${dd === today() ? "ce soir" : "ce jour-là"}.</div>`}</div>`;
}
A.rsEdit = d => { const r = d.id ? (S.resas || []).find(x => x.id === d.id) : {}; ["rsn", "rsp", "rsd", "rsh", "rsg", "rst", "rsm", "rso"].forEach(k => delete V.f[k]); V.rsEdit = { ...r }; render(); };
A.rsEditX = () => { V.rsEdit = null; render(); };
A.rsSave = () => run(async () => { const f = V.rsEdit || {}, g = (k, o) => V.f[k] ?? f[o] ?? "";
  await B.rpc("gb_resa_save", { p_id: f.id || null, p_day: g("rsd", "day") || resaDay(), p_hour: g("rsh", "hour") || "", p_name: g("rsn", "name"), p_phone: g("rsp", "phone"), p_people: num("rsg") ?? f.people ?? null,
    p_table: g("rst", "table_label"), p_min: num("rsm") ?? f.min_spend ?? 0, p_note: g("rso", "note") });
  V.rsEdit = null; await refresh(); toast("Réservation enregistrée."); });
A.rsSt = d => run(async () => { await B.rpc("gb_resa_status", { p_id: d.id, p_status: d.v }); await refresh(); });
A.rsOpen = d => run(async () => { const r = (S.resas || []).find(x => x.id === d.id); if (!r) return; const id = uuid();
  await B.rpc("gb_ticket_create", { p_id: id, p_client: `${r.table_label ? r.table_label + " · " : ""}${r.name}` }); await B.rpc("gb_resa_status", { p_id: r.id, p_status: "arrivee", p_ticket: id });
  await refresh(); V.open[id] = true; V.tab = "service"; V.wf = "open"; render(); toast("Ticket ouvert pour la table réservée."); });

// Entrées à la porte
const doorTarifs = () => { const t = (S.bar.opts || {}).porte_tarifs; return Array.isArray(t) && t.length ? t : [{ l: "Entrée", p: 2000 }]; };
function vPorte() {
  if (!opt("f_porte")) return `<div class="card"><p class="mu" style="margin:0">Les entrées ne sont pas activées. ${isPdg() ? "Activez-les dans Réglages → Options du bar." : "Le PDG les active dans Réglages."}</p></div>`;
  const E = (S.door || []).filter(e => S.day && e.day_id === S.day.id), n = sum(E, e => e.qty), m = sum(E, e => e.total), q = Math.max(1, num("dq_n") || 1), w = V.f.dq_m || "cash";
  return `<div class="kpis">${kpi("Entrées ce soir", n)}${kpi("Encaissé à la porte", F(m), "", `espèces ${F(sum(E.filter(e => e.method === "cash"), e => e.total))} · MoMo ${F(sum(E.filter(e => e.method === "momo"), e => e.total))}`)}</div>
    <div class="card stack"><h3>Vendre des entrées</h3>
      <div class="row" style="align-items:center"><span class="mu">Nombre</span><button class="btn ghost sm" data-a="dqStep" data-v="-1" aria-label="Moins">−</button><b class="num" style="font-size:22px;min-width:40px;text-align:center">${q}</b><button class="btn ghost sm" data-a="dqStep" data-v="1" aria-label="Plus">+</button></div>
      <div class="segs">${[["cash", "Espèces (tiroir)"], ["momo", "Mobile Money"]].map(([k, l]) => `<button class="${w === k ? "on" : ""}" data-a="setF" data-k2="dq_m" data-v="${k}">${l}</button>`).join("")}</div>
      <div class="stack" style="gap:8px">${doorTarifs().map((t, i) => `<button class="btn ${i ? "soft" : ""}" style="justify-content:space-between;font-size:17px;padding:16px" data-a="doorSell" data-i="${i}"><span>${esc(t.l)}${q > 1 ? " × " + q : ""}</span><b class="num">${F(t.p * q)}</b></button>`).join("")}</div>
      <p class="mu" style="margin:0">Les entrées en espèces comptent dans les espèces attendues du tiroir. Une erreur s’annule dans les 15 minutes.</p></div>
    <div class="card"><h3>Dernières entrées</h3><div class="list">${E.slice(0, 30).map(e => `<div class="li"><div class="grow"><b>${e.qty} × ${esc(e.label)}</b><div class="mu">${hm(e.created_at)} · ${e.method === "momo" ? "Mobile Money" : "espèces"} · ${esc(staffName(e.created_by))}</div></div><b class="num">${F(e.total)}</b>${Date.now() - new Date(e.created_at) < 15 * 60000 ? `<button class="btn ghost sm" data-a="doorX" data-id="${e.id}" aria-label="Annuler">×</button>` : ""}</div>`).join("") || '<div class="empty">Aucune entrée vendue ce soir.</div>'}</div></div>`;
}
A.dqStep = d => { V.f.dq_n = Math.max(1, Math.min(50, (num("dq_n") || 1) + +d.v)); render(); };
A.doorSell = d => run(async () => { const t = doorTarifs()[+d.i], q = Math.max(1, num("dq_n") || 1);
  if ((V.f.dq_m || "cash") === "momo" && !V.online) throw bizErr("Hors ligne : le paiement Mobile Money ne peut pas être vérifié. Encaissez en espèces ou attendez le réseau.");
  await call("gb_door_sell", { p_label: t.l, p_price: t.p, p_qty: q, p_method: V.f.dq_m || "cash", p_id: uuid() }); V.f.dq_n = 1; toast(`${q} × ${t.l} : ${F(t.p * q)} enregistré.` + offNote()); });
A.doorX = d => run(async () => { await B.rpc("gb_door_cancel", { p_id: d.id }); await refresh(); toast("Entrée annulée."); });

// Bouteilles gardées au nom du client
const LEVELS = ["3/4", "1/2", "1/4", "fond"];
function keepCard() {
  if (!opt("f_garde") || !isCaisse()) return "";
  const K = (S.kept || []).filter(k => k.status === "gardee"), q = norm(String(V.f.kp_q || "").trim()), L = q ? K.filter(k => norm(k.client + " " + (k.tag || "") + " " + (k.phone || "")).includes(q)) : K;
  const bottles = S.products.filter(p => !p.parent_id && p.active && !isDishP(p) && p.category !== "Ingrédients");
  return `<div class="card stack"><div class="between"><h3>Bouteilles gardées · ${K.length}</h3>${V.kpNew ? "" : `<button class="btn ghost sm" data-a="kpNew">+ Garder une bouteille</button>`}</div>
    <p class="mu" style="margin:0">Le client n’a pas fini sa bouteille : elle est gardée à son nom, avec une étiquette, jusqu’à sa prochaine visite.</p>
    ${V.kpNew ? `<div class="sub stack"><div class="row"><label class="f grow" for="kpc">Client<input id="kpc" data-k="kpc" value="${val("kpc")}" placeholder="Nom du client"></label><label class="f grow" for="kpt">Téléphone<input id="kpt" type="tel" data-k="kpt" value="${val("kpt")}"></label></div>
      <div class="row"><label class="f grow" for="kpp">Bouteille<select id="kpp" data-k="kpp"><option value="">Choisir…</option>${bottles.map(p => `<option value="${p.id}" ${V.f.kpp === p.id ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select></label>
      <label class="f" style="flex:1 1 100px" for="kpe">N° d’étiquette<input id="kpe" data-k="kpe" value="${val("kpe")}" placeholder="Ex. 12"></label></div>
      <div class="segs">${LEVELS.map(l => `<button class="${(V.f.kpl || "1/2") === l ? "on" : ""}" data-a="setF" data-k2="kpl" data-v="${l}">${l === "fond" ? "Un fond" : "Reste " + l}</button>`).join("")}</div>
      <div class="row"><button class="btn ghost grow" data-a="kpNew">Annuler</button><button class="btn grow" data-a="kpAdd">Garder la bouteille</button></div></div>` : ""}
    ${K.length > 4 ? `<input data-k="kp_q" id="kp_q" value="${val("kp_q")}" placeholder="Chercher un client ou une étiquette" autocomplete="off">` : ""}
    <div class="list">${L.map(k => { const days = Math.floor((Date.now() - new Date(k.created_at)) / 864e5);
      return `<div class="li"><div class="grow"><b>${esc(k.client)}</b>${k.tag ? ` <span class="pill">N°${esc(k.tag)}</span>` : ""}<div class="mu">${esc(prodName(k.product_id))} · ${k.level === "fond" ? "un fond" : "reste " + k.level} · depuis ${days ? days + " j" : "aujourd’hui"}${k.phone ? " · " + esc(k.phone) : ""}</div></div>
        <button class="btn sm" data-a="kpClose" data-id="${k.id}" data-v="rendue">Rendue au client</button></div>`; }).join("") || '<div class="empty">Aucune bouteille gardée.</div>'}</div></div>`;
}
A.kpNew = () => { V.kpNew = !V.kpNew; render(); };
A.kpAdd = () => run(async () => { if (!V.f.kpp) throw bizErr("Choisissez la bouteille."); if (String(V.f.kpc || "").trim().length < 2) throw bizErr("Indiquez le nom du client.");
  await B.rpc("gb_keep_add", { p_client: V.f.kpc, p_phone: V.f.kpt || "", p_product: V.f.kpp, p_level: V.f.kpl || "1/2", p_tag: V.f.kpe || "" });
  ["kpc", "kpt", "kpp", "kpe", "kpl"].forEach(k => delete V.f[k]); V.kpNew = false; await refresh(); toast("Bouteille gardée au nom du client."); });
A.kpClose = d => run(async () => { await B.rpc("gb_keep_close", { p_id: d.id, p_status: d.v }); await refresh(); toast("Bouteille rendue au client."); });

