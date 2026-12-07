/* ═══════════════ Abonnement (directeur, PDG) ═══════════════ */
const PLANS = {
  bar: ["Snack-Bar", 10000, ["Pour un snack-bar qui sert des boissons, sans cuisine", "1 caisse et jusqu’à 5 serveuses (pas de directeur)", "Tickets, caisse, bons de reliquat, QR de paiement", "Addition et reçu imprimés par la caisse (imprimante 58 mm)", "Stock, inventaire, bon de commande PDF", "Clôture de journée, ventes et versements par serveuse", "Ardoise, emballages consignés, planning, présences"], "Boissons"],
  resto: ["Snack-Restaurant", 20000, ["Pour un snack qui sert aussi à manger", "Tout Snack-Bar, plus :", "Cuisine : écran des bons, 2 cuisiniers, argent du marché", "2 caisses, 10 serveuses et 1 directeur", "Contrôle anti-vol : anomalies et score de chaque serveuse", "Bilan intelligent du lundi et agent WhatsApp", "Bon de livraison en photo, plusieurs établissements sur un écran", "Paie, compta du mois, paiement par numéro, recettes au gramme"], "Boissons + cuisine"],
  lounge: ["Lounge", 35000, ["Pour un lounge ou une boîte de nuit", "Tout Snack-Restaurant, plus :", "Équipe illimitée", "Prix de nuit, réservations VIP avec minimum", "Entrées payantes à la porte, bouteilles gardées", "Écran mural pour le cuisinier, assistance prioritaire"], "Boissons + cuisine + nuit"]
};
const PLAN_NAMES = { simple: "Snack Simple (ancienne formule)", premium: "Snack Premium (ancienne formule)", gold: "Snack Gold (ancienne formule)" };
const planName = k => (PLANS[k] || [PLAN_NAMES[k] || "Formule"])[0];
const planDef = b => b.kitchen_raw || b.kitchen_on ? "resto" : "bar";
A.aboPick = d => { V.f.ab_p = d.v; A.go({ v: "abo" }); };
const fmtTel = n => String(n || "").replace(/^(\d{3})(\d{2})(\d{2})(\d{2})$/, "$1 $2 $3 $4");
function planState() { const b = S.bar, now = Date.now(), until = b.plan_until ? new Date(b.plan_until + "T23:59:59") : null, trial = b.plan_trial_until ? new Date(b.plan_trial_until) : null;
  const days = until ? Math.ceil((until - now) / 864e5) : null;
  if (b.plan === "essai" && until && !(trial && trial > now)) return until > now ? { k: "essai", name: "Essai gratuit", days, until, ok: true, essai: true } : { k: "essai", name: "Essai gratuit", days, until, expired: true, essai: true };
  const known = k => !!(PLANS[k] || PLAN_NAMES[k]);
  if (known(b.plan) && until && until > now) return { k: b.plan, name: planName(b.plan), days, until, ok: true, trial: trial && trial > now ? trial : null };
  if (trial && trial > now) return { k: b.trial_plan, name: planName(b.trial_plan), trial, ok: true, provisional: true };
  if (known(b.plan) && until) return { k: b.plan, name: planName(b.plan), days, until, expired: true };
  return { k: "beta", name: "Version bêta gratuite", ok: true, beta: true }; }
