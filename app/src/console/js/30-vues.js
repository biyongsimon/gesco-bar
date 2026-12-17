/* ── Vues ── */
function vLogin() {
  const s = V.setup && V.f.mode !== "login";
  return `<div class="auth"><form class="card" onsubmit="return false"><img class="mk" src="icon.svg" alt="">
    <div style="text-align:center"><h1 style="font-size:26px">Console GesCo Bar</h1><p class="mu" style="margin:4px 0 0">${s ? "Créez votre compte éditeur avec le code d’installation reçu." : "Espace réservé à BISMO Agency."}</p></div>
    ${V.err ? `<div class="err">${esc(V.err)}</div>` : ""}
    <label class="f">E-mail<input id="em" type="email" autocomplete="username" value="${esc(V.f.em || "")}"></label>
    <label class="f">Mot de passe${s ? " (10 caractères minimum)" : ""}<input id="pw" type="password" autocomplete="${s ? "new-password" : "current-password"}"></label>
    ${s ? `<label class="f">Code d’installation<input id="code" autocomplete="off" placeholder="XXXX-XXXX" style="text-transform:uppercase"></label>` : ""}
    <button class="btn" data-a="${s ? "setup" : "login"}" ${V.busy ? "disabled" : ""}>${V.busy ? '<span class="spin"></span>' : s ? "Créer mon compte éditeur" : "Se connecter"}</button>
    ${V.setup ? `<button class="btn soft sm" data-a="mode">${s ? "J’ai déjà mon compte" : "Première connexion : utiliser le code d’installation"}</button>` : ""}
    ${canInstall() ? `<button class="lnk" data-a="install" style="display:flex;align-items:center;justify-content:center;gap:6px">${ic("download")} Installer l’application sur ce téléphone</button>` : ""}
    <img class="bismo" src="${LOGO}" alt="BISMO Agency"></form></div>`;
}
const kpi = (l, v, s, t, i, icon) => `<div class="kpi" style="--i:${i || 0}"><span class="tic" style="${tone(t)}">${ic(icon)}</span><span class="lb">${l}</span><b class="num">${v}</b>${s ? `<small>${s}</small>` : ""}</div>`;
function planPill(b) { const t = b.plan_trial_until && new Date(b.plan_trial_until) > Date.now();
  if (b.suspended) return `<span class="pill bad">Suspendu</span>`;
  if (b.blocage) return `<span class="pill bad">Expiré · bloqué</span>`;
  if (t) return `<span class="pill warn">${(PLANS[b.trial_plan] || ["Formule"])[0]} · provisoire</span>`;
  if (b.plan === "beta") return `<span class="pill">Bêta</span>`;
  const d = Math.ceil((new Date(b.plan_until + "T23:59:59") - Date.now()) / 864e5);
  return `<span class="pill ${d < 0 ? "bad" : d <= 7 ? "warn" : PLANS[b.plan][2]}">${PLANS[b.plan][0]} · ${d < 0 ? "expiré" : d + " j"}</span>`; }
