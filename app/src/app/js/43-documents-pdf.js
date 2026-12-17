/* ═══════════════ Documents PDF : rapport de clôture, bon de commande (en-tête du bar et logo) ═══════════════ */
const PDF_LIBS = [["jspdf-2.5.2.min.js", "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.2/jspdf.umd.min.js", () => window.jspdf && window.jspdf.jsPDF],
  ["jspdf-autotable-3.8.4.min.js", "https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.4/jspdf.plugin.autotable.min.js", () => window.jspdf && window.jspdf.jsPDF.API.autoTable]];
const loadJs = src => new Promise((ok, ko) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); ko(new Error(src)); }; document.head.appendChild(s); });
async function pdfLib() {
  for (const [f, cdn, ready] of PDF_LIBS) { if (ready()) continue; let ok = false;
    for (const src of [(CFG.mode === "demo" ? "web/lib/" : "/lib/") + f, cdn]) { try { await loadJs(src); if (ready()) { ok = true; break; } } catch (e) {} }
    if (!ok) throw bizErr("Impossible de préparer le PDF : vérifiez la connexion puis réessayez."); }
  return window.jspdf.jsPDF;
}
// Les polices du PDF ne connaissent que l'alphabet latin : on remplace le reste (espaces fines, apostrophes, émojis)
const pt = v => String(v ?? "").replace(/[   ]/g, " ").replace(/[’‘]/g, "'").replace(/«\s?/g, '"').replace(/\s?»/g, '"').replace(/[“”]/g, '"').replace(/…/g, "...").replace(/[—–−]/g, "-").replace(/[^\x20-\x7e\xa0-\xff\n]/g, "").trim();
const pF = n => Fs(n) + " F";
async function logoData() {
  const p = S.bar.logo_path; if (!p) return null; if (/^data:image\/png/.test(p)) return p;
  try { const b = await (await fetch(userUrl(p))).blob(); return await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.onerror = () => r(null); f.readAsDataURL(b); }); } catch (e) { return null; }
}
const PDF_BRAND = [15, 92, 60];
async function pdfStart(title, lines) {
  const J = await pdfLib(), doc = new J({ unit: "mm", format: "a4", compress: true }), W = 210, M = 14, b = S.bar, o = b.opts || {}, logo = await logoData();
  doc.setFillColor(...PDF_BRAND); doc.rect(0, 0, W, 3.5, "F");
  let x = M; if (logo) { try { const ip = doc.getImageProperties(logo), k = Math.min(24 / ip.width, 24 / ip.height); doc.addImage(logo, "PNG", M, 10, ip.width * k, ip.height * k); x = M + ip.width * k + 4; } catch (e) {} }
  doc.setTextColor(19, 32, 26).setFont("helvetica", "bold").setFontSize(15).text(pt(b.name), x, 16);
  doc.setFont("helvetica", "normal").setFontSize(8.5).setTextColor(91, 106, 98);
  [b.legal_name, b.niu ? "NIU " + b.niu : null, [b.city, o.phone].filter(Boolean).join(" · ")].filter(Boolean).forEach((l, i) => doc.text(pt(l), x, 21.5 + i * 4.2));
  doc.setTextColor(...PDF_BRAND).setFont("helvetica", "bold").setFontSize(13).text(pt(title), W - M, 16, { align: "right" });
  doc.setTextColor(91, 106, 98).setFont("helvetica", "normal").setFontSize(8.5); (lines || []).forEach((l, i) => doc.text(pt(l), W - M, 21.5 + i * 4.2, { align: "right" }));
  doc.setDrawColor(219, 227, 221).setLineWidth(0.4).line(M, 37, W - M, 37);
  return { doc, W, M, y: 44 };
}
const pdfH = (P, t) => { if (P.y > 262) { P.doc.addPage(); P.y = 18; } P.doc.setTextColor(...PDF_BRAND).setFont("helvetica", "bold").setFontSize(10).text(pt(t).toUpperCase(), P.M, P.y); P.y += 2.5; };
function pdfTable(P, head, body, opts = {}) {
  P.doc.autoTable({ startY: P.y, head: head ? [head.map(pt)] : undefined, body: body.map(r => r.map(c => typeof c === "object" && c ? { ...c, content: pt(c.content) } : pt(c))), margin: { left: P.M, right: P.M },
    styles: { font: "helvetica", fontSize: 9, cellPadding: 1.8, textColor: [19, 32, 26], lineColor: [219, 227, 221], lineWidth: 0.2 },
    headStyles: { fillColor: [233, 239, 234], textColor: [19, 32, 26], fontStyle: "bold" }, alternateRowStyles: { fillColor: [248, 250, 248] }, theme: "grid", ...opts });
  P.y = P.doc.lastAutoTable.finalY + 7;
}
function pdfEnd(P) {
  const n = P.doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) { P.doc.setPage(i); P.doc.setFont("helvetica", "normal").setFontSize(7.5).setTextColor(140, 150, 145);
    P.doc.text(pt("Document généré par GesCo Bar · gescobar-cm.pages.dev · " + new Date().toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })), P.M, 290);
    P.doc.text(`Page ${i} / ${n}`, P.W - P.M, 290, { align: "right" }); }
  return P.doc;
}
// Partage : sur téléphone, le PDF part déjà joint (WhatsApp, e-mail…) ; sinon il est enregistré et WhatsApp s'ouvre avec un court message
async function pdfSend(doc, name, text, tel) {
  const blob = doc.output("blob"); window.__lastPdf = blob;
  const file = new File([blob], name, { type: "application/pdf" });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name.replace(/\.pdf$/, ""), text }); return; } }
  catch (e) { if (e && e.name === "AbortError") return; }
  const url = URL.createObjectURL(blob), a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
  if (tel !== false) { try { window.open(waLink(tel || "", text + "\n(PDF joint)"), "_blank", "noopener"); } catch (e) {} }
  toast(tel !== false ? "PDF enregistré : joignez-le dans la conversation WhatsApp qui s’ouvre." : "PDF enregistré dans vos téléchargements.");
}
const pdfName = (k, d) => `${k}-${String(S.bar.name).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase()}-${d}.pdf`;