function vAbo() {
  const b = S.bar, ps = planState(), pl = V.f.ab_p || (PLANS[ps.k] ? ps.k : planDef(b)), tp = b.sub_test_price || 0, mo = tp ? 1 : +(V.f.ab_m || 1), price = PLANS[pl][1], total = tp || price * (mo === 12 ? 10 : mo), meth = V.f.ab_o || "orange";
  const P = S.platform || {}, num0 = meth === "orange" ? P.om_number : P.mtn_number, tpl = meth === "orange" ? P.om_tpl : P.mtn_tpl, ref = "GB-" + b.code;
  const dial = tpl ? tpl.replace("{numero}", num0).replace("{montant}", total) : meth === "orange" ? "#150#" : "*126#";
  const pend = (S.subs || []).find(x => x.status === "en_attente"), SST = { en_attente: ["warn", "En vérification"], validee: ["ok", "Validé"], refusee: ["bad", "Refusé"], echouee: ["", "Non abouti"] };
  const direct = !!P.sub_push, mode = direct ? (tp ? "direct" : V.f.ab_mode || "direct") : "transfert", sp = V.subPay && V.subPay.status === "en_attente" ? V.subPay : null;
  const head = ps.essai ? (ps.expired ? `Terminé le ${ps.until.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}` : `Toutes les fonctions offertes jusqu’au ${ps.until.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}`) : ps.provisional ? `Activée provisoirement jusqu’au ${ps.trial.toLocaleString("fr-FR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}` : ps.until ? `${ps.expired ? "Expirée depuis le" : "Valable jusqu’au"} ${ps.until.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}` : "Profitez de toutes les fonctions pendant la bêta";
  const cp = (v, l) => `<button class="btn soft sm" data-a="copy" data-txt="${esc(String(v))}">Copier ${l}</button>`;
  return `<div class="stack">
    <div class="hero-pdg"><div style="min-width:0"><span class="eyebrow">Votre formule</span><h2>${esc(ps.name)}</h2><p>${head}</p></div>${ps.days != null && !ps.expired ? `<div class="hero-num"><span>Jours restants</span><b class="num">${ps.days}</b></div>` : ""}</div>
    ${barBlock() === "expire" ? `<div class="note bad"><b>L’application est bloquée pour toute l’équipe.</b> ${ps.essai ? "Choisissez votre formule" : "Renouvelez"} ci-dessous : elle se rouvre immédiatement pendant la vérification du paiement.</div>` : ""}
    ${ps.essai && !ps.expired ? `<div class="note ${ps.days <= 7 ? "warn" : "info"}"><b>${ps.days <= 7 ? `Votre essai gratuit se termine dans ${ps.days} jour(s).` : "Vous profitez de l’essai gratuit."}</b> Choisissez dès maintenant la formule qui vous convient : vos jours d’essai restants sont conservés, l’abonnement commence à la fin de l’essai.</div>` : ""}
    ${ps.essai && ps.expired ? `<div class="note bad"><b>Votre essai gratuit est terminé.</b> Merci d’avoir testé GesCo Bar ! Choisissez votre formule ci-dessous pour continuer : toutes vos données sont conservées.</div>` : ps.essai ? "" : ps.expired ? `<div class="note bad"><b>Abonnement expiré.</b> Renouvelez-le ci-dessous pour continuer sans interruption.</div>` : ps.days != null && ps.days <= 7 ? `<div class="note warn"><b>Votre abonnement se termine dans ${ps.days} jour(s).</b> Renouvelez-le en un geste ci-dessous.</div>` : ""}
    ${pend && pend.channel === "notchpay" ? `<div class="card stack paywait"><div class="pw-ic"><span class="spin"></span></div><b style="font-size:18px">Validez le paiement sur votre téléphone</b>
        <p style="margin:0">Une demande de <b>${F(pend.amount)}</b> (${planName(pend.plan)}, ${pend.months} mois) a été envoyée au <b>${fmtTel(pend.payer_phone || "")}</b>. Tapez votre <b>code secret ${pend.method === "orange" ? "Orange Money" : "MTN MoMo"}</b> pour confirmer.</p>
        <p class="mu" style="margin:0">Rien ne s’affiche ? Gardez le téléphone déverrouillé, vérifiez votre solde, puis ouvrez le menu ${pend.method === "orange" ? "Orange Money" : "MTN MoMo"} : les paiements en attente de validation y apparaissent. Votre formule s’active toute seule dès la confirmation.</p>
        <button class="btn soft" data-a="subCheck" data-id="${pend.id}">J’ai validé : vérifier maintenant</button></div>`
      : pend ? `<div class="note info"><b>Paiement en cours de vérification</b> · ${planName(pend.plan)}, ${pend.months} mois, ${F(pend.amount)}. Votre formule est déjà active : BISMO Agency confirme sous 72 h.</div>` : ""}
    ${PLAN_NAMES[ps.k] && !ps.expired ? `<div class="note info"><b>Vous gardez votre formule actuelle jusqu’à sa date de fin.</b> Au renouvellement, choisissez la formule qui correspond à votre établissement : les prix ci-dessous s’appliquent.</div>` : ""}
    <div class="plans">${Object.entries(PLANS).map(([k, [n, p, feats, tag]], i) => `<button class="plan rise ${pl === k ? "on" : ""} pl-${k}" style="--i:${i}" data-a="setF" data-k2="ab_p" data-v="${k}" aria-pressed="${pl === k}">
      ${k === "resto" ? '<span class="pill brand">Le plus choisi</span>' : ""}<span class="mu" style="font-size:12px;text-transform:uppercase;letter-spacing:.06em">${tag}</span><b>${n}</b><span class="pp num">${Fs(p)}<small> FCFA / mois</small></span><ul>${feats.map(f => `<li>${f}</li>`).join("")}</ul></button>`).join("")}</div>
    ${tier() < 9 && tierOf(pl) < tier() ? `<div class="note warn"><b>Formule plus petite que l’actuelle.</b> Les fonctions qu’elle ne comprend pas (${tierOf(pl) < 2 ? "cuisine, directeur, contrôle anti-vol, bilan, WhatsApp, bon en photo, plusieurs établissements, paie, compta, paiement par numéro" : "prix de nuit, réservations, porte, bouteilles gardées, écran mural"}) seront coupées ; vos données restent conservées.</div>` : ""}
    ${pend ? "" : `<div class="card stack paysteps"><h3>${mode === "direct" ? "Payer en un geste" : "Payer en 3 étapes"}</h3>
      ${tp ? `<div class="note warn"><b>Mode test (visible uniquement pour ce bar).</b> Le paiement sur téléphone coûte ${F(tp)} au lieu du prix normal et active 1 mois de la formule choisie. Ce mode disparaît tout seul après un paiement réussi.</div>` : `<div class="segs">${[[1, "1 mois"], [3, "3 mois"], [6, "6 mois"], [12, "12 mois · 2 offerts"]].map(([m, l]) => `<button class="${mo === m ? "on ok" : ""}" data-a="setF" data-k2="ab_m" data-v="${m}">${l}</button>`).join("")}</div>`}
      <div class="between"><span class="mu">${PLANS[pl][0]} · ${mo} mois</span><b class="num" style="font:800 26px var(--display)">${F(total)}</b></div>
      ${direct && !tp ? `<div class="segs">${[["direct", "Sur mon téléphone · recommandé"], ["transfert", "Par transfert"]].map(([k, l]) => `<button class="${mode === k ? "on ok" : ""}" data-a="setF" data-k2="ab_mode" data-v="${k}">${l}</button>`).join("")}</div>` : ""}
      ${mode === "direct" ? (() => { const ph = String(V.f.ab_ph ?? LS.get("gesco-abph-" + S.me.id, "")).replace(/\D/g, ""), op = (V.f.ab_o_pick && V.f.ab_o) || opOf(ph) || meth, guess = opOf(ph);
        return `<div class="step"><i>1</i><div class="grow stack" style="gap:8px"><b>Votre numéro Mobile Money</b>
          <input id="ab_ph" data-k="ab_ph" inputmode="tel" autocomplete="tel" maxlength="13" value="${esc(V.f.ab_ph ?? LS.get("gesco-abph-" + S.me.id, ""))}" placeholder="Ex. 6XX XX XX XX">
          <div class="segs">${[["orange", "Orange Money"], ["mtn", "MTN MoMo"]].map(([k, l]) => `<button type="button" class="${op === k ? "on " + (k === "orange" ? "warn" : "sky") : ""}" data-a="abOp" data-v="${k}" aria-pressed="${op === k}">${l}</button>`).join("")}</div>
          ${guess && guess !== op ? `<div class="note warn">Ce numéro ressemble à un numéro ${guess === "orange" ? "Orange Money" : "MTN MoMo"}. Vérifiez l’opérateur avant d’envoyer la demande.</div>` : ""}</div></div>
        <div class="step"><i>2</i><div class="grow stack" style="gap:8px"><b>Validez avec votre code secret</b>
          <button class="btn wide" data-a="subPush" ${V.busy ? "disabled" : ""}>Recevoir la demande de ${F(total)}</button>
          <p class="mu" style="margin:0">Une demande de paiement s’affiche sur ce numéro : tapez votre code secret pour confirmer. La formule s’active aussitôt, sans capture à envoyer. Personne d’autre que vous ne voit votre code secret.</p></div></div>`; })() : `
      <div class="step"><i>1</i><div class="grow stack" style="gap:8px"><b>Choisissez votre opérateur</b>
        <div class="segs">${[["orange", "Orange Money"], ["mtn", "MTN MoMo"]].map(([k, l]) => `<button class="${meth === k ? "on " + (k === "orange" ? "warn" : "sky") : ""}" data-a="setF" data-k2="ab_o" data-v="${k}">${l}</button>`).join("")}</div></div></div>
      <div class="step"><i>2</i><div class="grow stack" style="gap:8px"><b>Envoyez ${F(total)} par transfert</b>
        ${num0 ? `<div class="paybox ${meth}"><span class="mu">Numéro ${meth === "orange" ? "Orange Money" : "MTN MoMo"}</span><b class="num">${fmtTel(num0)}</b><span>${esc(P.holder_name || "")}</span>
          <span class="mu">Motif du transfert : <b>${ref}</b></span></div>
          <div class="row">${cp(num0, "le numéro")}${cp(total, "le montant")}${cp(ref, "la référence")}</div>
          <a class="btn ${meth === "orange" ? "amber" : ""} wide" href="tel:${encodeURIComponent(dial)}">Ouvrir ${meth === "orange" ? "Orange Money" : "MTN MoMo"} sur ce téléphone</a>
          <p class="mu" style="margin:0">${tpl ? "Le numéro et le montant sont déjà remplis : validez avec votre code secret." : `Choisissez « Transfert d’argent », collez le numéro ${fmtTel(num0)} et le montant ${Fs(total)}, puis validez avec votre code secret.`}</p>`
          : `<div class="note warn">Numéro de paiement bientôt disponible : contactez BISMO Agency.</div>`}</div></div>
      <div class="step"><i>3</i><div class="grow stack" style="gap:8px"><b>Envoyez la preuve</b>
        <label class="f" for="ab_ref">Référence de la transaction (dans le SMS reçu)<input id="ab_ref" data-k="ab_ref" value="${val("ab_ref")}" placeholder="Ex. MP251119.1834.A12345"></label>
        <label class="f" for="ab_file">ou capture d’écran du SMS<input id="ab_file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf"></label>
        ${window.__abFile ? `<span class="mu">Capture prête : ${esc(window.__abFile.name)}</span>` : ""}
        <button class="btn" data-a="subGo">Activer mon abonnement</button>
        <p class="mu" style="margin:0">La formule s’active tout de suite pendant 72 h, le temps que BISMO Agency confirme la réception. Le paiement à l’année vous offre 2 mois.</p></div></div>`}</div>`}
    <div class="card"><h3>Historique et reçus</h3><div class="list">${(S.subs || []).map(x => `<div class="li"><div class="grow"><b>${planName(x.plan)} · ${x.months} mois${x.is_test ? " · test" : ""}</b><div class="mu">${new Date(x.created_at).toLocaleDateString("fr-FR")} · ${x.method === "orange" ? "Orange Money" : "MTN MoMo"}${x.channel === "notchpay" ? " direct" : ""} · réf. ${esc(x.reference)}</div></div><b class="num">${F(x.amount)}</b><span class="pill ${SST[x.status][0]}">${SST[x.status][1]}</span>${(() => { const iv = (S.invoices || []).find(i => i.subscription_id === x.id);
      return iv ? `<button class="btn soft sm" data-a="invPdf" data-id="${iv.id}">${/^reçu/i.test(iv.title) ? "Reçu" : "Facture"} PDF</button>` : x.status === "validee" ? `<button class="btn soft sm" data-a="subRecu" data-id="${x.id}">Reçu</button>` : ""; })()}</div>${invLine(x)}`).join("") || '<div class="empty">Aucun paiement d’abonnement pour le moment.</div>'}</div></div></div>`;
}
A.abOp = d => { V.f.ab_ph = (document.getElementById("ab_ph") || {}).value ?? V.f.ab_ph; V.f.ab_o = d.v; V.f.ab_o_pick = 1; render(); };
A.subGo = () => run(async () => { const pl = V.f.ab_p || (PLANS[planState().k] ? planState().k : planDef(S.bar)); let proof = null; const f = window.__abFile;
  if (!f && (V.f.ab_ref || "").trim().length < 4) throw bizErr("Collez la référence du SMS ou ajoutez la capture du SMS.");
  if (f) { if (f.size > 5242880) throw bizErr("Capture trop lourde (5 Mo maximum)."); proof = await B.uploadProof(f); }
  const r = await call("gb_sub_request", { p_plan: pl, p_months: +(V.f.ab_m || 1), p_method: V.f.ab_o || "orange", p_reference: V.f.ab_ref || "", p_proof: proof });
  V.f.ab_ref = ""; window.__abFile = null; await refresh(); notify("ok", "Abonnement activé", `${planName(pl)} actif jusqu’à la confirmation de BISMO Agency (72 h).`); });