function vApercu() {
  const o = V.data.ov, bars = V.data.bars, mx = Math.max(1, ...o.inscriptions.map(x => x.n));
  const soon = bars.filter(b => b.plan !== "beta" && b.plan_until && (new Date(b.plan_until) - Date.now()) / 864e5 <= 7).slice(0, 8);
  const top = [...bars].sort((a, b) => b.ventes_30j - a.ventes_30j).slice(0, 5), tmax = Math.max(1, ...top.map(b => +b.ventes_30j || 0));
  let c = 0; const cum = o.inscriptions.map(x => c += x.n), cm = Math.max(1, ...cum), pts = cum.map((v, i) => [i / Math.max(1, cum.length - 1) * 200, 58 - v / cm * 46]);
  const line = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  const todo = [[nPend(), "paiements", "card", "Paiements à valider", "Captures de transfert à vérifier", "warn"], [nSup(), "assistance", "chat", "Demandes d’assistance", "Transmises par l’assistant IA", "bad"],
    [nAvis(), "avis", "star", "Nouveaux avis", "Ce que les équipes pensent de GesCo", "gold"], [o.expirent_7j, "bars", "clock", "Abonnements qui expirent", "Dans les 7 jours : à relancer", "sky"]].filter(x => x[0]);
  const instOn = canInstall() && !(lsGet("gesco-console-inst-hide") > Date.now());
  return `${instOn ? `<div class="inst"><span class="tic" style="${tone("gold")}">${ic("phone")}</span><div class="grow"><b>Installez la console sur ce téléphone</b><small>Icône sur l’écran d’accueil, plein écran, code rapide.</small></div><button class="btn sm" data-a="install">Installer</button><button class="ib" data-a="instHide" aria-label="Masquer" style="width:36px;height:36px;border:0;background:none">${ic("x")}</button></div>` : ""}
    ${aiBanner()}<section class="hero"><button class="hre" data-a="reload" aria-label="Actualiser">${V.busy ? '<span class="spin"></span>' : ic("refresh")}</button><div class="hi">${hello()} 👋 · ${new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}</div>
      <div class="lab">Revenu mensuel récurrent</div><div class="big num">${Fk(o.mrr)}</div>
      <div class="hsub">Encaissé ce mois : <b>${F(o.encaisse_mois)}</b> · depuis le début : ${F(o.encaisse_total)}</div>
      <div class="gls"><span class="gl">${ic("store")}${o.bars} bar(s)</span><span class="gl">${ic("check")}${o.payants} payant(s)</span><span class="gl">${ic("clock")}${o.essais || 0} en essai</span><span class="gl">${ic("trend")}${o.bars_actifs_7j} actif(s) sur 7 j</span></div>
      <svg class="hspark" viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><path d="${line} L200 60 L0 60Z" fill="rgba(255,255,255,.10)"/><path d="${line}" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="2" vector-effect="non-scaling-stroke"/></svg></section>
    <div class="dash"><div class="card todo"><div class="ch"><h3>À traiter</h3>${todo.length ? `<span class="pill warn">${todo.reduce((a, x) => a + x[0], 0)}</span>` : ""}</div>
        ${todo.length ? todo.map(([n, k, i, l, sub, t]) => `<a href="#${k}" ${k === "bars" ? 'data-a="goBars" data-v="bientot"' : ""} style="${tone(t)}"><span class="tic">${ic(i)}</span><span class="grow"><b>${l}</b><small>${sub}</small></span><span class="n num">${n}</span>${ic("chev", "chev")}</a>`).join("")
          : `<div class="allgood"><span class="tic" style="${tone("ok")}">${ic("check")}</span><div><b>Tout est à jour</b><div class="mu" style="font-size:13px">Aucun paiement, aucune demande ni aucun avis en attente.</div></div></div>`}</div>
      <div class="kpis">${kpi("Ventes des bars (30 j)", Fk(o.ventes_30j), `${o.tickets_30j} tickets encaissés`, "brand", 0, "cash")}${kpi("Employés actifs", o.employes, "toutes équipes", "sky", 1, "users")}
        ${kpi("Bars inscrits", o.bars, `${o.beta} en bêta · ${o.essais || 0} en essai`, "night", 2, "store")}${kpi("Expirés", o.expires, `${o.suspendus} suspendu(s)`, o.expires || o.suspendus ? "bad" : "ok", 3, "alert")}</div></div>
    <div class="grid2"><div class="card"><div class="ch"><h3>Nouveaux bars par mois</h3><span class="mu" style="font-size:13px">6 derniers mois</span></div><div class="chart">${o.inscriptions.map((x, i) => `<div class="${x.n ? "" : "z"}"><b class="num">${x.n}</b><i style="height:${Math.max(6, x.n / mx * 120)}px;animation-delay:${i * 70}ms"></i>${MONTH(x.mois)}</div>`).join("")}</div></div>
      <div class="card"><div class="ch"><h3>Bars les plus actifs</h3><span class="mu" style="font-size:13px">30 jours</span></div>${top.length ? top.map(b => `<div class="rk" data-a="openBar" data-id="${b.id}">${av(b.name)}<div class="grow"><b>${esc(b.name)}</b><div class="meter"><i style="width:${Math.max(3, (+b.ventes_30j || 0) / tmax * 100)}%"></i></div></div><div class="amt num">${F(b.ventes_30j)}<small>${b.tickets_30j} tickets</small></div></div>`).join("") : `<div class="empty">Pas encore d’activité.</div>`}</div>
      ${plansCard()}${healthCard()}${aiCard()}
      ${soon.length ? `<div class="card"><div class="ch"><h3>À relancer</h3><span class="pill warn">${soon.length}</span></div>${soon.map(b => `<div class="rk" data-a="openBar" data-id="${b.id}">${av(b.name)}<div class="grow"><b>${esc(b.name)}</b><div class="mu" style="font-size:13px">${esc(b.pdg || "")}${b.email ? " · " + esc(b.email) : ""}</div></div>${planPill(b)}</div>`).join("")}</div>` : ""}</div>`;
}
/* ── État de l'IA (vérifié toutes les 6 h par gesco-ia) ── */
const AI_ST = { ok: ["ok", "IA opérationnelle"], credit: ["bad", "Crédit IA épuisé"], cle: ["bad", "Clé IA refusée"], absente: ["bad", "Clé IA absente"], surcharge: ["warn", "IA momentanément saturée"], erreur: ["warn", "Erreur de l’IA"], inconnu: ["", "IA pas encore vérifiée"] };
const aiBad = () => V.data.ai && ["credit", "cle", "absente"].includes(V.data.ai.status);
function aiBanner() { if (!aiBad()) return ""; const a = V.data.ai, cr = a.status === "credit";
  return `<div class="card aib" style="${tone("bad")}"><span class="tic">${ic("alert")}</span><div class="grow"><b>${AI_ST[a.status][1]}</b>
    <small>${cr ? "L’assistant, les bilans du lundi, les bons en photo et WhatsApp passent sur leurs textes automatiques. Rechargez le crédit dans la Claude Console : tout repart seul." : "Vérifiez le secret ANTHROPIC_API_KEY dans Supabase → Edge Functions → Secrets."}${a.last_ok_at ? ` Dernier fonctionnement normal : ${ago(a.last_ok_at)}.` : ""}</small></div>
    <div class="row" style="gap:8px">${cr ? `<a class="btn sm" href="https://platform.claude.com/settings/billing" target="_blank" rel="noopener">Recharger</a>` : ""}<button class="btn sm soft" data-a="aiCheck" ${V.busy ? "disabled" : ""}>Vérifier</button></div></div>`; }
