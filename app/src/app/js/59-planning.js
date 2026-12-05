/* ═══════════════ Planning (visible par tous, modifiable par le directeur et le PDG) ═══════════════ */
const planPeople = days => S.staff.filter(x => x.active && (x.role !== "pdg" || days.some(d => shiftOf(x.id, d)))).sort(roleSort);
function vPlanning() {
  const days = weekDays(), td = today(), mg = isMgr(), ppl = planPeople(days);
  const label = `${dfr(days[0], { day: "numeric", month: "short" })} – ${dfr(days[6], { day: "numeric", month: "short", year: "numeric" })}`;
  const wkName = { 0: "Cette semaine", 1: "Semaine prochaine", "-1": "Semaine dernière" }[V.wk] || (V.wk > 0 ? `Dans ${V.wk} semaines` : `Il y a ${-V.wk} semaines`);
  const navw = `<div class="card wkbar"><button class="ib" data-a="wk" data-d="-1" aria-label="Semaine précédente">${ico("left")}</button>
    <div class="grow" style="text-align:center"><b>${wkName}</b><div class="mu">${label}</div></div>
    ${V.wk ? `<button class="btn ghost sm" data-a="wk" data-d="0">Aujourd’hui</button>` : ""}<button class="ib" data-a="wk" data-d="1" aria-label="Semaine suivante">${ico("right")}</button></div>`;
  const myH = days.reduce((x, d) => x + hours(shiftOf(S.me.id, d)), 0), myN = days.filter(d => (shiftOf(S.me.id, d) || {}).kind === "travail").length;
  const mine = isPdg() ? "" : `<div class="stack" style="gap:8px"><div class="between"><h3>Ma semaine</h3><span class="mu">${myN ? `${myN} jour(s) · ${Math.round(myH)} h` : "Aucun jour planifié"}</span></div>
    <div class="mywk">${days.map((d, i) => { const sh = shiftOf(S.me.id, d), p = period(sh), a = attOf(S.me.id, d);
      return `<div class="dcard ${p} ${d === td ? "today" : ""} ${d < td ? "past" : ""}" style="--i:${i}"><span class="dn">${DOW[i]}${d === td ? '<span class="live-dot"></span>' : ""}</span><span class="dd num">${+d.slice(8)}</span>
        <span class="sh num">${sh ? (sh.kind === "repos" ? "Repos" : `${t5(sh.start_time)}<small>→ ${t5(sh.end_time)}</small>`) : "—"}</span>
        <span class="mu">${a && a.status === "permission" ? "Permission" : sh && sh.kind === "travail" ? (d === td ? countdown(sh) : `${PERIOD[p]} · ${Math.round(hours(sh))} h`) : sh ? "Jour libre" : "Non planifié"}</span>
        ${sh && sh.note ? `<span class="mu">« ${esc(sh.note)} »</span>` : ""}</div>`; }).join("")}</div></div>`;
  const onNow = ppl.filter(x => (shiftOf(x.id, td) || {}).kind === "travail" && !["permission", "absent"].includes((attOf(x.id, td) || {}).status));
  const todayCard = V.wk === 0 ? `<div class="card stack"><div class="between"><h3>En service aujourd’hui</h3><span class="row mu" style="gap:6px"><span class="live-dot"></span>${dfr(td, { weekday: "long", day: "numeric", month: "long" })}</span></div>
    <div class="chips">${onNow.map((x, i) => { const sh = shiftOf(x.id, td); return `<span class="chip pchip ${period(sh)}" style="--i:${i}"><b>${esc(x.name)}</b> ${shTxt(sh)}</span>`; }).join("") || '<span class="mu">Personne n’est planifié aujourd’hui.</span>'}</div></div>` : "";
  const empty = ppl.length * 7 - ppl.reduce((x, p) => x + days.filter(d => shiftOf(p.id, d)).length, 0), totH = ppl.reduce((x, p) => x + days.reduce((y, d) => y + hours(shiftOf(p.id, d)), 0), 0);
  const grid = `<div class="card"><div class="between" style="flex-wrap:wrap;margin-bottom:10px"><h3>Planning de l’équipe</h3><div class="legend">${["morning", "afternoon", "night", "off"].map(p => `<span><i class="lg-${p}"></i>${PERIOD[p]}</span>`).join("")}</div></div>
    <div class="scroll pgrid"><table><thead><tr><th>Employé</th>${days.map((d, i) => `<th class="${d === td ? "today" : ""}">${DOW[i]}<br><span class="num">${+d.slice(8)}</span></th>`).join("")}</tr></thead>
    <tbody>${ppl.map((x, r) => `<tr><td><b>${esc(x.name)}</b>${x.head ? ' <span class="hbadge" title="Cheffe de salle">★</span>' : ""}<br><span class="mu">${ROLES[x.role]}</span></td>${days.map((d, i) => { const sh = shiftOf(x.id, d), p = period(sh), a = attOf(x.id, d);
      const inner = `${sh ? (sh.kind === "repos" ? "Repos" : `${t5(sh.start_time)}<br>${t5(sh.end_time)}`) : mg ? "+" : "—"}${a && a.status === "permission" ? "<em>Permission</em>" : ""}`;
      return `<td class="${d === td ? "today" : ""}">${mg ? `<button class="pc ${p}" style="--i:${r * 7 + i}" data-a="shiftEd" data-s="${x.id}" data-d="${d}" aria-label="${esc(x.name)}, ${dfr(d)} : ${shTxt(sh)}">${inner}</button>` : `<span class="pc ${p}" style="--i:${r * 7 + i}">${inner}</span>`}</td>`; }).join("")}</tr>`).join("")
      || `<tr><td colspan="8" style="text-align:center">Aucun employé actif.</td></tr>`}</tbody></table></div>
    ${mg ? `<p class="mu" style="margin:10px 0 0">Touchez une case pour fixer l’horaire ou le jour de repos. ${empty ? `<b class="warn-t">${empty} case(s) vide(s)</b> · ` : ""}${Math.round(totH)} h planifiées cette semaine.</p>` : ""}</div>`;
  const tools = mg ? `<div class="card stack apcta"><div class="between"><h3>Planning automatique</h3><span class="pill ok">Intelligent</span></div>
      <p class="mu" style="margin:0">Une semaine complète en un geste : selon l’affluence réelle de chaque jour, les permissions accordées et un repos tournant équitable. Vous ajustez ensuite ce que vous voulez.</p>
      <button class="btn wide" data-a="autoPlan">${ico("star")} Générer la semaine automatiquement</button></div>
    <div class="card stack"><h3>Publier et partager</h3><div class="row">
      <button class="btn soft grow" data-a="copyWeek">${ico("copy")} Copier la semaine d’avant</button>
      <button class="btn grow" data-a="planImg">${ico("share")} Partager sur WhatsApp</button></div>
      <p class="mu" style="margin:0">Chaque modification apparaît tout de suite dans l’application de chaque employé.</p></div>` : "";
  return `<div class="stack">${isPdg() ? "" : shiftBanner()}${navw}${todayCard}${mine}${grid}${tools}</div>`;
}
/* ═══════════════ Planning intelligent : semaine générée selon l’affluence, les permissions et un repos tournant ═══════════════ */
const AP_DEF = () => ({ h: [["16:00", "00:00"], ["16:00", "00:00"], ["16:00", "00:00"], ["16:00", "01:00"], ["16:00", "03:00"], ["15:00", "03:00"], ["15:00", "23:00"]], n: null, nN: null, rest: 1, split: true, two: false, mid: "18:00", rot: true });
const AP_T = [...Array(48)].map((_, i) => String(Math.floor(i / 2)).padStart(2, "0") + ":" + (i % 2 ? "30" : "00"));
const apSel = (id, v, lab) => `<select id="${id}" data-k="${id}" aria-label="${lab}">${AP_T.map(t => `<option ${t === v ? "selected" : ""}>${t}</option>`).join("")}</select>`;
const DOWL = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
const apMin = t => { const [h, m] = String(t || "0:0").split(":").map(Number); return h * 60 + (m || 0); };
const apAdd = (t, min) => { const x = ((apMin(t) + Math.round(min / 30) * 30) % 1440 + 1440) % 1440; return String(Math.floor(x / 60)).padStart(2, "0") + ":" + String(x % 60).padStart(2, "0"); };
const apSpan = ([o, c]) => { const d = apMin(c) - apMin(o); return (d <= 0 ? d + 1440 : d) / 60; };
const apHash = s => [...String(s)].reduce((a, c) => (a * 33 + c.charCodeAt(0)) % 9973, 7);
const apWaiters = () => S.staff.filter(x => x.active && x.role === "serveuse");
// Serveuses conseillées par jour : proportionnelles à l’affluence réelle, sans dépasser ce que l’équipe peut couvrir
function apAutoN(load, cfg) {
  const nS = apWaiters().length; if (!nS) return [0, 0, 0, 0, 0, 0, 0];
  const mx = Math.max(...load), open = i => !!cfg.h[i];
  let n = load.map((l, i) => !open(i) ? 0 : mx > 0 ? Math.max(1, Math.min(nS, Math.round(nS * (0.4 + 0.6 * l / mx)))) : Math.max(1, Math.ceil(nS * (i >= 4 ? 1 : 0.6))));
  const cap = nS * Math.max(0, 7 - cfg.rest), order = [0, 1, 2, 3, 4, 5, 6].filter(open).sort((a, b) => load[a] - load[b]);
  let k = 0; while (n.reduce((a, b) => a + b, 0) > cap && k < 50) { const i = order[k % order.length]; if (n[i] > 1) n[i]--; k++; }
  return n;
}
function apGen(cfg, days, load) {
  load = load || [0, 0, 0, 0, 0, 0, 0]; const lmx = Math.max(1, ...load), keyRest = [0, 0, 0, 0, 0, 0, 0];
  const items = [], warn = [], lastWk = days.map(d => dAdd(d, -7)), per = {};
  const onLeave = (sid, d) => (S.leaves || []).some(l => l.staff_id === sid && l.status === "acceptee" && l.day_from <= d && l.day_to >= d);
  const wkN = Math.floor(new Date(days[0] + "T12:00:00") / 6048e5), two = !!cfg.two, mid = cfg.mid || "18:00";
  const segOK = h => two && h && apMin(h[0]) !== apMin(mid) && apSpan([h[0], mid]) >= 3 && apSpan([h[0], mid]) < apSpan(h) && apSpan([mid, h[1]]) >= 3;
  const hJ = i => cfg.h[i] ? (segOK(cfg.h[i]) ? [cfg.h[i][0], mid] : cfg.h[i]) : null, hN = i => cfg.h[i] ? (segOK(cfg.h[i]) ? [mid, cfg.h[i][1]] : cfg.h[i]) : null;
  const group = (role, P, needF, hoursF, team) => { if (!P.length) return;
    P = [...P].sort((a, b) => ((apHash(a.id) + wkN) % 97) - ((apHash(b.id) + wkN) % 97));
    const need = days.map((d, i) => hoursF(i) ? needF(i) : 0), avail = days.map((d, i) => hoursF(i) ? P.filter(p => !onLeave(p.id, d)).length : 0), taken = [0, 0, 0, 0, 0, 0, 0], off = {};
    P.forEach(p => { off[p.id] = new Set(days.map((d, i) => !hoursF(i) || onLeave(p.id, d) ? i : -1).filter(i => i >= 0));
      let extra = Math.max(0, cfg.rest - off[p.id].size);
      while (extra-- > 0) { let best = -1, bs = -1e9;
        days.forEach((d, i) => { if (off[p.id].has(i)) return; const prev = shiftOf(p.id, lastWk[i]);
          const s = (avail[i] - need[i]) * 10 - taken[i] * 3 - (prev && prev.kind === "repos" ? 4 : 0) - load[i] / lmx * 3 - (role !== "serveuse" ? keyRest[i] * 5 : 0) + (apHash(p.id + i) % 3) * 0.1;
          if (s > bs) { bs = s; best = i; } });
        if (best < 0) break; off[p.id].add(best); avail[best]--; taken[best]++; if (role !== "serveuse") keyRest[best]++; } });
    const tl = team ? ` (équipe de ${team})` : "";
    days.forEach((d, i) => { const h = hoursF(i), W = P.filter(p => !off[p.id].has(i));
      P.filter(p => off[p.id].has(i)).forEach(p => items.push({ s: p.id, d, k: "repos", n: !cfg.h[i] ? "Bar fermé" : onLeave(p.id, d) ? "Permission accordée" : "" }));
      if (!h) return; const sp = apSpan(h), split = !team && role === "serveuse" && cfg.split && sp > 9 && W.length >= 2;
      W.forEach((p, j) => { const early = split && j % 2 === ((i + wkN) % 2);
        const a = !split ? h[0] : early ? h[0] : apAdd(h[0], (sp / 2 - 1) * 60), b = !split ? h[1] : early ? apAdd(h[0], (sp / 2 + 1) * 60) : h[1];
        items.push({ s: p.id, d, k: "travail", a, b, n: team ? `Équipe de ${team}` : split ? (early ? "Équipe d’ouverture" : "Équipe de fermeture") : "" }); });
      if (W.length < need[i] && role !== "directeur") warn.push(role === "serveuse" ? `${DOWL[i]}${tl} : ${W.length} serveuse${W.length > 1 ? "s" : ""} au lieu de ${need[i]} (repos ou permissions).`
        : role === "caisse" ? `${DOWL[i]}${tl} : personne à la caisse (repos) · le directeur ou le PDG la tiendra.` : `${DOWL[i]} : le cuisinier est de repos · prévoyez un remplaçant ou fermez la cuisine ce jour-là.`); });
    P.forEach(p => { per[p.id] = { team, j: 7 - off[p.id].size, h: days.reduce((x, d, i) => x + (off[p.id].has(i) ? 0 : (it => it ? apSpan([it.a, it.b]) : 0)(items.find(y => y.s === p.id && y.d === d && y.k === "travail"))), 0) }; });
  };
  // Répartition jour / nuit : ordre fixe par personne, équipes inversées une semaine sur deux si « alterner »
  const splitTeams = (P, nNight) => { const s = [...P].sort((a, b) => apHash(a.id) - apHash(b.id)), swap = cfg.rot !== false && wkN % 2 === 1;
    const night = swap ? s.slice(s.length - nNight) : s.slice(0, nNight); return [s.filter(p => !night.includes(p)), night]; };
  const of = r => S.staff.filter(x => x.active && x.role === r);
  // En deux équipes, un rôle tenu par une seule personne travaille l'équipe de nuit (le rush) au lieu d'une journée de 17 h
  const duo = (role, P, needF, lab) => { if (two && P.length >= 2) { const [J, N] = splitTeams(P, Math.floor(P.length / 2)); group(role, J, needF, hJ, "jour"); group(role, N, needF, hN, "nuit"); }
    else if (two && P.length === 1) { group(role, P, needF, hN, "nuit"); if (lab) warn.push(lab); } else group(role, P, needF, i => cfg.h[i], ""); };
  duo("directeur", of("directeur"), () => 1, "");
  duo("caisse", of("caisse"), () => 1, "Une seule caissière : elle tient l’équipe de nuit ; le jour, le directeur ou le PDG tient la caisse (ou ajoutez une caissière).");
  const Wt = of("serveuse");
  if (two && Wt.length >= 2) { const sJ = cfg.n.reduce((a, b) => a + b, 0), sN = (cfg.nN || cfg.n).reduce((a, b) => a + b, 0);
    const nN = Math.min(Wt.length - 1, Math.max(1, Math.round(Wt.length * sN / Math.max(1, sJ + sN)))), [J, N] = splitTeams(Wt, nN);
    group("serveuse", J, i => cfg.n[i], hJ, "jour"); group("serveuse", N, i => (cfg.nN || cfg.n)[i], hN, "nuit"); }
  else group("serveuse", Wt, i => cfg.n[i], i => cfg.h[i], "");
  if (S.bar.kitchen_on) duo("cuisine", of("cuisine"), () => 1, "Un seul cuisinier : il tient l’équipe de nuit ; prévoyez quelqu’un pour la cuisine de jour.");
  if (!Wt.length) warn.push("Aucune serveuse active : ajoutez-les dans Équipe.");
  return { items, warn, per };
}
A.autoPlan = () => run(async () => { let load = [0, 0, 0, 0, 0, 0, 0]; try { load = (await B.rpc("gb_plan_load", {})) || load; } catch (e) {}
  const cfg = Object.assign(AP_DEF(), S.bar.plan_cfg || {}); if (!Array.isArray(cfg.n) || cfg.n.length !== 7) cfg.n = apAutoN(load, cfg);
  if (!Array.isArray(cfg.nN) || cfg.nN.length !== 7) cfg.nN = cfg.n.slice();
  V.ap = { load: load.map(Number), cfg, step: "cfg" }; V.modal = { type: "autoplan" }; });