A.subPush = () => run(async () => { const pl = V.f.ab_p || (PLANS[planState().k] ? planState().k : planDef(S.bar)), mo = S.bar.sub_test_price ? 1 : +(V.f.ab_m || 1);
  const ph = String(V.f.ab_ph ?? LS.get("gesco-abph-" + S.me.id, "")).replace(/\D/g, ""), op = (V.f.ab_o_pick && V.f.ab_o) || opOf(ph) || V.f.ab_o || "orange";
  if (!/^(237)?6\d{8}$/.test(ph)) throw bizErr("Saisissez votre numéro Mobile Money : 9 chiffres commençant par 6.");
  const r = await B.subPush(pl, mo, op, ph); LS.set("gesco-abph-" + S.me.id, ph.slice(-9));
  toast("Demande envoyée : validez avec votre code secret sur le téléphone."); await refresh(); subWatch(r.id); });
A.subCheck = d => run(async () => { const s = await B.subStatus(d.id); await subDone(s.status, true); });
async function subDone(st, manual) { if (st === "en_attente") { if (manual) toast("Pas encore de confirmation de l’opérateur. Validez la demande sur votre téléphone puis réessayez."); return; }
  clearInterval(window.__subw); V.subPay = null; await refresh();
  if (st === "validee") { const ps = planState(); notify("ok", "Abonnement activé", `${ps.name} actif jusqu’au ${ps.until ? ps.until.toLocaleDateString("fr-FR") : ""}. Merci !`); }
  else toast("Le paiement n’a pas abouti (non validé ou solde insuffisant). Vous pouvez réessayer.", "err");
  render(); }