function aiCard() { const a = V.data.ai; if (!a) return ""; const m = a.mois || {}, st = AI_ST[a.status] || AI_ST.inconnu;
  const rows = [["Questions à l’assistant", m.assistant], ["Messages WhatsApp traités", m.whatsapp], ["Bilans de la semaine", m.bilans, m.bilans_sans_ia ? `${m.bilans_sans_ia} sans IA` : ""], ["Bons de livraison en photo", m.bons, m.bons_echec ? `${m.bons_echec} non lus` : ""]];
  return `<div class="card"><div class="ch"><h3>Intelligence artificielle</h3><span class="pill ${st[0]}">${st[1]}</span></div>
    <div class="mu" style="font-size:13px;margin-bottom:6px">Vérifiée ${a.checked_at ? ago(a.checked_at) : "jamais"} · utilisation ce mois-ci</div>
    ${rows.map(([l, n, x]) => `<div class="kv"><span>${l}</span><span class="num"><b>${n || 0}</b>${x ? ` <span class="pill warn">${x}</span>` : ""}</span></div>`).join("")}
    ${a.derniere_erreur ? `<div class="mu" style="font-size:12.5px;margin-top:8px;overflow-wrap:anywhere"><b>Dernier échec</b> · ${esc(a.derniere_erreur.ou)} · ${ago(a.derniere_erreur.quand)} : ${esc(a.derniere_erreur.texte)}</div>` : ""}
    ${(a.par_bar || []).length ? `<div class="mu" style="font-size:12.5px;margin-top:8px">Bars qui l’utilisent le plus : ${a.par_bar.slice(0, 3).map(b => `${esc(b.bar)} (${b.total})`).join(", ")}</div>` : ""}
    <div class="row" style="margin-top:10px;gap:8px"><button class="btn sm soft" data-a="aiCheck" ${V.busy ? "disabled" : ""}>Vérifier maintenant</button><a class="btn sm soft" href="https://platform.claude.com/usage" target="_blank" rel="noopener">Coût réel (Claude Console)</a></div></div>`; }
/* ── Répartition par formule et conversion des essais ── */
function plansCard() { const p = V.data.plans; if (!p) return ""; const tot = p.formules.reduce((a, f) => a + f.bars, 0), mx = Math.max(1, ...p.formules.map(f => f.bars));
  return `<div class="card"><div class="ch"><h3>Formules</h3><span class="mu" style="font-size:13px">${tot} bar(s) payant(s)</span></div>
    ${p.formules.map(f => `<div class="rk" style="cursor:default"><span class="tic" style="${tone(PLANS[f.plan][2] || "brand")};width:34px;height:34px;border-radius:11px">${ic("store")}</span><div class="grow"><b>${PLANS[f.plan][0]}</b><div class="meter"><i style="width:${f.bars ? Math.max(4, f.bars / mx * 100) : 0}%"></i></div></div><div class="amt num">${f.bars} bar(s)<small>${F(f.mrr)} / mois</small></div></div>`).join("")}
    <div class="kpis" style="margin-top:10px">${kpi("Essais en cours", p.essais_en_cours, p.essais_fin_7j ? `${p.essais_fin_7j} finissent dans 7 j` : "aucun ne finit cette semaine", "warn", 0, "clock")}
      ${kpi("Essais devenus payants", p.taux == null ? "—" : p.taux + " %", `${p.convertis} payant(s) · ${p.essais_perdus} essai(s) perdu(s)`, p.taux == null ? "sky" : p.taux >= 50 ? "ok" : "bad", 1, "trend")}</div>
    ${p.beta ? `<div class="mu" style="font-size:12.5px;margin-top:8px">${p.beta} bar(s) en bêta gratuite ne comptent pas encore : passez-les en essai ou en formule dans Bars.</div>` : ""}</div>`; }
