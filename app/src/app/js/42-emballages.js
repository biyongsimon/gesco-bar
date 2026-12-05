/* ═══════════════ Emballages consignés : casiers et bouteilles vides ═══════════════ */
const PACK_PRESETS = [["Casier 65 cl", 12], ["Casier 33 cl", 24], ["Casier Guinness 65 cl", 12], ["Pack 1 L", 12]];
const pkLoad = () => { if (V.pk === undefined) { V.pk = null; B.rpc("gb_pack_state", {}).then(r => { V.pk = r || []; render(); }).catch(e => { V.pk = []; toast(e.message, "err"); }); } };
const crates = (q, pc) => { const n = Math.floor(q / pc), r = q % pc; return pc > 1 && q >= pc ? `${n} casier${n > 1 ? "s" : ""}${r ? " + " + r : ""}` : ""; };
function packCard() {
  pkLoad(); const L = V.pk, f = V.pkEdit;
  if (!L) return `<div class="card"><span class="spin"></span> Emballages…</div>`;
  const bottles = S.products.filter(p => !p.parent_id && p.active && !isDishP(p) && p.category !== "Ingrédients" && p.category !== "Cuisine");
  const form = f ? `<div class="sub stack"><b>${f.id ? "Modifier l’emballage" : "Nouvel emballage consigné"}</b>
      ${f.id ? "" : `<div class="chips">${PACK_PRESETS.map(([n, pc]) => `<button class="chip" data-a="pkPreset" data-n="${n}" data-pc="${pc}">${n}</button>`).join("")}</div>`}
      <div class="row"><label class="f grow" for="pkn">Nom<input id="pkn" data-k="pkn" value="${esc(V.f.pkn ?? f.name ?? "")}" placeholder="Ex. Casier 65 cl"></label>
      <label class="f" style="flex:1 1 120px" for="pkd">Consigne par bouteille (FCFA)<input id="pkd" type="text" inputmode="numeric" pattern="[0-9]*" data-k="pkd" value="${esc(V.f.pkd ?? f.deposit ?? "")}" placeholder="Prix du dépôt"></label>
      <label class="f" style="flex:1 1 110px" for="pkc">Bouteilles par casier<input id="pkc" type="text" inputmode="numeric" pattern="[0-9]*" data-k="pkc" value="${esc(V.f.pkc ?? f.per_crate ?? 12)}"></label></div>
      <b style="font-size:13px">Boissons vendues dans cet emballage</b>
      <div class="chips">${bottles.map(p => { const on = (V.pkSel || []).includes(p.id); return `<button class="chip ${on ? "on" : ""}" data-a="pkTog" data-id="${p.id}" aria-pressed="${on}">${esc(p.name)}</button>`; }).join("")}</div>
      <div class="row"><button class="btn ghost grow" data-a="pkEditX">Annuler</button><button class="btn grow" data-a="pkSave">Enregistrer</button></div></div>` : "";
  return `<div class="card stack"><div class="between" style="flex-wrap:wrap;gap:6px"><h3>Emballages consignés (vides)</h3>${f ? "" : `<button class="btn ghost sm" data-a="pkEdit">+ Emballage</button>`}</div>
    <p class="mu" style="margin:0">Chaque bouteille vendue laisse un vide. GesCo calcule les vides que vous devez avoir ; comptez-les de temps en temps : un vide manquant, c’est la consigne perdue au dépôt.</p>
    ${form}
    ${L.map(k => { const lc = k.last_count, cnt = V.pkAct && V.pkAct.id === k.id ? V.pkAct.kind : null, ec = lc && lc.theo != null ? lc.qty - lc.theo : null;
      return `<div class="stack" style="gap:6px;padding-top:10px;border-top:1px solid var(--line)"><div class="between" style="flex-wrap:wrap;gap:6px"><div><b>${esc(k.name)}</b>
          <div class="mu">${(k.products || []).map(prodName).join(", ") || "Aucune boisson liée"} · consigne ${F(k.deposit)} / bouteille</div></div>
          <div style="text-align:right"><b class="num" style="font-size:18px">${k.theo} vides</b><div class="mu">${crates(k.theo, k.per_crate)}${k.deposit ? ` · ${F(k.theo * k.deposit)} de consigne` : ""}</div></div></div>
        ${lc ? `<div class="mu" style="font-size:13px">Dernier comptage : ${lc.qty} le ${new Date(lc.at).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}${lc.by ? " par " + esc(lc.by) : ""}${ec ? ` · <span class="${ec < 0 ? "bad-t" : "ok-t"}">écart ${ec > 0 ? "+" : ""}${ec}${k.deposit ? " (" + F(ec * k.deposit) + ")" : ""}</span>` : ec === 0 ? " · aucun écart ✓" : ""}</div>` : `<div class="note info">Commencez par compter les vides présents : c’est le point de départ.</div>`}
        ${cnt ? `<div class="sub stack"><label class="f" for="pkq">${{ comptage: "Vides comptés (bouteilles)", retour: "Vides rendus au dépôt (bouteilles)", casse: "Bouteilles cassées ou perdues" }[cnt]}<input id="pkq" type="text" inputmode="numeric" pattern="[0-9]*" data-k="pkq" value="${val("pkq")}" placeholder="${cnt === "comptage" ? k.theo : ""}"></label>
          ${cnt !== "casse" && num("pkq") && k.per_crate > 1 ? `<span class="mu">${crates(num("pkq"), k.per_crate) || num("pkq") + " bouteille(s)"}</span>` : ""}
          <div class="row"><button class="btn ghost grow" data-a="pkAct" data-id="">Annuler</button><button class="btn grow" data-a="pkGo" data-id="${k.id}">Enregistrer</button></div></div>`
        : `<div class="row"><button class="btn sm" data-a="pkAct" data-id="${k.id}" data-k="comptage">Compter les vides</button><button class="btn soft sm" data-a="pkAct" data-id="${k.id}" data-k="retour">Rendus au dépôt</button><button class="btn ghost sm" data-a="pkAct" data-id="${k.id}" data-k="casse">Casse</button><button class="btn ghost sm" data-a="pkEdit" data-id="${k.id}">Modifier</button></div>`}</div>`; }).join("") || (f ? "" : `<div class="empty">Ajoutez vos emballages : casier 65 cl, casier 33 cl…</div>`)}
    <p class="mu" style="margin:0">Les vides rendus avec un bon de commande sont retirés automatiquement à la livraison.</p></div>`;
}
A.pkEdit = d => { const k = d.id ? (V.pk || []).find(x => x.id === d.id) : {}; ["pkn", "pkd", "pkc"].forEach(x => delete V.f[x]); V.pkEdit = { ...k }; V.pkSel = [...(k.products || [])]; render(); };
A.pkEditX = () => { V.pkEdit = null; render(); };
A.pkPreset = d => { V.f.pkn = d.n; V.f.pkc = d.pc; render(); };
A.pkTog = d => { const s = V.pkSel || (V.pkSel = []), i = s.indexOf(d.id); if (i < 0) s.push(d.id); else s.splice(i, 1); render(); };
A.pkSave = () => run(async () => { const f = V.pkEdit || {};
  await B.rpc("gb_pack_save", { p_id: f.id || null, p_name: V.f.pkn ?? f.name ?? "", p_deposit: num("pkd") ?? f.deposit ?? 0, p_per_crate: num("pkc") ?? f.per_crate ?? 12, p_products: V.pkSel || [], p_active: true });
  V.pkEdit = null; V.pk = undefined; ["pkn", "pkd", "pkc"].forEach(x => delete V.f[x]); toast("Emballage enregistré."); render(); });