function subWatch(id) { V.subPay = { id, status: "en_attente", at: Date.now() }; clearInterval(window.__subw);
  window.__subw = setInterval(async () => { if (!V.subPay || !S) return clearInterval(window.__subw);
    if (Date.now() - V.subPay.at > 16 * 60000) { clearInterval(window.__subw); return; }
    try { const s = await B.subStatus(id); if (s.status !== "en_attente") await subDone(s.status); } catch (e) {} }, 5000); }
A.subRecu = d => { V.modal = { type: "subRecu", id: d.id }; render(); };
const INV_ST = { envoye: ["ok", "Envoyé par e-mail"], en_attente: ["warn", "Envoi en cours"], envoi: ["warn", "Envoi en cours"], sans_cle: ["", "Disponible ici (envoi par e-mail bientôt activé)"], sans_adresse: ["", "Disponible ici (aucune adresse e-mail)"], echec: ["warn", "Envoi par e-mail à reprendre"] };
function invLine(x) { const iv = (S.invoices || []).find(i => i.subscription_id === x.id); if (!iv) return "";
  const st = INV_ST[iv.email_status] || ["", ""];
  return `<div class="mu" style="font-size:13px;margin:-4px 0 6px">${esc(iv.title)} n° <b>${esc(iv.number)}</b> · <span class="pill ${st[0]}" style="font-size:11px">${st[1]}</span>${iv.email_status === "envoye" && (iv.email_to || []).length ? ` à ${esc(iv.email_to.join(", "))}` : ""}</div>`; }
