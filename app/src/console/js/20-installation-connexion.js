/* ── Application installable (écran d'accueil du téléphone) ── */
let bip = null;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); bip = e; if (!V.busy && V.view !== "relock") render(); });
addEventListener("appinstalled", () => { bip = null; lsSet("gesco-console-inst", 1); toast("GesCo Console est installée : ouvrez-la depuis l’écran d’accueil."); });
const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const canInstall = () => !standalone() && !lsGet("gesco-console-inst");
function vInstall() {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const steps = ios ? [["Ouvrez cette page dans Safari", "Sur iPhone, l’installation passe par Safari."], ["Touchez le bouton Partager", "Le carré avec une flèche vers le haut, en bas de l’écran."], ["Choisissez « Sur l’écran d’accueil »", "Puis « Ajouter » : l’icône GesCo Console apparaît."]]
    : [["Touchez le menu ⋮ de Chrome", "En haut à droite de l’écran."], ["Choisissez « Installer l’application »", "Ou « Ajouter à l’écran d’accueil », selon votre téléphone."], ["Confirmez avec « Installer »", "L’icône GesCo Console apparaît avec vos autres applications."]];
  return `<div class="sh-t"><img src="icon.svg" alt="" class="mk"><div><h2>Installer GesCo Console</h2><p class="mu">Ouvrez la console d’un toucher, en plein écran, sans passer par le navigateur.</p></div></div>
    <ol class="steps">${steps.map(([t, s]) => `<li><b>${t}</b><small>${s}</small></li>`).join("")}</ol><button class="btn" data-a="shClose">J’ai compris</button>`;
}