/* ── Santé des bars : qui utilise vraiment GesCo ── */
const HL = { bon: ["ok", "Bien parti"], moyen: ["warn", "À accompagner"], faible: ["bad", "En danger"], nouveau: ["sky", "Nouveau"] };
const hPill = b => { const h = b.sante; if (!h) return ""; const l = HL[h.niveau] || HL.moyen; return `<span class="pill ${l[0]}" title="Score d’utilisation sur 100">${l[1]} · ${h.score}</span>`; };
function healthCard() { const list = V.data.bars.filter(b => b.sante && ["faible", "moyen"].includes(b.sante.niveau) && !b.suspended).sort((a, b) => a.sante.score - b.sante.score).slice(0, 6);
  if (!list.length) return "";
  return `<div class="card"><div class="ch"><h3>Bars à accompagner</h3><span class="pill warn">${list.length}</span></div>
    ${list.map(b => `<div class="rk" data-a="openBar" data-id="${b.id}" style="align-items:flex-start">${av(b.name)}<div class="grow" style="min-width:0"><div class="row" style="gap:8px;align-items:center"><b>${esc(b.name)}</b>${hPill(b)}</div><div class="mu" style="font-size:12.5px;margin-top:3px;line-height:1.4">${esc((b.sante.conseils || [])[0] || "")}${(b.sante.conseils || []).length > 1 ? ` · +${b.sante.conseils.length - 1} autre(s)` : ""}</div></div>${ic("chev", "chev")}</div>`).join("")}</div>`; }
function healthPanel(b) { const h = b.sante; if (!h) return ""; const l = HL[h.niveau] || HL.moyen;
  const m = [["Jours avec des ventes", `${h.jours_actifs} / ${h.jours}`], ["Journées clôturées", h.clotures], ["Tickets encaissés par jour", h.tickets_jour], ["Serveuses qui utilisent GesCo", `${h.serveuses_actives} / ${h.serveuses}`], ["Produits à la carte", h.produits], ["Stock suivi (30 j)", h.stock_suivi ? "oui" : "non"], ["QR de paiement", h.qr ? "configuré" : "non"]];
  return `<div class="card stack"><div class="row" style="justify-content:space-between"><h3>Santé du bar</h3><span class="pill ${l[0]}">${l[1]} · ${h.score}/100</span></div>
    <div class="mu" style="font-size:13px">${h.jours} dernier(s) jour(s)</div>${m.map(([k, v]) => `<div class="kv"><span class="mu">${k}</span><b class="num">${v}</b></div>`).join("")}
    ${(h.conseils || []).length ? `<div><b style="font-size:14px">À faire</b><ul class="tips">${h.conseils.map(c => `<li>${esc(c)}</li>`).join("")}</ul></div>` : `<div class="mu">Rien à signaler : le bar utilise GesCo au quotidien.</div>`}</div>`; }
