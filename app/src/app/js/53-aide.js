/* ═══════════════ Aide : assistant IA + BISMO Agency ═══════════════ */
const helpKey = () => "gesco-help-" + (S && S.me ? S.me.id : "anon");
const helpTok = () => { let t = LS.get("gesco-help-tok", ""); if (!t || t.length < 16) { t = uuid().replace(/-/g, "") + uuid().replace(/-/g, ""); LS.set("gesco-help-tok", t); } return t; };
const HELP_SUG = { serveuse: ["Comment envoyer une commande à la caisse ?", "Le client veut payer par Mobile Money", "J’ai oublié mon PIN"], caisse: ["Comment rendre la monnaie avec un bon ?", "Comment clôturer la journée ?", "Comment faire l’inventaire ?"],
  directeur: ["Comment publier le planning ?", "Comment ajouter une serveuse ?", "Une serveuse a oublié son PIN"], pdg: ["Comment payer mon abonnement ?", "Comment payer les salaires ?", "Comment configurer le QR de paiement ?"],
  anon: ["Comment installer l’application ?", "Je n’arrive pas à me connecter", "Comment créer mon bar ?"] };
A.help = async () => { V.menu = false; V.help = { msgs: LS.get(helpKey() + "-cache", []), thread: LS.get(helpKey(), null), status: LS.get(helpKey() + "-st", null), sending: false }; V.modal = { type: "help" }; render(); helpScroll();
  try { const r = await B.assistHistory(V.help.thread, helpTok()); if (V.help && r.thread) { V.help.msgs = r.messages; V.help.status = r.status; helpSave(r); render(); helpScroll(); } } catch (e) {} helpPoll(); };
const helpSave = r => { LS.set(helpKey(), r.thread); LS.set(helpKey() + "-st", r.status); LS.set(helpKey() + "-cache", (r.messages || []).slice(-40)); };
const helpScroll = () => setTimeout(() => { const e = document.getElementById("hlog"); if (e) e.scrollTop = e.scrollHeight; }, 30);
function helpPoll() { clearInterval(window.__hp); window.__hp = setInterval(async () => { if (!V.help || !V.modal || V.modal.type !== "help") return clearInterval(window.__hp);
  if (V.help.status !== "transmis" || V.help.sending) return; try { const r = await B.assistHistory(V.help.thread, helpTok()); if (r.messages && r.messages.length !== V.help.msgs.length) { V.help.msgs = r.messages; V.help.status = r.status; helpSave(r); render(); helpScroll(); } } catch (e) {} }, 8000); }