async function repPdf(s) {
  const d = s.date || today(), P = await pdfStart("RAPPORT DE CLÔTURE", [dfr(d, { weekday: "long", day: "numeric", month: "long", year: "numeric" }), s.par ? `Clôturée par ${s.par}${s.heure ? " à " + hm(s.heure) : ""}` : ""]);
  const { doc, M } = P, bw = (P.W - 2 * M - 9) / 4, ec = s.ecart || 0;
  [["Ventes", pF(s.ventes)], ["Espèces attendues", pF(s.attendu)], ["Espèces comptées", pF(s.compte)], ["Écart de caisse", (ec > 0 ? "+" : "") + pF(ec)]].forEach(([l, v], i) => {
    const x = M + i * (bw + 3), last = i === 3, col = last ? (ec < 0 ? [180, 48, 42] : ec > 0 ? [23, 128, 74] : [19, 32, 26]) : [19, 32, 26];
    doc.setFillColor(...(last ? (ec < 0 ? [248, 225, 223] : [225, 243, 232]) : [243, 246, 243])).roundedRect(x, P.y, bw, 17, 2, 2, "F");
    doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(91, 106, 98).text(pt(l), x + 3, P.y + 6);
    doc.setFont("helvetica", "bold").setFontSize(12).setTextColor(...col).text(pt(v), x + 3, P.y + 13); });
  P.y += 25;
  const pl = s.plats && s.plats.qte ? s.plats : null;
  pdfH(P, "Résumé de la journée");
  pdfTable(P, null, [["Ventes totales", pF(s.ventes)], ...(pl ? [[{ content: "dont boissons", styles: { cellPadding: { left: 7, top: 1.8, bottom: 1.8, right: 1.8 }, textColor: [91, 106, 98] } }, pF(s.boissons)], [{ content: "dont plats", styles: { cellPadding: { left: 7, top: 1.8, bottom: 1.8, right: 1.8 }, textColor: [91, 106, 98] } }, `${pF(pl.montant)} (${pl.qte} plat${pl.qte > 1 ? "s" : ""})`]] : []),
    ["Tickets vendus", String(s.tickets ?? 0)], ["Tickets annulés", String(s.annules ?? 0)], ["Mobile Money", pF(s.mobile_money)], ["Espèces versées par les serveuses", pF(s.especes_versees)],
    ["Monnaie rendue aux clients", "- " + pF(s.monnaie_rendue)], ...(s.entrees && s.entrees.n ? [[`Entrées à la porte (${s.entrees.n})`, pF(s.entrees.montant)]] : []), ...(s.ardoise ? [["Ventes à l'ardoise (à encaisser plus tard)", pF(s.ardoise)]] : []), ...(s.ardoise_remb ? [["Ardoises remboursées", pF(s.ardoise_remb)]] : []), ...(s.depenses_caisse ? [["Courses payées avec le tiroir", "- " + pF(s.depenses_caisse)]] : []),
    ["Espèces attendues", pF(s.attendu)], ["Espèces comptées", pF(s.compte)], [{ content: "Écart de caisse", styles: { fontStyle: "bold" } }, { content: pF(ec), styles: { fontStyle: "bold", textColor: ec < 0 ? [180, 48, 42] : [19, 32, 26] } }],
    ["Bons de reliquat émis", pF(s.bons_emis)], ...(s.non_soldes ? [["Tickets non soldés à la clôture", String(s.non_soldes)]] : [])],
    { columnStyles: { 1: { halign: "right", cellWidth: 55 } } });
  if ((s.serveuses || []).length) { pdfH(P, "Par serveuse");
    pdfTable(P, ["Serveuse", "Ventes", "Tickets", "Corrections", "Annulés", "Écart versements", "Bouteilles en main"], s.serveuses.map(w => [w.nom, pF(w.ventes), w.tickets, w.corrections, w.annules ?? 0, pF(w.ecart_versements), w.bouteilles_en_main]),
      { columnStyles: { 1: { halign: "right" }, 2: { halign: "right" }, 3: { halign: "right" }, 4: { halign: "right" }, 5: { halign: "right" }, 6: { halign: "right" } } }); }
  if (pl && (pl.detail || []).length) { pdfH(P, "Plats vendus");
    pdfTable(P, ["Plat", "Qté", "Prix", "Montant"], [...pl.detail.map(x => [x.plat, x.qte, pF(x.prix), pF(x.montant)]), [{ content: "Total", styles: { fontStyle: "bold" } }, { content: String(pl.qte), styles: { fontStyle: "bold" } }, "", { content: pF(pl.montant), styles: { fontStyle: "bold" } }]],
      { columnStyles: { 1: { halign: "right" }, 2: { halign: "right" }, 3: { halign: "right" } } }); }
  if ((s.services || []).length) { pdfH(P, "Services (relèves de caisse)");
    pdfTable(P, ["Caissière", "Relayée par", "Heure", "Ventes", "Compté", "Écart"], s.services.map(x => [x.caisse || "", x.relaye_par || "-", x.heure ? hm(x.heure) : "", pF(x.ventes || 0), pF(x.compte || 0), pF(x.ecart_service || 0)]),
      { columnStyles: { 3: { halign: "right" }, 4: { halign: "right" }, 5: { halign: "right" } } }); }
  if ((s.cuisine_pertes || []).length) { pdfH(P, "Cuisine : pertes et repas du personnel");
    pdfTable(P, ["Plat", "Qté", "Issue", "Valeur (coût)", "Note"], s.cuisine_pertes.map(x => [x.plat, x.qte, x.issue === "perte" ? "Perte" : "Personnel", pF(x.valeur || 0), x.note || ""]), { columnStyles: { 1: { halign: "right" }, 3: { halign: "right" } } }); }
  return pdfEnd(P);
}
const repText = s => `Rapport de clôture · ${S.bar.name} · ${dfr(s.date || today(), { weekday: "long", day: "numeric", month: "long" })}\nVentes : ${F(s.ventes)}${s.plats && s.plats.qte ? ` (boissons ${F(s.boissons)}, plats ${F(s.plats.montant)})` : ""}\nEspèces attendues : ${F(s.attendu)} · comptées : ${F(s.compte)} · écart : ${F(s.ecart || 0)}`;
A.repPdf = d => run(async () => { const s = V.modal && V.modal.s; if (!s) return; toast("Préparation du PDF…"); const doc = await repPdf(s);
  await pdfSend(doc, pdfName("rapport", s.date || today()), repText(s), d.wa ? "" : false); });

