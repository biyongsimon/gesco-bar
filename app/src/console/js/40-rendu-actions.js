function render() {
  const ae = document.activeElement, fid = ae && ae.id, pos = ae && ae.selectionStart;
  let h;
  if (V.view === "loading") h = `<div class="auth"><span class="spin"></span></div>`;
  else if (V.view === "login") h = vLogin();
  else if (V.view === "relock") h = vRelock();
  else if (!V.data.ov) h = `<div class="auth"><div class="card" style="text-align:center"><h1 style="font-size:22px">Données indisponibles</h1><p class="mu">Vérifiez la connexion internet, puis réessayez.</p><button class="btn" data-a="reload">Réessayer</button><button class="lnk" data-a="logout">Se déconnecter</button></div></div>`;
  else { const nb = { paiements: nPend(), assistance: nSup(), avis: nAvis(), erreurs: nErr() }, bdg = k => nb[k] ? `<i class="badge">${nb[k]}</i>` : "";
    const fresh = V.lastTab !== V.tab; V.lastTab = V.tab;
    const body = { apercu: vApercu, paiements: vPaiements, assistance: vAssistance, avis: vAvis, erreurs: vErreurs, bars: vBars, reglages: vReglages, journal: vJournal }[V.tab] || vApercu;
    h = `<div class="shell"><nav class="side" aria-label="Sections"><div class="brand"><img class="mk" src="icon.svg" alt=""><div><b>GesCo Bar</b><small>Console éditeur</small></div></div>
      <div class="nav">${SECT.map(([k, l, i]) => `<a href="#${k}" class="${V.tab === k ? "on" : ""}">${ic(i)}<span>${l}</span>${bdg(k)}</a>`).join("")}</div>
      ${canInstall() ? `<button class="side-inst" data-a="install">${ic("download")} Installer l’application</button>` : ""}
      <div class="me">${av(V.me)}<div class="grow"><b>BISMO Agency</b><small>${esc(V.me || "")}</small></div><button class="ib" data-a="more" aria-label="Menu du compte">${ic("more")}</button></div></nav>
      <div class="col"><header class="top"><img class="mk" src="icon.svg" alt=""><div class="grow tt">GesCo Bar<small>Console</small></div>
        <button class="ib" data-a="reload" aria-label="Actualiser">${V.busy ? '<span class="spin"></span>' : ic("refresh")}</button><button class="avb" data-a="more" aria-label="Menu du compte">${av(V.me)}</button></header>
        <main class="${fresh ? "fresh" : ""}">${body()}</main></div>
      <nav class="bnav" aria-label="Sections">${BNAV.map(k => { const x = SECT.find(y => y[0] === k); return `<a href="#${k}" class="${V.tab === k ? "on" : ""}"><span class="bi">${ic(x[2])}</span>${x[3] || x[1]}${bdg(k)}</a>`; }).join("")}
        <a href="#" data-a="more" class="${["avis", "reglages", "journal"].includes(V.tab) ? "on" : ""}"><span class="bi">${ic("grid")}</span>Plus${bdg("avis")}</a></nav></div>${V.panel ? vPanel() : ""}`; }
  if (V.sheet && (V.view === "app" || V.sheet === "install")) h += vSheet();
  $.innerHTML = h + (V.toast ? `<div class="toast ${V.toast.kind || ""}" role="status">${esc(V.toast.msg)}</div>` : "");
  if (fid) { const e = document.getElementById(fid); if (e) { e.focus(); try { if (pos != null) e.setSelectionRange(pos, pos); } catch (x) {} } }
}
const A = {
  mode: () => { V.f.mode = V.f.mode === "login" ? "" : "login"; V.err = ""; render(); },
  login: () => run(async () => { V.err = ""; const em = val("em").replace(/\s+/g, "").toLowerCase(), pw = val("pw"); V.f.em = em;
    const { error } = await sb.auth.signInWithPassword({ email: em, password: pw }); if (error) throw new Error("E-mail ou mot de passe incorrect.");
    const w = await rpc("gb_pf_whoami"); if (!w.admin) { await sb.auth.signOut(); throw new Error("Ce compte n’est pas un compte éditeur."); }
    V.me = w.email; await loadAll(); V.view = "app"; offerQp(); }),
  setup: () => run(async () => { V.err = ""; const em = val("em").replace(/\s+/g, "").toLowerCase(), pw = val("pw"), code = val("code").toUpperCase(); V.f.em = em;
    await fn("admin_setup", { email: em, password: pw, code }); const { error } = await sb.auth.signInWithPassword({ email: em, password: pw }); if (error) throw new Error(error.message);
    V.me = em; V.setup = false; await loadAll(); V.view = "app"; offerQp(); toast("Bienvenue dans votre console éditeur."); }),
  logout: async () => { await sb.auth.signOut(); V.view = "login"; V.data = {}; V.panel = null; V.sheet = null; V.err = ""; render(); },
  more: () => { V.sheet = "more"; render(); },
  shClose: () => { V.sheet = null; V.qp = null; render(); },
  go: d => { V.sheet = null; if (location.hash.slice(1) === d.v) render(); else location.hash = d.v; },
  goBars: d => { V.filter = d.v; if (location.hash.slice(1) === "bars") render(); else location.hash = "bars"; },
  install: async () => { if (bip) { const p = bip; bip = null; V.sheet = null; render(); p.prompt(); const r = await p.userChoice.catch(() => ({})); if (r.outcome === "accepted") lsSet("gesco-console-inst", 1); render(); return; } V.sheet = "install"; render(); },
  instHide: () => { lsSet("gesco-console-inst-hide", Date.now() + 14 * 864e5); render(); },
  qpOpen: () => { V.sheet = "qp"; V.qp = null; render(); },
  qpNew: () => { V.qp = { a: "", b: null }; render(); },
  qpLater: () => { lsSet("gesco-console-qp-later", Date.now() + 7 * 864e5); V.sheet = null; render(); },
  qpOff: () => { lsSet(QK, null); lsSet(BK, null); V.sheet = null; toast("Connexion rapide désactivée : le mot de passe sera demandé."); },
  qk: async (d, el) => { const q = V.qp; if (!q || q.wait) return; padTap(el);
    if (d.v === "del") q.a = q.a.slice(0, -1); else if (q.a.length < 4) q.a += d.v; setDots(".sheet", q.a.length);
    if (q.a.length < 4) return;
    if (q.b == null) { q.wait = 1; setTimeout(() => { q.b = q.a; q.a = ""; q.wait = 0; render(); }, 200); return; }
    if (q.a !== q.b) { shakeDots(".sheet"); q.wait = 1; setTimeout(() => { V.qp = { a: "", b: null }; toast("Les deux codes ne correspondent pas. Recommencez.", "err"); }, 450); return; }
    q.wait = 1; const salt = hx(rnd(16)); lsSet(QK, { u: V.me, s: salt, h: await pinHash(q.a, salt), n: 0 }); V.qp = null; if (!(BIO_OK && !bio())) V.sheet = null;
    toast(BIO_OK && !bio() ? "Code enregistré. Vous pouvez aussi activer l’empreinte." : "Code enregistré : il remplace le mot de passe sur cet appareil."); },
  bioOn: () => run(async () => { const cred = await navigator.credentials.create({ publicKey: { challenge: rnd(32), rp: { name: "GesCo Console" }, user: { id: rnd(16), name: V.me, displayName: "BISMO Agency" },
      pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }], authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "discouraged" }, timeout: 60000 } }).catch(() => null);
    if (!cred) throw new Error("Empreinte non enregistrée. Réessayez, ou gardez simplement le code.");
    lsSet(BK, { u: V.me, id: b64u(cred.rawId) }); V.sheet = null; toast("Empreinte activée : posez le doigt pour ouvrir la console."); }),
  lk: async (d, el) => { if (V.lkBusy) return; padTap(el); V.lk = V.lk || "";
    if (d.v === "del") V.lk = V.lk.slice(0, -1); else if (V.lk.length < 4) V.lk += d.v; setDots(".lock", V.lk.length);
    if (V.lk.length < 4) return;
    V.lkBusy = true; const p = qpin(), ok = p && await pinHash(V.lk, p.s) === p.h;
    if (ok) { p.n = 0; lsSet(QK, p); V.lkBusy = false; return unlocked(); }
    p.n = (p.n || 0) + 1; lsSet(QK, p); V.lk = ""; shakeDots(".lock"); setTimeout(() => setDots(".lock", 0), 380);
    if (p.n >= 5) { lsSet(QK, null); lsSet(BK, null); V.lkBusy = false; await sb.auth.signOut(); V.view = "login"; V.data = {}; V.err = "Trop d’essais : reconnectez-vous avec votre mot de passe."; render(); return; }
    const m = document.getElementById("lkmsg"); if (m) m.textContent = `Code incorrect · encore ${5 - p.n} essai(s)`; V.lkBusy = false; },
  bio: async () => { const b = bio(); if (!b || V.bioBusy || V.view !== "relock") return; V.bioBusy = true;
    try { await navigator.credentials.get({ publicKey: { challenge: rnd(32), allowCredentials: [{ type: "public-key", id: ub64u(b.id) }], userVerification: "required", timeout: 60000 } }); V.bioBusy = false; unlocked(); }
    catch (e) { V.bioBusy = false; const m = document.getElementById("lkmsg"); if (m) m.textContent = "Empreinte non reconnue : tapez votre code."; } },
  lkPw: () => { V.lkMode = "pw"; V.err = ""; render(); },
  lkPin: () => { V.lkMode = ""; V.lk = ""; render(); },
  lockNow: () => { V.sheet = null; lastAct = 0; lockIfIdle(); },
  reload: () => run(async () => { await loadAll(); if (V.thr) await loadMsgs(V.thr); }),
  supF: d => { V.supF = d.v; render(); },
  avF: d => { V.avF = d.v; render(); },
  avSeen: () => run(async () => { await rpc("gb_pf_feedback_seen"); await loadAll(); }),
  openThr: d => { V.thr = d.id; V.msgs = null; render(); loadMsgs(d.id).then(async () => { const t = (V.data.sup || []).find(x => x.id === d.id); if (t && supNew(t)) { await rpc("gb_pf_support_seen", { p_thread: d.id }).catch(() => {}); t.admin_seen_at = new Date().toISOString(); } render();
    const l = document.querySelector(".slog"); if (l) l.scrollTop = l.scrollHeight; if (matchMedia("(max-width:860px)").matches) document.querySelector(".supt")?.scrollIntoView({ behavior: "smooth" }); }); },
  reply: d => run(async () => { const body = d.silent ? "" : val("rep_" + d.id); if (!d.silent && !body) throw new Error("Écrivez une réponse.");
    await rpc("gb_pf_support_reply", { p_thread: d.id, p_body: body, p_close: !!d.close }); delete V.f["rep_" + d.id]; await loadAll(); await loadMsgs(d.id);
    toast(d.close ? "Discussion marquée résolue." : "Réponse envoyée : le client la voit dans l’application."); }),
  filter: d => { V.filter = d.v; render(); },
  openBar: d => { V.panel = d.id; V.f = {}; render(); },
  close: () => { V.panel = null; V.f = {}; render(); },
  subPushSet: () => run(async () => { const on = V.snap ? !!V.snap.s_push_on : !!document.getElementById("s_push_on")?.checked; await rpc("gb_pf_sub_push", { p_on: on }); await loadAll(); toast(on ? "Paiement direct proposé aux bars." : "Paiement direct désactivé : seul le transfert est proposé."); }),
  trialB: d => { const t = new Date(); t.setDate(t.getDate() + +d.v); V.f.p_plan = "essai"; V.f.p_until = t.toLocaleDateString("sv-SE"); render(); },
  trialDays: () => run(async () => { const on = V.snap ? !!V.snap.s_trial_on : !!document.getElementById("s_trial_on")?.checked, n = parseInt(val("s_trial"), 10);
    await rpc("gb_pf_trial_days", { p_days: on ? (n || 30) : null }); await loadAll(); toast(on ? `Les nouveaux bars démarreront avec ${n || 30} jours d’essai gratuit.` : "Les nouveaux bars démarreront en bêta gratuite illimitée."); }),
  addM: d => { V.f.p_until = d.v; if ((V.f.p_plan ?? (V.data.bars.find(b => b.id === V.panel) || {}).plan) === "beta") V.f.p_plan = "resto"; render(); },
  saveBar: d => run(async () => { const plan = val("p_plan"), until = val("p_until") || null; if (plan !== "beta" && !until) throw new Error("Indiquez la date de fin.");
    await rpc("gb_pf_bar_set", { p_bar: d.id, p_plan: plan, p_until: until, p_suspended: null, p_note: val("p_note") }); V.f = {}; await loadAll(); toast("Bar mis à jour."); }),
  suspend: d => run(async () => { const b = V.data.bars.find(x => x.id === d.id);
    if (d.v === "1" && !confirmTwice(d.id)) return;
    await rpc("gb_pf_suspend", { p_bar: d.id, p_on: d.v === "1", p_reason: d.v === "1" ? val("p_reason") : null }); delete V.f.p_reason; await loadAll(); if (V.thr) await loadMsgs(V.thr);
    toast(d.v === "1" ? "Accès suspendu : le bar voit le motif et peut demander la réactivation." : "Accès rétabli : la demande de réactivation est close et le bar est prévenu."); }),
  aiCheck: () => run(async () => { await rpc("gb_pf_ai_check"); toast("Vérification lancée : résultat dans quelques secondes."); await new Promise(r => setTimeout(r, 6000)); V.data.ai = await rpc("gb_pf_ai").catch(() => V.data.ai); }),
  kyc: d => run(async () => { await rpc("gb_pf_kyc", { p_bar: d.id, p_status: d.v }); await loadAll(); toast("Statut mis à jour."); }),
  alertOn: () => run(async () => { await alertSub(); await rpc("gb_pf_push_test"); await alertState(); toast("Alertes activées : une notification de test arrive dans quelques secondes."); }),
  alertOff: () => run(async () => { const reg = await navigator.serviceWorker.getRegistration(), sub = reg && await reg.pushManager.getSubscription(); if (sub) await rpc("gb_pf_push_unregister", { p_endpoint: sub.endpoint }); await alertState(); toast("Alertes arrêtées sur cet appareil."); }),
  alertTest: () => run(async () => { await rpc("gb_pf_push_test"); toast("Alerte de test envoyée."); }),
  errDone: d => run(async () => { await rpc("gb_pf_error_resolve", { p_id: d.id ? +d.id : null }); V.data.errs = await rpc("gb_pf_errors"); toast(d.id ? "Erreur marquée comme corrigée." : "Toutes les erreurs sont marquées comme corrigées."); }),
  proofOpen: d => run(async () => { const { data, error } = await sb.storage.from("preuves").createSignedUrl(d.p, 600); if (error) throw new Error("Preuve introuvable."); window.open(data.signedUrl, "_blank", "noopener"); }),
  doc: d => run(async () => { const { data, error } = await sb.storage.from("kyc").createSignedUrl(d.p, 600); if (error) throw new Error("Document introuvable."); window.open(data.signedUrl, "_blank", "noopener"); }),
  invPdf: d => run(async () => { const iv = (V.data.inv || []).find(i => i.id === d.id); const { data, error } = await sb.storage.from("factures").createSignedUrl(iv.pdf_path, 300);
    if (error) throw new Error(error.message); window.open(data.signedUrl, "_blank", "noopener"); }),
  invResend: d => run(async () => { await rpc("gb_pf_invoice_resend", { p_id: d.id }); toast("Envoi relancé."); setTimeout(() => loadAll().then(render), 4000); }),
  invMake: d => run(async () => { await rpc("gb_pf_invoice_make", { p_sub: d.id }); toast("Document en préparation."); setTimeout(() => loadAll().then(render), 4000); }),
  decide: d => run(async () => { await rpc("gb_pf_sub_decide", { p_id: d.id, p_ok: d.ok === "1", p_note: val("note_" + d.id) }); await loadAll(); toast(d.ok === "1" ? "Paiement validé : la formule est active." : "Paiement refusé."); }),
  saveContact: () => run(async () => { await rpc("gb_pf_contact", { p_phone: val("s_phone"), p_whatsapp: val("s_wa") }); await loadAll(); toast("Contact enregistré : il s’affiche sur l’écran des bars suspendus."); }),
  saveSettings: () => run(async () => { await rpc("gb_pf_settings", { p_holder: val("s_holder"), p_om: val("s_om").replace(/\D/g, ""), p_mtn: val("s_mtn").replace(/\D/g, ""), p_om_tpl: val("s_omt"), p_mtn_tpl: val("s_mtnt") }); await loadAll(); toast("Réglages enregistrés."); }),
  changePw: () => run(async () => { const p = val("s_pw"); if (p.length < 10) throw new Error("10 caractères minimum."); const { error } = await sb.auth.updateUser({ password: p }); if (error) throw new Error(error.message); toast("Mot de passe changé."); }),
  theme: () => { const r = document.documentElement; r.dataset.theme = isDark() ? "light" : "dark"; try { localStorage.setItem("gesco-console-theme", r.dataset.theme); } catch (e) {} themeMeta(); render(); }
};
const val = id => { if (V.snap && id in V.snap) return String(V.snap[id]).trim(); const e = document.getElementById(id); return e ? e.value.trim() : ""; };
let armed = null; function confirmTwice(id) { if (armed === id) { armed = null; return true; } armed = id; toast("Touchez encore « Suspendre l’accès » pour confirmer : toute l’équipe du bar sera bloquée.", "err"); setTimeout(() => { if (armed === id) armed = null; }, 6000); return false; }
document.addEventListener("click", e => { const el = e.target.closest("[data-a]"); if (!el) return; if (el.dataset.self && e.target !== el) return; e.preventDefault(); const f = A[el.dataset.a]; if (f) f({ ...el.dataset }, el); });
document.addEventListener("input", e => { if (e.target.id === "q") { V.q = e.target.value; clearTimeout(window.__q); window.__q = setTimeout(render, 150); } if (e.target.id === "p_plan" || e.target.id === "p_until" || e.target.id === "p_note" || e.target.id.startsWith("rep_")) V.f[e.target.id] = e.target.value; });
document.addEventListener("change", e => { if (e.target.id === "p_plan") { V.f.p_plan = e.target.value; render(); } });
document.addEventListener("keydown", e => { const typing = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName), key = k => document.querySelector(`.kp [data-v="${k}"]`);
  const padAct = V.view === "relock" && qpin() && V.lkMode !== "pw" ? "lk" : V.sheet === "qp" && V.qp ? "qk" : null;
  if (padAct && !typing && (/^\d$/.test(e.key) || e.key === "Backspace")) { e.preventDefault(); const v = e.key === "Backspace" ? "del" : e.key; A[padAct]({ v }, key(v)); return; }
  if (e.key === "Escape" && V.sheet) { A.shClose(); return; }
  if (e.key === "Enter" && V.view === "relock") { e.preventDefault(); A.unlock(); return; }
  if (e.key === "Enter" && V.view === "login") { e.preventDefault(); A[V.setup && V.f.mode !== "login" ? "setup" : "login"](); } if (e.key === "Escape" && V.panel) A.close(); });
addEventListener("hashchange", () => { V.tab = location.hash.slice(1) || "apercu"; V.panel = null; V.sheet = null; render(); scrollTo(0, 0); });
try { const t = localStorage.getItem("gesco-console-theme"); if (t) document.documentElement.dataset.theme = t; } catch (e) {}
function themeMeta() { const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = isDark() ? "#060b09" : "#f2f6f4"; } themeMeta();