A.helpSend = async d => { const h = V.help; if (!h || h.sending) return; const m = String(d && d.q || V.f.hq || "").trim(); if (!m) return;
  V.f.hq = ""; h.sending = true; h.msgs = [...h.msgs, { sender: "client", body: m, created_at: new Date().toISOString() }]; render(); helpScroll();
  try { const r = await B.assist(m, h.thread, helpTok()); h.thread = r.thread; h.status = r.status; h.msgs = r.messages; helpSave(r); if (r.status === "transmis") helpPoll(); }
  catch (e) { h.msgs = [...h.msgs, { sender: "ia", body: "⚠ " + (e.message || "Assistant indisponible."), created_at: new Date().toISOString(), err: 1 }]; }
  h.sending = false; render(); helpScroll();
  // le curseur ne revient dans la saisie que sur ordinateur : sur téléphone, il ferait surgir le clavier tout seul
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) { const i = document.getElementById("hq"); if (i) i.focus({ preventScroll: true }); } };
A.helpNew = () => { LS.del(helpKey()); LS.del(helpKey() + "-st"); LS.del(helpKey() + "-cache"); V.help = { msgs: [], thread: null, status: null, sending: false }; render(); };
// Réponse de l'assistant : texte échappé, puis gras **…**, listes « - » / « 1. » et retours à la ligne (rien d'autre n'est interprété)
const helpMd = b => esc(String(b || "")).replace(/\*\*([^*\n]{1,120})\*\*/g, "<b>$1</b>").replace(/(^|\n)\s*[-*•]\s+/g, "$1• ").replace(/(^|\n)#{1,4}\s*/g, "$1").replace(/\*\*/g, "").replace(/\n{3,}/g, "\n\n").replace(/\n/g, "<br>");
function vHelp() { const h = V.help || { msgs: [] }, sug = HELP_SUG[S && S.me ? ROLE() : "anon"] || HELP_SUG.anon;
  const who = { client: "", ia: "Assistant GesCo", bismo: "BISMO Agency" };
  return `<div class="helpbox"><div class="between hhead"><div class="row" style="gap:10px;flex-wrap:nowrap;min-width:0"><span class="hav">${ico("help")}</span><div><h2 style="margin:0">Aide GesCo Bar</h2><span class="mu">${h.status === "transmis" ? "Transmis à BISMO Agency · réponse ici même" : "Assistant disponible 24 h/24"}</span></div></div><button class="ib" data-a="close" aria-label="Fermer l’aide">${ico("x")}</button></div>
    <div class="hlog" id="hlog" aria-live="polite">${h.msgs.length ? "" : `<div class="hmsg ia"><small>Assistant GesCo</small>Bonjour${S && S.me ? " " + esc(S.me.name) : ""} ! Posez votre question sur l’application : je réponds tout de suite. Si besoin, je transmets à l’équipe BISMO Agency.</div>`}
      ${h.msgs.map(m => `<div class="hmsg ${m.sender}${m.err ? " err" : ""}">${who[m.sender] ? `<small>${who[m.sender]}</small>` : ""}${helpMd(m.body)}</div>`).join("")}
      ${h.sending ? `<div class="hmsg ia typing"><i></i><i></i><i></i></div>` : ""}</div>
    ${h.msgs.length ? "" : `<div class="chips">${sug.map(q => `<button class="chip pick" data-a="helpSend" data-q="${esc(q)}">${esc(q)}</button>`).join("")}</div>`}
    <div class="row hin"><input id="hq" data-k="hq" data-enter="helpSend" value="${val("hq")}" placeholder="Écrivez votre question…" maxlength="1500" autocomplete="off" aria-label="Votre question"><button class="btn" data-a="helpSend" ${h.sending ? "disabled" : ""} aria-label="Envoyer">${ico("send")}</button></div>
    <div class="between"><span class="mu" style="font-size:12px">Ne partagez jamais votre PIN ni votre code secret Mobile Money.</span>${h.msgs.length ? `<button class="lnk" data-a="helpNew">Nouvelle discussion</button>` : ""}</div></div>`; }
// Bar suspendu : motif, demande de réactivation avec preuves (PDG, directeur), contact direct BISMO Agency
function reactLoad() { if (V.reactBusy) return; V.reactBusy = 1; B.rpc("gb_reactivation_state").then(r => { V.react = r; render(); }).catch(() => {}).finally(() => { V.reactBusy = 0; }); }
setInterval(() => { if (V.screen === "app" && S && barBlock() === "suspendu" && document.visibilityState === "visible") reactLoad(); }, 20000);
function reactCard() {
  const r = V.react || {}, t = r.thread, open = t && t.status !== "resolu", files = window.__reF || [], P = S.platform || {}, ph = r.phone || P.phone, wa = r.whatsapp || P.whatsapp;
  const who = { client: "Vous", bismo: "BISMO Agency", ia: "Assistant" }, when = x => new Date(x).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const contact = ph || wa ? `<div class="row" style="justify-content:center">${ph ? `<a class="btn soft" href="tel:+237${esc(String(ph).replace(/^237/, ""))}">${ico("phone")} Appeler ${fmtTel(String(ph).replace(/^237/, ""))}</a>` : ""}${wa ? `<a class="btn soft" target="_blank" rel="noopener" href="https://wa.me/${esc(wa)}?text=${encodeURIComponent("Bonjour BISMO Agency, notre bar " + S.bar.name + " (code " + S.bar.code + ") est suspendu sur GesCo Bar. Nous demandons sa réactivation.")}">WhatsApp</a>` : ""}</div>` : "";
  if (!isMgr()) return `<div class="card stack" style="text-align:left;width:100%"><b>Pour rétablir l’accès</b><p class="mu" style="margin:0">Prévenez votre PDG ou votre directeur : il envoie la demande de réactivation à BISMO Agency depuis cet écran, avec les preuves.</p></div>`;
  return `<div class="card stack" style="text-align:left;width:100%">
    <div class="between"><b>Demande de réactivation</b>${t ? `<span class="pill ${open ? "warn" : "ok"}">${open ? "Transmise à BISMO Agency" : "Traitée"}</span>` : ""}</div>
    ${t ? `<div class="stack" style="gap:8px;max-height:40vh;overflow:auto">${t.messages.map(m => `<div class="hmsg ${m.sender === "client" ? "client" : "bismo"}"><small>${who[m.sender] || m.sender} · ${when(m.at)}</small>${esc(m.body).replace(/\n/g, "<br>")}${(m.files || []).length ? `<div class="row" style="margin-top:6px;gap:6px">${m.files.map((f, i) => `<button class="btn ghost sm" data-a="reactFile" data-p="${esc(f)}">📎 ${/\.pdf$/i.test(f) ? "PDF" : "Photo"} ${i + 1}</button>`).join("")}</div>` : ""}</div>`).join("")}</div>` : `<p class="mu" style="margin:0">Expliquez la situation (paiement effectué, erreur, changement de propriétaire…) et joignez vos preuves : capture du SMS de paiement, reçu, document. BISMO Agency vous répond ici même.</p>`}
    <label class="f" for="re_msg">${t ? "Ajouter un message" : "Votre message"}<textarea id="re_msg" data-k="re_msg" rows="3" maxlength="2000" placeholder="Ex. Nous avons payé l’abonnement le 24/11 par Orange Money, voici la capture du SMS.">${esc(V.f.re_msg || "")}</textarea></label>
    <label class="f" for="re_files">Preuves : photos ou PDF (5 au maximum, 5 Mo chacun)<input id="re_files" type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf"></label>
    ${files.length ? `<div class="row" style="gap:6px">${files.map((f, i) => `<span class="pill">${esc(f.name.length > 22 ? f.name.slice(0, 20) + "…" : f.name)} <button class="lnk" data-a="reactRm" data-i="${i}" aria-label="Retirer">✕</button></span>`).join("")}</div>` : ""}
    ${t ? "" : `<label class="f" for="re_ct">Votre numéro WhatsApp (pour être rappelé)<input id="re_ct" data-k="re_ct" inputmode="tel" value="${esc(V.f.re_ct || "")}" placeholder="6XX XX XX XX"></label>`}
    <button class="btn wide" data-a="reactSend" ${V.busy ? "disabled" : ""}>${t ? "Envoyer à BISMO Agency" : "Demander la réactivation"}</button>
    ${contact ? `<p class="mu" style="margin:0;text-align:center">Ou contactez directement BISMO Agency :</p>${contact}` : ""}</div>`;
}
document.addEventListener("change", e => { if (e.target && e.target.id === "re_files") { const add = Array.from(e.target.files || []);
  const all = (window.__reF || []).concat(add); if (all.length > 5) toast("5 fichiers au maximum : les premiers sont gardés.", "err"); window.__reF = all.slice(0, 5); render(); } });
A.reactRm = d => { (window.__reF || []).splice(+d.i, 1); render(); };
A.reactFile = d => run(async () => { const u = await B.proofUrl(d.p); if (!u) throw bizErr("Aperçu indisponible ici."); window.open(u, "_blank", "noopener"); });
A.reactSend = () => run(async () => { const files = window.__reF || [], msg = (V.f.re_msg || "").trim();
  if (!msg && !files.length) throw bizErr("Écrivez un message ou ajoutez au moins une preuve.");
  for (const f of files) { if (f.size > 5242880) throw bizErr(`« ${f.name} » est trop lourd (5 Mo maximum).`); if (!/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(f.type)) throw bizErr(`« ${f.name} » : photo (JPG, PNG, WebP) ou PDF uniquement.`); }
  const paths = []; for (let i = 0; i < files.length; i++) paths.push(await B.uploadReact(files[i], i));
  await B.rpc("gb_reactivation_send", { p_message: msg, p_files: paths, p_contact: (V.f.re_ct || "").trim() || null });
  V.f.re_msg = ""; window.__reF = []; const fi = document.getElementById("re_files"); if (fi) fi.value = "";
  toast("Demande envoyée à BISMO Agency : la réponse s’affichera ici."); reactLoad(); });