const apRead = () => { const c = V.ap.cfg; c.h = c.h.map((h, i) => h ? [V.f["ap_o" + i] || h[0], V.f["ap_c" + i] || h[1]] : null); if (V.f.ap_mid) c.mid = V.f.ap_mid;
  for (let i = 0; i < 7; i++) ["ap_o", "ap_c"].forEach(k => delete V.f[k + i]); delete V.f.ap_mid; return c; };
A.apDay = d => { const c = apRead(), i = +d.i; c.h[i] = c.h[i] ? null : AP_DEF().h[i]; if (c.h[i] && !c.n[i]) c.n[i] = 1; if (c.h[i] && !c.nN[i]) c.nN[i] = 1; render(); };
A.apN = d => { const c = apRead(), i = +d.i, arr = d.t === "N" ? c.nN : c.n; arr[i] = Math.max(0, Math.min(apWaiters().length || 20, (arr[i] || 0) + +d.v)); render(); };
A.apAuto = () => { const c = apRead(); c.n = apAutoN(V.ap.load, c); c.nN = c.n.slice(); if (c.two) c.n = c.n.map(x => x ? Math.max(1, Math.ceil(x / 2)) : 0);
  render(); toast("Serveuses recalculées selon l’affluence de vos 8 dernières semaines."); };