async function poPdf(po, px) {
  const P = await pdfStart(`BON DE COMMANDE N°${po.number}`, [new Date(po.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }), po.supplier ? "Fournisseur : " + po.supplier : "", po.supplier_phone ? "Tél. " + po.supplier_phone : ""]);
  const items = po.items || [], rows = items.map((i, k) => { const p = S.products.find(x => x.id === i.p) || { name: i.n, category: "" }, pk = packTxt(p, i.q);
    return [k + 1, i.n, String(i.q), pk || "-", ...(px ? [i.c ? pF(i.c) : "-", i.c ? pF(i.c * i.q) : "-"] : []), ""]; });
  const tot = sum(items, i => (i.c || 0) * i.q);
  pdfH(P, "Produits commandés");
  pdfTable(P, ["N°", "Produit", "Quantité", "Soit", ...(px ? ["Prix habituel", "Montant"] : []), "Livré"],
    [...rows, ...(px && tot ? [[{ content: "Total estimatif", colSpan: 5, styles: { fontStyle: "bold", halign: "right" } }, { content: pF(tot), styles: { fontStyle: "bold" } }, ""]] : [])],
    { columnStyles: { 0: { cellWidth: 10 }, 2: { halign: "right" }, ...(px ? { 4: { halign: "right" }, 5: { halign: "right" } } : {}), [px ? 6 : 4]: { cellWidth: 16 } } });
  if ((po.empties || []).length) { pdfH(P, "Emballages vides rendus au dépôt");
    pdfTable(P, ["Emballage", "Bouteilles", "Soit", "Consigne"], po.empties.map(x => [x.n, String(x.q), crates(x.q, x.pc || 12) || "-", x.d ? pF(x.q * x.d) : "-"]), { columnStyles: { 1: { halign: "right" }, 3: { halign: "right" } } }); }
  const { doc, M, W } = P;
  doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(19, 32, 26);
  const note = doc.splitTextToSize(pt(`Merci de livrer les quantités ci-dessus et de nous confirmer la livraison${(S.bar.opts || {}).phone ? " au " + S.bar.opts.phone : ""}. Cochez la colonne « Livré » à la livraison.${px ? " Les prix sont indicatifs (derniers prix connus) : le prix facturé fait foi." : ""}`), W - 2 * M);
  doc.text(note, M, P.y); P.y += note.length * 4.5 + 12; if (P.y > 250) { doc.addPage(); P.y = 30; }
  const bx = (W - 2 * M - 10) / 2;
  [["Pour " + S.bar.name, "Signature"], ["Le fournisseur", "Signature et cachet"]].forEach(([t, s], i) => { const x = M + i * (bx + 10);
    doc.setDrawColor(219, 227, 221).roundedRect(x, P.y, bx, 28, 2, 2); doc.setFont("helvetica", "bold").setFontSize(9).text(pt(t), x + 3, P.y + 6);
    doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(140, 150, 145).text(pt(s), x + 3, P.y + 11); doc.setTextColor(19, 32, 26); });
  return pdfEnd(P);
}
A.poPx = () => { V.f.po_px = !V.f.po_px; render(); };
A.poPdf = d => run(async () => { const po = (V.pos || []).find(x => x.id === d.id); if (!po) return; toast("Préparation du bon de commande…");
  const doc = await poPdf(po, !!V.f.po_px); await pdfSend(doc, pdfName("bon-de-commande-" + po.number, String(po.created_at).slice(0, 10)), poText(po), d.wa ? (po.supplier_phone || "") : false); });