/* ── Connexion rapide : code à 4 chiffres et empreinte, propres à ce téléphone ── */
const QK = "gesco-console-qpin", BK = "gesco-console-bio";
const qpin = () => { const p = lsGet(QK); return p && p.u === V.me ? p : null; };
const bio = () => { const p = lsGet(BK); return p && p.u === V.me ? p : null; };
const hx = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
const rnd = n => crypto.getRandomValues(new Uint8Array(n));
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const ub64u = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
async function pinHash(pin, salt) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
  return hx(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 150000 }, k, 256));
}
let BIO_OK = false;
try { PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then(v => { BIO_OK = !!v; }).catch(() => {}); } catch (e) {}
const qpState = () => qpin() ? (bio() ? "Code et empreinte activés" : "Code à 4 chiffres activé") : "Non activée : mot de passe à chaque verrouillage";
const dots = n => `<div class="dots">${[0, 1, 2, 3].map(i => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</div>`;
const pad = (a, left) => `<div class="kp">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-a="${a}" data-v="${n}">${n}</button>`).join("")}${left || "<span></span>"}<button type="button" data-a="${a}" data-v="0">0</button><button type="button" class="ghost" data-a="${a}" data-v="del" aria-label="Effacer">${ic("del")}</button></div>`;
function padTap(el) { try { navigator.vibrate && navigator.vibrate(12); } catch (e) {} if (!el) return; el.classList.remove("zap"); void el.offsetWidth; el.classList.add("zap"); }
const setDots = (sel, n) => document.querySelectorAll(sel + " .dots i").forEach((d, i) => d.classList.toggle("on", i < n));
function shakeDots(sel) { const d = document.querySelector(sel + " .dots"); if (!d) return; d.classList.remove("shake"); void d.offsetWidth; d.classList.add("shake"); try { navigator.vibrate && navigator.vibrate([60, 40, 60]); } catch (e) {} }
function vQp() {
  const p = qpin(), q = V.qp;
  if (!q) return `<div class="sh-t"><span class="tic" style="${tone("brand")}">${ic("finger")}</span><div><h2>Connexion rapide</h2><p class="mu">Sur ce téléphone uniquement</p></div></div>
    <p class="mu">Ouvrez la console avec un code à 4 chiffres${BIO_OK ? " ou votre empreinte" : ""}, sans retaper le mot de passe. Sur un nouvel appareil, le mot de passe reste demandé.</p>
    <div><div class="kv"><span>Code à 4 chiffres</span><b>${p ? "Activé" : "Non activé"}</b></div>${BIO_OK ? `<div class="kv"><span>Empreinte ou visage</span><b>${bio() ? "Activé" : "Non activé"}</b></div>` : ""}</div>
    <div class="stack" style="gap:8px"><button class="btn" data-a="qpNew">${p ? "Changer mon code" : "Créer mon code"}</button>
      ${p && BIO_OK && !bio() ? `<button class="btn soft" data-a="bioOn" ${V.busy ? "disabled" : ""}>${ic("finger")} Activer l’empreinte</button>` : ""}
      ${p ? `<button class="btn soft" data-a="qpOff">Désactiver la connexion rapide</button>` : `<button class="btn soft" data-a="qpLater">Plus tard</button>`}</div>`;
  return `<div class="sh-t"><span class="tic" style="${tone("brand")}">${ic("lock")}</span><div><h2>${q.b == null ? "Choisissez un code" : "Confirmez le code"}</h2><p class="mu">${q.b == null ? "4 chiffres faciles pour vous, difficiles à deviner." : "Tapez le même code une seconde fois."}</p></div></div>${dots(q.a.length)}${pad("qk")}`;
}
function offerQp() { if (!qpin() && !(lsGet("gesco-console-qp-later") > Date.now())) { V.sheet = "qp"; V.qp = null; } }
async function unlocked() {
  V.view = "app"; V.lk = ""; V.lkMode = ""; V.lastTab = null; lastAct = Date.now();
  if (V.loadP) { V.view = "loading"; render(); await V.loadP; V.loadP = null; V.view = "app"; if (!V.data.ov) await loadAll().catch(e => toast(e.message, "err")); }
  else loadAll().then(() => { if (!V.busy && V.view === "app") render(); }).catch(() => {});
  render();
}
function vRelock() {
  const p = qpin(), b = bio();
  if (p && V.lkMode !== "pw") return `<div class="auth"><div class="card lock">${av(V.me)}<h1 style="font-size:24px">${hello()}</h1>
      <p class="mu" id="lkmsg" style="margin:0;min-height:1.5em">${b ? "Posez le doigt ou tapez votre code" : "Tapez votre code à 4 chiffres"}</p>${dots((V.lk || "").length)}
      ${pad("lk", b ? `<button type="button" class="ghost" data-a="bio" aria-label="Déverrouiller avec l’empreinte">${ic("finger")}</button>` : "")}
      <div class="row" style="justify-content:center;gap:2px"><button class="lnk" data-a="lkPw">Mot de passe</button><span class="mu">·</span><button class="lnk" data-a="logout">Changer de compte</button></div></div></div>`;
  return `<div class="auth"><form class="card" onsubmit="return false"><img class="mk" src="icon.svg" alt="">
    <div style="text-align:center"><h1 style="font-size:24px">Console verrouillée</h1><p class="mu" style="margin:4px 0 0">${p ? "Retapez votre mot de passe." : "Après 1 minute d’inactivité, retapez votre mot de passe."}</p></div>
    ${V.err ? `<div class="err">${esc(V.err)}</div>` : ""}<div class="kv"><span class="mu">Compte</span><b style="overflow-wrap:anywhere">${esc(V.me || "")}</b></div>
    <label class="f">Mot de passe<input id="pw" type="password" autocomplete="current-password" autofocus></label>
    <button class="btn" data-a="unlock" ${V.busy ? "disabled" : ""}>${V.busy ? '<span class="spin"></span>' : "Déverrouiller"}</button>
    <div class="row" style="justify-content:center;gap:2px">${p ? `<button class="lnk" data-a="lkPin">Utiliser mon code</button><span class="mu">·</span>` : ""}<button class="lnk" data-a="logout">Changer de compte</button></div></form></div>`;
}

/* ── Menu « Plus » et feuilles ── */
function vSheet() {
  let inner = "";
  if (V.sheet === "more") inner = `<div class="sh-h">${av(V.me)}<div class="grow"><b>BISMO Agency</b><small class="mu" style="overflow-wrap:anywhere">${esc(V.me || "")}</small></div></div>
    <div class="menu">${[["avis", "star", "Avis des utilisateurs", "gold"], ["reglages", "sliders", "Réglages", "sky"], ["journal", "list", "Journal des actions", "night"]].map(([k, i, l, t]) => `<a href="#${k}" data-a="go" data-v="${k}"><span class="tic" style="${tone(t)}">${ic(i)}</span><span class="grow">${l}</span>${k === "avis" && nAvis() ? `<i class="badge">${nAvis()}</i>` : ic("chev", "chev")}</a>`).join("")}
      <hr>
      ${canInstall() ? `<button data-a="install"><span class="tic" style="${tone("gold")}">${ic("download")}</span><span class="grow">Installer l’application<small>La console d’un toucher, comme une appli</small></span></button>` : ""}
      <button data-a="qpOpen"><span class="tic" style="${tone("brand")}">${ic("finger")}</span><span class="grow">Connexion rapide<small>${qpState()}</small></span></button>
      <button data-a="theme"><span class="tic">${ic(isDark() ? "sun" : "moon")}</span><span class="grow">${isDark() ? "Passer au thème clair" : "Passer au thème sombre"}</span></button>
      <button data-a="lockNow"><span class="tic">${ic("lock")}</span><span class="grow">Verrouiller maintenant</span></button>
      <button data-a="logout" class="danger"><span class="tic">${ic("logout")}</span><span class="grow">Se déconnecter</span></button></div>`;
  else if (V.sheet === "install") inner = vInstall();
  else if (V.sheet === "qp") inner = vQp();
  return `<div class="sh-scrim" data-a="shClose" data-self="1"><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${inner}</div></div>`;
}