A.invPdf = d => run(async () => { const iv = (S.invoices || []).find(i => i.id === d.id); if (!iv) throw bizErr("Document introuvable.");
  if (!iv.pdf_path) throw bizErr("Le document est en préparation : réessayez dans une minute.");
  const blob = await B.invoicePdf(iv); await pdfSend({ output: () => blob }, `${iv.number}.pdf`, `${iv.title} ${iv.number} · abonnement GesCo Bar`, false); });

/* Réglages : paiement marchand (PDG) */
function payCfgCard() {
  const b = S.bar;
  return `<div class="card stack"><div class="between"><h3>Paiements Mobile Money</h3><span class="pill ${b.om_code || b.mtn_code ? "ok" : ""}">${b.om_code || b.mtn_code ? "QR actif" : "Non configuré"}</span></div>
    <p class="mu" style="margin:0">Les serveuses affichent un QR code avec le montant du ticket. Le client le scanne, son téléphone compose le code de paiement marchand et il valide avec son code secret.</p>
    <div class="row"><label class="f grow" for="pc_om">Code marchand Orange Money<input id="pc_om" inputmode="numeric" data-k="pc_om" value="${esc(V.f.pc_om ?? (b.om_code || ""))}" placeholder="Ex. 123456"></label>
    <label class="f grow" for="pc_mtn">Code marchand MTN MoMo<input id="pc_mtn" inputmode="numeric" data-k="pc_mtn" value="${esc(V.f.pc_mtn ?? (b.mtn_code || ""))}" placeholder="Ex. 654321"></label></div>
    <details><summary class="mu">Codes USSD utilisés (à vérifier auprès de votre opérateur)</summary><div class="stack" style="margin-top:8px">
      <label class="f" for="pc_omu">Modèle Orange Money<input id="pc_omu" data-k="pc_omu" value="${esc(V.f.pc_omu ?? b.om_ussd ?? "")}"></label>
      <label class="f" for="pc_mtnu">Modèle MTN MoMo<input id="pc_mtnu" data-k="pc_mtnu" value="${esc(V.f.pc_mtnu ?? b.mtn_ussd ?? "")}"></label>
      <span class="mu">{code} est remplacé par votre code marchand et {montant} par le total du ticket.</span></div></details>
    <h3 style="margin-top:6px">Paiement par numéro du client</h3>
    ${tier() < 2 ? `<div class="note info">Le paiement par numéro et le QR qui se valide tout seul sont inclus à partir de la formule <b>Snack-Restaurant</b>. Avec Snack-Bar, le QR code marchand ci-dessus fonctionne normalement.</div>` : ""}
    <p class="mu" style="margin:0">Pour envoyer la demande directement sur le téléphone du client, ouvrez un compte marchand Notch Pay (notchpay.co), faites-le valider, puis collez ici votre clé publique. Elle reste sur le serveur, les employés ne la voient jamais.</p>
    <label class="f" for="pc_key">Clé publique Notch Pay<input id="pc_key" type="password" autocomplete="off" data-k="pc_key" value="${val("pc_key")}" placeholder="${b.push_raw ? "Clé enregistrée · laisser vide pour la garder" : "pk.xxxxxxxx"}"></label>
    <div class="row"><button class="btn grow" data-a="payCfg">Enregistrer les paiements</button>${b.push_raw ? `<button class="btn ghost sm" data-a="payKeyDel">Retirer la clé</button>` : ""}</div></div>`;
}
const payCfgSave = key => run(async () => { const b = S.bar;
  await call("gb_pay_config", { p_om_code: V.f.pc_om ?? b.om_code ?? "", p_mtn_code: V.f.pc_mtn ?? b.mtn_code ?? "", p_om_ussd: V.f.pc_omu ?? b.om_ussd ?? "", p_mtn_ussd: V.f.pc_mtnu ?? b.mtn_ussd ?? "", p_key: key });
  ["pc_om", "pc_mtn", "pc_omu", "pc_mtnu", "pc_key"].forEach(k => delete V.f[k]); toast("Paiements enregistrés."); await refresh(); });
A.payCfg = () => payCfgSave(V.f.pc_key ? V.f.pc_key : null);
A.payKeyDel = () => payCfgSave("");