A.pkAct = d => { V.pkAct = d.id ? { id: d.id, kind: d.k } : null; delete V.f.pkq; render(); };
A.pkGo = d => run(async () => { const q = num("pkq"); if (q == null) throw bizErr("Indiquez la quantité."); const kind = V.pkAct.kind, k = (V.pk || []).find(x => x.id === d.id) || {};
  const r = await B.rpc("gb_pack_move", { p_pack: d.id, p_kind: kind, p_qty: q }); V.pkAct = null; delete V.f.pkq; V.pk = undefined;
  toast(kind === "comptage" ? (r.ecart ? `Comptage enregistré : ${r.ecart > 0 ? "+" : ""}${r.ecart} vide(s) par rapport au calcul${k.deposit ? " (" + F(r.ecart * k.deposit) + ")" : ""}.` : "Comptage juste ✓ : aucun vide manquant.") : "Enregistré."); render(); });
// Vides rendus avec un bon de commande
function poEmpties(po) {
  if (!opt("f_vides")) return ""; const E = po.empties || [];
  if (po.status !== "envoye") return E.length ? `<div class="mu" style="font-size:13px">Vides rendus : ${E.map(x => `${x.q} ${esc(x.n)}`).join(", ")}</div>` : "";
  if (V.poE !== po.id) return `<div class="mu" style="font-size:13px">${E.length ? `Vides rendus avec ce bon : ${E.map(x => `${x.q} ${esc(x.n)}`).join(", ")} · ` : ""}<button class="lnk" data-a="poE" data-id="${po.id}">${E.length ? "modifier" : "+ Vides rendus avec ce bon"}</button></div>`;
  pkLoad(); const L = (V.pk || []).filter(k => k.active);
  return `<div class="sub stack"><b>Vides rendus au dépôt avec ce bon</b>${L.map(k => { const cur = (E.find(x => x.k === k.id) || {}).q; return `<label class="f" for="pe_${k.id}">${esc(k.name)} (bouteilles · ${k.theo} en théorie)<input id="pe_${k.id}" type="text" inputmode="numeric" pattern="[0-9]*" data-k="pe_${k.id}" value="${esc(V.f["pe_" + k.id] ?? cur ?? "")}" placeholder="0"></label>`; }).join("") || `<span class="mu">Ajoutez d’abord vos emballages (Stock).</span>`}
    <div class="row"><button class="btn ghost grow" data-a="poE" data-id="">Annuler</button><button class="btn grow" data-a="poEGo" data-id="${po.id}">Enregistrer</button></div></div>`;
}
A.poE = d => { V.poE = d.id || null; render(); };
A.poEGo = d => run(async () => { const list = (V.pk || []).map(k => ({ k: k.id, q: num("pe_" + k.id) || 0 })).filter(x => x.q > 0);
  const r = await B.rpc("gb_po_empties", { p_po: d.id, p_list: list }); const po = (V.pos || []).find(x => x.id === d.id); if (po) po.empties = r; V.poE = null; toast("Vides enregistrés sur le bon de commande."); render(); });

