/* ═══════════════ Écran verrouillé (abonnement, suspension), dates, planning et présences : petits outils ═══════════════ */
function lockView(k) {
  if (k === "suspendu") { if (!V.react && !V.reactBusy) setTimeout(reactLoad, 0); const r = V.react || {}, why = r.reason || S.bar.suspend_reason, since = r.since || S.bar.suspended_at;
    return `<div class="lockv"><div class="lock-ic">${ico("alert")}</div><h1>Accès suspendu</h1>
    <p>L’accès de ${esc(S.bar.name)} a été suspendu par BISMO Agency${since ? " le " + new Date(since).toLocaleDateString("fr-FR", { day: "numeric", month: "long" }) : ""}.</p>
    ${why ? `<div class="note warn" style="text-align:left;width:100%"><b>Motif :</b> ${esc(why)}</div>` : ""}
    ${reactCard()}
    <p class="mu">Vos données sont conservées : tout se rouvre dès que BISMO Agency rétablit l’accès.</p>
    <div class="row" style="justify-content:center"><button class="btn soft" data-a="help">${ico("help")} Aide</button>${themeBtn()}<button class="btn bad" data-a="logout">${ico("out")} Se déconnecter</button></div></div>`; }
  return `<div class="lockv"><div class="lock-ic">${ico("alert")}</div><h1>${k === "suspendu" ? "Accès suspendu" : S.bar.plan === "essai" ? "Essai gratuit terminé" : "Abonnement expiré"}</h1>
    <p>${k === "suspendu" ? "L’accès de ce bar a été suspendu par BISMO Agency. Le PDG doit contacter BISMO Agency pour le rétablir." : (S.bar.plan === "essai" ? "La période d’essai gratuite de " + esc(S.bar.name) + " est terminée. Prévenez votre PDG ou votre directeur : il choisit une formule en un geste depuis l’application." : "L’abonnement de " + esc(S.bar.name) + " est arrivé à échéance. Prévenez votre PDG ou votre directeur : il le renouvelle en un geste depuis l’application.")}</p>
    <p class="mu">Vos données sont conservées et seront de nouveau accessibles dès le renouvellement.</p>
    <div class="row" style="justify-content:center"><button class="btn soft" data-a="help">${ico("help")} Aide</button>${themeBtn()}<button class="btn bad" data-a="logout">${ico("out")} Se déconnecter</button></div></div>`;
}
const norm = x => String(x ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const METH = { cash: "espèces", momo: "Mobile Money", banque: "banque", tiroir: "espèces du tiroir de la caisse" };

/* Dates, planning, présences */
const today = () => new Date(Date.now() - 6 * 3600e3).toLocaleDateString("sv-SE");
const dAdd = (d, n) => { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() + n); return x.toLocaleDateString("sv-SE"); };
const monday = d => { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x.toLocaleDateString("sv-SE"); };
const wkStart = () => dAdd(monday(today()), 7 * (V.wk || 0));
const weekDays = () => [...Array(7)].map((_, i) => dAdd(wkStart(), i));
const DOW = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const t5 = t => t ? String(t).slice(0, 5) : "";
const shiftOf = (sid, d) => (S.shifts || []).find(x => x.staff_id === sid && x.day === d);
const attOf = (sid, d) => (S.attendance || []).find(x => x.staff_id === sid && x.day === d);
const period = sh => !sh ? "none" : sh.kind === "repos" ? "off" : (h => h < 12 ? "morning" : h < 17 ? "afternoon" : "night")(+t5(sh.start_time).slice(0, 2));
const PERIOD = { morning: "Matin", afternoon: "Après-midi", night: "Soir et nuit", off: "Repos", none: "Non planifié" };
const shTxt = sh => !sh ? "Non planifié" : sh.kind === "repos" ? "Repos" : `${t5(sh.start_time)} – ${t5(sh.end_time)}`;
const span = sh => { const [h1, m1] = t5(sh.start_time).split(":").map(Number), [h2, m2] = t5(sh.end_time).split(":").map(Number);
  const s = new Date(sh.day + "T12:00:00"); if (h1 < 6) s.setDate(s.getDate() + 1); s.setHours(h1, m1, 0, 0);
  const e = new Date(s); e.setHours(h2, m2, 0, 0); if (e <= s) e.setDate(e.getDate() + 1); return [s, e]; };
const dur = ms => { const m = Math.round(ms / 60000); return m < 60 ? m + " min" : Math.floor(m / 60) + " h" + (m % 60 ? " " + String(m % 60).padStart(2, "0") : ""); };
const countdown = sh => { if (!sh || sh.kind !== "travail") return ""; const [s, e] = span(sh), n = Date.now(); return n < s ? `Commence dans ${dur(s - n)}` : n < e ? `En service · fin dans ${dur(e - n)}` : "Service terminé"; };
const hours = sh => sh && sh.kind === "travail" ? (([s, e]) => (e - s) / 36e5)(span(sh)) : 0;
const ATT = { present: ["ok", "Présent"], retard: ["warn", "Retard"], absent: ["bad", "Absent"], permission: ["sky", "Permission"], repos: ["", "Repos"] };
const attPill = a => a ? `<span class="pill ${ATT[a.status][0]}">${ATT[a.status][1]}${a.status === "retard" && a.late_minutes ? ` · ${a.late_minutes} min` : ""}</span>` : `<span class="pill">Non pointé</span>`;
const nextShift = () => (S.shifts || []).filter(x => x.staff_id === S.me.id && x.kind === "travail" && x.day > today()).sort((a, b) => a.day < b.day ? -1 : 1)[0];
const crewOf = () => S.staff.filter(s => s.active && s.role !== "pdg").sort(roleSort);
const elapsed = t => Math.max(0, Date.now() - (t || 0));

