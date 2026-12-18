/* ═══════════════ Moteur DÉMO (données locales, mêmes règles que le serveur) ═══════════════ */
function DemoBackend() {
  const KEY = "gesco-demo-v20";
  let db = LS.get(KEY), sess = LS.get(KEY + "-sess");
  const listeners = [];
  const save = () => LS.set(KEY, db);
  addEventListener("storage", e => { if (e.key === KEY) { db = LS.get(KEY) || db; listeners.forEach(f => f()); } });
  const now = () => new Date().toISOString();
  const bizDate = () => new Date(Date.now() - 6 * 3600e3).toLocaleDateString("sv-SE");
  const E = m => { throw bizErr(m); };
  const ctx = () => { const s = db.staff.find(x => x.id === sess && x.active); if (!s) E("Session invalide. Reconnectez-vous."); return s; };
  const caisse = c => { if (!["caisse", "pdg"].includes(c.role)) E("Action réservée à la caisse."); };
  const pdg = c => { if (c.role !== "pdg") E("Action réservée au PDG."); };
  const stockR = c => { if (!["caisse", "directeur", "pdg"].includes(c.role)) E("Action réservée à la caisse et à la direction."); };
  const crRole = c => { if (!["caisse", "pdg", "directeur"].includes(c.role)) E("Action réservée à la caisse et à la direction."); };
  const mgr = c => { if (!["directeur", "pdg"].includes(c.role)) E("Action réservée au directeur ou au PDG."); };
  const canManage = (c, s) => { if (c.role === "pdg" && s.role !== "pdg") return; if (c.role === "directeur" && ["caisse", "serveuse"].includes(s.role)) return;
    E(s.role === "pdg" ? "Seul le PDG modifie son propre compte." : "Le directeur gère seulement la caisse et les serveuses."); };
  const log = (c, action, details) => { db.audit.unshift({ id: db.seq++, staff_id: c && c.id, action, details: details || {}, created_at: now() }); db.audit = db.audit.slice(0, 400); };
  const curDay = c => { let d = db.days.find(x => x.status === "open"); if (!d) { d = { id: uuid(), business_date: bizDate(), status: "open", opened_at: now(), opened_by: c.id }; db.days.push(d); } return d.id; };
  const prod = id => db.products.find(x => x.id === id) || E("Produit introuvable.");
  const tk = id => db.tickets.find(x => x.id === id) || E("Ticket introuvable.");
  const member = id => db.staff.find(x => x.id === id) || E("Membre introuvable.");
  const hold = (w, p, d) => { let h = db.holdings.find(x => x.waitress_id === w && x.product_id === p); if (!h) { h = { waitress_id: w, product_id: p, qty: 0 }; db.holdings.push(h); } h.qty += d; };
  const recalc = t => { t.total = t.items.reduce((a, i) => a + i.qty * i.unit_price, 0); };
  const rcode = n => { const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", b = new Uint8Array(n); crypto.getRandomValues(b); return [...b].map(x => a[x % 32]).join(""); };
  const pinOk = p => /^[0-9]{4,6}$/.test(p || "") || E("Le PIN doit contenir 4 à 6 chiffres.");
  const move = (c, p, w, q, kind) => { db.moves.unshift({ id: uuid(), product_id: p, waitress_id: w, qty: q, kind, created_by: c.id, created_at: now() }); db.moves = db.moves.slice(0, 300); };
  const own = (c, t) => { if (!["caisse", "pdg"].includes(c.role) && t.waitress_id !== c.id) E("Ce ticket appartient à une autre serveuse."); };
  const counter = t => (db.staff.find(s => s.id === t.waitress_id) || {}).role === "caisse"; // vente comptoir de la caisse
  // Cuisine (démo) : mêmes règles que le serveur
  // Espèces sorties du tiroir (courses payées par la caisse) depuis l'ouverture de la journée
  const tiroirOut = since => { const od = since || (db.days.find(x => x.status === "open") || {}).opened_at; if (!od) return 0;
    const A = db.advances || [];
    return (db.expenses || []).filter(e => e.method === "tiroir" && e.created_at >= od).reduce((x, e) => x + e.amount, 0)
      + A.filter(a => a.created_at >= od).reduce((x, a) => x + a.amount, 0) - A.filter(a => a.status === "soldee" && a.closed_at >= od).reduce((x, a) => x + a.returned, 0); };
  const advSpent = id => (db.expenses || []).filter(e => e.advance_id === id).reduce((x, e) => x + e.amount, 0);
  // Bilan de la semaine (démo) : mêmes champs que gb_private.week_stats, à partir de l'historique simulé et des tickets du jour
  const DOW = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  const plusJ = (d, n) => new Date(new Date(d + "T12:00:00").getTime() + n * 864e5).toLocaleDateString("sv-SE");
  const demoWeek = (from, to) => {
    const dates = []; for (let d = from; d <= to; d = plusJ(d, 1)) dates.push(d);
    const prev = dates.map(d => plusJ(d, -7)), dayOf = id => (db.days.find(d => d.id === id) || {}).business_date || bizDate();
    const live = db.tickets.filter(t => ["cashed", "paid"].includes(t.status)), isDish = p => p.category === "Cuisine" || ["plat", "portion"].includes(p.unit);
    const tot = ds => { let m = 0, n = 0; db.history.filter(h => ds.includes(h.date)).forEach(h => { m += h.total; n += h.tickets; });
      live.filter(t => ds.includes(dayOf(t.day_id))).forEach(t => { m += t.total; n++; }); return [m, n]; };
    const [T, N] = tot(dates), [TP] = tot(prev), pct = (a, b) => b > 0 ? Math.round((a - b) * 100 / b) : null;
    const jours = dates.map(d => ({ date: d, jour: DOW[new Date(d + "T12:00:00").getDay()], total: tot([d])[0] }));
    const best = [...jours].sort((a, b) => b.total - a.total)[0]; let worst = jours.filter(j => j.total > 0).sort((a, b) => a.total - b.total)[0]; if (worst === best) worst = null;
    const P = {}; let plats = 0;
    live.filter(t => dates.includes(dayOf(t.day_id))).forEach(t => t.items.forEach(i => { const p = db.products.find(x => x.id === i.product_id); if (!p) return;
      const o = P[p.id] = P[p.id] || { nom: p.name, qte: 0, montant: 0 }; o.qte += i.qty; o.montant += i.qty * i.unit_price; if (isDish(p)) plats += i.qty * i.unit_price; }));
    const W = {}, w0 = n => W[n] = W[n] || { nom: n, ventes: 0, tickets: 0, retards: 0, corrections: 0, annulations: 0, ecart: 0, ecarts_negatifs: 0 };
    db.history.filter(h => dates.includes(h.date)).forEach(h => { const w = w0(h.waitress); w.ventes += h.total; w.tickets += h.tickets; });
    live.filter(t => dates.includes(dayOf(t.day_id))).forEach(t => { const w = w0((db.staff.find(x => x.id === t.waitress_id) || {}).name || "?"); w.ventes += t.total; w.tickets++; w.corrections += t.corrections || 0; });
    db.remits.filter(r => r.ticket_count > 0 && dates.includes(dayOf(r.day_id))).forEach(r => { const w = w0((db.staff.find(x => x.id === r.waitress_id) || {}).name || "?"); w.ecart += r.diff; if (r.diff < 0) w.ecarts_negatifs++; });
    const srv = Object.values(W).sort((a, b) => b.ventes - a.ventes);
    const cmd = db.products.filter(p => p.active !== false && !p.parent_id && !isDish(p) && p.stock <= Math.max(p.reorder_min || 0, 6)).slice(0, 8)
      .map(p => ({ nom: p.name, stock: p.stock, chez_serveuses: 0, jours_restants: null, conseil_qte: Math.max(p.reorder_min || 0, p.pack || 12), rupture: p.stock <= 0 }));
    const ds = db.days.filter(d => dates.includes(d.business_date)), dep = (db.expenses || []).filter(e => dates.includes(e.day));
    const caisse = { ecart_versements: srv.reduce((a, w) => a + w.ecart, 0), ecart_clotures: ds.filter(d => d.status === "closed").reduce((a, d) => a + ((d.counted_cash || 0) - (d.expected_cash || 0)), 0),
      journees: ds.length, journees_cloturees: ds.filter(d => d.status === "closed").length };
    const al = [], F0 = BILAN.fcfa; if (pct(T, TP) <= -15) al.push({ niveau: "orange", texte: `Ventes en baisse de ${-pct(T, TP)} % par rapport à la semaine précédente (${F0(T)} contre ${F0(TP)}).` });
    srv.filter(w => w.ecarts_negatifs >= 2).forEach(w => al.push({ niveau: "rouge", texte: `Écarts de versement répétés pour ${w.nom} : ${w.ecarts_negatifs} fois cette semaine, ${F0(w.ecart)} au total.` }));
    cmd.filter(c => c.rupture).forEach(c => al.push({ niveau: "rouge", texte: `Rupture de stock : ${c.nom}.` }));
    return { bar: db.bar.name, periode: { du: from, au: to, jours: dates.length, prec_du: prev[0], prec_au: prev[prev.length - 1], complete: dates.length === 7 },
      ventes: { total: T, boissons: T - plats, plats, tickets: N, panier_moyen: N ? Math.round(T / N) : null, marge_brute: null, total_prec: TP, evol_pct: pct(T, TP) },
      jours, meilleur_jour: best, jour_plus_faible: worst, top_produits: Object.values(P).sort((a, b) => b.montant - a.montant).slice(0, 5), en_baisse: [], a_commander: cmd,
      serveuses: srv, caisse, depenses: { total: dep.reduce((a, e) => a + e.amount, 0), n: dep.length, principales: [] }, cuisine: null, ardoise: null, lounge: null, alertes: al };
  };
  const demoReport = (from, to) => { const st = demoWeek(from, to); db.reports = (db.reports || []).filter(r => r.week_start !== from);
    const r = { id: uuid(), week_start: from, week_end: to, stats: st, summary: BILAN.resumeCalcule(st), source: "calcul", status: "pret", created_at: now(), ready_at: now() };
    db.reports.unshift(r); db.reports.sort((a, b) => a.week_start < b.week_start ? 1 : -1); return r; };
  const lundi = d => plusJ(d, -((new Date(d + "T12:00:00").getDay() + 6) % 7));
  // Vides théoriques d'un emballage (démo) : dernier comptage + vendus/ouverts depuis − rendus − casse
  const packTheo = id => { const M = (db.pack_moves || []).filter(m => m.packaging_id === id), lc = M.filter(m => m.kind === "comptage").sort((a, b) => a.at < b.at ? 1 : -1)[0], k = (db.packagings || []).find(x => x.id === id) || {};
    const t0 = lc ? lc.at : (k.created_at || "1970"), pids = new Set(db.products.filter(p => p.packaging_id === id).map(p => p.id));
    const sold = db.tickets.filter(t => ["cashed", "paid"].includes(t.status) && (t.cashed_at || t.paid_at || t.updated_at || "") > t0).flatMap(t => t.items).filter(i => pids.has(i.product_id)).reduce((a, i) => a + i.qty, 0);
    const opened = db.moves.filter(m => m.kind === "ouverture" && m.qty < 0 && pids.has(m.product_id) && m.created_at > t0).reduce((a, m) => a - m.qty, 0);
    return (lc ? lc.qty : 0) + sold + opened - M.filter(m => ["retour", "casse"].includes(m.kind) && m.at > t0).reduce((a, m) => a + m.qty, 0); };
  const isDish = p => !!(db.bar.kitchen_on && p && (p.category === "Cuisine" || ["plat", "portion"].includes(p.unit)));
  // Menu du jour : portions commandées = plats des tickets non annulés de la journée (06:00 → 06:00)
  const dayOf = iso => new Date(new Date(iso).getTime() - 6 * 3600e3).toLocaleDateString("sv-SE");
  const mUsed = (pid, day) => db.tickets.filter(t => t.status !== "cancelled" && t.created_at && dayOf(t.created_at) === day).reduce((n, t) => n + t.items.filter(i => i.product_id === pid).reduce((a, i) => a + i.qty, 0), 0);
  const mRow = (pid, day) => (db.menu || []).find(m => m.product_id === pid && m.day === day);
  const mCheck = (p, add) => { const d0 = bizDate(); if (add <= 0 || !(db.menu || []).some(m => m.day === d0)) return; const m = mRow(p.id, d0);
    if (!m) E(`${p.name} n’est pas au menu du jour. La cuisine peut l’ajouter dans « Menu du jour ».`); if (m.epuise) E(`${p.name} est épuisé pour aujourd’hui.`); if (m.portions == null) return;
    const u = mUsed(p.id, d0); if (u >= m.portions) E(`${p.name} est épuisé pour aujourd’hui.`); if (u + add > m.portions) E(`Il ne reste que ${m.portions - u} portion(s) de ${p.name}.`);
    if (u + add === m.portions) m.sold_out_at = m.sold_out_at || now(); };
  const mCook = c => { if (c.role !== "cuisine") E("Seul le cuisinier compose le menu du jour."); demoTier(db.bar, 2, "Le menu du jour"); };
  const menuToday = () => { const d0 = bizDate(); return { day: d0, hours: (db.bar.opts && db.bar.opts.menu_h) || [6, 11, 17],
    items: (db.menu || []).filter(m => m.day === d0).map(m => ({ product_id: m.product_id, services: m.services, portions: m.portions, epuise: !!m.epuise, sold_out_at: m.sold_out_at || null, used: mUsed(m.product_id, d0), updated_at: m.updated_at })) }; };
  const kTake = (t, pid, q, c) => { if (q <= 0) return; db.kitchen = db.kitchen || []; db.bar.next_bon = db.bar.next_bon || 1;
    db.kitchen.push({ id: uuid(), ticket_id: t.id, product_id: pid, waitress_id: t.waitress_id, label: t.client_label, ticket_no: t.number, bon: db.bar.next_bon++, qty: q, status: "attente", created_at: now(), started_at: null, ready_at: null, served_at: null });
    (db.recipes || []).filter(r => r.dish_id === pid).forEach(r => { const n = Math.ceil(r.qty * q); prod(r.ingredient_id).stock -= n; move(c, r.ingredient_id, null, -n, "cuisine"); }); };
  const kRelease = (o, q, c) => (db.recipes || []).filter(r => r.dish_id === o.product_id).forEach(r => { const n = Math.ceil(r.qty * q); prod(r.ingredient_id).stock += n; move(c, r.ingredient_id, null, n, "cuisine_retour"); });
  const kSend = (t, c) => t.items.forEach(i => { if (isDish(prod(i.product_id))) kTake(t, i.product_id, i.qty, c); });
  const kReduce = (t, pid, q, c) => { const pend = (db.kitchen || []).filter(o => o.ticket_id === t.id && o.product_id === pid && o.status === "attente");
    if (pend.reduce((a, o) => a + o.qty, 0) < q) E("Ce plat est déjà en préparation en cuisine : demandez son annulation à la caisse.");
    let left = q; pend.reverse().forEach(o => { if (left <= 0) return; const k = Math.min(o.qty, left); kRelease(o, k, c); if (k === o.qty) o.status = "annule"; else o.qty -= k; left -= k; }); };
  function cancel(t, c) {
    t.items.forEach(i => { if (isDish(prod(i.product_id))) return; counter(t) ? (prod(i.product_id).stock += i.qty) : hold(t.waitress_id, i.product_id, i.qty); });
      (db.kitchen || []).filter(o => o.ticket_id === t.id && ["attente", "prep", "pret"].includes(o.status)).forEach(o => { if (o.status === "attente") { kRelease(o, o.qty, c); o.status = "annule"; } else { o.status = "a_decider"; o.note = "Table annulée"; } });
    db.vouchers.forEach(v => { if (v.ticket_id === t.id && v.status === "active") v.status = "void"; });
    log(c, "ticket_supprime", { ticket: t.number, client: t.client_label, total: t.total, statut_avant: t.status });
    t.status = "cancelled"; t.cancel_requested = false; t.updated_at = now();
  }
  const R = {
    gb_ticket_create({ p_id, p_client }) {
      const c = ctx(); p_client = (p_client || "").trim(); if (!p_client) E("Indiquez le nom du client ou un repère de table.");
      if (db.tickets.find(t => t.id === p_id)) return p_id;
      db.tickets.push({ id: p_id || uuid(), day_id: curDay(c), number: db.bar.next_ticket++, waitress_id: c.id, client_label: p_client.slice(0, 40),
        status: "draft", pay_method: null, total: 0, received: null, change_due: 0, change_status: "none", corrections: 0, cancel_requested: false,
        voucher_id: null, items: [], created_at: now(), updated_at: now() });
      return p_id;
    },
    gb_ticket_set_qty({ p_ticket, p_product, p_qty }) {
      const c = ctx(), t = tk(p_ticket);
      if (t.waitress_id !== c.id) E(c.role !== "serveuse" ? "La caisse ne peut pas modifier la commande d’une serveuse. Seule la serveuse corrige sa commande." : "Ce ticket appartient à une autre serveuse.");
      if (!["draft", "sent"].includes(t.status)) E("Ticket déjà encaissé : il est verrouillé.");
      const p = prod(p_product); p_qty = Math.max(0, Math.floor(+p_qty || 0)); if (p_qty > 200) E("Quantité trop élevée.");
      let it = t.items.find(i => i.product_id === p_product); const cur = it ? it.qty : 0, d = p_qty - cur; if (!d) return;
      if (!cur && !p.active) E("Ce produit n’est plus disponible.");
      const dish = isDish(p); if (dish && d > 0) mCheck(p, d); if (dish && t.status === "sent" && d < 0) kReduce(t, p_product, -d, c);
      if (!p_qty) t.items = t.items.filter(i => i !== it); else if (!it) t.items.push({ product_id: p_product, qty: p_qty, unit_price: p.night_price != null && nightOn(db.bar.opts) ? p.night_price : p.price }); else it.qty = p_qty;
      if (dish) { if (t.status === "sent" && d > 0) kTake(t, p_product, d, c); } else if (counter(t)) p.stock -= d; else hold(t.waitress_id, p_product, -d); recalc(t);
      if (t.status === "sent") { if (d < 0) t.corrections++; log(c, "ticket_modifie", { ticket: t.number, client: t.client_label, produit: p.name, variation: d }); }
      t.updated_at = now();
    },
    gb_ticket_send({ p_ticket }) {
      const c = ctx(), t = tk(p_ticket); own(c, t); if (t.status !== "draft") return;
      if (t.total <= 0) E("Ajoutez au moins une boisson avant d’envoyer."); t.status = "sent"; t.sent_at = now(); t.updated_at = now(); kSend(t, c);
    },
    gb_ticket_cash({ p_ticket, p_method, p_received }) {
      const c = ctx(), t = tk(p_ticket); own(c, t); if (["cashed", "paid"].includes(t.status)) return;
      const cnt = counter(t); if (cnt && t.status === "draft" && t.total > 0) { t.status = "sent"; t.sent_at = now(); kSend(t, c); }
      if (t.status !== "sent") E("Envoyez d’abord la commande à la caisse."); if (t.cancel_requested) E("Une annulation est en attente sur ce ticket.");
      let r = t.total;
      if (p_method === "cash") { r = p_received == null || p_received === "" ? t.total : +p_received; if (r < t.total) E(`Le montant reçu (${Fs(r)} FCFA) est inférieur au total (${Fs(t.total)} FCFA).`); }
      Object.assign(t, { status: cnt ? "paid" : "cashed", pay_method: p_method, received: r, change_due: r - t.total, change_status: r > t.total ? "pending" : "none", cashed_at: now(), paid_at: cnt ? now() : null, updated_at: now() });
      if (cnt && p_method === "cash") db.remits.push({ id: uuid(), day_id: curDay(c), waitress_id: t.waitress_id, expected: r, received: r, diff: 0, ticket_count: 1, created_by: c.id, created_at: now() });
    },
    gb_ticket_delete({ p_ticket }) {
      const c = ctx(), t = tk(p_ticket); if (t.status === "cancelled") return "cancelled";
      if (["caisse", "pdg"].includes(c.role)) { cancel(t, c); return "cancelled"; }
      own(c, t);
      if (t.status === "draft") { cancel(t, c); return "cancelled"; }
      if (t.status === "sent") { t.cancel_requested = true; log(c, "annulation_demandee", { ticket: t.number, client: t.client_label, total: t.total }); return "requested"; }
      E("Ticket déjà encaissé : seule la caisse peut le supprimer.");
    },
    gb_ticket_reject_cancel({ p_ticket }) { const c = ctx(); caisse(c); const t = tk(p_ticket); t.cancel_requested = false; log(c, "annulation_refusee", { ticket: t.number, client: t.client_label }); },
    gb_ticket_reopen({ p_ticket }) { ctx(); E("Commande déjà payée : elle est close. Pour une nouvelle consommation, même à la même table, la serveuse ouvre un nouveau ticket."); },
    gb_remit({ p_waitress, p_received, p_tickets = null, p_id = null }) {
      const c = ctx(); caisse(c); const old = p_id && db.remits.find(r => r.id === p_id);
      if (old) return { expected: old.expected, received: old.received, diff: old.diff, tickets: old.ticket_count, replay: true };
      if (p_received == null || p_received === "" || +p_received < 0) E("Saisissez le montant reçu.");
      const w = member(p_waitress), ts = db.tickets.filter(t => t.waitress_id === p_waitress && t.status === "cashed" && t.pay_method === "cash" && (!p_tickets || p_tickets.includes(t.id)));
      if (!ts.length) E(`Aucune espèce à recevoir de ${w.name}.`);
      const exp = ts.reduce((a, t) => a + (t.received ?? t.total), 0); ts.forEach(t => { t.status = "paid"; t.paid_at = now(); });
      db.remits.push({ id: p_id || uuid(), day_id: curDay(c), waitress_id: p_waitress, expected: exp, received: +p_received, diff: +p_received - exp, ticket_count: ts.length, created_by: c.id, created_at: now() });
      log(c, "versement", { serveuse: w.name, attendu: exp, recu: +p_received, ecart: +p_received - exp, tickets: ts.length });
      return { expected: exp, received: +p_received, diff: +p_received - exp, tickets: ts.length };
    },
    gb_momo_confirm({ p_ticket }) {
      const c = ctx(); caisse(c); const t = tk(p_ticket); if (!(t.status === "cashed" && t.pay_method === "momo")) E("Aucun paiement Mobile Money en attente sur ce ticket.");
      t.status = "paid"; t.paid_at = now(); log(c, "momo_confirme", { ticket: t.number, client: t.client_label, total: t.total });
    },
    gb_change_given({ p_ticket }) {
      const c = ctx(); caisse(c); const t = tk(p_ticket); if (t.change_status === "given") return;
      if (!(t.status === "paid" && t.change_status === "pending")) E("Validez d’abord le versement de la serveuse.");
      t.change_status = "given"; log(c, "monnaie_remise", { ticket: t.number, client: t.client_label, montant: t.change_due });
    },
    gb_voucher_issue({ p_ticket }) {
      const c = ctx(); caisse(c); const t = tk(p_ticket); if (!(t.status === "paid" && t.change_status === "pending")) E("Validez d’abord le versement de la serveuse.");
      let k; do { k = rcode(4) + "-" + rcode(4); } while (db.vouchers.some(v => v.code === k));
      const v = { id: uuid(), number: "B-" + String(db.bar.next_voucher++).padStart(4, "0"), code: k, amount: t.change_due, client_label: t.client_label,
        waitress_id: t.waitress_id, ticket_id: t.id, status: "active", issued_by: c.id, issued_at: now(), used_at: null, used_by: null };
      db.vouchers.unshift(v); t.change_status = "voucher"; t.voucher_id = v.id;
      log(c, "bon_emis", { bon: v.number, montant: v.amount, client: v.client_label }); return v;
    },
    gb_voucher_check({ p_code }) {
      const c = ctx(); caisse(c); let k = (p_code || "").trim().toUpperCase(); if (/^B-?\d+$/.test(k)) k = "B-" + k.replace(/\D/g, "").padStart(4, "0");
      const v = db.vouchers.find(x => x.code === k || x.number === k);
      log(c, "bon_verifie", { code: k, trouve: !!v }); return v ? { ...v, waitress_name: (db.staff.find(s => s.id === v.waitress_id) || {}).name } : null;
    },
    gb_voucher_use({ p_voucher }) {
      const c = ctx(); caisse(c); const v = db.vouchers.find(x => x.id === p_voucher); if (!v || v.status !== "active") E("Ce bon n’est plus valable.");
      v.status = "used"; v.used_at = now(); v.used_by = c.id; log(c, "bon_utilise", { bon: v.number, montant: v.amount });
    },
    gb_dotation({ p_waitress, p_product, p_qty }) {
      const c = ctx(); caisse(c); p_qty = Math.trunc(+p_qty || 0); if (!p_qty) E("Indiquez une quantité.");
      const w = member(p_waitress), p = prod(p_product), h = (db.holdings.find(x => x.waitress_id === p_waitress && x.product_id === p_product) || { qty: 0 }).qty;
      if (p_qty > 0 && p.stock < p_qty) E(`Stock insuffisant : il reste ${p.stock} × ${p.name}.`);
      if (p_qty < 0 && h < -p_qty) E(`${w.name} n’a que ${Math.max(h, 0)} × ${p.name} en main.`);
      p.stock -= p_qty; hold(p_waitress, p_product, p_qty); move(c, p_product, p_waitress, p_qty, p_qty > 0 ? "dotation" : "reprise");
    },
    gb_fill_missing({ p_waitress }) {
      const c = ctx(); caisse(c); let n = 0;
      db.holdings.filter(h => h.waitress_id === p_waitress && h.qty < 0).forEach(h => { const q = Math.min(-h.qty, prod(h.product_id).stock); if (q > 0) { R.gb_dotation({ p_waitress, p_product: h.product_id, p_qty: q }); n += q; } });
      return n;
    },
    gb_appro({ p_product, p_qty, p_unit_cost }) {
      const c = ctx(); stockR(c); p_qty = Math.trunc(+p_qty || 0); if (p_qty <= 0) E("La quantité doit être positive.");
      const p = prod(p_product); if (p_unit_cost != null) p.cost = +p_unit_cost; p.stock += p_qty; move(c, p.id, null, p_qty, "appro"); db.moves[0].unit_cost = p.cost || 0;
      log(c, "approvisionnement", { produit: p.name, quantite: p_qty, montant: p_qty * (p.cost || 0) });
    },
    gb_reappro({ p_days }) { const c = ctx(); if (!["caisse", "pdg", "directeur"].includes(c.role)) E("Action réservée à la caisse et à la direction.");
      const days = Math.min(60, Math.max(1, +p_days || 7)), since = Date.now() - 14 * 864e5, win = 3; // démo : rythme d'exemple + ventes réelles du jour
      const sold = {}; db.tickets.filter(t => !["draft", "cancelled"].includes(t.status) && new Date(t.created_at) > since).forEach(t => t.items.forEach(i => { sold[i.product_id] = (sold[i.product_id] || 0) + i.qty; }));
      const RY = { "Castel": 9, "33 Export": 7, "Guinness": 5, "Mützig": 3, "Beaufort": 3, "Orijin": 4, "Coca": 5, "Top": 2, "Heineken": 2, "Petite Guinness": 3, "Tangui": 3, "Supermont": 2, "Booster": 1.5, "Vimto": 1, "Planet": 1.5, "Malta": 1 };
      const items = db.products.filter(p => !p.parent_id && p.active && !isDish(p) && p.category !== "Cuisine").map(p => { const kids = db.products.filter(g => g.parent_id === p.id), rk = Object.keys(RY).find(k => p.name.startsWith(k));
        const vendu = (sold[p.id] || 0) + kids.reduce((a, g) => a + (sold[g.id] || 0) / (g.doses || 1), 0) + (rk ? RY[rk] * win : 0);
        const en_main = db.holdings.filter(h => h.product_id === p.id).reduce((a, h) => a + Math.max(0, h.qty), 0), verres = kids.reduce((a, g) => a + g.stock / (g.doses || 1), 0);
        const dispo = p.stock + en_main + verres, pj = vendu / win;
        const mini = p.reorder_min || 0;
        return { id: p.id, stock: p.stock, en_main, vendu: Math.round(vendu * 10) / 10, par_jour: Math.round(pj * 100) / 100, dispo: Math.round(dispo * 10) / 10, min: mini,
          jours: vendu > 0 ? Math.round(dispo / pj * 10) / 10 : null, conseil: Math.max(0, Math.ceil(pj * days + mini - dispo)), cout: p.cost || 0 }; });
      return { items, fenetre: win, jours_couverts: days }; },
    gb_po_create({ p_supplier, p_phone, p_items }) { const c = ctx(); stockR(c); db.pos = db.pos || [];
      const items = (p_items || []).filter(i => +i.q > 0).map(i => { const p = prod(i.p); return { p: p.id, n: p.name, q: Math.round(+i.q), c: Math.max(0, +(i.c ?? p.cost) || 0) }; });
      if (!items.length) E("Ajoutez au moins une quantité.");
      const po = { id: uuid(), number: db.pos.length + 1, supplier: (p_supplier || "").trim() || null, supplier_phone: String(p_phone || "").replace(/[^0-9+]/g, "") || null, status: "envoye", items, total: items.reduce((a, i) => a + i.q * i.c, 0), created_by: c.id, created_at: now() };
      db.pos.push(po); log(c, "bon_commande", { numero: po.number, fournisseur: po.supplier, montant: po.total }); return { id: po.id, number: po.number }; },
    gb_po_receive({ p_id, p_items }) { const c = ctx(); stockR(c); const po = (db.pos || []).find(x => x.id === p_id) || E("Bon de commande introuvable.");
      if (po.status !== "envoye") E("Ce bon de commande est déjà traité."); const got = [];
      (p_items || po.items).forEach(i => { const q = Math.round(+i.q || 0); if (q <= 0) return; const p = prod(i.p), uc = +i.c > 0 ? +i.c : (p.cost || 0);
        p.stock += q; if (+i.c > 0) p.cost = +i.c; move(c, p.id, null, q, "appro"); db.moves[0].unit_cost = uc; got.push({ p: p.id, n: p.name, q, c: uc }); });
      Object.assign(po, { status: "recu", items: got, total: got.reduce((a, i) => a + i.q * i.c, 0), received_at: now() });
      (po.empties || []).forEach(x => { if ((db.packagings || []).some(k => k.id === x.k)) db.pack_moves.push({ id: uuid(), packaging_id: x.k, kind: "retour", qty: x.q, theo: packTheo(x.k), po: po.number, note: "Rendus avec le bon N°" + po.number, by: c.name, at: now() }); });
      log(c, "livraison_recue", { numero: po.number, fournisseur: po.supplier, montant: po.total }); },
    // Contrôle : mêmes faits que gb_private.vigilance (migration 042) ; l'historique de démo y ajoute quelques faits d'exemple
    gb_vigilance({ p_days }) { const c = ctx(); if (!["pdg", "directeur"].includes(c.role)) E("Action réservée au directeur ou au PDG."); demoTier(db.bar, 2, "Le contrôle anti-vol");
      const days = Math.min(60, Math.max(1, +p_days || 14)), td = bizDate(), from = plusJ(td, 1 - days), inP = d => d >= from && d <= td;
      const dayOf = id => (db.days.find(d => d.id === id) || {}).business_date || td, nm = id => (db.staff.find(s => s.id === id) || {}).name || "?";
      const hist = db.history.filter(h => inP(h.date)), share = days / 14;
      const EX = { Carine: { manque: 3, n: 3, corr: 0.15, ret: 2 }, Brigitte: { manque: 0, n: 0, corr: 0.03, ret: 3, ann: 1 }, Aline: { manque: 0.2, n: 1, corr: 0.02 } };
      const srv = db.staff.filter(s => s.role === "serveuse").map(s => {
        const h = hist.filter(x => x.waitress === s.name), ts = db.tickets.filter(t => t.waitress_id === s.id && inP(dayOf(t.day_id)));
        const sold = ts.filter(t => ["cashed", "paid"].includes(t.status)), ex = EX[s.name] || {};
        const m = { id: s.id, nom: s.name, actif: s.active !== false, ventes: h.reduce((a, x) => a + x.total, 0) + sold.reduce((a, t) => a + t.total, 0),
          tickets: h.reduce((a, x) => a + x.tickets, 0) + sold.length, corrections: ts.filter(t => t.status !== "draft").reduce((a, t) => a + (t.corrections || 0), 0),
          annulations: ts.filter(t => t.status === "cancelled" && t.sent_at).length, brouillons: 0, brouillons_montant: 0, manque: 0, n_manques: 0, retards: 0 };
        m.especes = Math.round(m.tickets * 0.7);
        ts.filter(t => t.status === "draft" && t.total > 0 && Date.now() - new Date(t.created_at) > 72e5).forEach(t => { m.brouillons++; m.brouillons_montant += t.total; });
        ts.filter(t => t.pay_method === "cash" && t.cashed_at && ((t.paid_at ? new Date(t.paid_at) : t.status === "cashed" ? Date.now() : 0) - new Date(t.cashed_at)) > 27e5).forEach(() => m.retards++);
        db.remits.filter(r => r.waitress_id === s.id && r.ticket_count > 0 && r.diff < 0 && inP(dayOf(r.day_id))).forEach(r => { m.manque -= r.diff; m.n_manques++; });
        if (h.length) { m.manque += Math.round(m.ventes * (ex.manque || 0) / 100 / 50) * 50; m.n_manques += Math.round((ex.n || 0) * share); m.corrections += Math.round(m.tickets * (ex.corr || 0));
          m.retards += Math.round((ex.ret || 0) * share); m.annulations += Math.round((ex.ann || 0) * share); }
        return m; }).filter(m => m.actif || m.tickets);
      const an = [], F0 = BILAN.fcfa;
      db.days.filter(d => d.status === "closed" && inP(d.business_date) && (d.counted_cash || 0) - (d.expected_cash || 0) <= -1000).forEach(d => { const e = d.counted_cash - d.expected_cash;
        an.push({ code: "cloture", date: d.business_date, niveau: e <= -5000 ? "rouge" : "orange", texte: `Clôture : il manque ${F0(-e)} dans la caisse (clôturée par ${nm(d.closed_by)}).` }); });
      if (hist.length && days >= 7) an.push({ code: "cloture", date: plusJ(td, -3), niveau: "orange", texte: "Clôture : il manque 3 500 FCFA dans la caisse (clôturée par Mireille)." });
      const aud = db.audit.filter(a => inP(new Date(a.created_at).toLocaleDateString("sv-SE")));
      const sup = {}; aud.filter(a => a.action === "ticket_supprime" && ["cashed", "paid"].includes(a.details.statut_avant)).forEach(a => { const o = sup[a.staff_id] = sup[a.staff_id] || { n: 0, m: 0, d: a.created_at }; o.n++; o.m += a.details.total || 0; });
      Object.entries(sup).forEach(([id, o]) => an.push({ code: "suppression", date: new Date(o.d).toLocaleDateString("sv-SE"), niveau: "rouge", texte: `${nm(id)} a supprimé ${o.n} ticket(s) déjà encaissé(s), pour ${F0(o.m)}. Vérifiez chacun dans le Journal.` }));
      aud.filter(a => a.action === "inventaire" && a.details.manquant_valeur > 0).forEach(a => an.push({ code: "inventaire", date: new Date(a.created_at).toLocaleDateString("sv-SE"), niveau: a.details.manquant_valeur >= 10000 ? "rouge" : "orange",
        texte: `Inventaire de ${nm(a.staff_id)} : ${a.details.ecarts || 0} produit(s) en écart, ${F0(a.details.manquant_valeur)} de marchandise manquante au prix d'achat.` }));
      an.sort((a, b) => (b.niveau === "rouge") - (a.niveau === "rouge") || (a.date < b.date ? 1 : -1));
      return { periode: { du: from, au: td, jours: days }, serveuses: srv, anomalies: an }; },
    // Plusieurs établissements : le bar de démo, plus un second établissement d'exemple (il ne s'ouvre pas)
    gb_group_overview() { const c = ctx(); if (c.role !== "pdg") E("Réservé au PDG."); demoTier(db.bar, 2, "La vue plusieurs établissements"); const td = bizDate(), m0 = td.slice(0, 8) + "01";
      const dayOf = id => (db.days.find(d => d.id === id) || {}).business_date || td, sold = t => ["cashed", "paid"].includes(t.status);
      const ici = db.tickets.filter(t => dayOf(t.day_id) === td), hm = db.history.filter(h => h.date >= m0 && h.date <= td);
      const mp0 = plusJ(m0, -30).slice(0, 8) + "01", mp1 = plusJ(td, -30), hp = db.history.filter(h => h.date >= mp0 && h.date <= mp1);
      const vig = R.gb_vigilance({ p_days: 14 }), dj = db.days.find(d => d.business_date === td);
      const moi = { id: db.bar.id, nom: db.bar.name, ville: db.bar.city, code: db.bar.code, plan: db.bar.plan, plan_until: db.bar.plan_until, suspendu: false, journee: dj ? dj.status : "fermee",
        aujourdhui: ici.filter(sold).reduce((a, t) => a + t.total, 0), tickets_jour: ici.filter(sold).length, en_service: ici.filter(t => t.status === "sent").length,
        chez_serveuses: db.tickets.filter(t => t.status === "cashed").reduce((a, t) => a + t.total, 0),
        mois: hm.reduce((a, h) => a + h.total, 0) + ici.filter(sold).reduce((a, t) => a + t.total, 0), mois_prec: hp.reduce((a, h) => a + h.total, 0),
        ruptures: db.products.filter(p => !p.parent_id && !isDish(p) && p.stock <= 0).length, equipe: db.staff.filter(s => s.active !== false).length, vigilance: vig };
      if (!db.group) return { groupe: null, ici: moi.id, bars: [moi] };
      const ex = { id: "demo-bastos", nom: "Le Manguier Bastos", ville: "Bastos, Yaoundé", code: "BASTO2", plan: "resto", plan_until: plusJ(td, 5), suspendu: false, journee: "open",
        aujourdhui: 86400, tickets_jour: 41, en_service: 3, chez_serveuses: 7200, mois: Math.round(moi.mois * 0.62 / 50) * 50, mois_prec: Math.round(moi.mois_prec * 0.7 / 50) * 50, ruptures: 2, equipe: 7,
        vigilance: { serveuses: [{ id: "x1", nom: "Prisca", ventes: 210000, tickets: 96, especes: 70, retards: 9, corrections: 2, annulations: 1, brouillons: 0, manque: 0, n_manques: 0 },
          { id: "x2", nom: "Sandrine", ventes: 185000, tickets: 88, especes: 61, retards: 1, corrections: 1, annulations: 0, brouillons: 0, manque: 0, n_manques: 0 }], anomalies: [] } };
      return { groupe: { id: "demo-groupe", nom: db.group }, ici: moi.id, bars: [moi, ex] }; },
    // WhatsApp : la démo simule la liaison (aucun message n'est envoyé)
    gb_wa_status() { const c = ctx(); if (!["pdg", "directeur"].includes(c.role)) E("Action réservée au directeur ou au PDG."); const l = (db.wa || {})[c.id];
      return { actif: true, formule: tier(db.bar) >= 2, lie: !!l, numero: l ? "+237 ••• " + l.phone.slice(-4) : null, alertes: l ? l.notify : true, depuis: l ? l.at : null, numero_gesco: "237673383951" }; },
    gb_wa_link_start() { const c = ctx(); if (!["pdg", "directeur"].includes(c.role)) E("Action réservée au directeur ou au PDG."); demoTier(db.bar, 2, "L’agent WhatsApp");
      const k = String(Math.floor(100000 + Math.random() * 899999)); db.waCode = { code: k, staff: c.id }; db.wa = db.wa || {};
      db.wa[c.id] = { phone: "237690000" + String(Math.floor(100 + Math.random() * 899)), notify: true, at: now() };   // démo : comme si le message était parti
      return { code: k, texte: "GESCO " + k, numero: "237673383951", expire: new Date(Date.now() + 18e5).toISOString() }; },
    gb_wa_settings({ p_notify, p_unlink }) { const c = ctx(); if (!["pdg", "directeur"].includes(c.role)) E("Action réservée au directeur ou au PDG."); db.wa = db.wa || {};
      if (p_unlink) { delete db.wa[c.id]; log(c, "whatsapp_delie", {}); } else if (p_notify != null && db.wa[c.id]) db.wa[c.id].notify = !!p_notify; },
    gb_group_rename({ p_name }) { const c = ctx(); if (c.role !== "pdg") E("Réservé au PDG."); demoTier(db.bar, 2, "La vue plusieurs établissements"); if (!db.group) E("Vous n’avez pas encore de groupe.");
      const n = String(p_name || "").trim(); if (n.length < 1 || n.length > 60) E("Nom du groupe : 1 à 60 caractères."); db.group = n; },
    gb_bl_apply({ p_scan, p_supplier, p_items }) { const c = ctx(); stockR(c); const sc = (db.scans || []).find(x => x.id === p_scan) || E("Bon de livraison introuvable.");
      if (sc.status === "applique") E("Ce bon de livraison est déjà ajouté au stock."); if (sc.status !== "lu") E("Ce bon n’a pas pu être lu. Saisissez la livraison à la main.");
      if (!Array.isArray(p_items) || !p_items.length) E("Choisissez au moins un produit à ajouter."); const got = [];
      p_items.forEach(i => { const q = Math.round(+i.q || 0); if (q <= 0) return; if (q > 100000) E("Quantité trop élevée."); const p = prod(i.p); if (p.parent_id) E("Produit introuvable.");
        const uc = +i.c > 0 ? +i.c : (p.cost || 0); p.stock += q; if (+i.c > 0) p.cost = +i.c; move(c, p.id, null, q, "appro"); db.moves[0].unit_cost = uc; got.push({ p: p.id, n: p.name, q, c: uc }); });
      if (!got.length) E("Indiquez au moins une quantité."); const tot = got.reduce((a, i) => a + i.q * i.c, 0);
      Object.assign(sc, { status: "applique", items: got, total: tot, applied_at: now(), supplier: (p_supplier || "").trim() || sc.supplier });
      log(c, "livraison_photo", { fournisseur: sc.supplier, numero: sc.doc_ref, produits: got.length, montant: tot, scan: sc.id }); return { produits: got.length, montant: tot }; },
    gb_bl_link_po({ p_scan, p_po }) { const c = ctx(); stockR(c); const sc = (db.scans || []).find(x => x.id === p_scan && x.status === "lu"), po = (db.pos || []).find(x => x.id === p_po && x.status === "recu");
      if (!sc || !po) return; Object.assign(sc, { status: "applique", po_id: po.id, items: po.items, total: po.total, applied_at: now() }); log(c, "bon_photo_joint", { numero: po.number, scan: sc.id }); },
    gb_product_rule({ p_id, p_min, p_pack }) { const c = ctx(); stockR(c); const p = prod(p_id);
      if (p_min != null && (p_min < 0 || p_min > 100000)) E("Stock minimum invalide."); if (p_pack != null && (p_pack < 1 || p_pack > 500)) E("Taille du casier invalide.");
      p.reorder_min = p_min || null; p.pack = p_pack || null; log(c, "regle_reappro", { produit: p.name, minimum: p_min, casier: p_pack }); },
    gb_kitchen_step({ p_id, p_status }) { const c = ctx(), o = (db.kitchen || []).find(x => x.id === p_id) || E("Bon cuisine introuvable.");
      if (o.status === p_status && ["prep", "pret", "servi", "attente"].includes(p_status)) return;
      if (!["attente", "prep", "pret"].includes(o.status)) E("Ce bon n’est plus en cours.");
      if (p_status === "servi") { if (o.waitress_id !== c.id && !c.head) E("Seule la serveuse de la table (ou la cheffe de salle) récupère ce plat.");
        if (o.status !== "pret") E("Le plat n’est pas encore prêt."); o.status = "servi"; o.served_at = now(); return; }
      if (!["prep", "pret", "attente"].includes(p_status)) E("Étape inconnue."); if (c.role !== "cuisine") E("Seule la cuisine indique qu’un plat est commencé ou prêt.");
      Object.assign(o, { status: p_status, started_at: ["prep", "pret"].includes(p_status) ? (o.started_at || now()) : null, ready_at: p_status === "pret" ? now() : null, cook_id: c.id }); },
    gb_kitchen_decide({ p_id, p_choice, p_note }) { const c = ctx(); if (c.role !== "cuisine") E("C’est la cuisine qui décide du sort d’un plat annulé.");
      const o = (db.kitchen || []).find(x => x.id === p_id) || E("Bon cuisine introuvable."); if (o.status === p_choice && o.decided_at) return;
      if (!["a_decider", "revente"].includes(o.status)) E("Ce plat n’attend pas de décision.");
      if (!["revente", "personnel", "perte"].includes(p_choice)) E("Choix inconnu."); Object.assign(o, { status: p_choice, decided_at: now(), decided_by: c.id, note: (p_note || "").trim() || o.note });
      const p = prod(o.product_id); log(c, "plat_" + p_choice, { plat: p.name, qte: o.qty, bon: o.bon, valeur: o.qty * (p.cost || 0), motif: p_note }); },
    gb_kitchen_reuse({ p_order, p_kept }) { const c = ctx(); if (c.role !== "cuisine") E("Seule la cuisine sert un plat gardé.");
      const o = (db.kitchen || []).find(x => x.id === p_order) || E("Bon cuisine introuvable."); if (!["attente", "prep"].includes(o.status)) E("Ce bon n’attend plus de préparation.");
      const k = db.kitchen.find(x => x.id === p_kept && x.status === "revente" && x.product_id === o.product_id && Date.now() - new Date(x.decided_at) < 6 * 3600e3) || E("Plat gardé introuvable ou gardé depuis plus de 6 h.");
      const n = Math.min(o.qty, k.qty); kRelease(o, n, c); if (n === k.qty) k.status = "reutilise"; else k.qty -= n;
      const done = { status: "pret", started_at: o.started_at || now(), ready_at: now(), cook_id: c.id, note: "Plat gardé (bon " + k.bon + ")" };
      if (n === o.qty) Object.assign(o, done); else { o.qty -= n; db.kitchen.push({ ...o, id: uuid(), qty: n, ...done }); }
      log(c, "plat_revendu", { plat: prod(o.product_id).name, qte: n, bon_garde: k.bon, bon: o.bon }); },
    gb_staff_head({ p_staff, p_on }) { const c = ctx(); mgr(c); const x = member(p_staff); if (p_on && x.role !== "serveuse") E("Seule une serveuse peut être cheffe de salle."); x.head = !!p_on; log(c, "cheffe_de_salle", { nom: x.name, active: !!p_on }); },
    gb_ticket_transfer({ p_ticket, p_to }) { const c = ctx(), t = tk(p_ticket); if (!["draft", "sent"].includes(t.status)) E("Cette table est déjà encaissée : la serveuse verse d’abord l’argent à la caisse.");
      const d = db.staff.find(x => x.id === p_to && x.active && x.role === "serveuse") || E("Serveuse introuvable."); if (d.id === t.waitress_id) E("Cette table est déjà à " + d.name + ".");
      if (!(["caisse", "directeur", "pdg"].includes(c.role) || c.head || t.waitress_id === c.id)) E("Seules la cheffe de salle, la caisse ou la serveuse de la table peuvent la confier.");
      const f = (db.staff.find(x => x.id === t.waitress_id) || {}).name; t.waitress_id = p_to; t.updated_at = now();
      (db.kitchen || []).filter(o => o.ticket_id === t.id && ["attente", "prep", "pret"].includes(o.status)).forEach(o => o.waitress_id = p_to);
      log(c, "table_transferee", { ticket: t.number, client: t.client_label, de: f, vers: d.name }); },
    gb_handover({ p_counted, p_note }) { const c = ctx(); caisse(c); if (p_counted == null || p_counted < 0) E("Saisissez les espèces comptées dans la caisse.");
      const d = db.days.find(x => x.status === "open") || E("Aucune journée de service ouverte."); db.handovers = db.handovers || [];
      const hs = db.handovers.filter(h => h.day_id === d.id); if (hs.some(h => !h.confirmed_at)) E("Une relève attend déjà la confirmation de la caisse suivante.");
      const prev = hs[hs.length - 1], t0 = prev ? prev.created_at : d.opened_at, T = db.tickets.filter(t => t.day_id === d.id), at = t => t.cashed_at || t.paid_at || t.updated_at;
      const sold = T.filter(t => ["cashed", "paid"].includes(t.status) && at(t) >= t0), cashAll = db.remits.filter(r => r.day_id === d.id).reduce((x, r) => x + r.received, 0);
      const chg = T.filter(t => t.change_status === "given").reduce((x, t) => x + (t.change_due || 0), 0), exp = cashAll - chg - tiroirOut(d.opened_at), by = {};
      sold.forEach(t => { const n = (db.staff.find(x => x.id === t.waitress_id) || {}).name || "?"; by[n] = by[n] || { nom: n, ventes: 0, tickets: 0 }; by[n].ventes += t.total; by[n].tickets++; });
      const sm = { ventes: sold.reduce((x, t) => x + t.total, 0), tickets: sold.length, mobile_money: sold.filter(t => t.status === "paid" && t.pay_method === "momo").reduce((x, t) => x + t.total, 0),
        especes_versees: db.remits.filter(r => r.day_id === d.id && r.created_at >= t0).reduce((x, r) => x + r.received, 0), depenses_caisse: tiroirOut(t0), attendu: exp, compte: p_counted, ecart: p_counted - exp,
        ecart_service: (p_counted - exp) - (prev ? prev.diff : 0), debut: t0, fin: now(), serveuses: Object.values(by) };
      const h = { id: uuid(), day_id: d.id, from_staff: c.id, to_staff: null, period_start: t0, counted: p_counted, expected: exp, diff: p_counted - exp, summary: sm, note: (p_note || "").trim() || null, created_at: now(), confirmed_at: null };
      db.handovers.push(h); log(c, "releve_caisse", { ventes: sm.ventes, compte: p_counted, ecart_service: sm.ecart_service }); return { ...sm, id: h.id }; },
    gb_handover_confirm({ p_id }) { const c = ctx(); caisse(c); const h = (db.handovers || []).find(x => x.id === p_id && !x.confirmed_at) || E("Relève introuvable ou déjà confirmée.");
      if (h.from_staff === c.id && c.role === "caisse") E("C’est la caissière qui prend le service qui confirme la relève."); h.to_staff = c.id; h.confirmed_at = now(); log(c, "releve_confirmee", { fond_de_caisse: h.counted }); },
    // Argent du marché : la caissière remet l'argent (tiroir), le cuisinier saisit ses achats, la caissière reçoit la monnaie
    gb_market_advance({ p_cook, p_amount }) { const c = ctx(); if (c.role !== "caisse") E("Seule la caissière remet l’argent du marché."); demoTier(db.bar, 2, "Le module Cuisine");
      if (!db.days.find(x => x.status === "open")) E("Aucune journée de service ouverte : le tiroir n’a pas encore d’espèces.");
      const ck = db.staff.find(x => x.id === p_cook && x.role === "cuisine" && x.active) || E("Choisissez le cuisinier qui part au marché."); const m = Math.round(+p_amount);
      if (!(m >= 100 && m <= 5e6)) E("Indiquez le montant remis (au moins 100 FCFA).");
      db.advances = db.advances || []; const o = db.advances.find(a => a.cook_id === ck.id && a.status === "ouverte");
      if (o) E(`${ck.name} a déjà ${F(o.amount)} d’argent du marché à solder : recevez d’abord sa monnaie.`);
      const id = uuid(); db.advances.unshift({ id, cook_id: ck.id, amount: m, returned: null, status: "ouverte", created_by: c.id, created_at: now(), closed_at: null });
      log(c, "argent_marche_remis", { cuisinier: ck.name, montant: m }); return id; },
    gb_market_advance_close({ p_id, p_returned }) { const c = ctx(); if (c.role !== "caisse") E("Seule la caissière reçoit la monnaie du marché.");
      const o = (db.advances || []).find(a => a.id === p_id) || E("Argent du marché introuvable."); if (o.status !== "ouverte") E("Déjà soldé.");
      if (!db.days.find(x => x.status === "open")) E("Ouvrez la journée pour remettre la monnaie dans le tiroir.");
      const r = Math.round(+p_returned); if (!(r >= 0 && r <= o.amount) || p_returned === "" || p_returned == null) E(`Monnaie rendue : entre 0 et ${F(o.amount)}.`);
      const sp = advSpent(o.id), ex = o.amount - sp; Object.assign(o, { status: "soldee", returned: r, closed_at: now(), closed_by: c.id });
      log(c, "argent_marche_solde", { cuisinier: (db.staff.find(x => x.id === o.cook_id) || {}).name, remis: o.amount, achats: sp, attendu: ex, rendu: r, ecart: r - ex });
      return { remis: o.amount, achats: sp, attendu: ex, rendu: r, ecart: r - ex }; },
    gb_market_add({ p_items, p_method }) { const c = ctx(); if (c.role !== "cuisine") E("Les courses du marché sont saisies par le cuisinier."); demoTier(db.bar, 2, "Le module Cuisine");
      const o = (db.advances || []).find(a => a.cook_id === c.id && a.status === "ouverte");
      const meth = ["avance", "cash", "momo"].includes(p_method) ? p_method : o ? "avance" : "cash";
      if (meth === "avance" && !o) E("Vous n’avez pas d’argent du marché reçu de la caisse : choisissez « Mon argent » ou Mobile Money.");
      if (!(p_items || []).length) E("Ajoutez au moins un article."); let tot = 0;
      p_items.forEach(it => { const a = String(it.a || "").trim().slice(0, 60), m = Math.round(+it.m); if (!a) E("Indiquez l’article acheté."); if (!(m > 0)) E(`Indiquez le montant de « ${a} ».`); tot += m; });
      if (meth === "avance") { const sp = advSpent(o.id); if (sp + tot > o.amount) E(`Ces achats (${F(tot)}) dépassent l’argent reçu de la caisse : il reste ${F(o.amount - sp)}. Mettez le surplus en « Mon argent ».`); }
      p_items.forEach(it => db.expenses.push({ id: uuid(), day: bizDate(), category: "Courses du marché", label: String(it.a).trim().slice(0, 60) + (String(it.q || "").trim() ? " · " + String(it.q).trim().slice(0, 40) : ""),
        amount: Math.round(+it.m), method: meth, created_by: c.id, created_at: now(), advance_id: meth === "avance" ? o.id : null }));
      log(c, "courses_marche", { articles: p_items.length, total: tot, argent_caisse: meth === "avance" }); return p_items.length; },
    gb_market_list({ p_day } = {}) { const c = ctx(); if (!["cuisine", "caisse", "pdg", "directeur"].includes(c.role)) E("Action réservée à la cuisine, la caisse et la direction.");
      const dd = p_day || bizDate(), M = db.expenses.filter(e => e.category === "Courses du marché"), wk = new Date(new Date(dd + "T12:00:00") - 7 * 864e5).toLocaleDateString("sv-SE");
      const od = (db.days.find(x => x.status === "open") || {}).opened_at || new Date(Date.now() - 18 * 3600e3).toISOString();
      return { day: dd, items: M.filter(e => e.day === dd).map(e => ({ id: e.id, label: e.label, amount: e.amount, method: e.method, by: (db.staff.find(x => x.id === e.created_by) || {}).name, at: e.created_at, advance_id: e.advance_id || null })),
        week: M.filter(e => e.day > wk && e.day <= dd).reduce((x, e) => x + e.amount, 0), tiroir_jour: tiroirOut(),
        avances: (db.advances || []).filter(a => (c.role !== "cuisine" || a.cook_id === c.id) && (a.status === "ouverte" || a.closed_at >= od)).map(a => { const sp = advSpent(a.id);
          return { id: a.id, cook_id: a.cook_id, cuisinier: (db.staff.find(x => x.id === a.cook_id) || {}).name, montant: a.amount, achats: sp, rendu: a.returned, statut: a.status, le: a.created_at, solde_le: a.closed_at,
            ecart: a.status === "soldee" ? a.returned - (a.amount - sp) : null }; }) }; },
    gb_market_delete({ p_id }) { const c = ctx(), e = db.expenses.find(x => x.id === p_id && x.category === "Courses du marché") || E("Achat introuvable.");
      if (!(c.role === "pdg" || e.created_by === c.id)) E("Seul le cuisinier qui l’a saisi peut le retirer.");
      if (e.advance_id && (db.advances || []).some(a => a.id === e.advance_id && a.status === "soldee")) E("Cet argent du marché est déjà soldé avec la caissière : l’achat ne peut plus être retiré.");
      if (e.method === "tiroir") { const od = db.days.find(x => x.status === "open"); if (!od || e.created_at < od.opened_at) E("Cet achat payé avec le tiroir appartient à une journée clôturée : il ne peut plus être retiré."); }
      db.expenses = db.expenses.filter(x => x !== e); log(c, "courses_retirees", { article: e.label, montant: e.amount }); },
    gb_bar_opts({ p_patch }) { const c = ctx(); if (c.role !== "pdg") E("Seul le PDG modifie ces réglages."); const o = { ...(db.bar.opts || {}) };
      Object.entries(p_patch || {}).forEach(([k, v]) => { if (k === "billing_email") { if (typeof v !== "string" || (v && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v))) E("Adresse e-mail de facturation invalide."); o[k] = v; return; } if (k === "phone") { if (typeof v !== "string" || v.length > 40) E("Téléphone invalide."); o[k] = v; return; }
        if (/^f_(ardoise|vides|vip|porte|nuit|garde|print|mural|recettes)$/.test(k)) { if (typeof v !== "boolean") E("Option invalide."); if (v) demoTier(db.bar, OPT_TIER[k] || 1, "Cette fonction"); o[k] = v; return; }
        if (k === "nuit_debut") { if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) E("Heure invalide (ex. 22:00)."); o[k] = v; return; }
        if (k === "porte_tarifs") { if (!Array.isArray(v) || v.length > 8 || v.some(x => !x.l || !(x.p >= 0))) E("Tarifs invalides."); o[k] = v; return; }
        if (!["remit_r1", "remit_r2", "remit_r3"].includes(k)) E("Réglage inconnu : " + k); if (!(Number.isInteger(v) && v >= 0 && v <= 600)) E("Délai invalide (0 à 600 minutes)."); o[k] = v; });
      const a = o.remit_r1 ?? 20, b = o.remit_r2 ?? 45, d = o.remit_r3 ?? 90; if (a > 0 && ((b >= 1 && b <= a) || (d >= 1 && d <= b))) E("Les délais doivent aller croissant (1er rappel, puis caisse, puis directeur).");
      db.bar.opts = o; log(c, "reglages_modifies", p_patch); return o; },
    gb_kitchen_stats({ p_days } = {}) { const c = ctx(); if (!["cuisine", "pdg", "directeur"].includes(c.role)) E("Réservé à la cuisine et à la direction.");
      const n = Math.min(31, Math.max(1, +p_days || 7)), d1 = bizDate(), out = [], dish = p => !!p && (p.category === "Cuisine" || ["plat", "portion"].includes(p.unit));
      for (let x = 0; x < n; x++) { const dd = new Date(new Date(d1 + "T12:00:00") - x * 864e5).toLocaleDateString("sv-SE"), ids = new Set(db.days.filter(d => d.business_date === dd).map(d => d.id));
        const T = db.tickets.filter(t => ids.has(t.day_id)), tid = new Set(T.map(t => t.id)), K = (db.kitchen || []).filter(o => tid.has(o.ticket_id));
        const it = T.filter(t => ["cashed", "paid"].includes(t.status)).flatMap(t => t.items).filter(i => dish(db.products.find(p => p.id === i.product_id)));
        out.push({ jour: dd, sortis: K.filter(o => ["pret", "servi"].includes(o.status)).reduce((a, o) => a + o.qty, 0), pertes: K.filter(o => ["perte", "personnel"].includes(o.status)).reduce((a, o) => a + o.qty, 0),
          vendus: it.reduce((a, i) => a + i.qty, 0), montant: it.reduce((a, i) => a + i.qty * i.unit_price, 0), courses: (db.expenses || []).filter(e => e.category === "Courses du marché" && e.day === dd).reduce((a, e) => a + e.amount, 0) }); }
      return out; },
    gb_credit_client_save({ p_id, p_name, p_phone, p_limit, p_active = true, p_note }) { const c = ctx(); mgr(c); if (!(db.bar.opts || {}).f_ardoise) E("L’ardoise n’est pas activé (Réglages → Options du bar).");
      if (String(p_name || "").trim().length < 2) E("Indiquez le nom du client."); if (p_limit == null || p_limit < 0) E("Indiquez le plafond de l’ardoise."); db.credit_clients = db.credit_clients || [];
      let k = p_id ? db.credit_clients.find(x => x.id === p_id) || E("Client introuvable.") : null; if (!k) { k = { id: uuid(), created_at: now() }; db.credit_clients.push(k); }
      Object.assign(k, { name: String(p_name).trim(), phone: String(p_phone || "").trim() || null, limit: +p_limit, active: p_active !== false, note: String(p_note || "").trim() || null }); log(c, "ardoise_client", { client: k.name, plafond: k.limit }); return k.id; },
    gb_credit_list() { const c = ctx(); crRole(c); const bal = id => (db.credit_moves || []).filter(m => m.client_id === id).reduce((a, m) => a + (m.kind === "dette" ? m.amount : -m.amount), 0);
      return (db.credit_clients || []).map(k => { const M = (db.credit_moves || []).filter(m => m.client_id === k.id), D = M.filter(m => m.kind === "dette");
        return { id: k.id, name: k.name, phone: k.phone, limit: k.limit, active: k.active, note: k.note, balance: bal(k.id), last: M.map(m => m.at).sort().pop() || null, last_debt: D.map(m => m.at).sort().pop() || null }; })
        .sort((a, b) => b.balance - a.balance || a.name.localeCompare(b.name)); },
    gb_credit_history({ p_client }) { const c = ctx(); crRole(c); return (db.credit_moves || []).filter(m => m.client_id === p_client).map(m => ({ ...m })).sort((a, b) => a.at < b.at ? 1 : -1); },
    gb_ticket_credit({ p_ticket, p_client }) { const c = ctx(); if (!(db.bar.opts || {}).f_ardoise) E("L’ardoise n’est pas activé (Réglages → Options du bar)."); const t = tk(p_ticket);
      if (t.waitress_id !== c.id) E("Ce ticket appartient à une autre serveuse."); if (t.status !== "sent") E("Envoyez d’abord la commande à la caisse."); if (t.cancel_requested) E("Une annulation est en attente sur ce ticket.");
      const k = (db.credit_clients || []).find(x => x.id === p_client && x.active) || E("Ce client n’a pas d’ardoise ouverte.");
      Object.assign(t, { status: "cashed", pay_method: "credit", credit_client: k.id, received: t.total, change_due: 0, change_status: "none", cashed_at: now(), updated_at: now() }); },
    gb_credit_validate({ p_ticket, p_ok }) { const c = ctx(); crRole(c); const t = tk(p_ticket); if (t.status !== "cashed" || t.pay_method !== "credit") E("Aucune ardoise en attente sur ce ticket.");
      const k = db.credit_clients.find(x => x.id === t.credit_client), bal = (db.credit_moves || []).filter(m => m.client_id === k.id).reduce((a, m) => a + (m.kind === "dette" ? m.amount : -m.amount), 0);
      if (!p_ok) { Object.assign(t, { status: "sent", pay_method: null, credit_client: null, received: null, change_due: 0, cashed_at: null, updated_at: now() }); log(c, "ardoise_refusee", { client: k.name, ticket: t.number }); return { ok: false }; }
      if (bal + t.total > k.limit && !["pdg", "directeur"].includes(c.role)) E(`Plafond dépassé : ${k.name} doit déjà ${F(bal)} pour un plafond de ${F(k.limit)}. Seul le directeur ou le PDG peut valider.`);
      const d = curDay(c); db.credit_moves.push({ id: uuid(), client_id: k.id, ticket_id: t.id, kind: "dette", amount: t.total, at: now(), ticket: t.number, label: t.client_label, by: c.name, day_id: d });
      Object.assign(t, { status: "paid", paid_at: now(), updated_at: now() }); log(c, "ardoise_validee", { client: k.name, ticket: t.number, montant: t.total }); return { ok: true, balance: bal + t.total }; },
    gb_credit_repay({ p_client, p_amount, p_method = "cash" }) { const c = ctx(); caisse(c); const k = (db.credit_clients || []).find(x => x.id === p_client) || E("Client introuvable.");
      const bal = db.credit_moves.filter(m => m.client_id === k.id).reduce((a, m) => a + (m.kind === "dette" ? m.amount : -m.amount), 0), m = Math.round(+p_amount);
      if (!(m > 0)) E("Indiquez le montant remboursé."); if (m > bal) E(`${k.name} ne doit que ${F(bal)}.`); const d = curDay(c);
      db.credit_moves.push({ id: uuid(), client_id: k.id, kind: "remboursement", amount: m, method: p_method === "momo" ? "momo" : "cash", at: now(), by: c.name, day_id: d });
      if (p_method !== "momo") db.remits.push({ id: uuid(), day_id: d, waitress_id: c.id, expected: m, received: m, diff: 0, ticket_count: 0, created_at: now() });
      log(c, "ardoise_remboursee", { client: k.name, montant: m }); return { balance: bal - m }; },
    gb_pack_save({ p_id, p_name, p_deposit, p_per_crate, p_products, p_active = true }) { const c = ctx(); crRole(c); if (!(db.bar.opts || {}).f_vides) E("Le suivi des emballages n’est pas activé (Réglages → Options du bar).");
      if (String(p_name || "").trim().length < 2) E("Indiquez le nom de l’emballage (ex. Casier 65 cl)."); db.packagings = db.packagings || []; db.pack_moves = db.pack_moves || [];
      let k = p_id ? db.packagings.find(x => x.id === p_id) || E("Emballage introuvable.") : null; if (!k) { k = { id: uuid(), created_at: now() }; db.packagings.push(k); }
      Object.assign(k, { name: String(p_name).trim(), deposit: +p_deposit || 0, per_crate: +p_per_crate || 12, active: p_active !== false });
      db.products.forEach(p => { if (p.packaging_id === k.id && !(p_products || []).includes(p.id)) p.packaging_id = null; if ((p_products || []).includes(p.id)) p.packaging_id = k.id; });
      log(c, "emballage", { emballage: k.name, consigne: k.deposit }); return k.id; },
    gb_pack_state() { const c = ctx(); crRole(c); if (!(db.bar.opts || {}).f_vides) E("Le suivi des emballages n’est pas activé (Réglages → Options du bar).");
      return (db.packagings || []).map(k => { const M = (db.pack_moves || []).filter(m => m.packaging_id === k.id).sort((a, b) => a.at < b.at ? 1 : -1), lc = M.find(m => m.kind === "comptage");
        return { id: k.id, name: k.name, deposit: k.deposit, per_crate: k.per_crate, active: k.active, theo: packTheo(k.id), products: db.products.filter(p => p.packaging_id === k.id).map(p => p.id),
          last_count: lc ? { at: lc.at, qty: lc.qty, theo: lc.theo, by: lc.by } : null, moves: M.slice(0, 8) }; }).sort((a, b) => a.name.localeCompare(b.name)); },
    gb_pack_move({ p_pack, p_kind, p_qty }) { const c = ctx(); crRole(c); const k = (db.packagings || []).find(x => x.id === p_pack) || E("Emballage introuvable.");
      if (!["comptage", "retour", "casse"].includes(p_kind)) E("Mouvement inconnu."); const q = Math.round(+p_qty); if (!(q >= 0)) E("Indiquez la quantité.");
      const th = packTheo(k.id); if (p_kind !== "comptage" && q > th) E(`Il n’y a que ${th} vides de « ${k.name} » en théorie : comptez d’abord vos vides.`);
      db.pack_moves.push({ id: uuid(), packaging_id: k.id, kind: p_kind, qty: q, theo: th, by: c.name, at: now() }); log(c, "emballage_" + p_kind, { emballage: k.name, quantite: q, theorique: th });
      return { theo: th, ecart: p_kind === "comptage" ? q - th : null, valeur: p_kind === "comptage" ? (q - th) * k.deposit : null }; },
    gb_po_empties({ p_po, p_list }) { const c = ctx(); crRole(c); const po = (db.pos || []).find(x => x.id === p_po && x.status === "envoye") || E("Bon de commande introuvable ou déjà traité.");
      po.empties = (p_list || []).filter(x => +x.q > 0).map(x => { const k = db.packagings.find(y => y.id === x.k) || E("Emballage introuvable."); return { k: k.id, n: k.name, q: Math.round(+x.q), d: k.deposit, pc: k.per_crate }; }); return po.empties; },
    gb_product_night({ p_id, p_price }) { const c = ctx(); stockR(c); const p = prod(p_id); if (p_price != null && +p_price < 0) E("Prix invalide."); p.night_price = p_price == null ? null : Math.round(+p_price); log(c, "produit_modifie", { produit: p.name, prix_nuit: p_price }); },
    gb_resa_save({ p_id, p_day, p_hour, p_name, p_phone, p_people, p_table, p_min, p_note }) { const c = ctx(); if (!["caisse", "pdg", "directeur"].includes(c.role)) E("Les réservations sont gérées par la caisse et la direction.");
      if (!(db.bar.opts || {}).f_vip) E("Les réservations n’est pas activé (Réglages → Options du bar)."); if (!p_day || p_day < bizDate()) E("Choisissez une date à venir."); if (String(p_name || "").trim().length < 2) E("Indiquez le nom du client.");
      db.resas = db.resas || []; let r = p_id ? db.resas.find(x => x.id === p_id) || E("Réservation introuvable.") : null; if (!r) { r = { id: uuid(), status: "prevue", ticket_id: null, created_at: now() }; db.resas.push(r); }
      Object.assign(r, { day: p_day, hour: p_hour || null, name: String(p_name).trim(), phone: p_phone || null, people: p_people || null, table_label: p_table || null, min_spend: +p_min || 0, note: p_note || null }); log(c, "reservation", { client: r.name, date: p_day }); return r.id; },
    gb_resa_status({ p_id, p_status, p_ticket }) { const c = ctx(); const r = (db.resas || []).find(x => x.id === p_id) || E("Réservation introuvable.");
      if (c.role === "serveuse") { if (p_status !== "arrivee" || !p_ticket) E("La serveuse ouvre seulement le ticket de la table réservée."); } else if (!["caisse", "pdg", "directeur"].includes(c.role)) E("Action non autorisée.");
      r.status = p_status; if (p_ticket) r.ticket_id = p_ticket; log(c, "reservation_" + p_status, { client: r.name }); },
    gb_door_sell({ p_label, p_price, p_qty, p_method = "cash", p_id = null }) { const c = ctx(); caisse(c); if (!(db.bar.opts || {}).f_porte) E("Les entrées à la porte n’est pas activé (Réglages → Options du bar).");
      const old = p_id && (db.door || []).find(x => x.id === p_id); if (old) return { id: old.id, total: old.total, replay: true };
      const q = Math.round(+p_qty), pr = Math.round(+p_price); if (!(q >= 1 && q <= 500)) E("Nombre d’entrées invalide."); const d = curDay(c), tot = q * pr; db.door = db.door || [];
      let rid = null; if (p_method !== "momo" && tot > 0) { rid = uuid(); db.remits.push({ id: rid, day_id: d, waitress_id: c.id, expected: tot, received: tot, diff: 0, ticket_count: 0, created_at: now() }); }
      const e = { id: p_id || uuid(), day_id: d, label: p_label, qty: q, unit_price: pr, total: tot, method: p_method === "momo" ? "momo" : "cash", remittance_id: rid, created_by: c.id, created_at: now() }; db.door.unshift(e); return { id: e.id, total: tot }; },
    gb_door_cancel({ p_id }) { const c = ctx(); caisse(c); const e = (db.door || []).find(x => x.id === p_id) || E("Entrée introuvable.");
      if (Date.now() - new Date(e.created_at) > 15 * 60000 && c.role !== "pdg") E("Après 15 minutes, seul le PDG peut annuler une entrée."); db.door = db.door.filter(x => x !== e); if (e.remittance_id) db.remits = db.remits.filter(r => r.id !== e.remittance_id); log(c, "entree_annulee", { montant: e.total }); },
    gb_keep_add({ p_client, p_phone, p_product, p_level, p_tag }) { const c = ctx(); caisse(c); if (!(db.bar.opts || {}).f_garde) E("Les bouteilles gardées n’est pas activé (Réglages → Options du bar)."); prod(p_product);
      db.kept = db.kept || []; const k = { id: uuid(), client: String(p_client).trim(), phone: p_phone || null, product_id: p_product, level: p_level || "1/2", tag: p_tag || null, status: "gardee", created_by: c.id, created_at: now() }; db.kept.unshift(k); log(c, "bouteille_gardee", { client: k.client }); return k.id; },
    gb_keep_close({ p_id, p_status }) { const c = ctx(); caisse(c); const k = (db.kept || []).find(x => x.id === p_id && x.status === "gardee") || E("Bouteille introuvable ou déjà rendue."); Object.assign(k, { status: p_status, closed_at: now(), closed_by: c.id }); log(c, "bouteille_" + p_status, { client: k.client }); },
    gb_bar_logo({ p_path }) { const c = ctx(); if (c.role !== "pdg") E("Seul le PDG change le logo."); if (p_path && !/^data:image\/png;base64,/.test(p_path)) E("Fichier non valide."); db.bar.logo_path = p_path || null; log(c, "reglages_modifies", { logo: !!p_path }); },
    gb_kitchen_toggle({ p_on }) { const c = ctx(); if (c.role !== "pdg") E("Seul le PDG active le module Cuisine."); if (p_on) demoTier(db.bar, 2, "Le module Cuisine"); db.bar.kitchen_on = !!p_on; log(c, "module_cuisine", { actif: !!p_on }); },
    gb_menu_today() { ctx(); return menuToday(); },
    gb_menu_set({ p_product, p_services, p_portions, p_epuise }) { const c = ctx(); mCook(c); const p = prod(p_product); if (!isDish(p)) E(`${p.name} n’est pas un plat de la cuisine.`);
      const d0 = bizDate(), sv = ["matin", "midi", "soir"].filter(k => (p_services || []).includes(k)); db.menu = db.menu || []; const old = mRow(p.id, d0);
      if (!sv.length) { db.menu = db.menu.filter(m => m !== old); return; } if (!p.active) E(`${p.name} est désactivé dans la carte.`);
      const por = p_portions == null || p_portions === "" ? null : Math.floor(+p_portions); if (por != null && !(por >= 0 && por <= 2000)) E("Nombre de portions invalide.");
      const u = mUsed(p.id, d0), out = !!p_epuise || (por != null && u >= por), m = old || { day: d0, product_id: p.id }; if (!old) db.menu.push(m);
      if (!!p_epuise !== !!(old && old.epuise)) log(c, p_epuise ? "menu_epuise" : "menu_remis", { plat: p.name });
      Object.assign(m, { services: sv, portions: por, epuise: !!p_epuise, sold_out_at: out ? (m.sold_out_at || now()) : null, updated_at: now() }); },
    gb_menu_copy({ p_from }) { const c = ctx(); mCook(c); const d0 = bizDate(); if (!p_from || p_from >= d0) E("Jour à reprendre invalide.");
      const src = (db.menu || []).filter(m => m.day === p_from && db.products.some(p => p.id === m.product_id && p.active && isDish(p))); if (!src.length) return 0;
      db.menu = db.menu.filter(m => m.day !== d0).concat(src.map(m => ({ day: d0, product_id: m.product_id, services: [...m.services], portions: m.portions, epuise: false, sold_out_at: null, updated_at: now() })));
      log(c, "menu_repris", { du: p_from, plats: src.length }); return src.length; },
    gb_menu_clear() { const c = ctx(); if (c.role !== "cuisine") E("Seul le cuisinier compose le menu du jour."); const d0 = bizDate(); db.menu = (db.menu || []).filter(m => m.day !== d0); },
    gb_menu_hours({ p_matin, p_midi, p_soir }) { const c = ctx(); if (!["cuisine", "pdg"].includes(c.role)) E("Seuls le cuisinier et le PDG règlent les heures du menu.");
      const h = [p_matin, p_midi, p_soir].map(x => Math.floor(+x)); if (h.some(x => !(x >= 0 && x <= 23)) || !(h[0] < h[1] && h[1] < h[2])) E("Heures invalides : le petit-déjeuner commence avant le déjeuner, et le déjeuner avant le soir.");
      db.bar.opts = { ...(db.bar.opts || {}), menu_h: h }; },
    gb_menu_stats({ p_days } = {}) { const c = ctx(); if (!["cuisine", "pdg", "directeur"].includes(c.role)) E("Réservé à la cuisine et à la direction.");
      const d0 = bizDate(), n = Math.min(31, Math.max(1, +p_days || 7)), from = plusJ(d0, -n);
      return (db.menu || []).filter(m => m.day > from && m.day <= d0).map(m => { const p = db.products.find(x => x.id === m.product_id) || {};
        return { day: m.day, product_id: m.product_id, name: p.name || "Plat", portions: m.portions, epuise: !!m.epuise, sold_out_at: m.sold_out_at || null, used: m.day === d0 || m.used_demo == null ? mUsed(m.product_id, m.day) : m.used_demo, price: p.price || 0 }; })
        .sort((a, b) => a.day < b.day ? 1 : a.day > b.day ? -1 : (a.name < b.name ? -1 : 1)); },
    gb_recipe_set({ p_dish, p_items }) { const c = ctx(); stockR(c); const d = prod(p_dish); db.recipes = (db.recipes || []).filter(r => r.dish_id !== p_dish);
      (p_items || []).forEach(i => { const q = +i.q; if (!(q > 0)) return; if (i.i === p_dish) E("Un plat ne peut pas être son propre ingrédient."); prod(i.i); db.recipes.push({ dish_id: p_dish, ingredient_id: i.i, qty: q }); });
      const tot = Math.round(db.recipes.filter(r => r.dish_id === p_dish).reduce((x, r) => x + r.qty * (prod(r.ingredient_id).cost || 0), 0)); if (tot > 0) d.cost = tot;
      log(c, "recette_modifiee", { plat: d.name, ingredients: (p_items || []).length, cout: tot }); },
    gb_po_cancel({ p_id }) { const c = ctx(); stockR(c); const po = (db.pos || []).find(x => x.id === p_id && x.status === "envoye") || E("Bon de commande introuvable ou déjà traité."); po.status = "annule"; log(c, "bon_commande_annule", { numero: po.number }); },
    gb_product_save({ p_id, p_name, p_category, p_price, p_stock, p_active, p_unit, p_parent, p_doses }) {
      const c = ctx(); stockR(c); p_name = (p_name || "").trim(); if (!p_name) E("Donnez un nom au produit.");
      if (p_price === "" || p_price == null || +p_price < 0) E("Indiquez un prix valide.");
      if (db.products.some(p => p.name.toLowerCase() === p_name.toLowerCase() && p.id !== p_id)) E("Un produit porte déjà ce nom.");
      p_unit = (p_unit || "").trim() || "bouteille";
      if (p_parent) { const par = prod(p_parent); if (par.parent_id) E("La référence doit être une bouteille, pas un verre.");
        if (p_parent === p_id) E("Un produit ne peut pas être sa propre bouteille."); if (!(+p_doses >= 2)) E("Indiquez combien de verres donne une bouteille (au moins 2).");
        if (p_id && db.products.some(x => x.parent_id === p_id)) E("Ce produit sert déjà de bouteille de référence à un verre."); } else p_doses = null;
      if (!p_id) {
        const p = { id: uuid(), name: p_name, category: (p_category || "").trim() || "Bières", price: +p_price, stock: Math.max(0, +p_stock || 0), active: p_active !== false, sort: db.products.length + 1,
          unit: p_unit, parent_id: p_parent || null, doses: p_parent ? +p_doses : null };
        db.products.push(p); if (p.stock) move(c, p.id, null, p.stock, "appro"); log(c, "produit_ajoute", { produit: p_name, prix: +p_price, unite: p_unit }); return p.id;
      }
      const p = prod(p_id), before = { ...p };
      Object.assign(p, { name: p_name, category: (p_category || "").trim() || p.category, price: +p_price, active: p_active ?? p.active, unit: p_unit, parent_id: p_parent || null, doses: p_parent ? +p_doses : null });
      if (p_stock != null && p_stock !== "" && +p_stock !== p.stock) { move(c, p.id, null, +p_stock - p.stock, "ajustement"); p.stock = +p_stock; }
      log(c, "produit_modifie", { produit: p_name, prix_avant: before.price, prix: +p_price, stock_avant: before.stock, stock: p.stock }); return p.id;
    },
    gb_product_set_cost({ p_product, p_cost }) { const c = ctx(); stockR(c); if (p_cost == null || p_cost < 0) E("Indiquez un prix d’achat valide."); prod(p_product).cost = +p_cost; },
    gb_expense_add({ p_day, p_category, p_label, p_amount, p_method }) {
      const c = ctx(); pdg(c); demoTier(db.bar, 2, "La comptabilité"); if (!(+p_amount > 0)) E("Indiquez un montant."); if (!(p_category || "").trim()) E("Choisissez une catégorie de dépense.");
      const e = { id: uuid(), day: p_day || bizDate(), category: p_category.trim(), label: (p_label || "").trim() || null, amount: +p_amount, method: p_method || "cash" };
      (db.expenses = db.expenses || []).push(e); log(c, "depense_ajoutee", { categorie: e.category, montant: e.amount }); return e.id;
    },
    gb_expense_delete({ p_id }) { const c = ctx(); pdg(c); demoTier(db.bar, 2, "La comptabilité"); const e = (db.expenses || []).find(x => x.id === p_id); if (!e) return;
      db.expenses = db.expenses.filter(x => x !== e); log(c, "depense_supprimee", { categorie: e.category, montant: e.amount }); },
    gb_accounting({ p_month }) {
      const c = ctx(); pdg(c); demoTier(db.bar, 2, "La comptabilité"); const m = p_month || bizDate().slice(0, 7), y = m.slice(0, 4), dayOf = id => (db.days.find(d => d.id === id) || {}).business_date || bizDate();
      const sold = db.tickets.filter(t => ["cashed", "paid"].includes(t.status) && dayOf(t.day_id).startsWith(m)), P = id => db.products.find(p => p.id === id) || {};
      const hist = db.history.filter(h => h.date.startsWith(m)), sum = (a, f) => a.reduce((x, v) => x + (f(v) || 0), 0);
      const D = {}; const addD = (day, tot, cash, momo, n) => { const x = D[day] = D[day] || { day, total: 0, tickets: 0, cash: 0, momo: 0 }; x.total += tot; x.cash += cash; x.momo += momo; x.tickets += n; };
      hist.forEach(h => addD(h.date, h.total, Math.round(h.total * .8), h.total - Math.round(h.total * .8), h.tickets));
      sold.forEach(t => addD(dayOf(t.day_id), t.total, t.pay_method === "cash" ? t.total : 0, t.pay_method === "momo" ? t.total : 0, 1));
      const items = sold.flatMap(t => t.items.map(i => ({ ...i, p: P(i.product_id) })));
      const cat = {}, pr = {}; items.forEach(i => { const a = cat[i.p.category] = cat[i.p.category] || { category: i.p.category, qty: 0, total: 0, cost: 0 }; a.qty += i.qty; a.total += i.qty * i.unit_price; a.cost += i.qty * (i.p.cost || 0);
        const b = pr[i.p.name] = pr[i.p.name] || { name: i.p.name, qty: 0, total: 0, cost: 0 }; b.qty += i.qty; b.total += i.qty * i.unit_price; b.cost += i.qty * (i.p.cost || 0); });
      const histTotal = sum(hist, h => h.total); if (histTotal) cat["Historique (exemple)"] = { category: "Historique (exemple)", qty: sum(hist, h => h.tickets), total: histTotal, cost: Math.round(histTotal * .62) };
      const inM = iso => new Date(iso).toLocaleDateString("sv-SE").startsWith(m);
      const appro = db.moves.filter(x => x.kind === "appro" && inM(x.created_at)).map(x => ({ day: new Date(x.created_at).toLocaleDateString("sv-SE"), produit: P(x.product_id).name, qty: x.qty, unit_cost: x.unit_cost ?? (P(x.product_id).cost || 0), total: x.qty * (x.unit_cost ?? (P(x.product_id).cost || 0)) }));
      const exs = (db.expenses || []).filter(e => e.day.startsWith(m)), ec = {}; exs.forEach(e => { ec[e.category] = (ec[e.category] || 0) + e.amount; });
      const caYear = sum(db.history.filter(h => h.date.startsWith(y) && h.date.slice(0, 7) <= m), h => h.total) + sum(db.tickets.filter(t => ["cashed", "paid"].includes(t.status) && dayOf(t.day_id).startsWith(y) && dayOf(t.day_id).slice(0, 7) <= m), t => t.total);
      return { month: m, bar: { name: db.bar.name, city: db.bar.city, legal_name: db.bar.legal_name, niu: db.bar.niu }, demo_history: !!hist.length,
        ca: sum(Object.values(D), d => d.total), ca_cash: sum(Object.values(D), d => d.cash), ca_momo: sum(Object.values(D), d => d.momo), tickets: sum(Object.values(D), d => d.tickets), jours: Object.keys(D).length,
        cogs: sum(items, i => i.qty * (i.p.cost || 0)) + Math.round(histTotal * .62), sans_prix_achat: [...new Set(items.filter(i => !i.p.cost).map(i => i.p.name))],
        by_day: Object.values(D).sort((a, b) => a.day < b.day ? -1 : 1), by_category: Object.values(cat).sort((a, b) => b.total - a.total), by_product: Object.values(pr).sort((a, b) => b.total - a.total),
        achats: sum(appro, a => a.total), achats_detail: appro, pertes: sum(db.moves.filter(x => x.kind === "inventaire" && x.qty < 0 && inM(x.created_at)), x => -x.qty * (P(x.product_id).cost || 0)),
        charges: sum(exs, e => e.amount), charges_by_category: Object.entries(ec).map(([category, total]) => ({ category, total })).sort((a, b) => b.total - a.total),
        depenses: exs.sort((a, b) => a.day < b.day ? -1 : 1), bons_emis: sum(db.vouchers.filter(v => inM(v.issued_at)), v => v.amount), bons_en_cours: sum(db.vouchers.filter(v => v.status === "active"), v => v.amount), ca_annee: caYear };
    },
    gb_inventory({ p_counts }) {
      const c = ctx(); stockR(c); const details = []; let loss = 0;
      (p_counts || []).forEach(({ id, count }) => { const p = db.products.find(x => x.id === id); if (!p || count == null || count < 0 || count === p.stock) return;
        details.push({ produit: p.name, attendu: p.stock, compte: count, ecart: count - p.stock }); if (count < p.stock) loss += (p.stock - count) * p.price;
        move(c, p.id, null, count - p.stock, "inventaire"); p.stock = count; });
      log(c, "inventaire", { ecarts: details.length, manquant_valeur: loss }); return { ecarts: details.length, details, manquant_valeur: loss };
    },
    gb_bar_identity({ p_legal_name, p_niu, p_doc_path }) {
      const c = ctx(); pdg(c); const n = (p_niu || "").replace(/\s/g, "").toUpperCase();
      if (n && !/^[PM]\d{12}[A-Z]$/.test(n)) E("NIU invalide : 14 caractères, P ou M, 12 chiffres, puis une lettre (ex. M012345678901A).");
      const ln = (p_legal_name || "").trim() || null;
      Object.assign(db.bar, { legal_name: ln, niu: n || null, id_doc_path: p_doc_path || db.bar.id_doc_path || null, kyc_status: ln && n ? "a_verifier" : (db.bar.kyc_status || "non_renseigne") });
      log(c, "identite_bar", { raison_sociale: ln, niu: n, piece: !!p_doc_path });
    },
    gb_product_set_alert({ p_product, p_low }) { const c = ctx(); stockR(c); if (p_low != null && p_low < 0) E("Le seuil doit être positif."); prod(p_product).low_at = p_low; },
    gb_open_bottle({ p_glass, p_count }) {
      const c = ctx(); stockR(c); const n0 = Math.trunc(+p_count || 1); if (n0 < 1 || n0 > 50) E("Nombre de bouteilles invalide.");
      const g = prod(p_glass); if (!g.parent_id) E("Ce produit n’est pas vendu au verre."); const par = prod(g.parent_id);
      if (par.stock < n0) E(`Stock insuffisant : il reste ${par.stock} bouteille(s) de ${par.name}.`);
      const n = n0 * g.doses; par.stock -= n0; g.stock += n; move(c, par.id, null, -n0, "ouverture"); move(c, g.id, null, n, "ouverture");
      log(c, "bouteille_ouverte", { produit: par.name, quantite: n0, verres: n }); return n;
    },
    gb_staff_update({ p_staff, p_name, p_role, p_active }) {
      const c = ctx(); mgr(c); const s = member(p_staff);
      if (s.id !== c.id) canManage(c, s);
      if (p_role && p_role !== s.role) {
        if (s.id === c.id) E("Vous ne pouvez pas changer votre propre rôle.");
        if (!["directeur", "caisse", "serveuse"].includes(p_role)) E("Il n’y a qu’un seul PDG par bar.");
        if (p_role === "directeur" && c.role !== "pdg") E("Seul le PDG nomme un directeur.");
        demoStaffLimit(db.bar, db.staff.filter(x => x.id !== s.id), p_role);
      }
      if (s.id === c.id && p_active === false) E("Vous ne pouvez pas désactiver votre propre compte.");
      if (p_active === false && s.active) {
        const busy = db.tickets.filter(t => t.waitress_id === s.id && ["draft", "sent", "cashed"].includes(t.status)).length;
        if (busy) E(`${s.name} a encore ${busy} ticket(s) non soldé(s).`);
        if (db.holdings.some(h => h.waitress_id === s.id && h.qty !== 0)) E(`Reprenez d’abord les bouteilles en main de ${s.name}.`);
      }
      const nn = (p_name || "").trim(); if (nn && db.staff.some(x => x.id !== s.id && x.name.toLowerCase() === nn.toLowerCase())) E("Ce nom est déjà utilisé dans l’équipe.");
      log(c, "equipe_modifiee", { membre: s.name, nom: nn || s.name, role: p_role || s.role, actif: p_active ?? s.active });
      Object.assign(s, { name: nn || s.name, role: p_role || s.role, active: p_active ?? s.active });
    },
    gb_staff_set_pin({ p_staff, p_pin }) {
      const c = ctx(), s = member(p_staff); if (p_staff !== c.id) { mgr(c); canManage(c, s); } pinOk(p_pin); s.pin = p_pin; s.fails = 0; s.lock = 0;
      log(c, "pin_change", { membre: s.name });
    },
    gb_bar_update({ p_name, p_city, p_cash_cap, p_low_stock }) {
      const c = ctx(); pdg(c);
      Object.assign(db.bar, { name: (p_name || "").trim() || db.bar.name, city: (p_city ?? db.bar.city), cash_cap: p_cash_cap ?? db.bar.cash_cap, low_stock: p_low_stock ?? db.bar.low_stock });
      log(c, "reglages_modifies", { nom: p_name, plafond_especes: p_cash_cap, seuil_stock: p_low_stock });
    },
    gb_day_close({ p_counted, p_force }) {
      const c = ctx(); caisse(c); if (p_counted == null || p_counted === "" || +p_counted < 0) E("Saisissez les espèces comptées dans la caisse.");
      const d = db.days.find(x => x.status === "open"); if (!d) E("Aucune journée de service ouverte.");
      const ts = db.tickets.filter(t => t.day_id === d.id), pending = ts.filter(t => ["draft", "sent", "cashed"].includes(t.status)).length;
      if (pending && !p_force) { const e = bizErr(`Il reste ${pending} ticket(s) non soldé(s). Soldez-les ou forcez la clôture.`); e.pending = true; throw e; }
      const sold = ts.filter(t => ["cashed", "paid"].includes(t.status)), sum = (a, f) => a.reduce((x, y) => x + f(y), 0);
      const rem = db.remits.filter(r => r.day_id === d.id), cashIn = sum(rem, r => r.received), changeOut = sum(ts.filter(t => t.change_status === "given"), t => t.change_due);
      const s = { ventes: sum(sold, t => t.total), especes_versees: cashIn, monnaie_rendue: changeOut,
        mobile_money: sum(ts.filter(t => t.status === "paid" && t.pay_method === "momo"), t => t.total), bons_emis: sum(ts.filter(t => t.change_status === "voucher"), t => t.change_due),
        tickets: sold.length, annules: ts.filter(t => t.status === "cancelled").length, non_soldes: pending,
        serveuses: db.staff.filter(x => x.role === "serveuse").map(st => ({ nom: st.name, ventes: sum(sold.filter(t => t.waitress_id === st.id), t => t.total),
          tickets: sold.filter(t => t.waitress_id === st.id).length, corrections: sum(ts.filter(t => t.waitress_id === st.id), t => t.corrections),
          annules: ts.filter(t => t.waitress_id === st.id && t.status === "cancelled").length, ecart_versements: sum(rem.filter(r => r.waitress_id === st.id), r => r.diff),
          bouteilles_en_main: sum(db.holdings.filter(h => h.waitress_id === st.id), h => Math.max(0, h.qty)) })) };
      const PL = {}; sold.forEach(t => t.items.forEach(i => { const p = db.products.find(x => x.id === i.product_id); if (!p || !(p.category === "Cuisine" || ["plat", "portion"].includes(p.unit))) return;
        const k = p.name + "|" + i.unit_price, x = PL[k] = PL[k] || { plat: p.name, qte: 0, prix: i.unit_price, montant: 0 }; x.qte += i.qty; x.montant += i.qty * i.unit_price; }));
      const pd = Object.values(PL).sort((a, b) => b.montant - a.montant), tir = tiroirOut(d.opened_at);
      s.plats = { montant: sum(pd, x => x.montant), qte: sum(pd, x => x.qte), detail: pd }; s.boissons = s.ventes - s.plats.montant; s.depenses_caisse = tir; s.ardoise = sum(ts.filter(t => t.status === "paid" && t.pay_method === "credit"), t => t.total);
      s.ardoise_remb = (db.credit_moves || []).filter(m => m.kind === "remboursement" && m.at >= d.opened_at).reduce((x, m) => x + m.amount, 0);
      const DE = (db.door || []).filter(e => e.day_id === d.id); s.entrees = { n: sum(DE, e => e.qty), montant: sum(DE, e => e.total), especes: sum(DE.filter(e => e.method === "cash"), e => e.total), momo: sum(DE.filter(e => e.method === "momo"), e => e.total) };
      s.cuisine_pertes = (db.kitchen || []).filter(o => ["perte", "personnel"].includes(o.status) && o.decided_at && o.decided_at >= d.opened_at).map(o => { const p = db.products.find(x => x.id === o.product_id) || {};
        return { plat: p.name, qte: o.qty, issue: o.status, valeur: o.qty * (p.cost || 0), note: o.note }; });
      s.services = (db.handovers || []).filter(h => h.day_id === d.id).map(h => ({ caisse: (db.staff.find(x => x.id === h.from_staff) || {}).name, relaye_par: (db.staff.find(x => x.id === h.to_staff) || {}).name, heure: h.created_at, ventes: h.summary.ventes, compte: h.counted, ecart_service: h.summary.ecart_service }));
      const exp = cashIn - changeOut - tir;
      Object.assign(d, { status: "closed", closed_at: now(), closed_by: c.id, counted_cash: +p_counted, expected_cash: exp, summary: s });
      log(c, "journee_cloturee", { date: d.business_date, ventes: s.ventes, attendu: exp, compte: +p_counted, ecart: +p_counted - exp });
      return { ...s, attendu: exp, compte: +p_counted, ecart: +p_counted - exp, date: d.business_date };
    },
    gb_revenue() {
      const c = ctx(); pdg(c); const m0 = bizDate().slice(0, 7), dayOf = id => (db.days.find(d => d.id === id) || {}).business_date || bizDate();
      const M = {}, D = {}, W = {}, P = {};
      const addM = (m, tot, paid, n) => { const x = M[m] = M[m] || { month: m, total: 0, paid: 0, tickets: 0 }; x.total += tot; x.paid += paid; x.tickets += n; };
      db.history.forEach(h => { addM(h.date.slice(0, 7), h.total, h.total, h.tickets);
        if (h.date.slice(0, 7) === m0) { const d = D[h.date] = D[h.date] || { day: h.date, total: 0, tickets: 0 }; d.total += h.total; d.tickets += h.tickets;
          const w = W[h.waitress] = W[h.waitress] || { name: h.waitress, total: 0, tickets: 0 }; w.total += h.total; w.tickets += h.tickets; } });
      db.tickets.filter(t => ["cashed", "paid"].includes(t.status)).forEach(t => { const day = dayOf(t.day_id); addM(day.slice(0, 7), t.total, t.status === "paid" ? t.total : 0, 1);
        if (day.slice(0, 7) === m0) { const d = D[day] = D[day] || { day, total: 0, tickets: 0 }; d.total += t.total; d.tickets++;
          const nm = (db.staff.find(s => s.id === t.waitress_id) || {}).name || "?"; const w = W[nm] = W[nm] || { name: nm, total: 0, tickets: 0 }; w.total += t.total; w.tickets++;
          t.items.forEach(i => { const pn = (db.products.find(p => p.id === i.product_id) || {}).name || "?"; const p = P[pn] = P[pn] || { name: pn, qty: 0, total: 0 }; p.qty += i.qty; p.total += i.qty * i.unit_price; }); } });
      const sortD = (a, k) => Object.values(a).sort((x, y) => x[k] < y[k] ? 1 : -1);
      return { months: sortD(M, "month").slice(0, 12), days: sortD(D, "day"), waitresses: Object.values(W).sort((a, b) => b.total - a.total), products: Object.values(P).sort((a, b) => b.qty - a.qty), demo_history: true };
    }
  };
  const dAdd = (d, n) => { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() + n); return x.toLocaleDateString("sv-SE"); };
  const t8 = v => v ? String(v).slice(0, 5) + ":00" : null;
  const attRow = (sid, d) => { let a = db.attendance.find(x => x.staff_id === sid && x.day === d); if (!a) db.attendance.push(a = { id: uuid(), staff_id: sid, day: d, arrived_at: null, left_at: null, late_minutes: 0, note: null }); return a; };
  Object.assign(R, {
    gb_ticket_served({ p_ticket }) {
      const c = ctx(), t = tk(p_ticket); if (t.waitress_id !== c.id) E("Seule la serveuse du ticket confirme le service.");
      if (!["sent", "cashed", "paid"].includes(t.status)) E("Envoyez d’abord la commande à la caisse."); t.served_at = t.served_at || now(); t.updated_at = now();
    },
    gb_shift_set({ p_staff, p_day, p_kind, p_start, p_end, p_note }) {
      const c = ctx(); mgr(c); const s = member(p_staff); if (!s.active) E("Membre introuvable.");
      db.shifts = db.shifts.filter(x => !(x.staff_id === p_staff && x.day === p_day)); if (p_kind === "aucun") return;
      if (!["travail", "repos"].includes(p_kind)) E("Type de planning inconnu.");
      if (p_kind === "travail" && (!p_start || !p_end)) E("Indiquez l’heure de début et de fin.");
      db.shifts.push({ id: uuid(), staff_id: p_staff, day: p_day, kind: p_kind, start_time: p_kind === "travail" ? t8(p_start) : null, end_time: p_kind === "travail" ? t8(p_end) : null,
        note: (p_note || "").trim() || null, updated_by: c.id });
    },
    gb_report_request() { const c = ctx(); mgr(c); demoTier(db.bar, 2, "Le bilan intelligent de la semaine");
      const td = bizDate(); return demoReport(lundi(td), td).id; },
    gb_plan_load() { const c = ctx(); mgr(c); const by = {}; db.history.forEach(h => { by[h.date] = (by[h.date] || 0) + h.tickets; });
      const acc = [[], [], [], [], [], [], []]; Object.entries(by).slice(-56).forEach(([d, n]) => acc[(new Date(d + "T12:00:00").getDay() + 6) % 7].push(n));
      return acc.map(a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10 : 0); },
    gb_shift_bulk({ p_from, p_items, p_cfg }) { const c = ctx(); mgr(c); if ((new Date(p_from + "T12:00:00").getDay() + 6) % 7) E("La semaine doit commencer un lundi.");
      const ids = new Set(p_items.map(i => i.s)); ids.forEach(id => { const s = member(id); if (!s.active) E("Un employé du planning est introuvable."); });
      const to = dAdd(p_from, 6); db.shifts = db.shifts.filter(x => !(ids.has(x.staff_id) && x.day >= p_from && x.day <= to));
      p_items.forEach(i => { if (i.d < p_from || i.d > to) E("Jour hors de la semaine."); if (!["travail", "repos"].includes(i.k)) E("Type de planning inconnu.");
        db.shifts.push({ id: uuid(), staff_id: i.s, day: i.d, kind: i.k, start_time: i.k === "travail" ? t8(i.a) : null, end_time: i.k === "travail" ? t8(i.b) : null, note: (i.n || "").trim() || null, updated_by: c.id }); });
      if (p_cfg) db.bar.plan_cfg = p_cfg; log(c, "planning_auto", { semaine: p_from, creneaux: p_items.length }); return p_items.length; },
    gb_shift_copy_week({ p_from, p_to }) {
      const c = ctx(); mgr(c); const off = Math.round((new Date(p_to + "T12:00:00") - new Date(p_from + "T12:00:00")) / 864e5);
      db.shifts = db.shifts.filter(x => !(x.day >= p_to && x.day < dAdd(p_to, 7)));
      const src = db.shifts.filter(x => x.day >= p_from && x.day < dAdd(p_from, 7) && (db.staff.find(s => s.id === x.staff_id) || {}).active);
      src.forEach(x => db.shifts.push({ ...x, id: uuid(), day: dAdd(x.day, off), updated_by: c.id }));
      log(c, "planning_copie", { de: p_from, vers: p_to, creneaux: src.length }); return src.length;
    },
    gb_clock_in() {
      const c = ctx(), d = bizDate(), a0 = db.attendance.find(x => x.staff_id === c.id && x.day === d);
      if (a0 && a0.arrived_at) return { status: a0.status, late: a0.late_minutes, deja: true };
      const sh = db.shifts.find(x => x.staff_id === c.id && x.day === d && x.kind === "travail"); let late = 0, st = "present";
      if (sh) { const st0 = new Date((sh.start_time < "06:00" ? dAdd(d, 1) : d) + "T" + sh.start_time); late = Math.max(0, Math.floor((Date.now() - st0) / 60000)); if (late > 10) st = "retard"; else late = 0; }
      Object.assign(attRow(c.id, d), { status: st, arrived_at: now(), late_minutes: late, recorded_by: c.id, left_at: null });
      return { status: st, late, planifie: !!sh };
    },
    gb_clock_out() { const c = ctx();
      if (c.role === "serveuse") { const mt = db.tickets.filter(t => t.waitress_id === c.id), o = mt.filter(t => ["draft", "sent"].includes(t.status) && t.total > 0).length, k = mt.filter(t => t.status === "cashed").length;
        if (o || k) E("Avant de partir : " + (o ? `confiez vos ${o} table(s) encore ouverte(s) à une autre serveuse` : "") + (k ? `${o ? ", puis " : ""}versez l’argent de ${k} ticket(s) à la caisse` : "") + "."); }
      const a = db.attendance.find(x => x.staff_id === c.id && x.day === bizDate() && x.arrived_at); if (!a) E("Pointez d’abord votre arrivée."); a.left_at = now(); },
    gb_attendance_set({ p_staff, p_day, p_status, p_late, p_note }) {
      const c = ctx(); mgr(c); const s = member(p_staff);
      if (p_status === "aucun") { db.attendance = db.attendance.filter(x => !(x.staff_id === p_staff && x.day === p_day)); return; }
      if (!["present", "retard", "absent", "permission", "repos"].includes(p_status)) E("Statut inconnu.");
      const a = attRow(p_staff, p_day);
      Object.assign(a, { status: p_status, late_minutes: p_status === "retard" ? Math.max(+p_late || 0, 1) : 0, note: (p_note || "").trim() || a.note || null, recorded_by: c.id,
        arrived_at: a.arrived_at || (["present", "retard"].includes(p_status) ? now() : null) });
      log(c, "presence", { membre: s.name, date: p_day, statut: p_status, retard_min: p_late || null });
    },
    gb_leave_request({ p_from, p_to, p_reason }) {
      const c = ctx(); if (!p_from || !p_to || p_to < p_from) E("Choisissez des dates valides.");
      if ((new Date(p_to) - new Date(p_from)) / 864e5 > 31) E("Une permission ne peut pas dépasser 31 jours.");
      if (!(p_reason || "").trim()) E("Indiquez le motif de la permission.");
      const id = uuid(); db.leaves.unshift({ id, staff_id: c.id, day_from: p_from, day_to: p_to, reason: p_reason.trim(), status: "en_attente", created_at: now() });
      log(c, "permission_demandee", { du: p_from, au: p_to }); return id;
    },
    gb_leave_decide({ p_id, p_accept }) {
      const c = ctx(); mgr(c); const l = db.leaves.find(x => x.id === p_id) || E("Demande introuvable."); if (l.status !== "en_attente") E("Cette demande a déjà été traitée.");
      if (l.staff_id === c.id) E("Vous ne pouvez pas valider votre propre demande.");
      if (["directeur", "pdg"].includes(member(l.staff_id).role) && c.role !== "pdg") E("La demande du directeur est traitée par le PDG.");
      Object.assign(l, { status: p_accept ? "acceptee" : "refusee", decided_by: c.id, decided_at: now() });
      if (p_accept) for (let d = l.day_from; d <= l.day_to; d = dAdd(d, 1)) Object.assign(attRow(l.staff_id, d), { status: "permission", note: l.reason, late_minutes: 0, recorded_by: c.id });
      log(c, p_accept ? "permission_acceptee" : "permission_refusee", { membre: member(l.staff_id).name, du: l.day_from, au: l.day_to });
    },
    gb_salary_set({ p_staff, p_salary }) {
      const c = ctx(); pdg(c); demoTier(db.bar, 2, "La paie"); if (p_salary == null || p_salary < 0) E("Indiquez un salaire valide."); member(p_staff);
      const x = db.salaries.find(y => y.staff_id === p_staff); if (x) x.salary = +p_salary; else db.salaries.push({ staff_id: p_staff, salary: +p_salary });
    },
    gb_pay({ p_staff, p_month, p_bonus, p_deduction, p_method, p_note }) {
      const c = ctx(); pdg(c); demoTier(db.bar, 2, "La paie"); const s = member(p_staff);
      if (db.payroll.some(p => p.staff_id === p_staff && p.month === p_month)) E(`${s.name} a déjà été payé(e) pour ce mois.`);
      const base = (db.salaries.find(x => x.staff_id === p_staff) || {}).salary || 0, b = Math.max(+p_bonus || 0, 0), dd = Math.max(+p_deduction || 0, 0), net = base + b - dd;
      if (net < 0) E("La retenue dépasse le salaire."); if (!net) E("Le montant à payer est nul : indiquez d’abord le salaire.");
      const e = { id: uuid(), day: bizDate(), category: "Salaires", label: `Salaire ${s.name} (${p_month})`, amount: net, method: p_method || "cash" }; db.expenses.push(e);
      const id = uuid(); db.payroll.unshift({ id, staff_id: p_staff, month: p_month, base, bonus: b, deduction: dd, net, method: p_method || "cash", note: (p_note || "").trim() || null, expense_id: e.id, paid_by: c.id, paid_at: now() });
      log(c, "salaire_paye", { membre: s.name, mois: p_month, montant: net }); return { id, net };
    },
    gb_pay_cancel({ p_id }) {
      const c = ctx(); pdg(c); demoTier(db.bar, 2, "La paie"); const p = db.payroll.find(x => x.id === p_id) || E("Paiement introuvable.");
      db.payroll = db.payroll.filter(x => x !== p); db.expenses = db.expenses.filter(x => x.id !== p.expense_id); log(c, "salaire_annule", { mois: p.month, montant: p.net });
    },
    gb_pay_config({ p_om_code, p_mtn_code, p_om_ussd, p_mtn_ussd, p_key }) {
      const c = ctx(); pdg(c); const ok = v => !v || /^[0-9]{4,12}$/.test(v.trim()); if (!ok(p_om_code) || !ok(p_mtn_code)) E("Le code marchand doit contenir 4 à 12 chiffres.");
      [p_om_ussd, p_mtn_ussd].forEach(t => { if (t && (!t.includes("{code}") || !t.includes("{montant}"))) E("Le modèle USSD doit contenir {code} et {montant}."); });
      Object.assign(db.bar, { om_code: (p_om_code || "").trim() || null, mtn_code: (p_mtn_code || "").trim() || null, om_ussd: (p_om_ussd || "").trim() || db.bar.om_ussd, mtn_ussd: (p_mtn_ussd || "").trim() || db.bar.mtn_ussd });
      if (p_key != null) db.bar.push_enabled = !!p_key.trim(); log(c, "paiement_config", { orange: p_om_code, mtn: p_mtn_code });
    },
    gb_feedback_send({ p_rating, p_topics, p_message }) {
      const c = ctx(); if (!(p_rating >= 1 && p_rating <= 5)) E("Choisissez une note de 1 à 5 étoiles.");
      db.feedback = db.feedback || []; db.feedback.push({ staff_id: c.id, rating: p_rating, topics: p_topics || [], message: p_message || "", created_at: now() });
    },
    gb_reactivation_state() { const c = ctx(), m = ["pdg", "directeur"].includes(c.role), t = m ? (db.react || null) : null;
      return { suspended: !!db.bar.suspended, reason: db.bar.suspend_reason || null, since: db.bar.suspended_at || null, phone: "690000000", whatsapp: "237690000000", thread: t }; },
    gb_reactivation_send({ p_message, p_files, p_contact }) { const c = ctx(); mgr(c); if (!db.bar.suspended) E("Ce bar n’est pas suspendu.");
      const msg = String(p_message || "").trim(); if (!msg && !(p_files || []).length) E("Écrivez un message ou ajoutez une preuve.");
      db.react = db.react && db.react.status !== "resolu" ? db.react : { id: uuid(), status: "transmis", created_at: now(), messages: [] };
      db.react.status = "transmis"; db.react.messages.push({ sender: "client", body: msg || "Preuves jointes.", files: (p_files || []).length ? p_files : null, at: now() });
      setTimeout(() => { if (db.react && db.react.messages.length === 1) { db.react.messages.push({ sender: "bismo", body: "Bien reçu, nous vérifions vos preuves. (Démo : BISMO Agency répond ici depuis sa console.)", files: null, at: now() }); save(); } }, 4000);
      return db.react.id; },
    gb_sub_request({ p_plan, p_months, p_method, p_reference, p_proof }) {
      const c = ctx(); if (c.role !== "pdg") E("Seul le PDG paie l’abonnement du bar."); const price = { bar: 10000, resto: 20000, lounge: 35000 }[p_plan]; if (!price) E("Formule inconnue.");
      if (![1, 3, 6, 12].includes(+p_months)) E("Durée invalide."); if (!["orange", "mtn"].includes(p_method)) E("Mode de paiement inconnu.");
      if ((p_reference || "").trim().length < 4 && !p_proof) E("Collez la référence du SMS ou ajoutez la capture du SMS.");
      if (db.subs.some(x => x.status === "en_attente")) E("Un paiement est déjà en cours de vérification.");
      const id = uuid(), amount = price * (+p_months === 12 ? 10 : +p_months), trial = new Date(Date.now() + 72 * 3600e3).toISOString();
      db.subs.unshift({ id, plan: p_plan, months: +p_months, amount, method: p_method, reference: (p_reference || "").trim() || "(capture jointe)", proof_path: p_proof || null, pay_ref: "GB-" + db.bar.code, status: "en_attente", requested_by: c.id, created_at: now() });
      Object.assign(db.bar, { plan_trial_until: trial, trial_plan: p_plan });
      log(c, "abonnement_demande", { formule: p_plan, mois: p_months, montant: amount }); return { id, amount, trial_until: trial };
    },
    gb_staff_stats({ p_month }) {
      const c = ctx(); mgr(c); const m = p_month || bizDate().slice(0, 7), inM = d => String(d).slice(0, 7) === m, dayOf = id => (db.days.find(d => d.id === id) || {}).business_date || bizDate();
      const ord = { pdg: 0, directeur: 1, caisse: 2, serveuse: 3 };
      return db.staff.map(s => { const at = db.attendance.filter(a => a.staff_id === s.id && inM(a.day)), sold = db.tickets.filter(t => t.waitress_id === s.id && ["cashed", "paid"].includes(t.status) && inM(dayOf(t.day_id))),
        hi = db.history.filter(h => h.waitress === s.name && inM(h.date));
        return { id: s.id, name: s.name, role: s.role, active: s.active, jours_prevus: db.shifts.filter(x => x.staff_id === s.id && x.kind === "travail" && inM(x.day)).length,
          presents: at.filter(a => ["present", "retard"].includes(a.status)).length, retards: at.filter(a => a.status === "retard").length, minutes_retard: at.reduce((x, a) => x + (a.late_minutes || 0), 0),
          absences: at.filter(a => a.status === "absent").length, permissions: at.filter(a => a.status === "permission").length,
          tickets: sold.length + hi.reduce((x, h) => x + h.tickets, 0), ventes: sold.reduce((x, t) => x + t.total, 0) + hi.reduce((x, h) => x + h.total, 0),
          ecart_caisse: db.remits.filter(r => r.waitress_id === s.id && inM(dayOf(r.day_id))).reduce((x, r) => x + r.diff, 0) }; })
        .sort((a, b) => ord[a.role] - ord[b.role] || a.name.localeCompare(b.name));
    }
  });
  function seed() {
    db = { seq: 1, bar: { id: "bar-demo", name: "Le Manguier", code: "DEMO", city: "Yaoundé", cash_cap: 20000, low_stock: 12, next_ticket: 1, next_voucher: 1, legal_name: null, niu: null, id_doc_path: null, kyc_status: "non_renseigne",
        om_code: "123456", mtn_code: "654321", om_ussd: "#150*47*{code}*{montant}#", mtn_ussd: "*126*4*{code}*{montant}#", push_enabled: true, plan: "beta", plan_until: null, suspended: false },
      subs: [], momo: [],
      staff: [["Marcel", "pdg", "9999"], ["Hervé", "directeur", "5555"], ["Mireille", "caisse", "0000"], ["Aline", "serveuse", "1111"], ["Brigitte", "serveuse", "2222"], ["Carine", "serveuse", "3333"]]
        .map(([name, role, pin]) => ({ id: uuid(), name, role, pin, active: true, fails: 0, lock: 0, head: name === "Aline" })),
      products: [["Castel Beer 65cl", "Bières", 650, 48], ["33 Export 65cl", "Bières", 650, 36], ["Mützig 65cl", "Bières", 650, 24], ["Beaufort 65cl", "Bières", 650, 24],
        ["Guinness 65cl", "Bières", 1000, 18], ["Orijin", "Bières", 650, 24], ["Heineken 33cl", "Bières", 800, 24], ["Doppel Munich 65cl", "Bières", 700, 12], ["Booster Whisky Cola", "Bières", 700, 12], ["Booster Mangue Orange", "Bières", 700, 12], ["Booster Gin Tonic", "Bières", 700, 12],
        ["Coca-Cola 1L", "Sucreries", 600, 24], ["World Cola 1L", "Sucreries", 500, 12], ["Top Pamplemousse", "Sucreries", 500, 24], ["Top Grenadine", "Sucreries", 500, 24], ["Top Orange", "Sucreries", 500, 12], ["Top Ananas", "Sucreries", 500, 12],
        ["Vimto 1L", "Sucreries", 600, 12], ["Orangina 1L", "Sucreries", 700, 12], ["D’jino Cocktail 1L", "Jus", 600, 12], ["Tangui 1,5 L", "Eaux", 600, 10], ["Supermont 1,5 L", "Eaux", 500, 10], ["Opur 50 cl", "Eaux", 300, 12], ["Vitale 1,5 L", "Eaux", 500, 10],
        ["Petite Guinness 33cl", "Bières", 600, 24], ["Beaufort Light 33cl", "Bières", 600, 24], ["Isenbeck 65cl", "Bières", 650, 24], ["Malta Guinness", "Sucreries", 500, 12], ["Fanta 1L", "Sucreries", 600, 12],
        ["Planet Orange", "Sucreries", 400, 12], ["Chivas Regal 12 ans", "Spiritueux", 35000, 2], ["Grant’s 70cl", "Spiritueux", 12000, 3], ["Martini Rosso", "Liqueurs", 9000, 3], ["Castillo de Ferrer rouge", "Vins rouges", 5000, 6], ["Planet Ananas", "Sucreries", 400, 12], ["Planet Pomme", "Sucreries", 400, 12], ["Planet Cocktail", "Sucreries", 400, 12],
        ["Vin rouge Bordeaux", "Vins rouges", 6000, 6], ["Vin rouge (verre)", "Vins rouges", 1000, 6, "verre"], ["Vin blanc Côtes de Gascogne", "Vins blancs", 6000, 4],
        ["Whisky J&B 75cl", "Spiritueux", 15000, 3], ["Whisky J&B (verre)", "Spiritueux", 1500, 15, "verre"], ["Jack Daniel’s 70cl", "Spiritueux", 25000, 2]]
        .map(([name, category, price, stock, unit], i) => ({ id: uuid(), name, category, price, stock, active: true, sort: i + 1, unit: unit || "bouteille", parent_id: null, doses: null })),
      days: [], tickets: [], holdings: [], vouchers: [], remits: [], audit: [], moves: [], history: [], shifts: [], attendance: [], leaves: [], salaries: [], payroll: [] };
    const link = (g, b, n) => { const G = db.products.find(p => p.name === g); G.parent_id = db.products.find(p => p.name === b).id; G.doses = n; };
    link("Vin rouge (verre)", "Vin rouge Bordeaux", 6); link("Whisky J&B (verre)", "Whisky J&B 75cl", 15);
    db.products.forEach(p => { p.low_at = p.parent_id ? 3 : /Vins|Spiritueux/.test(p.category) ? 2 : null; });
    const COST = { "Castel": 450, "33 Export": 450, "Mützig": 450, "Beaufort": 450, "Guinness": 750, "Orijin": 450, "Coca": 300, "Top": 300, "Chivas": 26000, "Grant": 8500, "Martini": 6000, "Castillo": 3200, "Petite Guinness": 420, "Isenbeck": 450, "Malta": 350, "Fanta": 400, "Planet": 280, "Opur": 200, "Vitale": 350, "Heineken": 600, "Doppel": 500, "Booster": 500, "World": 350, "Vimto": 400, "Orangina": 500, "D’jino": 400, "Tangui": 400, "Supermont": 350, "Vin rouge Bordeaux": 3500, "Vin rouge (verre)": 600, "Vin blanc": 3500, "Whisky J&B 75cl": 9000, "Whisky J&B (verre)": 600, "Jack": 16000 };
    db.products.forEach(p => { const k = Object.keys(COST).find(x => p.name.startsWith(x)); p.cost = k ? COST[k] : 0; });
    Object.assign(db.bar, { kitchen_on: true, next_bon: 1 }); db.kitchen = []; db.recipes = [];
    db.staff.push({ id: uuid(), name: "Paul", role: "cuisine", pin: "4444", active: true, fails: 0, lock: 0 });
    [["Poisson (bar)", 12, "pièce", 1500], ["Poulet (morceaux)", 30, "pièce", 600], ["Viande de bœuf", 4000, "g", 4], ["Plantain mûr", 40, "pièce", 100], ["Huile de palme", 5000, "ml", 2], ["Épices et piment", 1000, "g", 3]]
      .forEach(([name, stock, unit, cost]) => db.products.push({ id: uuid(), name, category: "Ingrédients", price: 0, stock, active: true, sort: db.products.length + 1, unit, parent_id: null, doses: null, cost }));
    [["Poisson braisé", 3500, [["Poisson (bar)", 1], ["Épices et piment", 20], ["Huile de palme", 30]]], ["Poulet DG", 3000, [["Poulet (morceaux)", 2], ["Plantain mûr", 2], ["Huile de palme", 50]]],
     ["Soya (brochettes)", 1000, [["Viande de bœuf", 150], ["Épices et piment", 10]]], ["Frites de plantain", 500, [["Plantain mûr", 2], ["Huile de palme", 40]]],
     ["Ndolé", 3500, [["Viande de bœuf", 150], ["Huile de palme", 30]]], ["Eru", 3000, [["Viande de bœuf", 150], ["Huile de palme", 60]]], ["Plantain mûr frit", 500, [["Plantain mûr", 2], ["Huile de palme", 40]]],
     ["Spaghetti bolognaise", 3500, [["Viande de bœuf", 150]]], ["Steak frites", 5000, [["Viande de bœuf", 250], ["Huile de palme", 40]]], ["Burger maison", 3000, [["Viande de bœuf", 150]]],
     ["Omelette spaghetti", 1000, [["Huile de palme", 20]]], ["Beignets haricots bouillie", 500, [["Huile de palme", 30]]]]
      .forEach(([name, price, rec]) => { const id = uuid(); db.products.push({ id, name, category: "Cuisine", price, stock: 0, active: true, sort: db.products.length + 1, unit: "plat", parent_id: null, doses: null, cost: 0 });
        rec.forEach(([ing, q]) => db.recipes.push({ dish_id: id, ingredient_id: db.products.find(p => p.name === ing).id, qty: q }));
        db.products.find(p => p.id === id).cost = Math.round(rec.reduce((x, [ing, q]) => x + q * db.products.find(p => p.name === ing).cost, 0)); });
    // Menu du jour d'exemple (aujourd'hui) et menus des jours passés, pour le bilan
    { const D = n => db.products.find(p => p.name === n).id, td = bizDate(), all = ["matin", "midi", "soir"];
      const day = [["Omelette spaghetti", ["matin"], null], ["Beignets haricots bouillie", ["matin"], 40], ["Ndolé", ["midi", "soir"], null], ["Poulet DG", ["midi", "soir"], 12], ["Eru", ["midi"], 8],
        ["Poisson braisé", ["soir"], 10], ["Soya (brochettes)", ["soir"], null], ["Frites de plantain", all, null], ["Plantain mûr frit", all, null]];
      db.menu = day.map(([n, services, portions]) => ({ day: td, product_id: D(n), services, portions, epuise: false, sold_out_at: null, updated_at: now() }));
      const past = [["Ndolé", ["midi", "soir"], 20, [20, 18, 20, 20, 17, 20], [13.4, null, 14.1, 13, null, 12.7]], ["Poulet DG", ["midi", "soir"], 12, [12, 12, 9, 12, 12, 11], [20.5, 21.2, null, 19.8, 20.9, null]],
        ["Eru", ["midi"], 10, [6, 4, 7, 5, 6, 3], []], ["Poisson braisé", ["soir"], 10, [10, 8, 10, 9, 10, 10], [21.5, null, 22, null, 21, 20.6]], ["Beignets haricots bouillie", ["matin"], 40, [40, 36, 40, 33, 40, 38], [9.2, null, 9.5, null, 8.9, null]]];
      for (let i = 1; i <= 6; i++) { const d = plusJ(td, -i); past.forEach(([n, services, portions, used, at]) => { const h = at[i - 1];
        db.menu.push({ day: d, product_id: D(n), services, portions, epuise: false, used_demo: used[i - 1], sold_out_at: h ? new Date(d + "T" + String(Math.floor(h)).padStart(2, "0") + ":" + String(Math.round(h % 1 * 60)).padStart(2, "0") + ":00").toISOString() : null, updated_at: now() }); }); } }
    db.expenses = [];
    const ex = (dAgo, category, label, amount, method) => db.expenses.push({ id: uuid(), day: new Date(Date.now() - 6 * 3600e3 - dAgo * 86400e3).toLocaleDateString("sv-SE"), category, label, amount, method });
    ex(14, "Loyer", "Loyer du local", 80000, "cash"); ex(10, "Électricité et eau", "Facture ENEO", 32000, "momo"); ex(2, "Transport", "Livraison casiers", 6000, "cash");
    // Historique d'exemple : 75 jours de ventes passées pour l'onglet Revenus
    let s = 7; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    for (let i = 1; i <= 75; i++) { const d = new Date(Date.now() - 6 * 3600e3 - i * 86400e3).toLocaleDateString("sv-SE");
      const wf = [0.7, 0.75, 0.85, 1, 1.45, 1.7, 1.1][(new Date(d + "T12:00:00").getDay() + 6) % 7];
      ["Aline", "Brigitte", "Carine"].forEach(w => { const n = Math.round((6 + Math.floor(rnd() * 14)) * wf); db.history.push({ date: d, waitress: w, tickets: n, total: Math.round(n * (1400 + rnd() * 1600) / 50) * 50 }); }); }
    // Planning type : [début, fin, jour de repos (0 = lundi)], 5 semaines passées + 2 à venir, présences des jours passés
    const SID = n => db.staff.find(x => x.name === n).id, PAT = { "Hervé": ["15:00", "23:00", 6], "Mireille": ["16:00", "00:00", 0], "Aline": ["17:00", "01:00", 2], "Brigitte": ["12:00", "20:00", 1], "Carine": ["18:00", "02:00", 3] };
    const t0 = bizDate(), mon = (() => { const x = new Date(t0 + "T12:00:00"); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x.toLocaleDateString("sv-SE"); })();
    for (let d = dAdd(mon, -35); d < dAdd(mon, 14); d = dAdd(d, 1)) {
      const wd = (new Date(d + "T12:00:00").getDay() + 6) % 7;
      Object.entries(PAT).forEach(([n, [a, b, off]]) => { const work = wd !== off;
        db.shifts.push({ id: uuid(), staff_id: SID(n), day: d, kind: work ? "travail" : "repos", start_time: work ? a + ":00" : null, end_time: work ? b + ":00" : null, note: null });
        if (!work || d >= t0) return; const r = rnd(), late = 5 + Math.floor(rnd() * 30);
        db.attendance.push({ id: uuid(), staff_id: SID(n), day: d, status: r < .06 ? "absent" : r < .17 ? "retard" : "present", late_minutes: r >= .06 && r < .17 ? late : 0,
          arrived_at: r < .06 ? null : new Date(d + "T" + a + ":00").toISOString(), left_at: null, note: null }); }); }
    const wd0 = (new Date(t0 + "T12:00:00").getDay() + 6) % 7, arr = (n, st, late) => { if (PAT[n][2] === wd0) return;
      db.attendance.push({ id: uuid(), staff_id: SID(n), day: t0, status: st, late_minutes: late, arrived_at: new Date(Date.now() - 40 * 60000).toISOString(), left_at: null, note: null }); };
    arr("Hervé", "present", 0); arr("Mireille", "present", 0); arr("Aline", "present", 0); arr("Brigitte", "retard", 12);
    const pastLeave = dAdd(mon, -9); db.leaves.push({ id: uuid(), staff_id: SID("Aline"), day_from: pastLeave, day_to: pastLeave, reason: "Rendez-vous à l’hôpital", status: "acceptee", created_at: new Date(Date.now() - 12 * 864e5).toISOString() });
    const al = db.attendance.find(a => a.staff_id === SID("Aline") && a.day === pastLeave); if (al) Object.assign(al, { status: "permission", late_minutes: 0, arrived_at: null, note: "Rendez-vous à l’hôpital" });
    db.leaves.unshift({ id: uuid(), staff_id: SID("Carine"), day_from: dAdd(mon, 12), day_to: dAdd(mon, 12), reason: "Mariage de ma sœur à Douala", status: "en_attente", created_at: new Date(Date.now() - 3 * 3600e3).toISOString() });
    [["Hervé", 150000], ["Mireille", 90000], ["Aline", 60000], ["Brigitte", 60000], ["Carine", 60000]].forEach(([n, v]) => db.salaries.push({ staff_id: SID(n), salary: v }));
    const m1 = t0.slice(0, 8) + "01", pm = dAdd(m1, -1).slice(0, 7);
    db.salaries.forEach(x => { const n = db.staff.find(y => y.id === x.staff_id).name, eid = uuid();
      db.expenses.push({ id: eid, day: m1, category: "Salaires", label: `Salaire ${n} (${pm})`, amount: x.salary, method: "cash" });
      db.payroll.push({ id: uuid(), staff_id: x.staff_id, month: pm, base: x.salary, bonus: 0, deduction: 0, net: x.salary, method: "cash", note: null, expense_id: eid, paid_by: SID("Marcel"), paid_at: new Date(m1 + "T10:00:00").toISOString() }); });
    const as = n => { sess = db.staff.find(x => x.name === n).id; }, P = n => db.products.find(p => p.name.startsWith(n)).id, W = n => db.staff.find(x => x.name === n).id;
    as("Mireille"); [["Aline", "Castel", 6], ["Aline", "Guinness", 3], ["Aline", "Coca", 4], ["Brigitte", "33 Export", 6], ["Brigitte", "Mützig", 4], ["Carine", "Castel", 4]]
      .forEach(([w, p, q]) => R.gb_dotation({ p_waitress: W(w), p_product: P(p), p_qty: q }));
    const mk = (who, client, items, after) => { as(who); const id = uuid(); R.gb_ticket_create({ p_id: id, p_client: client });
      items.forEach(([p, q]) => R.gb_ticket_set_qty({ p_ticket: id, p_product: P(p), p_qty: q })); if (after) after(id); return id; };
    mk("Aline", "Table du manguier", [["Castel", 3], ["Guinness", 1], ["Coca", 1]], id => R.gb_ticket_send({ p_ticket: id }));
    mk("Aline", "Papa Joseph (comptoir)", [["Castel", 2]], id => { R.gb_ticket_send({ p_ticket: id }); R.gb_ticket_cash({ p_ticket: id, p_method: "cash", p_received: 2000 }); });
    mk("Brigitte", "Les étudiants", [["33 Export", 4], ["Mützig", 2]], id => { R.gb_ticket_send({ p_ticket: id }); R.gb_ticket_cash({ p_ticket: id, p_method: "cash", p_received: 4000 }); });
    mk("Brigitte", "Terrasse, 2 messieurs", [["Mützig", 1]]);
    mk("Carine", "Famille Ndongo", [["Castel", 2], ["Orijin", 1]], id => { R.gb_ticket_send({ p_ticket: id }); R.gb_ticket_cash({ p_ticket: id, p_method: "momo" }); });
    as("Mireille"); R.gb_remit({ p_waitress: W("Brigitte"), p_received: 4000 });
    // Ardoise de démonstration : deux clients habitués
    db.bar.opts = { f_ardoise: true, f_vides: true, f_vip: true, f_porte: true, f_garde: true, f_print: true, f_mural: true, f_recettes: true, f_nuit: true, nuit_debut: "22:00", porte_tarifs: [{ l: "Entrée", p: 2000 }, { l: "Entrée + 1 boisson", p: 3000 }, { l: "Entrée VIP", p: 5000 }] }; const ago = h => new Date(Date.now() - h * 3600e3).toISOString(), C1 = uuid(), C2 = uuid();
    db.credit_clients = [{ id: C1, name: "Tonton Paul", phone: "690000001", limit: 30000, active: true, note: "paie le 30 du mois" }, { id: C2, name: "M. Essomba", phone: "677000002", limit: 15000, active: true, note: null }];
    db.credit_moves = [{ id: uuid(), client_id: C1, kind: "dette", amount: 6500, at: ago(72), label: "Table du fond", by: "Mireille" }, { id: uuid(), client_id: C1, kind: "remboursement", amount: 3000, method: "momo", at: ago(48), by: "Mireille" },
      { id: uuid(), client_id: C1, kind: "dette", amount: 4200, at: ago(26), label: "Terrasse", by: "Mireille" }, { id: uuid(), client_id: C2, kind: "dette", amount: 14000, at: ago(30), label: "Anniversaire", by: "Hervé" }];
    // Emballages de démonstration : casiers 65 cl (SABC) et Guinness, comptés il y a deux jours
    const K1 = uuid(), K2 = uuid(); db.packagings = [{ id: K1, name: "Casier 65 cl", deposit: 100, per_crate: 12, active: true, created_at: ago(60) }, { id: K2, name: "Casier Guinness 65 cl", deposit: 100, per_crate: 12, active: true, created_at: ago(60) }];
    db.products.forEach(p => { if (/^(Castel|33 Export|Mützig)/.test(p.name)) p.packaging_id = K1; if (/^Guinness/.test(p.name)) p.packaging_id = K2; });
    db.pack_moves = [{ id: uuid(), packaging_id: K1, kind: "comptage", qty: 48, theo: 48, by: "Mireille", at: ago(50) }, { id: uuid(), packaging_id: K2, kind: "comptage", qty: 12, theo: 12, by: "Mireille", at: ago(50) }];
    // Soirée lounge de démonstration : prix de nuit, réservations, entrées, bouteille gardée
    db.products.forEach(p => { if (/^(Castel|33 Export|Guinness|Mützig)/.test(p.name)) p.night_price = p.price + 100; });
    const td = bizDate(), SP = db.products.find(p => /Spiritueux|Whisky|Liqueur/i.test(p.category)) || db.products[0];
    db.resas = [{ id: uuid(), day: td, hour: "22:30", name: "M. Ngono", phone: "699000003", people: 6, table_label: "Carré VIP 1", min_spend: 100000, status: "prevue", ticket_id: null, note: "anniversaire" },
      { id: uuid(), day: td, hour: "23:00", name: "Mme Abena", phone: null, people: 4, table_label: "Table 8", min_spend: 0, status: "prevue", ticket_id: null, note: null }];
    as("Mireille"); R.gb_door_sell({ p_label: "Entrée", p_price: 2000, p_qty: 3, p_method: "cash" }); R.gb_door_sell({ p_label: "Entrée VIP", p_price: 5000, p_qty: 1, p_method: "momo" });
    db.kept = [{ id: uuid(), client: "Tonton Paul", phone: "690000001", product_id: SP.id, level: "1/2", tag: "12", status: "gardee", created_by: W("Aline"), created_at: ago(70) }];
    sess = null; save();
  }
  if (!db || !db.bar) seed();
  const pub = s => ({ id: s.id, name: s.name, role: s.role, active: s.active, head: !!s.head });
  return {
    mode: "demo",
    async init() { return !!(sess && db.staff.find(x => x.id === sess && x.active)); },
    async staffList(code) {
      if ((code || "").trim().toUpperCase() !== db.bar.code) throw bizErr("Aucun bar ne correspond à ce code. En démo, le code est DEMO.");
      return { bar: db.bar.name, staff: db.staff.filter(s => s.active).sort((a, b) => a.name.localeCompare(b.name)).map(pub) };
    },
    async pinLogin(code, id, pin) {
      const s = db.staff.find(x => x.id === id && x.active); if (!s) throw bizErr("Membre introuvable pour ce bar.");
      if (s.lock > Date.now()) throw bizErr(`Trop d’essais. Réessayez dans ${Math.ceil((s.lock - Date.now()) / 60000)} min.`);
      if (s.pin !== pin) { s.fails = (s.fails || 0) + 1; if (s.fails >= 5) { s.fails = 0; s.lock = Date.now() + 300000; save(); throw bizErr("Trop d’essais. Compte bloqué 5 minutes."); }
        save(); throw bizErr(`PIN incorrect. ${5 - s.fails} essai(s) restant(s).`); }
      s.fails = 0; sess = id; LS.set(KEY + "-sess", sess); save();
    },
    async ownerLogin() { throw bizErr("En démo, connectez-vous avec le code DEMO et un PIN (onglet Personnel)."); },
    async register() { throw bizErr("La création d’un bar se fait sur la version en ligne. En démo, utilisez le bar DEMO."); },
    async logout() { sess = null; LS.del(KEY + "-sess"); },
    async load() {
      if (!db.reports && db.history.length && typeof BILAN !== "undefined") { const l = lundi(bizDate()); demoReport(plusJ(l, -7), plusJ(l, -1)); save(); } // bilan de la semaine passée, déjà prêt
      const me = ctx(), cs = me.role !== "serveuse", mg = ["directeur", "pdg"].includes(me.role), pg = me.role === "pdg";
      const day = db.days.find(d => d.status === "open") || null, mine = x => cs || !!me.head || x.waitress_id === me.id, own = x => x.staff_id === me.id;
      const clone = o => JSON.parse(JSON.stringify(o));
      return clone({ bar: db.bar, menu: menuToday(), me: pub(me), staff: db.staff.map(pub), products: [...db.products].sort((a, b) => a.sort - b.sort), day,
        tickets: db.tickets.filter(t => mine(t) && (["draft", "sent", "cashed"].includes(t.status) || t.change_status === "pending" || (day && t.day_id === day.id))),
        holdings: db.holdings.filter(mine), vouchers: db.vouchers.filter(mine).slice(0, 200), remits: db.remits.filter(r => mine(r) && day && r.day_id === day.id),
        audit: cs ? db.audit.slice(0, 200) : [], moves: cs ? db.moves.slice(0, 150) : [],
        days: cs ? db.days.filter(d => d.status === "closed").sort((a, b) => a.closed_at < b.closed_at ? 1 : -1).slice(0, 30) : [],
        shifts: db.shifts, attendance: db.attendance.filter(a => mg || own(a)).sort((a, b) => a.day < b.day ? 1 : -1), leaves: db.leaves.filter(l => mg || own(l)),
        salaries: db.salaries.filter(x => pg || own(x)), payroll: db.payroll.filter(x => pg || own(x)), subs: mg ? db.subs : [], invoices: mg ? (db.invoices || []) : [], reports: mg ? (db.reports || []) : [],
        handovers: cs ? (db.handovers || []) : [], credit: (db.credit_clients || []).map(c => ({ id: c.id, name: c.name, active: c.active })), resas: db.resas || [], door: cs ? (db.door || []) : [], kept: (db.kept || []).filter(k => k.status === "gardee"), kitchen: (db.kitchen || []).filter(o => (cs || me.head || o.waitress_id === me.id) && (["attente", "prep", "pret", "a_decider", "revente"].includes(o.status) || Date.now() - new Date(o.created_at) < 18 * 3600e3)), recipes: db.recipes || [], platform: { holder_name: "BIYONG BIYONG SIMON STEVE (BISMO AGENCY)", om_number: "691468175", mtn_number: "673383951", om_tpl: null, mtn_tpl: null, sub_push: true } });
    },
    logError() {},
    async rpc(name, args) { const f = R[name]; if (!f) throw bizErr("Action inconnue."); db = LS.get(KEY) || db; const r = f(args || {}); save(); return r; },
    async momoPush(ticket, phone, operator) { // démo : le client « valide » sur son téléphone au bout de 6 secondes
      const c = ctx(), t = tk(ticket); if (t.waitress_id !== c.id) E("Ce ticket appartient à une autre serveuse."); if (t.status !== "sent") E("Envoyez d’abord la commande à la caisse.");
      demoTier(db.bar, 2, "Le paiement par numéro"); if (!db.bar.push_enabled) E("Le paiement par numéro n’est pas encore activé par le PDG."); let ph = String(phone || "").replace(/\D/g, ""); if (ph.length === 12 && ph.startsWith("237")) ph = ph.slice(3);
      if (!/^6\d{8}$/.test(ph)) E("Numéro camerounais invalide (9 chiffres commençant par 6).");
      const id = uuid(); db.momo.push({ id, ticket_id: t.id, status: "en_cours", at: Date.now() }); save(); return { ok: true, id, message: "Demande envoyée au téléphone du client (démo)." };
    },
    async subPush(plan, months, operator, phone) { // démo : le PDG « valide » sur son téléphone au bout de 6 secondes
      const c = ctx(); if (c.role !== "pdg") E("Seul le PDG paie l’abonnement du bar."); const price = { bar: 10000, resto: 20000, lounge: 35000 }[plan]; if (!price) E("Formule inconnue.");
      let ph = String(phone || "").replace(/\D/g, ""); if (ph.length === 12 && ph.startsWith("237")) ph = ph.slice(3); if (!/^6\d{8}$/.test(ph)) E("Numéro camerounais invalide (9 chiffres commençant par 6).");
      if (db.subs.some(x => x.status === "en_attente")) E("Un paiement est déjà en cours.");
      const id = uuid(), amount = price * (+months === 12 ? 10 : +months);
      db.subs.unshift({ id, plan, months: +months, amount, method: operator, reference: "Mobile Money (en cours)", pay_ref: "GB-" + db.bar.code, status: "en_attente", channel: "notchpay", payer_phone: ph, requested_by: c.id, created_at: now(), at: Date.now() });
      save(); return { ok: true, id, amount }; },
    async subStatus(id) { db = LS.get(KEY) || db; const x = db.subs.find(y => y.id === id); if (!x) E("Paiement introuvable.");
      if (x.status === "en_attente" && Date.now() - (x.at || 0) > 6000) { x.status = "validee"; x.reference = "NP-DEMO-" + id.slice(0, 6).toUpperCase(); x.decided_at = now();
        const base = Math.max(Date.now(), db.bar.plan_until ? new Date(db.bar.plan_until + "T12:00:00").getTime() : 0), d = new Date(base); d.setMonth(d.getMonth() + x.months);
        const prev = db.bar.plan_until; Object.assign(db.bar, { plan: x.plan, plan_until: d.toLocaleDateString("sv-SE"), plan_trial_until: null, trial_plan: null });
        demoInvoice(db, x, prev, { uuid, now }); save(); }
      return { status: x.status }; },
    async invoicePdf(inv) { // démo : le document est fabriqué sur l'appareil avec la même mise en page que le serveur
      const L = await pdfLibLoad(); return new Blob([await FACT.renderInvoice(L, inv, { logo: await bismoPng() })], { type: "application/pdf" }); },
    async momoLink(ticket) { // démo : le client « scanne et valide » au bout de 9 secondes
      const c = ctx(), t = tk(ticket); if (t.waitress_id !== c.id) E("Ce ticket appartient à une autre serveuse."); if (t.status !== "sent") E("Ce ticket n’est plus à encaisser.");
      demoTier(db.bar, 2, "Le paiement Mobile Money automatique"); if (!db.bar.push_enabled) E("Le paiement automatique n’est pas activé par le PDG.");
      const ex = db.momo.find(x => x.ticket_id === t.id && x.kind === "lien" && x.status === "en_cours"); if (ex) return { id: ex.id, url: ex.url };
      const id = uuid(), url = "https://pay.notchpay.co/demo-" + id.slice(0, 8); db.momo.push({ id, ticket_id: t.id, status: "en_cours", at: Date.now() + 3000, kind: "lien", url }); save(); return { id, url }; },
    async momoStatus(id) { db = LS.get(KEY) || db; const m = db.momo.find(x => x.id === id); if (!m) E("Demande introuvable.");
      if (m.status === "en_cours" && Date.now() - m.at > 6000) { m.status = "reussi"; const t = db.tickets.find(x => x.id === m.ticket_id);
        if (t && ["sent", "cashed"].includes(t.status)) Object.assign(t, { status: "paid", pay_method: "momo", received: t.total, change_due: 0, change_status: "none", cashed_at: now(), paid_at: now(), updated_at: now() });
        log({ id: t ? t.waitress_id : null }, "momo_auto", { ticket: t && t.number, total: t && t.total }); save(); }
      return { status: m.status }; },
    async assist(message, thread) { // démo : réponses types (l'assistant réel utilise l'IA sur la version en ligne)
      await new Promise(r => setTimeout(r, 700)); const q = norm(message), th = thread || "demo-thread", H = LS.get(KEY + "-help-" + (S && S.me ? S.me.id : "anon"), []);
      const A = [[/pin|code secret|oubli/, "Si vous avez oublié votre PIN : demandez à votre directeur ou à votre PDG de le changer dans Équipe (champ « Nouveau PIN », puis Enregistrer). Ensuite reconnectez-vous avec le nouveau PIN."],
        [/abonn|payer|formule|prix/, "Pour payer l’abonnement : 1) ouvrez Abonnement, 2) choisissez la formule et la durée, 3) envoyez le montant par transfert au numéro affiché avec le motif indiqué, 4) collez la référence du SMS et touchez « Activer mon abonnement ». La formule s’active tout de suite pendant 72 h."],
        [/son|notif|sonne/, "Pour entendre les notifications : touchez l’écran une fois après l’ouverture, essayez « Tester le son » dans le menu, activez les notifications quand l’application le propose et vérifiez que le téléphone n’est pas en silencieux."],
        [/install|ecran d.accueil|telecharg/, "Pour installer l’application : sur Android, ouvrez le lien dans Chrome puis menu ⋮ → « Ajouter à l’écran d’accueil ». Sur iPhone, dans Safari : Partager → « Sur l’écran d’accueil »."],
        [/humain|quelqu|appel|bismo|contact/, "TRANSMIS"]];
      const hit = A.find(([re]) => re.test(q)); let reply = hit ? hit[1] : "Je peux vous aider sur les tickets, la caisse, le stock, le planning, la paie, les paiements Mobile Money et l’abonnement. Pouvez-vous préciser votre question ?", status = "ia";
      if (reply === "TRANSMIS") { status = "transmis"; reply = "Votre demande est transmise à BISMO Agency. Vous recevrez la réponse ici même, en général sous 24 h."; }
      H.push({ sender: "client", body: message, created_at: now() }, { sender: "ia", body: reply + "\n\n(Démo : sur la version en ligne, c’est l’assistant IA qui répond.)", created_at: now() }); LS.set(KEY + "-help-" + (S && S.me ? S.me.id : "anon"), H);
      return { thread: th, status, reply, messages: H }; },
    async assistHistory() { return { thread: "demo-thread", status: null, messages: LS.get(KEY + "-help-" + (S && S.me ? S.me.id : "anon"), []) }; },
    async uploadProof(file) { const c = ctx(); mgr(c); return db.bar.id + "/abonnement-demo-" + (file.name || "capture"); },
    async uploadLogo(blob) { return await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); }); },
    async uploadReact(file, i) { const c = ctx(); mgr(c); return db.bar.id + "/reactivation-" + Date.now() + "-" + i + "." + (/pdf/.test(file.type) ? "pdf" : "jpg"); },
    async proofUrl() { return null; },
    async uploadProductPhoto(blob) { const c = ctx(); caisse(c); return await new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => ko(new Error("Photo illisible.")); r.readAsDataURL(blob); }); },
    async listPO() { db = LS.get(KEY) || db; return JSON.parse(JSON.stringify((db.pos || []).slice().reverse())); },
    // Démo : pas d'IA, un bon d'exemple « lu » avec les vraies règles de conversion (lecture.js)
    async blRead() { db = LS.get(KEY) || db; const c = ctx(); stockR(c); demoTier(db.bar, 2, "Le bon de livraison en photo");
      const P = db.products.filter(p => !p.parent_id && !isDish(p) && p.category !== "Cuisine" && p.unit !== "plat"), ref = re => { const i = P.findIndex(p => re.test(p.name)); return i < 0 ? null : "P" + (i + 1); };
      db.scans = db.scans || []; if (db.scans.filter(s => Date.now() - new Date(s.created_at) < 864e5).length >= 20) E("Limite atteinte : 20 photos de bons par jour. Saisissez cette livraison à la main.");
      const rep = { lisible: true, fournisseur: "Dépôt de boissons Mvog-Mbi", numero: "BL-" + (4100 + db.scans.length), date: today(), total: 117600, lignes: [
        { texte: "CASTEL BEER 65 CL", produit: ref(/^Castel/), quantite: 5, unite: "casier", par_unite: 12, prix_unitaire: 7800, montant: 39000 },
        { texte: "33 EXPORT 65 CL", produit: ref(/^33 Export/), quantite: 3, unite: "casier", par_unite: 12, prix_unitaire: 7800, montant: 23400 },
        { texte: "GUINNESS 65 CL", produit: ref(/^Guinness/), quantite: 2, unite: "casier", par_unite: 12, prix_unitaire: 11400, montant: 22800, doute: true },
        { texte: "EAU MINÉRALE 1,5 L", produit: null, quantite: 1, unite: "pack", par_unite: 6, prix_unitaire: 2400, montant: 2400 },
        { texte: "CONSIGNE CASIERS", emballage: true, quantite: 10, unite: "autre", montant: 30000 }] };
      const res = BON.lignesBon(rep, P.map(p => ({ id: p.id, name: p.name, category: p.category, pack: p.pack || null, cost: p.cost || 0 })));
      const id = uuid(); db.scans.unshift({ id, created_at: now(), status: "lu", supplier: res.fournisseur, doc_ref: res.numero, created_by: c.id, result: res }); save();
      return { id, ...res, demo: true }; },
    async blPhoto() { return null; },
    // Démo : « relier » ajoute le second établissement d'exemple ; créer et ouvrir un autre bar ne se font qu'en ligne
    async groupe(action, body) { db = LS.get(KEY) || db; const c = ctx(); if (c.role !== "pdg") E("Réservé au PDG."); demoTier(db.bar, 2, "La vue plusieurs établissements");
      if (action === "link") { if (!/^[0-9]{4,6}$/.test(body.pin || "")) E("Le PIN doit contenir 4 à 6 chiffres."); if (db.group) E("Cet établissement fait déjà partie de votre groupe.");
        db.group = "Établissements de " + c.name; log(c, "etablissement_relie", { etablissement: "Le Manguier Bastos" }); save(); return { ok: true, nom: "Le Manguier Bastos" }; }
      E("Dans la démo, on ne crée pas de vrai établissement. Sur l’application en ligne, il est prêt en quelques secondes avec son propre code."); },
    async switchBar() { E("Dans la démo, le second établissement est un exemple : il ne s’ouvre pas. En ligne, vous y entrez directement, sans mot de passe."); },
    async productImage(id, image) { const c = ctx(); caisse(c); const p = db.products.find(x => x.id === id); if (!p) E("Produit introuvable."); p.image = image || null; save(); log(c, "produit_photo", { produit: p.name }); },
    async uploadDoc(file) { const c = ctx(); pdg(c); return db.bar.id + "/demo-" + (file.name || "piece"); },
    async staffCreate(name, role, pin) {
      const c = ctx(); mgr(c); name = (name || "").trim(); if (!name) throw bizErr("Indiquez un nom."); pinOk(pin);
      if (!["directeur", "caisse", "serveuse", "cuisine"].includes(role)) throw bizErr("Rôle inconnu."); if (role === "directeur" && c.role !== "pdg") throw bizErr("Seul le PDG peut ajouter un directeur.");
      if (db.staff.some(s => s.name.toLowerCase() === name.toLowerCase())) throw bizErr("Ce nom est déjà utilisé dans l’équipe.");
      demoStaffLimit(db.bar, db.staff, role); db.staff.push({ id: uuid(), name, role, pin, active: true, fails: 0, lock: 0 }); log(c, "membre_ajoute", { membre: name, role }); save();
    },
    onChange(f) { listeners.push(f); },
    reset() { LS.del(KEY); db = null; seed(); }
  };
}