function cSettings() {
  const b = S.bar, kyc = { non_renseigne: ["", "Non renseignée"], a_verifier: ["warn", "En attente de vérification"], verifie: ["ok", "Vérifiée"], refuse: ["bad", "Refusée"] }[b.kyc_status || "non_renseigne"];
  return `<div class="stack"><div class="card stack"><div class="between"><h3>Module Cuisine</h3><span class="pill ${b.kitchen_on ? "ok" : ""}">${b.kitchen_on ? "Activé" : "Désactivé"}</span></div>
      <p class="mu" style="margin:0">Pour les bars qui servent à manger. Chaque plat commandé part sur l’écran cuisine avec la table, la serveuse et un numéro de bon. Le cuisinier le marque « Prêt » : seule la bonne serveuse est prévenue et confirme le retrait. Les ingrédients des recettes sortent du stock tout seuls. Inclus à partir de la formule Snack-Restaurant.</p>
      <p class="mu" style="margin:0">Les plats sont les produits de catégorie « Cuisine » (ou vendus au plat / à la portion). Ajoutez ensuite votre cuisinier dans Équipe avec le rôle « Cuisine ».</p>
      ${tier() < 2 ? `<button class="btn ghost" data-a="aboPick" data-v="resto">Voir la formule Snack-Restaurant</button>` : `<button class="btn ${b.kitchen_on ? "soft" : ""}" data-a="kitchenToggle">${b.kitchen_on ? "Désactiver le module Cuisine" : "Activer le module Cuisine"}</button>`}</div>
    <div class="card stack"><div class="between"><h3>Identité légale du bar</h3><span class="pill ${kyc[0]}">${kyc[1]}</span></div>
      <p class="mu" style="margin:0">Facultatif. Sert à établir vos factures d’abonnement et à vérifier que le compte appartient bien à l’entreprise. La pièce d’identité est stockée dans un espace privé, visible uniquement par le PDG de ce bar et l’éditeur du logiciel.</p>
      <div class="row"><label class="f grow" for="id_legal">Raison sociale<input id="id_legal" data-k="id_legal" value="${esc(V.f.id_legal ?? (b.legal_name || ""))}" placeholder="Ex. SNACK LE MANGUIER SARL"></label>
      <label class="f grow" for="id_niu">NIU (DGI)<input id="id_niu" data-k="id_niu" value="${esc(V.f.id_niu ?? (b.niu || ""))}" placeholder="Ex. M012345678901A" autocapitalize="characters" maxlength="16"></label></div>
      <label class="f" for="id_file">Pièce d’identité du responsable (photo ou PDF, 5 Mo max.)<input id="id_file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf"></label>
      ${window.__idFile ? `<span class="mu">Fichier prêt : ${esc(window.__idFile.name)}</span>` : b.id_doc_path ? `<span class="mu">Une pièce a déjà été transmise.</span>` : ""}
      <button class="btn" data-a="saveId">Enregistrer l’identité</button></div>
    ${payCfgCard()}
    <div class="card stack"><h3>Réglages du bar</h3><div class="row"><label class="f grow" for="b_n">Nom<input id="b_n" data-k="b_n" value="${esc(V.f.b_n ?? b.name)}"></label><label class="f grow" for="b_c">Ville et quartier<input id="b_c" data-k="b_c" value="${esc(V.f.b_c ?? (b.city || ""))}"></label></div>
      <button class="btn" data-a="saveBar">Enregistrer les réglages</button></div>
    ${optCard()}${waCard()}${printCard()}${docCard()}${remitCard()}
    <div class="card stack"><h3>Code du bar</h3><div class="code-big num">${esc(b.code)}</div><button class="btn soft" data-a="go" data-v="team">Installer l’application sur les téléphones</button></div></div>`;
}

// Options du bar : chaque fonction s'active selon le type d'établissement (snack, lounge, boîte de nuit)
const F_OPTS = [["f_ardoise", "Ardoise (crédit client)", "Des clients de confiance paient plus tard, avec un plafond. La serveuse demande, la caisse valide, vous suivez les soldes."],
  ["f_vides", "Emballages consignés (vides)", "Casiers et bouteilles vides : GesCo calcule les vides à avoir, vous les comptez, et les vides rendus partent avec le bon de commande."],
  ["f_nuit", "Prix de nuit", "À partir d’une heure choisie (jusqu’à 6 h), les boissons qui ont un prix de nuit passent à ce tarif. Le prix se règle dans Stock, boisson par boisson."],
  ["f_vip", "Réservations et tables VIP", "Tables réservées avec heure, nombre de personnes et minimum de consommation suivi en direct."],
  ["f_porte", "Entrées à la porte", "Entrées payantes vendues par la caisse : espèces dans le tiroir, Mobile Money, total au rapport de clôture."],
  ["f_garde", "Bouteilles gardées", "Une bouteille entamée est gardée au nom du client (étiquette, niveau) jusqu’à sa prochaine visite."],
  ["f_recettes", "Recettes au gramme", "Module Cuisine : ingrédients pesés par plat, sortis du stock à chaque commande. Inutile pour la plupart des snacks (les courses du marché suffisent)."]];
