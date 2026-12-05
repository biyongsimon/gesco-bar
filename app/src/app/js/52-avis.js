/* ═══════════════ Avis sur le logiciel ═══════════════ */
const AV_T = [["simple", "Facile à utiliser"], ["rapide", "Fait gagner du temps"], ["fiable", "Caisse plus fiable"], ["utile", "Très utile au bar"], ["manque", "Il manque une fonction"], ["bug", "J’ai eu un bug"], ["lent", "C’est lent"], ["prix", "Le prix"], ["autre", "Autre"]];
const AV_L = ["", "Très déçu", "Pas satisfait", "Correct", "Satisfait", "Excellent !"];
A.avis = () => { V.menu = false; V.av = { r: 0, t: [] }; V.f.av_msg = ""; V.modal = { type: "avis" }; render(); };
A.avStar = d => { V.av.r = +d.v; render(); };
A.avTopic = d => { const t = V.av.t, i = t.indexOf(d.v); i < 0 ? t.push(d.v) : t.splice(i, 1); render(); };
A.avSend = () => run(async () => { if (!V.av.r) throw bizErr("Touchez une étoile pour donner votre note.");
  await call("gb_feedback_send", { p_rating: V.av.r, p_topics: V.av.t, p_message: (V.f.av_msg || "").trim() }); V.av.done = true; LS.set("gesco-avis-" + S.me.id, Date.now()); });
function vAvis() { const a = V.av || { r: 0, t: [] };
  if (a.done) return `<div class="stack" style="text-align:center;padding:10px 0"><div class="av-ok">${ico("check")}</div><h2 style="margin:0">Merci ${esc(S.me.name)} !</h2>
    <p class="mu" style="margin:0">Votre avis est arrivé chez BISMO Agency. Il nous aide à améliorer GesCo Bar pour vous et pour tous les bars.</p><button class="btn wide" data-a="close">Fermer</button></div>`;
  return `<div class="stack"><div class="between hhead"><div style="min-width:0"><h2 style="margin:0">Votre avis compte</h2><span class="mu">Que pensez-vous de GesCo Bar ?</span></div><button class="ib" data-a="close" aria-label="Fermer">${ico("x")}</button></div>
    <div class="stars" role="radiogroup" aria-label="Note">${[1, 2, 3, 4, 5].map(n => `<button class="star ${n <= a.r ? "on" : ""}" data-a="avStar" data-v="${n}" role="radio" aria-checked="${n === a.r}" aria-label="${n} étoile${n > 1 ? "s" : ""}"><svg viewBox="0 0 24 24"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"/></svg></button>`).join("")}</div>
    <p class="av-lbl">${a.r ? AV_L[a.r] : "Touchez une étoile"}</p>
    <div><span class="mu" style="font-size:13px;font-weight:700">Ce qui compte pour vous (facultatif)</span><div class="chips" style="margin-top:6px">${AV_T.map(([k, l]) => `<button class="chip pick ${a.t.includes(k) ? "on" : ""}" data-a="avTopic" data-v="${k}" aria-pressed="${a.t.includes(k)}">${l}</button>`).join("")}</div></div>
    <label class="f" for="av_msg">Votre message (facultatif)<textarea id="av_msg" data-k="av_msg" rows="3" maxlength="2000" placeholder="Ce que vous aimez, ce qui vous gêne, ce que vous aimeriez avoir…">${esc(V.f.av_msg || "")}</textarea></label>
    <button class="btn wide" data-a="avSend" ${V.busy ? "disabled" : ""}>${ico("send")} Envoyer mon avis</button>
    <span class="mu" style="font-size:12px;text-align:center">Votre avis est lu par BISMO Agency, pas par votre patron.</span></div>`; }
/* Invitation à donner son avis : après 2 semaines d'utilisation, puis tous les 2 mois (« Plus tard » = 3 jours). */
const DAY = 864e5;
function avisCheck() { try {
  if (!S || !S.me || V.screen !== "app" || V.locked || V.modal || V.menu) return;
  const id = S.me.id, first = LS.get("gesco-first-" + id, 0); if (!first) { LS.set("gesco-first-" + id, Date.now()); return; }
  const given = LS.get("gesco-avis-" + id, 0), later = LS.get("gesco-avis-later-" + id, 0), now = Date.now();
  if (now - first < 14 * DAY || now < later || (given && now - given < 60 * DAY)) return;
  V.modal = { type: "avisAsk" }; render(); } catch (e) {} }
setInterval(avisCheck, 30 * 60000);
A.avisLater = d => { LS.set("gesco-avis-later-" + S.me.id, Date.now() + (d.v === "no" ? 60 : 3) * DAY); V.modal = null; render(); if (d.v === "no") toast("C’est noté. Vous pouvez toujours donner votre avis depuis le menu."); };
A.avisGo = () => { LS.set("gesco-avis-later-" + S.me.id, Date.now() + 3 * DAY); A.avis(); };
function vAvisAsk() { const days = Math.max(14, Math.floor((Date.now() - LS.get("gesco-first-" + S.me.id, Date.now())) / DAY));
  return `<div class="stack" style="text-align:center"><div class="av-ask">${[1, 2, 3, 4, 5].map(i => `<svg viewBox="0 0 24 24" style="--i:${i}"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"/></svg>`).join("")}</div>
    <h2 style="margin:0">${esc(S.me.name)}, votre avis nous intéresse !</h2>
    <p class="mu" style="margin:0">Cela fait ${days} jours que vous utilisez GesCo Bar. En une minute, dites-nous ce qui vous plaît et ce qu’il faut améliorer.</p>
    <button class="btn wide" data-a="avisGo">${ico("star")} Donner mon avis</button>
    <div class="row" style="justify-content:center"><button class="btn ghost sm" data-a="avisLater" data-v="later">Plus tard</button><button class="btn ghost sm" data-a="avisLater" data-v="no">Non merci</button></div></div>`; }