A.apRest = d => { apRead().rest = +d.v; render(); };
A.apSplit = () => { const c = apRead(); c.split = !c.split; render(); };
A.apTwo = () => { const c = apRead(); c.two = !c.two; if (c.two) { c.nN = c.n.slice(); c.n = c.n.map(x => x ? Math.max(1, Math.ceil(x / 2)) : 0); let ch = 0;
    c.h = c.h.map(h => { if (h && apSpan([h[0], c.mid || "18:00"]) < 3 || h && apSpan([h[0], c.mid || "18:00"]) >= apSpan(h)) { ch++; return ["10:00", h[1]]; } return h; });
    if (ch) toast("Deux équipes : l’ouverture passe à 10 h les jours concernés pour l’équipe de jour. Ajustez si besoin."); } else c.n = c.nN.map((x, i) => Math.max(x, c.n[i])); render(); };
A.apRot = () => { const c = apRead(); c.rot = c.rot === false; render(); };
A.apPreview = () => { const c = apRead(); V.ap.res = apGen(c, weekDays(), V.ap.load); V.ap.step = "preview"; render(); };
A.apBack = () => { V.ap.step = "cfg"; render(); };
A.apApply = () => run(async () => { const r = V.ap.res, c = V.ap.cfg;
  const n = await B.rpc("gb_shift_bulk", { p_from: wkStart(), p_items: r.items, p_cfg: c }); V.modal = null; V.ap = null; await refresh();
  toast(`Planning de la semaine créé : ${n} case(s). Touchez une case pour l’ajuster.`); });