function optCard() {
  return `<div class="card stack"><h3>Options du bar</h3><p class="mu" style="margin:0">Activez seulement ce qui sert dans votre établissement : les écrans restent simples pour l’équipe.</p>
    <div class="list">${F_OPTS.map(([k, l, d]) => { const mt = OPT_TIER[k] || 1, lk = tier() < mt; return `<div class="li${lk ? " locked" : ""}" style="flex-wrap:wrap"><div class="grow"><b>${l}</b>${lk ? ` <span class="pill warn">${TIER_NAME[mt]}</span>` : ""}<div class="mu">${d}</div></div>${lk ? `<button class="btn ghost sm" data-a="aboPick" data-v="${mt === 2 ? "resto" : "lounge"}">Voir la formule</button>` : `<button class="btn sm ${opt(k) ? "soft" : ""}" data-a="optTog" data-k="${k}" aria-pressed="${opt(k)}">${opt(k) ? "Désactiver" : "Activer"}</button>${optExtra(k)}`}</div>`; }).join("")}</div></div>`;
}
function optExtra(k) {
  const o = S.bar.opts || {};
  if (k === "f_nuit" && opt(k)) return `<div class="row" style="width:100%;align-items:flex-end"><label class="f grow" for="nuit_h">Tarif de nuit à partir de<input id="nuit_h" type="time" data-k="nuit_h" value="${esc(V.f.nuit_h ?? o.nuit_debut ?? "22:00")}"></label><button class="btn soft sm" data-a="nuitSave">Enregistrer l’heure</button></div>${o.nuit_debut ? "" : `<div class="note warn" style="width:100%">Choisissez l’heure de début pour activer le tarif de nuit.</div>`}`;
  if (k === "f_porte" && opt(k)) { const T = V.dTar || (V.dTar = (Array.isArray(o.porte_tarifs) && o.porte_tarifs.length ? o.porte_tarifs : [{ l: "Entrée", p: 2000 }]).map(x => ({ ...x })));
    return `<div class="stack" style="width:100%;gap:6px">${T.map((t, i) => `<div class="row" style="flex-wrap:nowrap"><input style="flex:1 1 auto;min-width:0" data-a2="dt" data-i="${i}" data-f="l" id="dt_l${i}" value="${esc(t.l)}" placeholder="Ex. Entrée VIP" aria-label="Nom du tarif"><input style="flex:0 0 92px;min-width:0" id="dt_p${i}" data-a2="dt" data-i="${i}" data-f="p" type="text" inputmode="numeric" pattern="[0-9]*" value="${esc(t.p)}" aria-label="Prix"><button class="btn ghost sm" data-a="dtDel" data-i="${i}" aria-label="Retirer">×</button></div>`).join("")}
      <div class="row"><button class="btn ghost sm" data-a="dtAdd">+ Tarif</button><span class="grow"></span><button class="btn soft sm" data-a="dtSave">Enregistrer les tarifs</button></div></div>`; }
  return "";
}
A.nuitSave = () => run(async () => { S.bar.opts = await B.rpc("gb_bar_opts", { p_patch: { nuit_debut: V.f.nuit_h || "22:00" } }); delete V.f.nuit_h; toast("Heure du tarif de nuit enregistrée."); render(); });
const dtSync = () => (V.dTar || []).forEach((t, i) => { const l = document.getElementById("dt_l" + i), p = document.getElementById("dt_p" + i); if (l) t.l = l.value; if (p) t.p = Math.round(+String(p.value).replace(/\D/g, "")) || 0; });
A.dtAdd = () => { dtSync(); V.dTar.push({ l: "", p: 0 }); render(); };
A.dtDel = d => { dtSync(); V.dTar.splice(+d.i, 1); render(); };
A.dtSave = () => run(async () => { dtSync(); const T = V.dTar.filter(t => String(t.l).trim()).map(t => ({ l: String(t.l).trim().slice(0, 40), p: t.p }));
  if (!T.length) throw bizErr("Ajoutez au moins un tarif."); S.bar.opts = await B.rpc("gb_bar_opts", { p_patch: { porte_tarifs: T } }); V.dTar = null; toast("Tarifs de la porte enregistrés."); render(); });
