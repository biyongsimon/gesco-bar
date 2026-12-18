/* ═══════════════ Rendu principal et événements ═══════════════ */
// Les chiffres clés défilent jusqu'à leur valeur quand on ouvre une rubrique (une seule fois, pas à chaque rafraîchissement)
function countUp() { const els = document.querySelectorAll(".sec .kpi .v"); els.forEach(el => { const txt = el.textContent, m = txt.match(/^(\D*)([\d\u202f\u00a0 ]{1,15}\d)(\D*)$/); if (!m) return;
  const end = +m[2].replace(/\D/g, ""); if (!end || end < 10) return; const t0 = performance.now(), dur = 650, fmt = n => m[1] + Math.round(n).toLocaleString("fr-FR").replace(/\u202f|\u00a0/g, " ") + m[3];
  const step = now => { if (!el.isConnected) return; const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = k < 1 ? fmt(end * e) : txt; if (k < 1) requestAnimationFrame(step); };
  el.textContent = fmt(0); requestAnimationFrame(step); }); }
function render() {
  try { document.body.classList.toggle("kds-on", kdsActive()); } catch (e) {}
  const ae = document.activeElement, fid = ae && ae.id, ss = ae && ae.selectionStart, se = ae && ae.selectionEnd;
  let html;
  if (V.screen === "boot") html = `<div class="empty"><span class="spin"></span></div>`;
  else if (V.screen === "login") html = vLogin();
  else if (!S) html = `<div class="empty"><span class="spin"></span> Chargement…</div>`;
  else if (V.locked) html = vLock() + bismo(true);
  else html = vApp() + bismo(true);
  const nt = V.screen === "app" && V.ntf ? `<div class="ntf ${V.ntf.kind}" role="alert" data-a="ntfClose"><span class="ntf-i">${ico({ order: "orders", ok: "check", staff: "clock" }[V.ntf.kind] || "alert")}</span><span class="grow"><b>${esc(V.ntf.title)}</b><small>${esc(V.ntf.body)}</small></span></div>` : "";
  if (!window.__gescoOK) { window.__gescoOK = true; const rs = document.getElementById("gesco-rescue"); if (rs) rs.remove(); }
  document.body.classList.toggle("has-nav", V.screen === "app" && !!S && !V.locked); // la colonne de navigation (ordinateur) n'existe que dans l'application
  $app.innerHTML = html + nt + vModal() + (V.toast ? `<div class="toast ${V.toast.kind || ""}" role="status" style="--el:${Date.now() - (V.toast.t || 0)}ms"><span class="tic" aria-hidden="true">${V.toast.kind === "err" ? "!" : "✓"}</span><span>${esc(V.toast.msg)}</span></div>` : "");
  if (Date.now() - V.secT < 350) countUp();
  if (fid) { const el = document.getElementById(fid); if (el && el !== document.activeElement) { el.focus({ preventScroll: true }); try { if (ss != null) el.setSelectionRange(ss, se); else if (el.type === "number") { const n = el.value.length; el.type = "text"; el.setSelectionRange(n, n); el.type = "number"; } } catch (e) {} } }
}
document.addEventListener("click", e => {
  const el = e.target.closest("[data-a]"); if (!el) return;
  if (el.dataset.self && e.target !== el) return;
  const a = el.dataset.a; if (!a || !A[a]) return; if (el.tagName === "A") return;
  e.preventDefault(); A[a]({ ...el.dataset }, el);
});
document.addEventListener("input", e => { const k = e.target.dataset && e.target.dataset.k; if (!k) return;
  const t = e.target; if (t.type === "text" && t.inputMode === "numeric" && /[^\d]/.test(t.value)) { const p = t.selectionStart, v = t.value, c = v.replace(/[^\d]/g, ""); t.value = c; try { const q = Math.max(0, (p || 0) - (v.slice(0, p || 0).length - v.slice(0, p || 0).replace(/[^\d]/g, "").length)); t.setSelectionRange(q, q); } catch (x) {} }
  V.f[k] = t.value;
  if (/^(rcv_|cnt$|q_|gq$|pb_|pd_|qr_amt$|pimg_q$|rs_day$|kp_q$)/.test(k)) { clearTimeout(window.__r); window.__r = setTimeout(render, /^(q_|gq|pimg_q)/.test(k) ? 120 : 250); } });
document.addEventListener("change", e => { const t = e.target;
  if (t.id === "id_file") { window.__idFile = t.files && t.files[0] || null; render(); return; }
  if (t.id === "ab_file") { window.__abFile = t.files && t.files[0] || null; render(); return; }
  if (t.id === "logo_file") { window.__logoFile = t.files && t.files[0] || null; render(); return; }
  if (t.id === "accm") { V.accMonth = t.value; V.acc = null; render(); A.loadAcc(); return; }
  if (t.id === "mo") { V.f.mo = t.value; V.stats = null; render(); A.loadStats(); return; }
  if (t.id === "pd") { V.f.pd = t.value > today() ? today() : t.value; render(); return; }
  if (t.dataset && t.dataset.k && t.tagName === "SELECT") { V.f[t.dataset.k] = t.value; render(); }
  if (t.dataset && t.dataset.qty) call("gb_ticket_set_qty", { p_ticket: t.dataset.t, p_product: t.dataset.p, p_qty: Math.max(0, Math.trunc(+t.value || 0)) }); });
document.addEventListener("keydown", e => { if (V.locked) { if (/^\d$/.test(e.key)) A.lkKey({ k: e.key }); else if (e.key === "Backspace") A.lkKey({ k: "del" }); else if (e.key === "Enter") A.lkGo(); return; }
  if (e.key === "Enter" && e.target.dataset && e.target.dataset.enter) { e.preventDefault(); const a = e.target.dataset.enter; A[a] && A[a]({}); }
  if (e.key === "Escape") { if (V.modal) A.close(); else if (V.menu) A.menuClose(); } });

addEventListener("beforeinstallprompt", e => { e.preventDefault(); window.__install = e; render(); });
addEventListener("appinstalled", () => { window.__install = null; toast("GesCo est installé : retrouvez-le sur l’écran d’accueil ou dans le menu Démarrer."); });
A.install = async () => { const e = window.__install; if (!e) return; e.prompt(); try { await e.userChoice; } catch (x) {} window.__install = null; render(); };
if (/\.netlify\.app$/.test(location.hostname)) document.body.classList.add("hb"); // place réservée au badge de l’hébergeur
(async function boot() {
  let barParam = null; try { const qp = new URLSearchParams(location.search); barParam = qp.get("bar");
    if (qp.has("creer")) V.ltab = "reg"; else if (qp.has("proprio")) V.ltab = "owner"; } catch (e) {} // liens de la page de présentation
  if (barParam) { V.code = barParam.trim().toUpperCase(); LS.set("gesco-code", V.code); V.ltab = "staff";
    try { history.replaceState(null, "", location.pathname); } catch (e) {} }
  try { V.screen = (await B.init()) ? "app" : "login"; } catch (e) { V.screen = "login"; }
  if (V.screen === "app") { const la = +LS.get("gesco-la", 0); await enterApp(); if (S && LS.get(LKH, null) && la && Date.now() - la > IDLE_MS && !kdsActive()) lockNow(); }
  else { render(); if (barParam) A.loadStaff(); }
  try { if (location.search) history.replaceState(null, "", location.pathname); } catch (e) {}
})();
