/* ═══════════════ Rendu : connexion ═══════════════ */
function vLogin() {
  const demo = CFG.mode === "demo";
  const tabs = `<div class="seg" role="tablist">${[["staff", "Personnel"], ["owner", "Propriétaire"], ["reg", "Créer mon bar"]].map(([k, l]) =>
    `<button role="tab" aria-selected="${V.ltab === k}" class="${V.ltab === k ? "on" : ""}" data-a="ltab" data-v="${k}">${l}</button>`).join("")}</div>`;
  let body = "";
  if (V.ltab === "staff") {
    if (!V.list) body = `<div class="card stack"><label class="f" for="code">Code du bar<input id="code" data-k="code" value="${esc(V.f.code ?? V.code)}" autocapitalize="characters" autocomplete="off" placeholder="Ex. 7K2QPA" data-enter="loadStaff"></label>
      <button class="btn wide" data-a="loadStaff" ${V.busy ? "disabled" : ""}>${V.busy ? '<span class="spin"></span>' : "Continuer"}</button>
      <p class="mu" style="margin:0">Le code du bar est affiché dans le menu de l’application (directeur et PDG : rubrique Équipe).</p></div>`;
    else if (!V.pick) {
      const grp = r => V.list.staff.filter(s => s.role === r).map(s => `<button data-a="pick" data-id="${s.id}">${esc(s.name)}<span>${ROLES[r]}</span></button>`).join("");
      body = `<div class="card stack"><div class="between"><div><h3>${esc(V.code)}</h3><b>${esc(V.list.bar)}</b></div><button class="btn ghost sm" data-a="changeBar">Changer de bar</button></div>
        <p class="mu" style="margin:0">Touchez votre nom.</p><div class="who-pick">${grp("serveuse")}${grp("cuisine")}${grp("caisse")}${grp("directeur")}${grp("pdg")}</div></div>`;
    } else body = `<div class="card stack" style="text-align:center"><div class="between"><button class="btn ghost sm" data-a="unpick">← Retour</button><span class="mu">${esc(V.list.bar)}</span></div>
        <div><div class="avatar" style="margin:0 auto 6px">${esc(V.pick.name[0])}</div><b style="font-size:18px">${esc(V.pick.name)}</b><div class="mu">Saisissez votre PIN</div></div>
        <div class="pin-dots" aria-label="${V.pin.length} chiffres saisis">${Array.from({ length: Math.max(4, V.pin.length) }, (_, i) => `<i class="${i < V.pin.length ? "f" : ""}"></i>`).join("")}</div>
        <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => `<button data-a="pinKey" data-k="${k}">${k}</button>`).join("")}
        <button class="k2" data-a="pinKey" data-k="del" aria-label="Effacer">Effacer</button><button data-a="pinKey" data-k="0">0</button>
        <button class="k2" data-a="pinGo" style="background:var(--brand);color:var(--brand-ink);font-weight:700" ${V.busy ? "disabled" : ""}>${V.busy ? '<span class="spin"></span>' : "Entrer"}</button></div></div>`;
  } else if (V.ltab === "owner") {
    body = `<div class="card stack"><label class="f" for="email">E-mail<input id="email" type="email" data-k="email" value="${val("email")}" autocomplete="username"></label>
      <label class="f" for="pw">Mot de passe<input id="pw" type="password" data-k="pw" value="${val("pw")}" autocomplete="current-password" data-enter="ownerGo"></label>
      <button class="btn wide" data-a="ownerGo" ${V.busy ? "disabled" : ""}>${V.busy ? '<span class="spin"></span>' : "Se connecter"}</button>
      <p class="mu" style="margin:0">Pour le PDG qui a créé le bar, avec son e-mail et son mot de passe.</p></div>`;
  } else {
    body = `<div class="card stack"><p style="margin:0">Créez l’espace de votre bar en une minute. Vous en devenez le PDG et recevez un code à donner à votre équipe.</p>
      <label class="f" for="r_bar">Nom du bar<input id="r_bar" data-k="r_bar" value="${val("r_bar")}" placeholder="Ex. Snack Le Manguier"></label>
      <label class="f" for="r_city">Ville et quartier<input id="r_city" data-k="r_city" value="${val("r_city")}" placeholder="Ex. Yaoundé, Bastos"></label>
      <label class="f" for="r_name">Votre nom (PDG)<input id="r_name" data-k="r_name" value="${val("r_name")}"></label>
      <label class="f" for="r_email">E-mail<input id="r_email" type="email" data-k="r_email" value="${val("r_email")}" autocomplete="email"></label>
      <label class="f" for="r_pw">Mot de passe (8 caractères minimum)<input id="r_pw" type="password" data-k="r_pw" value="${val("r_pw")}" autocomplete="new-password"></label>
      <label class="f" for="r_pin">Votre PIN (4 à 6 chiffres)<input id="r_pin" type="tel" inputmode="numeric" maxlength="6" data-k="r_pin" value="${val("r_pin")}"></label>
      <div class="sub stack"><b>Entreprise (facultatif)</b><span class="mu">Utile pour vos factures d’abonnement. Vous pourrez le compléter plus tard.</span>
      <label class="f" for="r_legal">Raison sociale<input id="r_legal" data-k="r_legal" value="${val("r_legal")}" placeholder="Ex. SNACK LE MANGUIER SARL"></label>
      <label class="f" for="r_niu">NIU (numéro d’identifiant unique DGI)<input id="r_niu" data-k="r_niu" value="${val("r_niu")}" placeholder="Ex. M012345678901A" autocapitalize="characters" maxlength="16"></label></div>
      <button class="btn amber wide" data-a="register" ${V.busy ? "disabled" : ""}>${V.busy ? '<span class="spin"></span>' : "Créer mon bar"}</button>
      <p class="mu" style="margin:0">La carte est préremplie avec des boissons courantes. Ajustez les prix ensuite dans la rubrique Stock.</p></div>`;
  }
  return `<div class="login"><div class="row" style="justify-content:flex-end"><button class="btn ghost sm" data-a="help">${ico("help")} Aide</button>${themeBtn()}</div>${bismo(false)}<div class="hero"><div class="brandmark">GesCo<span> Bar</span></div><p>Chaque boisson a son ticket. Chaque ticket a sa serveuse.</p></div>
    ${demo ? `<div class="demo"><b>Mode démo</b> : données d’exemple enregistrées dans ce navigateur. Code du bar <b>DEMO</b>. PIN : serveuses Aline <b>1111</b>, Brigitte <b>2222</b>, Carine <b>3333</b> · caisse Mireille <b>0000</b> · directeur Hervé <b>5555</b> · PDG Marcel <b>9999</b>.</div>` : ""}
    ${tabs}${body}${installBox()}<p class="mu" style="text-align:center;font-size:12px;margin:14px 0 0"><a href="/conditions" target="_blank" rel="noopener">Conditions générales</a> · <a href="/remboursement" target="_blank" rel="noopener">Remboursement</a> · <a href="/confidentialite" target="_blank" rel="noopener">Confidentialité</a></p></div>`;
}
function installBox() {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent), standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  if (CFG.mode !== "live" || standalone) return "";
  if (window.__install) return `<button class="btn soft wide" data-a="install">Installer l’application sur cet appareil</button>`;
  return `<p class="mu" style="margin:0;text-align:center">${ios ? "Pour l’installer : touchez Partager, puis « Sur l’écran d’accueil »." : "Pour l’installer : menu ⋮ de Chrome, puis « Ajouter à l’écran d’accueil »."}</p>`;
}

