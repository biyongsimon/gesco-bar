/* ═══════════════ WhatsApp de GesCo : relier son WhatsApp (PDG dans Réglages, directeur dans Mon espace) ═══════════════ */
// Preuve : la personne envoie elle-même « GESCO 123456 » depuis son WhatsApp au numéro de GesCo (fonction gesco-whatsapp,
// migration 044). Ensuite : bilan du lundi, alertes du matin, questions sur le bar. La carte n'apparaît que quand
// BISMO Agency a mis l'agent en service (platform_config.wa_on).
A.waLoad = async () => { if (V.waBusy || !isMgr()) return; V.waBusy = true;
  try { V.wa = await B.rpc("gb_wa_status", {}); } catch (e) { V.wa = { err: e.message }; } V.waBusy = false; render(); };
const waNum = n => /^237\d{9}$/.test(n || "") ? `+237 ${n.slice(3, 6)} ${n.slice(6, 8)} ${n.slice(8, 10)} ${n.slice(10)}` : "+" + (n || "");
function waCard() {
  if (!isMgr()) return "";
  if (!V.wa) { setTimeout(A.waLoad, 0); return ""; }
  const w = V.wa; if (!w.actif) return "";
  if (w.formule === false) return lockCard(2, "WhatsApp de GesCo", "Recevez le bilan du lundi et les alertes importantes sur WhatsApp, et posez vos questions sur le bar à tout moment : ventes, stock à commander, serveuses à vérifier.");
  if (w.lie) return `<div class="card stack"><div class="between"><h3 style="margin:0">WhatsApp</h3><span class="pill ok">Relié</span></div>
    <p class="mu" style="margin:0">Votre WhatsApp ${esc(w.numero)} reçoit le bilan du lundi et les alertes importantes. Écrivez au WhatsApp de GesCo pour poser vos questions : « ventes d’aujourd’hui ? », « quoi commander ? ».</p>
    <label class="li" style="cursor:pointer"><input type="checkbox" data-a="waNotify" ${w.alertes ? "checked" : ""}> <span class="grow">Recevoir le bilan et les alertes sur WhatsApp</span></label>
    <div class="row"><a class="btn soft grow" target="_blank" rel="noopener" href="https://wa.me/${esc(w.numero_gesco)}">Écrire à GesCo</a><button class="btn ghost" data-a="waUnlink">Délier</button></div></div>`;
  const c = V.waCode;
  return `<div class="card stack"><h3 style="margin:0">WhatsApp</h3>
    <p class="mu" style="margin:0">Recevez le bilan du lundi et les alertes importantes sur WhatsApp, et posez vos questions sur le bar à tout moment (ventes, stock à commander, serveuses à vérifier). Les réponses viennent uniquement des chiffres de GesCo.</p>
    ${c ? `<div class="sub stack" style="text-align:center"><span class="mu">Envoyez ce message depuis votre WhatsApp, dans les 30 minutes :</span>
        <b class="num" style="font-size:24px;letter-spacing:2px">${esc(c.texte)}</b>
        <a class="btn" target="_blank" rel="noopener" href="https://wa.me/${esc(c.numero)}?text=${encodeURIComponent(c.texte)}">Ouvrir WhatsApp avec le message</a>
        <span class="mu" style="font-size:13px">Numéro de GesCo : ${esc(waNum(c.numero))}. Une fois le message envoyé, vous recevez une confirmation sur WhatsApp.</span>
        <button class="btn soft" data-a="waCheck">J’ai envoyé le message : vérifier</button></div>`
      : `<button class="btn" data-a="waStart">Relier mon WhatsApp</button>`}</div>`;
}
A.waStart = () => run(async () => { V.waCode = await B.rpc("gb_wa_link_start", {}); render(); });
A.waCheck = () => run(async () => { V.wa = await B.rpc("gb_wa_status", {}); if (V.wa.lie) { V.waCode = null; toast("WhatsApp relié."); } else toast("Pas encore reçu. Envoyez le message tel quel, puis réessayez dans un instant."); });
A.waNotify = () => run(async () => { await B.rpc("gb_wa_settings", { p_notify: !V.wa.alertes }); V.wa.alertes = !V.wa.alertes; toast(V.wa.alertes ? "Bilan et alertes sur WhatsApp : activés." : "Bilan et alertes sur WhatsApp : coupés."); });
A.waUnlink = () => run(async () => { await B.rpc("gb_wa_settings", { p_unlink: true }); V.wa = null; V.waCode = null; toast("WhatsApp délié."); });
