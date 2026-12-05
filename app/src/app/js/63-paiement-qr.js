/* ═══════════════ Paiement QR (serveuse) ═══════════════ */
function qrFancy(text) {
  let q; try { q = qrcode(0, "M"); q.addData(text); q.make(); } catch (e) { return ""; }
  const n = q.getModuleCount(), m = 2, N = n + 2 * m; let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  return `<div class="qrf" style="--ph:-${Date.now() % 8000}ms"><svg viewBox="0 0 ${N} ${N}" role="img" aria-label="QR code de paiement" shape-rendering="crispEdges">
    <defs><linearGradient id="qg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="qs1"/><stop offset="1" class="qs2"/></linearGradient></defs>
    <rect width="${N}" height="${N}" fill="#fff"/><path d="${d}" fill="url(#qg)" class="qp"/></svg><i class="scan" aria-hidden="true"></i></div>`;
}
const OPS = { orange: ["Orange Money", "om_code", "om_ussd"], mtn: ["MTN MoMo", "mtn_code", "mtn_ussd"] };
const opOf = ph => { const p = String(ph || "").replace(/\D/g, "").replace(/^237/, ""); return /^6(9\d|5[5-9]|4\d)/.test(p) ? "orange" : /^6(7\d|5[0-4]|8\d)/.test(p) ? "mtn" : ""; };
const ussdFor = (op, amount) => { const b = S.bar, [, ck, tk] = OPS[op]; return b[ck] ? (b[tk] || "").replace("{code}", b[ck]).replace("{montant}", String(amount)) : ""; };
function vQr() {
  const b = S.bar, ops = Object.keys(OPS).filter(k => b[OPS[k][1]]), open = S.tickets.filter(t => t.waitress_id === S.me.id && t.status === "sent" && !t.cancel_requested && t.total > 0);
  if (!ops.length && !b.push_enabled) return `<div class="card stack"><h3>QR de paiement non configuré</h3><p class="mu" style="margin:0">Le PDG doit d’abord saisir le code marchand Orange Money ou MTN MoMo du bar, ou sa clé Notch Pay, dans Réglages → Paiements.</p></div>`;
  if (!ops.includes(V.qrOp)) V.qrOp = ops[0];
  if (V.qrT !== "libre" && !open.some(t => t.id === V.qrT)) V.qrT = open[0] ? open[0].id : "libre";
  const t = open.find(x => x.id === V.qrT), amount = t ? t.total : (num("qr_amt") || 0), ussd = amount > 0 && ops.length ? ussdFor(V.qrOp, amount) : "", p = V.push && V.push.t === V.qrT ? V.push : null;
  const auto = !!(t && b.push_enabled), L = auto ? (V.qrl || {})[t.id] : null;
  if (auto && (!L || L.amount !== t.total) && !V.qrBusy) setTimeout(() => qrLink(t), 0);
  if (t) qrWatch(t.id, auto);
  const waitBox = `<div class="qwait" role="status"><span class="qw-dots"><i></i><i></i><i></i></span><b>En attente de validation</b><span class="mu">${auto ? "Le ticket passe « payé » tout seul dès que le client valide sur son téléphone." : "Dès que la caisse confirme la réception, la commande s’affiche payée."}</span></div>`;
  const qrBlock = auto ? (L && L.url ? `<div class="qwrap">${qrFancy(L.url)}<i class="qring" aria-hidden="true"></i></div><div class="qrsum"><span class="mu">${esc(t.client_label)} · Orange Money ou MTN MoMo</span><b class="num">${F(t.total)}</b></div>${waitBox}
      <p class="mu" style="margin:0;text-align:center">Le client scanne avec l’appareil photo, choisit Orange Money ou MTN MoMo, puis valide avec son code secret sur son téléphone.</p>`
      : `<div class="qwrap qload"><span class="spin"></span><span class="mu">Préparation du QR de paiement…</span></div>`) : "";
  return `<div class="stack">${V.qrPaid ? qrCelebration() : ""}
    <div class="card stack"><h3>Quel ticket encaisser ?</h3><div class="chips">${open.map(x => `<button class="chip pick ${V.qrT === x.id ? "on" : ""}" data-a="qrPick" data-t="${x.id}"><b>${esc(x.client_label)}</b> ${F(x.total)}</button>`).join("")}
      <button class="chip pick ${V.qrT === "libre" ? "on" : ""}" data-a="qrPick" data-t="libre">Montant libre</button></div>
      ${V.qrT === "libre" ? `<label class="f" for="qr_amt">Montant à payer (FCFA)<input id="qr_amt" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" data-k="qr_amt" value="${val("qr_amt")}" placeholder="Ex. 3500"></label>` : ""}
      ${!open.length ? `<p class="mu" style="margin:0">Aucun ticket envoyé à la caisse en attente de paiement.</p>` : ""}</div>
    <div class="card stack qrcard">${auto ? "" : `<div class="segs" role="group" aria-label="Opérateur">${ops.map(k => `<button class="${V.qrOp === k ? "on " + (k === "orange" ? "warn" : "sky") : ""}" data-a="qrOp" data-v="${k}">${OPS[k][0]}</button>`).join("")}</div>`}
      ${auto ? qrBlock : ussd ? `<div class="qwrap">${qrFancy("tel:" + ussd.replace(/#/g, "%23"))}${t ? `<i class="qring" aria-hidden="true"></i>` : ""}</div><div class="qrsum"><span class="mu">${t ? esc(t.client_label) + " · " : ""}${OPS[V.qrOp][0]}</span><b class="num">${F(amount)}</b><code>${esc(ussd)}</code></div>
        <p class="mu" style="margin:0;text-align:center">Le client scanne avec l’appareil photo : son téléphone compose le code, il valide avec son code secret. Il peut aussi taper le code ci-dessus.</p>
        ${t ? waitBox + `<button class="btn soft" data-a="momo" data-t="${t.id}">Le client a payé : prévenir la caisse</button>` : ""}`
        : `<div class="empty">Choisissez un ticket ou saisissez un montant.</div>`}</div>
    ${t ? `<div class="card stack"><h3>Le client ne peut pas scanner ?</h3>
      <p class="mu" style="margin:0">Saisissez son numéro : il reçoit sur son téléphone une demande de paiement de ${F(t.total)} et la valide avec son code secret Orange Money ou MTN MoMo. La serveuse ne voit jamais ce code.</p>
      ${tier() < 2 ? `<div class="note info">Le paiement par numéro est inclus à partir de la formule Snack-Restaurant.</div>` : !b.push_enabled ? `<div class="note warn">Le paiement par numéro doit d’abord être activé par le PDG (Réglages → Paiements).</div>` : p && p.status === "en_cours" ? `<div class="note info row" style="gap:10px"><span class="spin"></span><span><b>En attente du client…</b><br>Demande envoyée au ${esc(p.phone)}. Le client doit valider avec son code secret.</span></div><button class="btn ghost sm" data-a="pushStop">Arrêter d’attendre</button>`
        : `<div class="row"><label class="f grow" for="qr_ph">Numéro du client<input id="qr_ph" type="tel" inputmode="numeric" maxlength="13" data-k="qr_ph" value="${val("qr_ph")}" placeholder="6XX XX XX XX"></label></div>
        ${p && p.status === "echoue" ? `<div class="note bad">Le paiement n’a pas abouti (refusé, solde insuffisant ou délai dépassé). Vous pouvez réessayer.</div>` : ""}
        <button class="btn" data-a="pushGo" data-t="${t.id}">Envoyer la demande de paiement au client</button>`}</div>` : ""}</div>`;
}
A.qrFor = d => { V.qrT = d.t; A.go({ v: "qr" }); };
/* QR automatique (lien Notch Pay du bar) et surveillance du paiement */
async function qrLink(t) { if (V.qrBusy) return; V.qrBusy = true;
  try { const r = await B.momoLink(t.id); V.qrl = V.qrl || {}; V.qrl[t.id] = { id: r.id, url: r.url, amount: t.total, status: "en_cours" }; }
  catch (e) { V.qrl = V.qrl || {}; V.qrl[t.id] = { amount: t.total, err: e.message }; toast(e.message, "err"); }
  V.qrBusy = false; if (V.tab === "qr") render(); }
function qrWatch(tid, auto) { if (V.qrW && V.qrW.t === tid) return; clearInterval(window.__qrw); V.qrW = { t: tid, at: Date.now() };
  window.__qrw = setInterval(async () => { const w = V.qrW; if (!w || !S || V.screen !== "app") return clearInterval(window.__qrw);
    if (Date.now() - w.at > 20 * 60000) { clearInterval(window.__qrw); V.qrW = null; return; }
    try { const L = (V.qrl || {})[w.t];
      if (L && L.id && L.status === "en_cours") { const s = await B.momoStatus(L.id);
        if (s.status === "reussi") { L.status = "reussi"; await refresh(); return qrPaid(w.t); }
        if (s.status === "echoue") { delete V.qrl[w.t]; if (V.tab === "qr") render(); } }
      else if (V.tab === "qr" && document.visibilityState === "visible") { await refresh(); }
      const tk = S.tickets.find(x => x.id === w.t); if (tk && tk.status === "paid") qrPaid(w.t);
    } catch (e) {} }, auto ? 3500 : 6000); }
function qrPaid(tid) { clearInterval(window.__qrw); const tk = S.tickets.find(x => x.id === tid) || {}; V.qrW = null;
  V.qrPaid = { t: tid, total: tk.total || 0, label: tk.client_label || "", at: Date.now() }; if (V.qrT === tid) V.qrT = null;
  try { navigator.vibrate && navigator.vibrate([70, 50, 70, 50, 140]); } catch (e) {} try { chime("ok"); } catch (e) {}
  if (V.tab !== "qr") notify("ok", "Commande payée !", `${tk.client_label || ""} · ${F(tk.total || 0)}`);
  render(); setTimeout(fireworks, 30); setTimeout(() => { if (V.qrPaid && Date.now() - V.qrPaid.at >= 9000) { V.qrPaid = null; if (V.tab === "qr") render(); } }, 9200); }
A.qrPaidOk = () => { V.qrPaid = null; render(); };
function qrCelebration() { const p = V.qrPaid;
  return `<div class="card paidcel" role="alert"><canvas id="fw" aria-hidden="true"></canvas><div class="pc-in"><b class="pc-t">Commande payée !</b>
    <span class="num pc-a">${F(p.total)}</span><span class="mu">${esc(p.label)} · validé sur le téléphone du client</span>
    <button class="btn soft sm" data-a="qrPaidOk">Encaisser un autre ticket</button></div></div>`; }
function fireworks() { const c = document.getElementById("fw"); if (!c) return; const box = c.parentElement.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
  c.width = box.width * dpr; c.height = box.height * dpr; const x = c.getContext("2d"); x.scale(dpr, dpr);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, P = [], W = box.width, H = box.height; let bursts = calm ? 2 : 7, t0 = performance.now();
  const boom = () => { const cx = W * (.2 + Math.random() * .6), cy = H * (.2 + Math.random() * .4), h = Math.random() * 360, n = calm ? 26 : 60;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, v = 1.6 + Math.random() * 2.6; P.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, h: (h + Math.random() * 60) % 360, s: 1.6 + Math.random() * 1.8 }); } };
  boom(); const iv = setInterval(() => { if (--bursts <= 0 || !document.getElementById("fw")) return clearInterval(iv); boom(); }, 380);
  const step = now => { if (!document.getElementById("fw")) return; x.globalCompositeOperation = "source-over"; x.clearRect(0, 0, W, H); x.globalCompositeOperation = "lighter";
    for (const p of P) { p.x += p.vx; p.y += p.vy; p.vy += .045; p.vx *= .985; p.vy *= .985; p.l -= .012;
      if (p.l > 0) { x.fillStyle = `hsla(${p.h},100%,62%,${p.l})`; x.beginPath(); x.arc(p.x, p.y, p.s, 0, 7); x.fill(); } }
    for (let i = P.length - 1; i >= 0; i--) if (P[i].l <= 0) P.splice(i, 1);
    if (now - t0 < 4200 || P.length) requestAnimationFrame(step); else x.clearRect(0, 0, W, H); };
  requestAnimationFrame(step); }
A.qrPick = d => { V.qrT = d.t; render(); };
A.qrOp = d => { V.qrOp = d.v; render(); };
A.pushStop = () => { clearInterval(window.__push); V.push = null; render(); };
A.pushGo = d => run(async () => {
  const ph = String(V.f.qr_ph || "").replace(/\D/g, ""), op = opOf(ph) || V.qrOp;
  if (!/^(237)?6\d{8}$/.test(ph)) throw bizErr("Saisissez le numéro du client : 9 chiffres commençant par 6.");
  const r = await B.momoPush(d.t, ph, op); V.push = { id: r.id, t: d.t, phone: ph, status: "en_cours", at: Date.now() };
  toast(`Demande envoyée sur le ${OPS[op][0]} du client. Il doit valider avec son code secret.`);
  clearInterval(window.__push); window.__push = setInterval(async () => { if (!V.push || V.push.status !== "en_cours") return clearInterval(window.__push);
    try { const s = await B.momoStatus(V.push.id); if (s.status !== "en_cours") { V.push.status = s.status; clearInterval(window.__push);
      if (s.status === "reussi") { notify("ok", "Paiement Mobile Money reçu", `${F((S.tickets.find(x => x.id === V.push.t) || {}).total || 0)} · ticket validé automatiquement`); V.f.qr_ph = ""; }
      else toast("Le client n’a pas validé le paiement.", "err"); await refresh(); render(); } } catch (e) {} }, 4000);
});