A.optTog = d => run(async () => { const on = !opt(d.k); S.bar.opts = await B.rpc("gb_bar_opts", { p_patch: { [d.k]: on } }); toast(`${(F_OPTS.find(x => x[0] === d.k) || [, "Option"])[1]} : ${on ? "activée" : "désactivée"}.`); render(); });
// En-tête des documents PDF : logo et téléphone
function docCard() {
  const b = S.bar, o = b.opts || {}, f = window.__logoFile;
  return `<div class="card stack"><h3>Logo et en-tête des documents</h3>
    <p class="mu" style="margin:0">Le logo, le nom, la raison sociale, le NIU, la ville et ce téléphone apparaissent en haut des PDF : rapport de clôture, bon de commande.</p>
    <div class="row" style="align-items:center">${b.logo_path ? `<img src="${esc(userUrl(b.logo_path))}" alt="Logo actuel" style="width:64px;height:64px;object-fit:contain;border:1px solid var(--line);border-radius:10px;background:#fff">` : `<div class="mu" style="width:64px;height:64px;display:grid;place-items:center;border:1px dashed var(--line);border-radius:10px;font-size:12px;text-align:center">Aucun logo</div>`}
      <label class="f grow" for="logo_file">Logo (PNG, JPG ou WebP)<input id="logo_file" type="file" accept="image/png,image/jpeg,image/webp"></label></div>
    ${f ? `<span class="mu">Prêt : ${esc(f.name)}</span>` : ""}
    <div class="row"><button class="btn" data-a="logoSave" ${f ? "" : "disabled"}>Enregistrer le logo</button>${b.logo_path ? `<button class="btn ghost" data-a="logoDel">Retirer le logo</button>` : ""}</div>
    <label class="f" for="doc_tel">Téléphone affiché sur les documents<input id="doc_tel" type="tel" inputmode="tel" data-k="doc_tel" value="${esc(V.f.doc_tel ?? (o.phone || ""))}" placeholder="Ex. 6 90 00 00 00"></label>
    <button class="btn soft" data-a="docTelSave">Enregistrer le téléphone</button>
    <label class="f" for="bill_mail">E-mail de facturation (facultatif)<input id="bill_mail" type="email" inputmode="email" autocomplete="email" data-k="bill_mail" value="${esc(V.f.bill_mail ?? (o.billing_email || ""))}" placeholder="Ex. comptable@monsnack.cm"></label>
    <p class="mu" style="margin:0">Après chaque paiement d’abonnement, le reçu part au mail du PDG. Ajoutez ici l’adresse de votre comptable pour qu’il en reçoive une copie.</p>
    <button class="btn soft" data-a="billMailSave">Enregistrer l’e-mail de facturation</button></div>`;
}
A.billMailSave = () => run(async () => { const m = String(V.f.bill_mail ?? "").trim().toLowerCase();
  if (m && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)) throw bizErr("Adresse e-mail invalide.");
  S.bar.opts = await B.rpc("gb_bar_opts", { p_patch: { billing_email: m } }); delete V.f.bill_mail; toast(m ? "E-mail de facturation enregistré." : "E-mail de facturation retiré."); render(); });
// Logo : réduit à 320 px de côté maximum, en PNG (transparence gardée)
async function logoPng(file) {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw bizErr("Format non accepté : PNG, JPG ou WebP.");
  if (file.size > 8 * 1024 * 1024) throw bizErr("Image trop lourde (8 Mo maximum).");
  const bmp = await createImageBitmap(file), k = Math.min(1, 320 / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  return await new Promise(r => c.toBlob(r, "image/png"));
}
A.logoSave = () => run(async () => { const f = window.__logoFile; if (!f) throw bizErr("Choisissez d’abord une image.");
  const png = await logoPng(f), path = await B.uploadLogo(png); await B.rpc("gb_bar_logo", { p_path: path }); S.bar.logo_path = path; window.__logoFile = null; toast("Logo enregistré : il apparaîtra sur vos documents."); render(); });
A.logoDel = () => run(async () => { await B.rpc("gb_bar_logo", { p_path: null }); S.bar.logo_path = null; toast("Logo retiré."); render(); });
A.docTelSave = () => run(async () => { S.bar.opts = await B.rpc("gb_bar_opts", { p_patch: { phone: String(V.f.doc_tel ?? "").trim() } }); delete V.f.doc_tel; toast("Téléphone enregistré."); render(); });
function remitCard() {
  const [r1, r2, r3] = remitR(), inp = (k, v, l) => `<label class="f grow" for="${k}">${l}<input id="${k}" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" data-k="${k}" value="${esc(V.f[k] ?? v)}"></label>`;
  return `<div class="card stack"><div class="between"><h3>Rappel de versement des espèces</h3><span class="pill ${r1 ? "ok" : ""}">${r1 ? "Actif" : "Coupé"}</span></div>
    <p class="mu" style="margin:0">Quand une serveuse a encaissé en espèces sans verser à la caisse, GesCo la prévient, même application fermée. Si l’argent n’arrive toujours pas, la caisse puis le directeur sont prévenus. Délais en minutes ; 0 coupe le rappel.</p>
    <div class="row">${inp("rr1", r1, "Rappel à la serveuse")}${inp("rr2", r2, "Prévenir la caisse")}${inp("rr3", r3, "Prévenir le directeur")}</div>
    <button class="btn" data-a="saveRemit">Enregistrer les rappels</button></div>`;
}
A.saveRemit = () => run(async () => { const g = k => { const v = num(k); return v == null ? null : v; }, p = {};
  [["rr1", "remit_r1"], ["rr2", "remit_r2"], ["rr3", "remit_r3"]].forEach(([k, o]) => { const v = g(k); if (v != null) p[o] = v; });
  if (!Object.keys(p).length) throw bizErr("Indiquez au moins un délai.");
  S.bar.opts = await B.rpc("gb_bar_opts", { p_patch: p }); ["rr1", "rr2", "rr3"].forEach(k => delete V.f[k]); toast("Rappels enregistrés."); render(); });