function vPOs() {
  const pos = V.pos || []; if (!pos.length) return "";
  return `<div class="card stack"><div class="between" style="flex-wrap:wrap;gap:6px"><h3>Bons de commande</h3><label class="mu" style="display:flex;gap:6px;align-items:center;font-size:13px"><input type="checkbox" data-a="poPx" ${V.f.po_px ? "checked" : ""}> Prix habituels sur le PDF</label></div><div class="list">${pos.slice(0, 15).map(po => { const st = PO_ST[po.status] || ["", po.status], rcv = V.poR === po.id;
    return `<div class="stack" style="padding:10px 0;gap:6px"><div class="between"><div><b>N°${po.number}${po.supplier ? " · " + esc(po.supplier) : ""}</b>
      <div class="mu" style="font-size:13px">${new Date(po.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })} · ${(po.items || []).length} produit(s) · ${(po.items || []).slice(0, 3).map(i => `${i.q} ${esc(i.n)}`).join(", ")}${(po.items || []).length > 3 ? "…" : ""}${po.total ? " · " + F(po.total) : ""}</div></div>
      <span class="pill ${st[0]}">${st[1]}</span></div>${poEmpties(po)}
      ${po.status === "envoye" && !rcv ? `<div class="row"><button class="btn soft sm" data-a="poPdf" data-id="${po.id}" data-wa="1">${ico("send")} Envoyer le PDF sur WhatsApp</button><button class="btn ghost sm" data-a="poPdf" data-id="${po.id}">PDF</button><a class="btn ghost sm" href="${waLink(po.supplier_phone, poText(po))}" target="_blank" rel="noopener">Texte seul</a><button class="btn sm" data-a="poRecv" data-id="${po.id}">Livraison reçue</button><button class="btn ghost sm" data-a="poCancel" data-id="${po.id}">Annuler</button></div>` : po.status === "recu" && !rcv ? `<div class="row"><button class="btn ghost sm" data-a="poPdf" data-id="${po.id}">PDF du bon</button></div>` : ""}
      ${rcv ? `<div class="sub stack"><b>Ce qui a été livré</b><p class="mu" style="margin:0">Corrigez si le fournisseur a livré une autre quantité ou un autre prix. Le stock et la compta sont mis à jour automatiquement.</p>
        ${blCan() ? `<div class="row">${blPick(po.id)}</div>` : ""}${blPoNote(po)}
        ${(po.items || []).map((i, k) => `<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px 10px;padding:8px 0;border-top:1px dashed var(--line)"><b style="grid-column:1/-1">${esc(i.n)}</b>
          <label class="f" for="pr_q_${k}">Quantité<input id="pr_q_${k}" type="number" inputmode="numeric" min="0" data-k="pr_q_${k}" value="${esc(V.f["pr_q_" + k] ?? i.q)}"></label>
          <label class="f" for="pr_c_${k}">Prix d’achat (FCFA)<input id="pr_c_${k}" type="number" inputmode="numeric" min="0" data-k="pr_c_${k}" value="${esc(V.f["pr_c_" + k] ?? (i.c || ""))}" placeholder="FCFA"></label></div>`).join("")}
        <div class="row"><button class="btn ghost sm" data-a="poRecvX">Fermer</button><span class="grow"></span><button class="btn" data-a="poRecvGo" data-id="${po.id}">Valider la livraison</button></div></div>` : ""}</div>`; }).join("")}</div></div>`;
}
A.poCreate = () => run(async () => {
  const rows = reaRows(), shown = V.rea.all ? rows : rows.filter(x => x.sug > 0);
  const items = shown.map(x => ({ p: x.id, q: Math.max(0, Math.round(num("rq_" + x.id) ?? x.sug)), c: x.cout || null })).filter(i => i.q > 0);
  if (!items.length) throw bizErr("Indiquez au moins une quantité à commander.");
  const sup = (V.f.po_sup ?? LS.get(supKey(), {}).n ?? "").trim(), tel = (V.f.po_tel ?? LS.get(supKey(), {}).t ?? "").trim();
  LS.set(supKey(), { n: sup, t: tel });
  const r = await B.rpc("gb_po_create", { p_supplier: sup, p_phone: tel, p_items: items });
  Object.keys(V.f).filter(k => k.startsWith("rq_")).forEach(k => delete V.f[k]);
  await A.reaLoad(true); toast(`Bon de commande N°${r.number} créé. Touchez « Envoyer sur WhatsApp ».`);
  setTimeout(() => { const e = document.querySelector('#rea_card ~ .card'); if (e) e.scrollIntoView({ behavior: "smooth", block: "start" }); }, 80); });
