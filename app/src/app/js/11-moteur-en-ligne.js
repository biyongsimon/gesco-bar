/* ═══════════════ Moteur EN LIGNE (Supabase) ═══════════════ */
function LiveBackend() {
  const sb = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: "gesco-auth" } });
  const listeners = []; let channel = null, barId = null;
  const netMsg = m => /fetch|network|load failed|timeout|offline/i.test(m || "");
  const toErr = e => { const m = (e && (e.message || e.error_description)) || "Erreur inconnue."; const x = bizErr(netMsg(m) ? "Connexion impossible. Vérifiez internet." : m); if (netMsg(m)) x.net = true;
    if (/JWT|session invalide|not authenticated/i.test(m)) x.auth = true; return x; };
  async function fn(action, body, auth, fname = "gesco-admin") {
    const headers = { "Content-Type": "application/json", apikey: CFG.key };
    if (auth) { const { data } = await sb.auth.getSession(); if (data.session) headers.Authorization = "Bearer " + data.session.access_token; }
    let r; try { r = await fetch(CFG.url + "/functions/v1/" + fname, { method: "POST", headers, body: JSON.stringify({ action, ...body }) }); }
    catch (e) { const x = bizErr("Connexion impossible. Vérifiez internet."); x.net = true; throw x; }
    const j = await r.json().catch(() => ({ error: "Réponse invalide du serveur." })); if (!r.ok || j.error) throw bizErr(j.error || "Erreur serveur."); return j;
  }
  const q = async p => { const { data, error } = await p; if (error) throw toErr(error); return data; };
  function subscribe(bid) {
    if (channel && barId === bid) return; if (channel) sb.removeChannel(channel); barId = bid;
    channel = sb.channel("bar-" + bid);
    ["tickets", "ticket_items", "holdings", "vouchers", "remittances", "products", "service_days", "shifts", "attendance", "leave_requests", "kitchen_orders", "cash_handovers", "daily_menu"].forEach(t =>
      channel.on("postgres_changes", { event: "*", schema: "public", table: t, filter: "bar_id=eq." + bid }, () => listeners.forEach(f => f())));
    channel.subscribe();
  }
  return {
    mode: "live",
    async init() { const { data } = await sb.auth.getSession(); return !!data.session; },
    staffList: code => fn("staff_list", { code }),
    async pinLogin(code, staff_id, pin) { const s = await fn("pin_login", { code, staff_id, pin }); const { error } = await sb.auth.setSession(s); if (error) throw toErr(error); },
    async ownerLogin(email, password) { const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw bizErr(/invalid/i.test(error.message) ? "E-mail ou mot de passe incorrect." : toErr(error).message); },
    async register(f) { const r = await fn("register", f); await this.ownerLogin(f.email, f.password); return r; },
    async logout() { if (channel) sb.removeChannel(channel); channel = null; barId = null; await sb.auth.signOut(); },
    async load() {
      const { data: sd } = await sb.auth.getSession(); if (!sd.session) { const e = bizErr("Session expirée."); e.auth = true; throw e; }
      const uid = sd.session.user.id;
      const [staff, bars, products, days] = await Promise.all([
        q(sb.from("staff").select("id,name,role,active,user_id,head").order("name")),
        q(sb.from("bars").select("id,name,code,city,cash_cap,low_stock,legal_name,niu,id_doc_path,kyc_status,om_code,mtn_code,om_ussd,mtn_ussd,push_enabled,plan,plan_until,plan_trial_until,trial_plan,suspended,suspend_reason,suspended_at,kitchen_on,plan_cfg,sub_test_price,opts,logo_path").limit(1)),
        q(sb.from("products").select("*").order("sort")),
        q(sb.from("service_days").select("*").eq("status", "open").limit(1))]);
      const meRow = staff.find(s => s.user_id === uid && s.active); if (!meRow || !bars.length) { const e = bizErr("Compte non rattaché à un bar ou désactivé."); e.auth = true; throw e; }
      const me = { id: meRow.id, name: meRow.name, role: meRow.role, head: !!meRow.head }, cs = me.role !== "serveuse", day = days[0] || null;
      const t0 = new Date(Date.now() - 6 * 3600e3), dd = n => { const x = new Date(t0); x.setDate(x.getDate() + n); return x.toLocaleDateString("sv-SE"); };
      const extra = Promise.all([
        q(sb.from("shifts").select("id,staff_id,day,kind,start_time,end_time,note").gte("day", dd(-49)).lte("day", dd(49)).order("day")),
        q(sb.from("attendance").select("id,staff_id,day,status,arrived_at,left_at,late_minutes,note,recorded_by").gte("day", dd(-70)).order("day", { ascending: false })),
        q(sb.from("leave_requests").select("*").order("created_at", { ascending: false }).limit(150)),
        q(sb.from("staff_salaries").select("staff_id,salary")),
        q(sb.from("payroll").select("*").order("paid_at", { ascending: false }).limit(300)),
        q(sb.from("subscriptions").select("*").order("created_at", { ascending: false }).limit(50)), q(sb.from("platform_config").select("om_code,mtn_code,phone,whatsapp,holder_name,om_number,mtn_number,om_tpl,mtn_tpl,sub_push").limit(1)),
        q(sb.from("kitchen_orders").select("*").or("status.in.(attente,prep,pret,a_decider,revente),created_at.gte." + new Date(Date.now() - 18 * 3600e3).toISOString()).order("created_at").limit(300)),
        q(sb.from("recipes").select("dish_id,ingredient_id,qty")), q(sb.from("cash_handovers").select("*").order("created_at", { ascending: false }).limit(20)),
        q(sb.from("credit_clients").select("id,name,active").order("name")),
        q(sb.from("reservations").select("*").gte("day", dd(-1)).order("day").limit(300)), q(sb.from("door_entries").select("*").order("created_at", { ascending: false }).limit(300)),
        q(sb.from("kept_bottles").select("*").eq("status", "gardee").order("created_at", { ascending: false }).limit(300)),
        q(sb.from("invoices").select("id,subscription_id,number,title,issued_at,amount,plan_label,months,period_from,period_to,email_status,email_to,email_at,pdf_path,is_test").order("issued_at", { ascending: false }).limit(60)),
        bars[0].kitchen_on ? sb.rpc("gb_menu_today").then(r => r.error ? null : r.data, () => null) : Promise.resolve(null),
        ["pdg", "directeur"].includes(me.role) ? q(sb.from("weekly_reports").select("id,week_start,week_end,stats,summary,source,status,created_at,ready_at").order("week_start", { ascending: false }).limit(8)) : Promise.resolve([])]);
      extra.catch(() => {});
      let tq = sb.from("tickets").select("*, ticket_items(product_id,qty,unit_price)").order("created_at", { ascending: false }).limit(600);
      tq = tq.or("status.in.(draft,sent,cashed),change_status.eq.pending" + (day ? ",day_id.eq." + day.id : ""));
      const jobs = [q(tq), q(sb.from("holdings").select("waitress_id,product_id,qty")), q(sb.from("vouchers").select("*").order("issued_at", { ascending: false }).limit(200)),
        day ? q(sb.from("remittances").select("*").eq("day_id", day.id).order("created_at", { ascending: false })) : Promise.resolve([])];
      if (cs) jobs.push(q(sb.from("audit_log").select("*").order("created_at", { ascending: false }).limit(200)),
        q(sb.from("stock_moves").select("*").order("created_at", { ascending: false }).limit(150)),
        q(sb.from("service_days").select("*").eq("status", "closed").order("closed_at", { ascending: false }).limit(30)));
      const [tickets, holdings, vouchers, remits, audit = [], moves = [], closed = []] = await Promise.all(jobs);
      const [shifts, attendance, leaves, salaries, payroll, subs, plat, kitchen, recipes, handovers, credit, resas, door, kept, invoices, menu, reports] = await extra;
      subscribe(bars[0].id);
      return { bar: bars[0], me, staff: staff.map(s => ({ id: s.id, name: s.name, role: s.role, active: s.active })), products, day,
        tickets: tickets.map(t => { const { ticket_items, ...r } = t; return { ...r, items: ticket_items || [] }; }), holdings, vouchers, remits, audit, moves, days: closed,
        shifts, attendance, leaves, salaries, payroll, subs, platform: plat[0] || {}, kitchen: kitchen || [], recipes: recipes || [], handovers: (handovers || []).reverse(), credit: credit || [], resas: resas || [], door: door || [], kept: kept || [], invoices: invoices || [], reports: reports || [], menu: menu || null };
    },
    async invoicePdf(inv) { // PDF conservé sur le serveur (lien temporaire de 5 minutes)
      const { data, error } = await sb.storage.from("factures").createSignedUrl(inv.pdf_path, 300); if (error || !data) throw bizErr("Document indisponible pour le moment. Réessayez dans une minute.");
      const r = await fetch(data.signedUrl); if (!r.ok) throw bizErr("Téléchargement impossible : vérifiez la connexion."); return await r.blob(); },
    logError(a) { try { if (!navigator.onLine) return errKeep(a);
      sb.rpc("gb_log_error", a).then(r => { if (r && r.error && /fetch|network|load failed|timeout/i.test(r.error.message || "")) errKeep(a); }, () => errKeep(a)); } catch (e) {} },
    async rpc(name, args) { const { data, error } = await sb.rpc(name, args || {}); if (error) { const e = toErr(error); if (/non soldé/.test(error.message)) e.pending = true; throw e; } return data; },
    staffCreate: (name, role, pin) => fn("staff_create", { name, role, pin }, true),
    momoPush: (ticket, phone, operator) => fn("momo_push", { ticket, phone, operator }, true),
    momoStatus: id => fn("momo_status", { id }, true),
    momoLink: ticket => fn("momo_link", { ticket }, true),
    subPush: (plan, months, operator, phone) => fn("sub_push", { plan, months, operator, phone }, true),
    subStatus: id => fn("sub_status", { id }, true),
    assist: (message, thread, token) => fn("assist", { message, thread, token }, true),
    assistHistory: (thread, token) => fn("assist_history", { thread, token }, true),
    async uploadProductPhoto(blob) {
      const { data: bars } = await sb.from("bars").select("id").limit(1); if (!bars || !bars.length) throw bizErr("Bar introuvable.");
      const path = `${bars[0].id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.webp`;
      const { error } = await sb.storage.from("produits").upload(path, blob, { contentType: "image/webp", upsert: false });
      if (error) throw bizErr("Envoi de la photo impossible : " + error.message); return path; },
    async productImage(id, image) { return this.rpc("gb_product_image", { p_id: id, p_image: image }); },
    async listPO() { const { data, error } = await sb.from("purchase_orders").select("*").order("created_at", { ascending: false }).limit(20); if (error) throw toErr(error); return data || []; },
    async uploadLogo(blob) {
      const { data: bars } = await sb.from("bars").select("id").limit(1); if (!bars || !bars.length) throw bizErr("Bar introuvable.");
      const path = `${bars[0].id}/logo-${Date.now()}.png`;
      const { error } = await sb.storage.from("produits").upload(path, blob, { contentType: "image/png", upsert: false });
      if (error) throw bizErr("Envoi du logo impossible : " + error.message); return path; },
    async uploadReact(file, i) {
      const { data: bars } = await sb.from("bars").select("id").limit(1); if (!bars || !bars.length) throw bizErr("Bar introuvable.");
      const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" }[file.type]; if (!ext) throw bizErr("Format non accepté : photo (JPG, PNG, WebP) ou PDF.");
      const path = `${bars[0].id}/reactivation-${Date.now()}-${i}.${ext}`;
      const { error } = await sb.storage.from("preuves").upload(path, file, { contentType: file.type, upsert: false });
      if (error) throw bizErr(/size|large/i.test(error.message) ? "Fichier trop lourd (5 Mo maximum)." : "Envoi de la preuve impossible : " + error.message); return path; },
    async proofUrl(path) { const { data } = await sb.storage.from("preuves").createSignedUrl(path, 600); return data ? data.signedUrl : null; },
    // Bon de livraison en photo : lecture par la fonction gesco-bons (photo réduite sur l'appareil), puis justificatifs pour le PDG
    async blRead(image, type) {
      const { data } = await sb.auth.getSession(); if (!data.session) throw bizErr("Session expirée. Reconnectez-vous.");
      let r; try { r = await fetch(CFG.url + "/functions/v1/gesco-bons", { method: "POST", headers: { "Content-Type": "application/json", apikey: CFG.key, Authorization: "Bearer " + data.session.access_token }, body: JSON.stringify({ image, type }) }); }
      catch (e) { const x = bizErr("Connexion impossible. Vérifiez internet."); x.net = true; throw x; }
      const j = await r.json().catch(() => ({ error: "Réponse invalide du serveur." })); if (!r.ok || j.error) throw bizErr(j.error || "Lecture impossible."); return j; },
    blList: () => q(sb.from("delivery_scans").select("id,created_at,status,photo,supplier,doc_ref,total,items,created_by,po_id").in("status", ["applique", "lu"]).order("created_at", { ascending: false }).limit(15)),
    // Plusieurs établissements (fonction gesco-groupe) : créer, relier, passer d'un bar à l'autre
    groupe: (action, body) => fn(action, body, true, "gesco-groupe"),
    async switchBar(bar) { const s = await fn("switch", { bar }, true, "gesco-groupe");
      const { error } = await sb.auth.setSession({ access_token: s.access_token, refresh_token: s.refresh_token }); if (error) throw toErr(error); return s.nom; },
    async blPhoto(path) { const { data } = await sb.storage.from("bons").createSignedUrl(path, 600); return data ? data.signedUrl : null; },
    async uploadProof(file) {
      const { data: bars } = await sb.from("bars").select("id").limit(1); if (!bars || !bars.length) throw bizErr("Bar introuvable.");
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, ""), path = `${bars[0].id}/abonnement-${Date.now()}.${ext}`;
      const { error } = await sb.storage.from("preuves").upload(path, file, { contentType: file.type, upsert: false });
      if (error) throw bizErr(/size|large/i.test(error.message) ? "Capture trop lourde (5 Mo maximum)." : "Envoi de la capture impossible : " + error.message); return path; },
    async uploadDoc(file) {
      const { data: bars } = await sb.from("bars").select("id").limit(1); if (!bars || !bars.length) throw bizErr("Bar introuvable.");
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
      const path = `${bars[0].id}/piece-identite-${Date.now()}.${ext}`;
      const { error } = await sb.storage.from("kyc").upload(path, file, { contentType: file.type, upsert: false });
      if (error) throw bizErr(/size|large/i.test(error.message) ? "Fichier trop lourd (5 Mo maximum)." : "Envoi impossible : " + error.message); return path;
    },
    onChange(f) { listeners.push(f); }
  };
}