function vPaiements() {
  const subs = V.data.subs, pend = subs.filter(s => s.status === "en_attente" && s.channel !== "notchpay"), done = subs.filter(s => s.status !== "en_attente" || s.channel === "notchpay");
  const SST = { validee: ["ok", "Validé"], refusee: ["bad", "Refusé"], echouee: ["", "Non abouti"], en_attente: ["warn", "En cours (direct)"] };
  return `<div class="ph"><div><h1>Paiements</h1><p class="mu" style="margin:4px 0 0">Vérifiez la réception sur votre téléphone, puis validez : la formule s’active et la date de fin est prolongée.</p></div></div>
    <div class="stack">${pend.map(s => { const img = s.proof_path && V.urls[s.proof_path];
      return `<div class="card pay"><div class="stack" style="gap:6px"><div class="row" style="justify-content:space-between"><h2 style="font-size:20px">${esc(s.bar_name)} <span class="mu" style="font:500 14px var(--body)">· ${esc(s.bar_code)} · ${esc(s.city || "")}</span></h2><span class="pill warn">À vérifier</span></div>
        <div class="kv"><span class="mu">Formule</span><b>${PLANS[s.plan][0]} · ${s.months} mois</b></div><div class="kv"><span class="mu">Montant attendu</span><b class="num" style="font-size:20px">${F(s.amount)}</b></div>
        <div class="kv"><span class="mu">Envoyé sur</span><b>${s.method === "orange" ? "Orange Money (" + esc(V.data.pc.om_number || "") + ")" : "MTN MoMo (" + esc(V.data.pc.mtn_number || "") + ")"}</b></div>
        <div class="kv"><span class="mu">Référence SMS</span><b style="word-break:break-all">${esc(s.reference)}</b></div><div class="kv"><span class="mu">Motif attendu</span><b>${esc(s.pay_ref || "")}</b></div>
        <div class="kv"><span class="mu">Demandé par</span><span>${esc(s.demandeur || "—")} · ${ago(s.created_at)}</span></div>
        <label class="f" style="margin-top:6px">Note (facultatif, ex. motif du refus)<input id="note_${s.id}" placeholder="Ex. montant reçu incomplet"></label>
        <div class="row" style="margin-top:6px"><button class="btn ok grow" data-a="decide" data-id="${s.id}" data-ok="1" ${V.busy ? "disabled" : ""}>Valider le paiement</button><button class="btn bad" data-a="decide" data-id="${s.id}" data-ok="0" ${V.busy ? "disabled" : ""}>Refuser</button></div></div>
        ${img ? `<a href="${esc(img)}" target="_blank" rel="noopener"><img src="${esc(img)}" alt="Capture du SMS de paiement"></a>` : `<div class="noimg">${s.proof_path ? "Capture en cours de chargement…" : "Pas de capture : vérifiez la référence dans vos SMS."}</div>`}</div>`; }).join("") || `<div class="card"><div class="allgood"><span class="tic" style="${tone("ok")}">${ic("check")}</span><div><b>Aucun paiement en attente</b><div class="mu" style="font-size:13px">Les paiements directs Notch Pay s’activent tout seuls.</div></div></div></div>`}
    <div class="card"><div class="ch"><h3>Historique</h3></div><div class="scroll"><table class="rsp"><tr><th>Bar</th><th>Date</th><th>Formule</th><th>Montant</th><th>Opérateur</th><th>Référence</th><th>Statut</th><th>Reçu / facture</th></tr>
      ${done.map(s => `<tr><td class="t"><div class="cell">${av(s.bar_name)}<div><b>${esc(s.bar_name)}</b><div class="mu" style="font-size:13px">${D(s.created_at)}</div></div></div></td><td data-l="Date">${D(s.created_at)}</td><td data-l="Formule">${PLANS[s.plan][0]} · ${s.months} m</td><td data-l="Montant" class="num"><b>${F(s.amount)}</b></td><td data-l="Opérateur"><span>${s.method === "orange" ? "Orange" : "MTN"}${s.channel === "notchpay" ? ` <span class="pill ok">direct</span>` : ""}</span></td><td data-l="Référence" style="word-break:break-all">${esc(s.reference)}</td><td data-l="Statut"><span><span class="pill ${SST[s.status][0]}">${SST[s.status][1]}</span>${s.admin_note ? `<br><span class="mu">${esc(s.admin_note)}</span>` : ""}</span></td><td data-l="Reçu / facture">${invCell(s)}</td></tr>`).join("") || `<tr><td colspan="8" class="empty t">Aucun paiement traité.</td></tr>`}</table></div></div></div>`;
}
const INV_ST = { envoye: ["ok", "envoyé"], en_attente: ["warn", "envoi en cours"], envoi: ["warn", "envoi en cours"], sans_cle: ["warn", "e-mail non activé"], sans_adresse: ["", "sans adresse"], echec: ["bad", "échec d’envoi"] };
function invCell(s) {
  const iv = (V.data.inv || []).find(i => i.subscription_id === s.id);
  if (!iv) return s.status === "validee" ? `<button class="btn sm ghost" data-a="invMake" data-id="${s.id}">Créer le document</button>` : `<span class="mu">—</span>`;
  const st = INV_ST[iv.email_status] || ["", iv.email_status];
  return `<span><b>${esc(iv.number)}</b> <span class="pill ${st[0]}">${st[1]}</span>${iv.email_error && iv.email_status !== "envoye" ? `<br><span class="mu" style="font-size:12px">${esc(iv.email_error)}</span>` : ""}
    <br><span class="row" style="gap:6px;margin-top:4px">${iv.pdf_path ? `<button class="btn sm ghost" data-a="invPdf" data-id="${iv.id}">PDF</button>` : ""}<button class="btn sm ghost" data-a="invResend" data-id="${iv.id}">Renvoyer</button></span></span>`;
}
function vBars() {
  const q = (V.q || "").toLowerCase(), now = Date.now();
  const FL = { tous: () => true, payants: b => !["beta", "essai"].includes(b.plan) && !b.blocage, essai: b => b.plan === "essai", beta: b => b.plan === "beta", bientot: b => b.plan !== "beta" && b.plan_until && (new Date(b.plan_until) - now) / 864e5 <= 7 && !b.blocage, bloques: b => b.blocage || b.suspended, aider: b => b.sante && ["faible", "moyen"].includes(b.sante.niveau), inactifs: b => !b.derniere_activite || now - new Date(b.derniere_activite) > 7 * 864e5 };
  const list = V.data.bars.filter(FL[V.filter]).filter(b => !q || (b.name + " " + b.code + " " + (b.city || "") + " " + (b.pdg || "") + " " + (b.email || "")).toLowerCase().includes(q));
  return `<div class="ph"><div><h1>Bars</h1><p class="mu" style="margin:4px 0 0">${V.data.bars.length} bar(s) inscrit(s)</p></div><label class="search">${ic("search")}<input id="q" type="search" placeholder="Nom, code, ville, PDG…" value="${esc(V.q)}" aria-label="Rechercher un bar"></label></div>
    <div class="chips sc" style="margin-bottom:14px">${[["tous", "Tous"], ["payants", "Payants"], ["essai", "En essai"], ["beta", "Bêta"], ["bientot", "Expirent bientôt"], ["bloques", "Bloqués"], ["aider", "À accompagner"], ["inactifs", "Inactifs 7 j"]].map(([k, l]) => `<button class="chip ${V.filter === k ? "on" : ""}" data-a="filter" data-v="${k}">${l}</button>`).join("")}</div>
    <div class="card scroll" style="padding:6px 10px"><table class="rsp"><tr><th>Bar</th><th>PDG</th><th>Formule</th><th>Équipe</th><th>Ventes 30 j</th><th>Santé</th><th>Dernière activité</th><th></th></tr>
      ${list.map(b => `<tr class="click" data-a="openBar" data-id="${b.id}"><td class="t"><div class="cell">${av(b.name)}<div style="min-width:0"><b>${esc(b.name)}</b><div class="mu" style="font-size:13px">${esc(b.code)} · ${esc(b.city || "—")}</div></div></div></td><td data-l="PDG"><span>${esc(b.pdg || "—")}<span class="mu" style="display:block;font-size:12px;overflow-wrap:anywhere">${esc(b.email || "")}</span></span></td>
        <td data-l="Formule"><span>${planPill(b)}${b.a_valider ? ` <span class="pill warn">Paiement à valider</span>` : ""}</span></td><td data-l="Équipe"><span>${b.employes} <span class="mu">(${b.serveuses} serveuse${b.serveuses > 1 ? "s" : ""})</span></span></td><td data-l="Ventes 30 j" class="num"><b>${F(b.ventes_30j)}</b></td><td data-l="Santé">${hPill(b) || "—"}</td><td data-l="Dernière activité">${ago(b.derniere_activite)}</td><td class="x">${ic("chev", "chev")}</td></tr>`).join("") || `<tr><td colspan="8" class="empty t">Aucun bar ne correspond.</td></tr>`}</table></div>`;
}
function vPanel() {
  const b = V.data.bars.find(x => x.id === V.panel); if (!b) return "";
  const f = V.f, plan = f.p_plan ?? b.plan, until = f.p_until ?? (b.plan_until || ""), KY = { non_renseigne: "Non renseignée", a_verifier: "À vérifier", verifie: "Vérifiée", refuse: "Refusée" };
  const addM = n => { const d = new Date(Math.max(Date.now(), b.plan_until ? new Date(b.plan_until + "T12:00:00") : 0)); d.setMonth(d.getMonth() + n); return d.toLocaleDateString("sv-SE"); };
  return `<div class="scrim" data-a="close" data-self="1"><aside class="panel" role="dialog" aria-label="Fiche du bar">
    <div class="row" style="justify-content:space-between"><div><h2>${esc(b.name)}</h2><span class="mu">${esc(b.code)} · ${esc(b.city || "")} · inscrit le ${D(b.created_at)}</span></div><button class="btn soft sm" data-a="close">Fermer</button></div>
    <div class="row">${planPill(b)}${b.qr_ok ? '<span class="pill ok">QR configuré</span>' : '<span class="pill">QR non configuré</span>'}${b.push_enabled ? '<span class="pill ok">Paiement par numéro</span>' : ""}</div>
    ${b.blocage ? `<div class="err">${esc(String(b.blocage).replace(/^ACCES_BLOQUE:\s*/, ""))}</div>` : ""}
    <div class="card"><div class="kv"><span class="mu">PDG</span><b>${esc(b.pdg || "—")}</b></div><div class="kv"><span class="mu">E-mail</span><span style="word-break:break-all">${esc(b.email || "—")}</span></div>
      <div class="kv"><span class="mu">Équipe active</span><span>${b.employes} dont ${b.serveuses} serveuse(s)</span></div><div class="kv"><span class="mu">Ventes 30 j</span><b class="num">${F(b.ventes_30j)} · ${b.tickets_30j} tickets</b></div>
      <div class="kv"><span class="mu">Dernière activité</span><span>${ago(b.derniere_activite)}</span></div><div class="kv"><span class="mu">Raison sociale / NIU</span><span>${esc(b.legal_name || "—")} · ${esc(b.niu || "—")}</span></div></div>
    ${healthPanel(b)}
    <div class="card stack"><h3>Abonnement</h3>
      <div class="row"><label class="f grow">Formule<select id="p_plan">${Object.entries(PLANS).filter(([k]) => !["simple", "premium", "gold"].includes(k) || plan === k).map(([k, [n]]) => `<option value="${k}" ${plan === k ? "selected" : ""}>${n}</option>`).join("")}</select></label>
      <label class="f grow">Valable jusqu’au<input id="p_until" type="date" value="${esc(until)}" ${plan === "beta" ? "disabled" : ""}></label></div>
      <div class="row"><span class="mu">Essai gratuit :</span>${[14, 30].map(n => `<button class="btn soft sm" data-a="trialB" data-v="${n}">${n} jours dès aujourd’hui</button>`).join("")}</div>
      <div class="row"><span class="mu">Offrir :</span>${[1, 3, 12].map(n => `<button class="btn soft sm" data-a="addM" data-v="${addM(n)}">+${n} mois</button>`).join("")}</div>
      <label class="f">Note interne (jamais visible par le bar)<input id="p_note" value="${esc(f.p_note ?? (b.admin_note || ""))}" placeholder="Ex. offert pour le pilote"></label>
      <div class="row"><button class="btn grow" data-a="saveBar" data-id="${b.id}" ${V.busy ? "disabled" : ""}>Enregistrer</button>
        <button class="btn ${b.suspended ? "ok" : "bad"}" data-a="suspend" data-id="${b.id}" data-v="${b.suspended ? 0 : 1}" ${V.busy ? "disabled" : ""}>${b.suspended ? "Réactiver l’accès" : "Suspendre l’accès"}</button></div>
      ${b.suspended ? `<div class="kv" style="border:0;background:var(--bad-soft, var(--sunk));border-radius:10px;padding:10px 12px"><span><b>Suspendu${b.suspended_at ? " le " + D(b.suspended_at) : ""}.</b> Motif affiché au bar : ${esc(b.suspend_reason || "aucun")}</span></div>`
        : `<label class="f">Motif de la suspension (affiché au bar)<input id="p_reason" value="${esc(f.p_reason || "")}" maxlength="500" placeholder="Ex. Abonnement impayé depuis le 1er décembre"></label>`}
      <p class="mu" style="margin:0;font-size:13px">Sans renouvellement, l’application se bloque 3 jours après la date de fin. Les données sont conservées.</p></div>
    <div class="card stack"><h3>Identité légale</h3><div class="row"><span class="pill ${b.kyc_status === "verifie" ? "ok" : b.kyc_status === "refuse" ? "bad" : b.kyc_status === "a_verifier" ? "warn" : ""}">${KY[b.kyc_status] || "—"}</span>
      ${b.id_doc_path ? `<button class="btn soft sm" data-a="doc" data-p="${esc(b.id_doc_path)}">Voir la pièce d’identité</button>` : '<span class="mu">Aucune pièce transmise</span>'}</div>
      <div class="row">${[["verifie", "Marquer vérifiée"], ["refuse", "Refuser"], ["a_verifier", "À vérifier"]].map(([k, l]) => `<button class="btn soft sm" data-a="kyc" data-id="${b.id}" data-v="${k}">${l}</button>`).join("")}</div></div>
    <div class="card stack"><h3>Paiements de ce bar</h3>${V.data.subs.filter(s => s.bar_id === b.id).map(s => `<div class="kv"><span>${D(s.created_at)} · ${PLANS[s.plan][0]} ${s.months} m</span><span class="num">${F(s.amount)} <span class="pill ${s.status === "validee" ? "ok" : s.status === "refusee" ? "bad" : "warn"}">${s.status === "validee" ? "Validé" : s.status === "refusee" ? "Refusé" : "À vérifier"}</span></span></div>`).join("") || '<span class="mu">Aucun paiement.</span>'}</div>
  </aside></div>`;
}
function vReglages() {
  const p = V.data.pc;
  return `<div class="ph"><div><h1>Réglages</h1><p class="mu" style="margin:4px 0 0">Ces informations s’affichent dans la rubrique Abonnement de chaque bar.</p></div></div>
    <div class="card stack" style="max-width:640px;margin-bottom:14px"><h3>Paiement direct des abonnements</h3>
      <p class="mu" style="margin:0;font-size:14px">Avec votre compte Notch Pay, le PDG reçoit la demande sur son téléphone, tape son code secret et la formule s’active toute seule (aucune capture à vérifier). Le paiement par transfert reste proposé en secours.</p>
      <label class="row" style="gap:10px;font-weight:600;flex-wrap:nowrap;align-items:flex-start;cursor:pointer"><input type="checkbox" id="s_push_on" style="width:22px;height:22px;min-height:22px;flex:none;margin:1px 0 0;accent-color:var(--brand)" ${p.sub_push ? "checked" : ""}> Proposer le paiement direct dans la rubrique Abonnement des bars</label>
      <p class="mu" style="margin:0;font-size:13px">Prérequis : le secret <code>NOTCHPAY_SUB_KEY</code> (clé publique Notch Pay) enregistré dans Supabase → Edge Functions → Secrets. Sans lui, les bars voient « paiement direct pas encore activé ».</p>
      <button class="btn soft" data-a="subPushSet" ${V.busy ? "disabled" : ""}>Enregistrer</button></div>
    <div class="card stack" style="max-width:640px;margin-bottom:14px"><h3>Nouveaux bars</h3>
      <label class="row" style="gap:10px;font-weight:600;flex-wrap:nowrap;align-items:flex-start;cursor:pointer"><input type="checkbox" id="s_trial_on" style="width:22px;height:22px;min-height:22px;flex:none;margin:1px 0 0;accent-color:var(--brand)" ${p.trial_days ? "checked" : ""}> Démarrer chaque nouveau bar avec un essai gratuit</label>
      <label class="f" style="max-width:220px">Durée de l’essai (jours)<input id="s_trial" type="number" min="1" max="90" inputmode="numeric" value="${esc(p.trial_days || 30)}"></label>
      <p class="mu" style="margin:0;font-size:13px">${p.trial_days ? `Actuellement : <b>${p.trial_days} jours d’essai</b>, puis blocage automatique si aucune formule n’est payée.` : "Actuellement : <b>bêta gratuite illimitée</b> pour les nouveaux bars."} Les bars déjà inscrits ne changent pas : réglez-les un par un dans Bars.</p>
      <button class="btn soft" data-a="trialDays" ${V.busy ? "disabled" : ""}>Enregistrer</button></div>
    <div class="card stack" style="max-width:640px"><h3>Réception des abonnements</h3>
      <label class="f">Nom affiché du bénéficiaire<input id="s_holder" value="${esc(p.holder_name || "")}"></label>
      <div class="row"><label class="f grow">Numéro Orange Money<input id="s_om" inputmode="numeric" value="${esc(p.om_number || "")}"></label><label class="f grow">Numéro MTN MoMo<input id="s_mtn" inputmode="numeric" value="${esc(p.mtn_number || "")}"></label></div>
      <details><summary class="mu" style="cursor:pointer">Raccourcis USSD de transfert (facultatif)</summary><div class="stack" style="margin-top:10px">
        <p class="mu" style="margin:0;font-size:13px">Si un raccourci de transfert direct fonctionne sur votre téléphone, saisissez-le avec {numero} et {montant} : le bouton « Payer » des bars préremplira le transfert. Laissez vide pour ouvrir le menu de l’opérateur.</p>
        <label class="f">Orange Money<input id="s_omt" value="${esc(p.om_tpl || "")}" placeholder="#150*1*1*{numero}*{montant}#"></label><label class="f">MTN MoMo<input id="s_mtnt" value="${esc(p.mtn_tpl || "")}" placeholder="*126*1*1*{numero}*{montant}#"></label></div></details>
      <button class="btn" data-a="saveSettings" ${V.busy ? "disabled" : ""}>Enregistrer</button></div>
    <div class="card stack" style="max-width:640px;margin-top:14px"><h3>Alertes sur cet appareil</h3>
      <p class="mu" style="margin:0;font-size:13px">Une notification arrive ici, même console fermée, dès qu’une nouvelle erreur apparaît chez un bar, qu’une application ne démarre pas ou que le site ne répond plus. Activez-la sur votre téléphone et sur votre ordinateur.</p>
      ${alertRow()}</div>
    <div class="card stack" style="max-width:640px;margin-top:14px"><h3>Contact BISMO Agency affiché aux bars</h3>
      <p class="mu" style="margin:0;font-size:13px">Montré sur l’écran d’un bar suspendu, à côté de la demande de réactivation : bouton d’appel et bouton WhatsApp.</p>
      <div class="row"><label class="f grow">Téléphone<input id="s_phone" inputmode="tel" value="${esc(p.phone || "")}" placeholder="6XXXXXXXX"></label><label class="f grow">WhatsApp (avec l’indicatif)<input id="s_wa" inputmode="tel" value="${esc(p.whatsapp || "")}" placeholder="2376XXXXXXXX"></label></div>
      <button class="btn soft" data-a="saveContact" ${V.busy ? "disabled" : ""}>Enregistrer le contact</button></div>
    <div class="card stack" style="max-width:640px;margin-top:14px"><h3>Connexion rapide sur cet appareil</h3>
      <p class="mu" style="margin:0;font-size:14px">${qpState()}. Le code${BIO_OK ? " ou l’empreinte" : ""} remplace le mot de passe au déverrouillage, sur cet appareil uniquement.</p>
      <div class="row"><button class="btn soft" data-a="qpOpen">${ic("finger")} Gérer la connexion rapide</button>${canInstall() ? `<button class="btn soft" data-a="install">${ic("download")} Installer l’application</button>` : ""}</div></div>
    <div class="card stack" style="max-width:640px;margin-top:14px"><h3>Votre compte</h3><div class="kv"><span class="mu">Connecté en tant que</span><b>${esc(V.me || "")}</b></div>
      <label class="f">Nouveau mot de passe<input id="s_pw" type="password" autocomplete="new-password" placeholder="10 caractères minimum"></label><button class="btn soft" data-a="changePw">Changer le mot de passe</button></div>`;
}