A.poRecv = d => { V.poR = d.id; Object.keys(V.f).filter(k => /^pr_[qc]_/.test(k)).forEach(k => delete V.f[k]); render(); };
A.poRecvX = () => { V.poR = null; V.blPo = null; render(); };
A.poRecvGo = d => run(async () => { const po = (V.pos || []).find(x => x.id === d.id); if (!po) return;
  const items = po.items.map((i, k) => ({ p: i.p, q: Math.max(0, Math.round(num("pr_q_" + k) ?? i.q)), c: num("pr_c_" + k) ?? (i.c || null) }));
  if (!items.some(i => i.q > 0)) throw bizErr("Indiquez au moins une quantité livrée.");
  await B.rpc("gb_po_receive", { p_id: po.id, p_items: items }); V.poR = null; await blLinkPo(po.id);
  await refresh(); await A.reaLoad(true); toast(`Livraison N°${po.number} enregistrée : stock mis à jour.`); });
A.poCancel = d => ask("Annuler ce bon de commande ?", "Il restera visible dans la liste comme annulé. Le stock ne change pas.", "Annuler le bon", "poCancelGo", { id: d.id }, true);
A.poCancelGo = d => run(async () => { await B.rpc("gb_po_cancel", { p_id: d.id }); await A.reaLoad(true); toast("Bon de commande annulé."); });