function vAutoPlan() {
  const ap = V.ap, c = ap.cfg, days = weekDays(), wk = `semaine du ${dfr(days[0], { day: "numeric", month: "long" })}`;
  if (ap.step === "preview") { const r = ap.res, ppl = S.staff.filter(x => x.active && r.per[x.id]).sort((a, b) => ((r.per[a.id].team === "nuit") - (r.per[b.id].team === "nuit")) || roleSort(a, b)), filled = ppl.reduce((x, p) => x + days.filter(d => shiftOf(p.id, d)).length, 0);
    const hh = t => t.replace(":00", "h").replace(":30", "h30");
    const cell = (p, d) => { const it = r.items.find(y => y.s === p.id && y.d === d); if (!it) return "—"; if (it.k === "repos") return `<span class="pc off">${it.n === "Permission accordée" ? "Perm." : it.n === "Bar fermé" ? "Fermé" : "Repos"}</span>`;
      return `<span class="pc ${period({ kind: "travail", start_time: it.a })}">${hh(it.a)}<br>${hh(it.b)}</span>`; };
    return `<h2>Proposition · ${wk}</h2>
      <div class="apgrid"><div class="aphd">${days.map((d, i) => `<span>${DOW[i]}<b class="num">${+d.slice(8)}</b></span>`).join("")}</div>
      ${ppl.map(p => `<div class="aprow"><div class="between"><b>${esc(p.name)}${headTag(p.id)} <span class="mu" style="font-weight:500">· ${ROLES[p.role]}${r.per[p.id].team ? " · équipe de " + r.per[p.id].team : ""}</span></b><span class="mu num">${r.per[p.id].j} j · ${Math.round(r.per[p.id].h)} h</span></div>
        <div class="apcells">${days.map(d => cell(p, d)).join("")}</div></div>`).join("")}</div>
      ${r.warn.length ? `<div class="note warn stack" style="gap:4px"><b>À surveiller</b>${r.warn.map(w => `<span>${esc(w)}</span>`).join("")}</div>` : `<div class="note ok">Tous les besoins sont couverts, chacun a ses ${c.rest} jour${c.rest > 1 ? "s" : ""} de repos.</div>`}
      ${filled ? `<p class="mu" style="margin:0">Cette semaine contient déjà ${filled} case(s) remplie(s) : elles seront remplacées pour ces employés.</p>` : ""}
      <div class="row"><button class="btn ghost grow" data-a="apBack">Modifier les réglages</button><button class="btn grow" data-a="apApply">Appliquer au planning</button></div>
      <p class="mu" style="margin:0">Après application, chaque case reste modifiable à la main et chaque employé voit son planning tout de suite.</p>`; }
  const mx = Math.max(1, ...ap.load), hasLoad = ap.load.some(x => x > 0), nS = apWaiters().length;
  const step = (i, t, v, dn) => `<div class="apstep" role="group" aria-label="Serveuses ${t === "N" ? "de nuit" : c.two ? "de jour" : ""} le ${dn}"><button class="ib" data-a="apN" data-i="${i}" data-t="${t}" data-v="-1" aria-label="Une serveuse de moins">−</button><span><b class="num">${v}</b><small>${c.two ? (t === "N" ? "nuit" : "jour") : "serv."}</small></span><button class="ib" data-a="apN" data-i="${i}" data-t="${t}" data-v="1" aria-label="Une serveuse de plus">+</button></div>`;
  return `<h2>Planning automatique</h2><p class="mu" style="margin:0">GesCo prépare la ${wk} : plus de serveuses les jours chargés, un repos tournant et équitable, les permissions accordées respectées, une personne à la caisse${S.bar.kitchen_on ? " et en cuisine" : ""} chaque jour d’ouverture.</p>
    <button class="tgl ${c.two ? "on" : ""}" data-a="apTwo" role="switch" aria-checked="${!!c.two}"><i></i><span>Deux équipes : une équipe de jour et une équipe de nuit, avec relève à heure fixe</span></button>
    ${c.two ? `<div class="row" style="align-items:end"><label class="f" for="ap_mid" style="flex:0 0 150px">Relève à${apSel("ap_mid", V.f.ap_mid ?? c.mid, "Heure de la relève")}</label>
      <button class="tgl grow ${c.rot !== false ? "on" : ""}" data-a="apRot" role="switch" aria-checked="${c.rot !== false}"><i></i><span>Alterner jour et nuit chaque semaine</span></button></div>` : ""}
    <div class="aplist">${DOWL.map((dn, i) => { const h = c.h[i];
      return `<div class="apday ${h ? "" : "closed"}"><div class="between"><b>${dn}</b>${hasLoad ? `<span class="apbar" title="Affluence moyenne : ${ap.load[i]} tickets"><i style="width:${Math.round(ap.load[i] / mx * 100)}%"></i></span>` : ""}
        <button class="btn ${h ? "soft" : "ghost"} sm" data-a="apDay" data-i="${i}" aria-pressed="${!h}">${h ? "Ouvert" : "Fermé"}</button></div>
        ${h ? `<div class="row" style="flex-wrap:${c.two ? "wrap" : "nowrap"};align-items:end;gap:8px"><label class="f grow" for="ap_o${i}">Ouverture${apSel("ap_o" + i, V.f["ap_o" + i] ?? h[0], "Ouverture le " + dn)}</label>
          <label class="f grow" for="ap_c${i}">Fermeture${apSel("ap_c" + i, V.f["ap_c" + i] ?? h[1], "Fermeture le " + dn)}</label>
          ${step(i, "J", c.n[i], dn)}${c.two ? step(i, "N", c.nN[i], dn) : ""}</div>` : ""}</div>`; }).join("")}</div>
    <div class="row" style="align-items:center"><span class="grow mu">${hasLoad ? "La barre montre l’affluence moyenne de chaque jour (8 dernières semaines)." : "Pas encore assez de ventes : réglage par défaut, plus de monde le week-end."}</span><button class="btn ghost sm" data-a="apAuto">Recalculer selon l’affluence</button></div>
    <div class="stack" style="gap:6px"><b>Jours de repos par employé</b><div class="segs">${[1, 2].map(v => `<button class="${c.rest === v ? "on" : ""}" data-a="apRest" data-v="${v}" aria-pressed="${c.rest === v}">${v} jour${v > 1 ? "s" : ""} par semaine</button>`).join("")}</div></div>
    ${c.two ? "" : `<button class="tgl ${c.split ? "on" : ""}" data-a="apSplit" role="switch" aria-checked="${!!c.split}"><i></i><span>Les longues soirées (plus de 9 h) : une équipe d’ouverture et une équipe de fermeture, qui se croisent 2 h au moment du rush</span></button>`}
    ${nS ? "" : `<div class="note warn">Aucune serveuse active dans l’équipe.</div>`}
    <div class="row"><button class="btn ghost grow" data-a="close">Annuler</button><button class="btn grow" data-a="apPreview">Voir la proposition</button></div>`;
}
const PRESETS = [["Matin", "08:00", "16:00"], ["Journée", "10:00", "18:00"], ["Après-midi", "14:00", "22:00"], ["Soir", "17:00", "01:00"], ["Nuit", "18:00", "02:00"]];
const rr = (x, a, b, w, h, r) => { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); };
function planCanvas() {
  const days = weekDays(), ppl = planPeople(days), W = 1280, nw = 210, cw = 140, rh = 72, top = 200, H = top + Math.max(1, ppl.length) * rh + 80;
  const cv = document.createElement("canvas"), x = cv.getContext("2d"); cv.width = W; cv.height = H;
  x.fillStyle = "#f4f7f4"; x.fillRect(0, 0, W, H);
  const g = x.createLinearGradient(0, 0, W, 140); g.addColorStop(0, "#0f5c3c"); g.addColorStop(.6, "#1d4f6e"); g.addColorStop(1, "#3d2f73"); x.fillStyle = g; x.fillRect(0, 0, W, 140);
  x.fillStyle = "#fff"; x.font = "800 42px 'Bricolage Grotesque', 'Trebuchet MS', sans-serif"; x.fillText("Planning · " + S.bar.name, 40, 66);
  x.font = "500 22px Inter, sans-serif"; x.fillText(`Semaine du ${dfr(days[0], { day: "numeric", month: "long" })} au ${dfr(days[6], { day: "numeric", month: "long", year: "numeric" })}`, 40, 106);
  x.textAlign = "center"; x.fillStyle = "#5b6a62"; x.font = "700 19px Inter, sans-serif";
  days.forEach((d, i) => x.fillText(`${DOW[i]} ${+d.slice(8)}`, 40 + nw + i * cw + cw / 2, top - 22));
  const COL = { morning: ["#fbf0d9", "#8a5a06"], afternoon: ["#e1eef8", "#1f6fa8"], night: ["#ece6f8", "#5b3fa0"], off: ["#e4ebe6", "#5b6a62"], none: ["#ffffff", "#9aa8a0"] };
  ppl.forEach((s, r) => { const y = top + r * rh; x.fillStyle = r % 2 ? "#ffffff" : "#eaf0ec"; rr(x, 28, y, W - 56, rh - 4, 14); x.fill();
    x.textAlign = "left"; x.fillStyle = "#13201a"; x.font = "700 21px Inter, sans-serif"; x.fillText(s.name, 44, y + 32); x.fillStyle = "#5b6a62"; x.font = "500 15px Inter, sans-serif"; x.fillText(ROLES[s.role], 44, y + 54);
    days.forEach((d, i) => { const sh = shiftOf(s.id, d), p = period(sh), [bg, fg] = COL[p], cx = 40 + nw + i * cw + 6, mid = cx + (cw - 12) / 2;
      rr(x, cx, y + 8, cw - 12, rh - 20, 12); x.fillStyle = bg; x.fill(); if (p === "none") { x.strokeStyle = "#d3ddd6"; x.lineWidth = 1.5; x.stroke(); }
      x.textAlign = "center"; x.fillStyle = fg; x.font = "700 18px Inter, sans-serif";
      if (!sh) x.fillText("—", mid, y + rh / 2 + 4); else if (sh.kind === "repos") x.fillText("Repos", mid, y + rh / 2 + 4);
      else { x.fillText(t5(sh.start_time), mid, y + rh / 2 - 6); x.font = "500 16px Inter, sans-serif"; x.fillText("→ " + t5(sh.end_time), mid, y + rh / 2 + 15); } }); });
  x.textAlign = "left"; x.fillStyle = "#5b6a62"; x.font = "500 16px Inter, sans-serif";
  x.fillText(`Publié par ${S.me.name} le ${new Date().toLocaleDateString("fr-FR")} · GesCo Bar, un produit de BISMO Agency`, 40, H - 32);
  return cv;
}
function planText() {
  const days = weekDays(), ppl = planPeople(days);
  return `*Planning · ${S.bar.name}*\nSemaine du ${dfr(days[0], { day: "numeric", month: "long" })} au ${dfr(days[6], { day: "numeric", month: "long" })}\n\n`
    + days.map(d => `*${dfr(d, { weekday: "long", day: "numeric", month: "short" })}*\n` + (ppl.map(s => { const sh = shiftOf(s.id, d); return sh ? `• ${s.name} : ${sh.kind === "repos" ? "repos" : t5(sh.start_time) + " – " + t5(sh.end_time)}` : null; }).filter(Boolean).join("\n") || "• rien de planifié")).join("\n\n")
    + `\n\nPlanning à jour dans l’application : ${APP_URL}`;
}
const planFile = () => `planning-${norm(S.bar.name).replace(/[^a-z0-9]+/g, "-")}-${wkStart()}.png`;
const dataBlob = u => { const b = atob(u.split(",")[1]), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new Blob([a], { type: "image/png" }); };

