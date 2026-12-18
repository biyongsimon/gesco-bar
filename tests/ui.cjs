// Tests de l'interface GesCo Bar sur la version démo (dist/demo.html, données locales, sans réseau Supabase).
// Lancement : node tests/ui.cjs   (après python3 app/build.py). Code de sortie 1 si un test échoue.
// Captures des échecs : tests/echecs/*.png
const { chromium } = require("playwright");
const path = require("path"), fs = require("fs"), os = require("os");
const DEMO = "file://" + path.resolve(__dirname, "../dist/demo.html");
const OUT = path.resolve(__dirname, "echecs");
const PERSONNES = { Aline: "1111", Brigitte: "2222", Carine: "3333", Mireille: "0000", Paul: "4444", "Hervé": "5555", Marcel: "9999" };
const MOBILE = { viewport: { width: 360, height: 780 } }, PC = { viewport: { width: 1280, height: 800 } };

let browser; const bilan = [];
const ok = (c, m) => { if (!c) throw new Error(m); };

async function login(page, nom) {
  await page.evaluate(async () => { try { await B.logout(); } catch (e) {} });
  await page.reload(); await page.waitForFunction(() => typeof V !== "undefined" && document.querySelector("[data-a]"));
  if (await page.$('[data-a="loadStaff"]')) await page.click('[data-a="loadStaff"]');
  await page.click(`.who-pick button:has-text("${nom}")`);
  for (const k of PERSONNES[nom]) await page.click(`.pad [data-k="${k}"]`);
  if (await page.$('[data-a="pinGo"]')) await page.click('[data-a="pinGo"]').catch(() => {});
  await page.waitForFunction(() => V.screen === "app" && S && S.me, null, { timeout: 8000 });
  await page.waitForTimeout(150);
}
const rpc = (page, nom, args) => page.evaluate(async ([n, a]) => { try { const v = await B.rpc(n, a); await refresh(); return { ok: true, v }; } catch (e) { return { ok: false, e: e.message }; } }, [nom, args]);

async function test(nom, fn, opts = {}) {
  if (process.env.SEUL && !nom.includes(process.env.SEUL)) return;
  const ctx = await browser.newContext(opts.ctx || MOBILE), page = await ctx.newPage(), errs = [];
  page.on("pageerror", e => errs.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  if (opts.init) await page.addInitScript(opts.init);
  const t0 = Date.now();
  try {
    await page.goto(DEMO);
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem("gesco-ntf-ask", "1"); });
    await page.reload();
    page.on("load", () => { if (page.url().includes("/dist/web/")) errs.length = 0; });
    await fn(page);
    ok(!errs.length || page.url().includes("/dist/web/"), "Erreur JavaScript : " + errs[0]);
    bilan.push([nom, true]); console.log(`✔ ${nom} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  } catch (e) {
    bilan.push([nom, false]); console.log(`✘ ${nom}\n    ${String(e.message).split("\n")[0]}`);
    fs.mkdirSync(OUT, { recursive: true }); await page.screenshot({ path: path.join(OUT, nom.replace(/[^a-z0-9]+/gi, "-") + ".png"), fullPage: true }).catch(() => {});
  } finally { await ctx.close(); }
}

// Parcourt tous les onglets de la personne connectée : aucune erreur, aucun débordement horizontal
async function tousLesOnglets(page) {
  const onglets = await page.evaluate(() => navFor()); const deborde = [];
  for (const v of onglets) {
    await page.evaluate(v => { V.modal = null; A.go({ v }); }, v); await page.waitForTimeout(120);
    const d = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (d > 1) deborde.push(`${v} (+${d}px)`);
  }
  ok(!deborde.length, "Débordement horizontal : " + deborde.join(", "));
  return onglets.length;
}

(async () => {
  browser = await chromium.launch();

  for (const nom of Object.keys(PERSONNES)) await test(`${nom} : tous les onglets s'ouvrent sur téléphone (360 px)`, async page => {
    await login(page, nom); const n = await tousLesOnglets(page); ok(n >= 3, `seulement ${n} onglets`);
  });
  for (const nom of ["Mireille", "Marcel"]) await test(`${nom} : poste caisse sur ordinateur (1280 px)`, async page => {
    await login(page, nom); ok(await page.evaluate(() => desk()), "affichage ordinateur non activé"); await tousLesOnglets(page);
  }, { ctx: PC });

  await test("Ticket : envoi, encaissement, versement, puis commande close", async page => {
    await login(page, "Brigitte");
    const id = await page.evaluate(() => crypto.randomUUID());
    const biere = await page.evaluate(() => S.products.find(p => p.name.startsWith("Castel")).id);
    ok((await rpc(page, "gb_ticket_create", { p_id: id, p_client: "Table test" })).ok, "création du ticket");
    ok((await rpc(page, "gb_ticket_set_qty", { p_ticket: id, p_product: biere, p_qty: 2 })).ok, "ajout de 2 bières");
    ok((await rpc(page, "gb_ticket_send", { p_ticket: id })).ok, "envoi à la caisse");
    const total = await page.evaluate(id => S.tickets.find(t => t.id === id).total, id);
    const c = await rpc(page, "gb_ticket_cash", { p_ticket: id, p_method: "cash", p_received: total }); ok(c.ok, "encaissement : " + c.e);
    const moi = await page.evaluate(() => S.me.id);
    await login(page, "Mireille");
    const v = await rpc(page, "gb_remit", { p_waitress: moi, p_received: total }); ok(v.ok, "versement : " + v.e);
    ok(await page.evaluate(id => S.tickets.find(t => t.id === id).status, id) === "paid", "le ticket n'est pas payé");
    const r = await rpc(page, "gb_ticket_reopen", { p_ticket: id }); ok(!r.ok && /close/.test(r.e), "une commande payée a pu être rouverte");
    await login(page, "Brigitte");
    const a = await rpc(page, "gb_ticket_set_qty", { p_ticket: id, p_product: biere, p_qty: 3 }); ok(!a.ok, "un article a pu être ajouté à une commande payée");
  });

  await test("Ticket envoyé : seuls les articles choisis s'affichent", async page => {
    await login(page, "Aline");
    const id = await page.evaluate(async () => { const id = crypto.randomUUID(); await B.rpc("gb_ticket_create", { p_id: id, p_client: "Table 5" });
      await B.rpc("gb_ticket_set_qty", { p_ticket: id, p_product: S.products.find(p => p.name.startsWith("Castel")).id, p_qty: 2 });
      await B.rpc("gb_ticket_send", { p_ticket: id }); await refresh(); V.open = { [id]: true }; render(); return id; });
    await page.waitForTimeout(200);
    ok(await page.evaluate(() => document.querySelectorAll(".tk.open .pcard").length) === 0, "le catalogue complet est affiché");
    ok(await page.$('[data-a="more"]'), "bouton « Ajouter ou corriger un article » absent");
    await page.click('[data-a="more"]'); await page.waitForTimeout(150);
    ok(await page.evaluate(() => document.querySelectorAll(".tk.open .pcard").length) > 5, "le catalogue ne s'ouvre pas");
  });

  await test("Cuisine : seul le cuisinier fait avancer les bons", async page => {
    await login(page, "Brigitte");
    const id = await page.evaluate(() => crypto.randomUUID());
    const plat = await page.evaluate(() => S.products.find(p => p.name === "Poulet DG").id);
    await rpc(page, "gb_ticket_create", { p_id: id, p_client: "Table cuisine" }); await rpc(page, "gb_ticket_set_qty", { p_ticket: id, p_product: plat, p_qty: 1 });
    ok((await rpc(page, "gb_ticket_send", { p_ticket: id })).ok, "envoi du plat");
    const bon = await page.evaluate(id => (S.kitchen.find(o => o.ticket_id === id) || {}).id, id); ok(bon, "aucun bon en cuisine");
    await login(page, "Mireille");
    const r = await rpc(page, "gb_kitchen_step", { p_id: bon, p_status: "pret" }); ok(!r.ok && /Seule la cuisine/.test(r.e), "la caisse a pu marquer le plat prêt");
    await page.evaluate(() => A.go({ v: "kitchen" })); await page.waitForTimeout(150);
    ok(await page.evaluate(() => document.querySelectorAll('[data-a="kStep"]').length) === 0, "la caisse voit des boutons d'action cuisine");
    await login(page, "Paul");
    await page.evaluate(() => A.go({ v: "kitchen" }));
    await page.waitForFunction(() => [...document.querySelectorAll(".kcard img.dish")].some(i => i.complete && i.naturalWidth > 0), null, { timeout: 5000 }).catch(() => {});
    ok(await page.evaluate(() => [...document.querySelectorAll(".kcard img.dish")].some(i => i.naturalWidth > 0)), "la photo du plat ne s'affiche pas sur le bon de cuisine");
    ok((await rpc(page, "gb_kitchen_step", { p_id: bon, p_status: "prep" })).ok && (await rpc(page, "gb_kitchen_step", { p_id: bon, p_status: "pret" })).ok, "le cuisinier ne peut pas avancer le bon");
    await login(page, "Brigitte");
    ok((await rpc(page, "gb_kitchen_step", { p_id: bon, p_status: "servi" })).ok, "la serveuse ne peut pas confirmer le retrait");
  });

  await test("Caissière : rubrique Plats, argent du marché remis au cuisinier puis monnaie rendue ; le tiroir tombe juste", async page => {
    await login(page, "Brigitte");
    const id = await page.evaluate(() => crypto.randomUUID());
    const plat = await page.evaluate(() => S.products.find(p => p.name === "Ndolé"));
    await rpc(page, "gb_ticket_create", { p_id: id, p_client: "Table plats" }); await rpc(page, "gb_ticket_set_qty", { p_ticket: id, p_product: plat.id, p_qty: 2 });
    ok((await rpc(page, "gb_ticket_send", { p_ticket: id })).ok, "envoi des plats");
    await login(page, "Paul");
    const rc = await rpc(page, "gb_market_add", { p_items: [{ a: "Tomates", m: 1500 }], p_method: "avance" }); ok(!rc.ok && /pas d.argent du marché/.test(rc.e), "le cuisinier a dépensé un argent de la caisse qu'il n'a pas reçu");
    await login(page, "Mireille");
    const nav = await page.evaluate(() => navFor()); ok(nav.includes("plats") && !nav.includes("kitchen"), "menu de la caissière : " + nav.join(","));
    ok(await page.evaluate(() => !KDS_OK()), "la caissière peut encore ouvrir l'écran mural");
    await page.evaluate(() => A.go({ v: "plats" })); await page.waitForTimeout(150);
    const t1 = await page.evaluate(() => document.querySelector("main, #app").textContent);
    ok(/Ndolé/.test(t1) && /Reste à encaisser/.test(t1) && /Contrôle cuisine \/ caisse/.test(t1), "relevé des plats incomplet");
    const st = await page.evaluate(() => platStats().tot); ok(st.sent >= 2 && st.sentM >= 2 * plat.price, "plats non payés mal comptés : " + JSON.stringify(st));
    // Le client paie : les plats passent en « payés »
    await login(page, "Brigitte"); const tot = await page.evaluate(id => S.tickets.find(t => t.id === id).total, id);
    ok((await rpc(page, "gb_ticket_cash", { p_ticket: id, p_method: "cash", p_received: tot })).ok, "encaissement");
    await login(page, "Mireille");
    const st2 = await page.evaluate(() => platStats().tot); ok(st2.cashed + st2.paid >= 2 && st2.sent === st.sent - 2, "plats payés mal comptés : " + JSON.stringify(st2));
    // Argent du marché : la caissière remet 5 000 (retirés des espèces attendues), le cuisinier achète 1 500, rend 3 500
    ok(!(await rpc(page, "gb_market_add", { p_items: [{ a: "Tomates", m: 1500 }] })).ok, "la caissière peut saisir les courses à la place du cuisinier");
    await page.evaluate(() => A.go({ v: "day" })); await page.waitForFunction(() => V.mk && V.mk.items, null, { timeout: 4000 });
    const lit = () => page.evaluate(() => { const r = [...document.querySelectorAll(".between")].find(e => /Espèces attendues en caisse/.test(e.textContent)); return +r.querySelector(".num").textContent.replace(/\D/g, ""); });
    const avant = await lit();
    ok(!(await page.$("#mk_a0")), "la caissière voit encore le formulaire des courses");
    await page.fill("#mka_m", "5000"); await page.click('[data-a="mkAdv"]');
    await page.waitForFunction(() => V.mk && V.mk.tiroir_jour === 5000, null, { timeout: 4000 });
    ok(await lit() === avant - 5000, `espèces attendues non diminuées de l'argent remis (${avant} → ${await lit()})`);
    await login(page, "Paul"); await page.evaluate(() => A.go({ v: "kitchen" })); await page.waitForSelector('.segs [data-v="avance"].on', { timeout: 4000 });
    ok(/Argent reçu de la caisse/.test(await page.textContent("#app")), "le cuisinier ne voit pas l'argent reçu");
    await page.fill("#mk_a0", "Tomates"); await page.fill("#mk_m0", "1500"); await page.click('[data-a="mkSave"]');
    await page.waitForFunction(() => V.mk && V.mk.items.some(x => x.advance_id), null, { timeout: 4000 });
    const trop = await rpc(page, "gb_market_add", { p_items: [{ a: "Poulet", m: 4000 }], p_method: "avance" }); ok(!trop.ok && /dépassent/.test(trop.e), "achats au-delà de l'argent reçu acceptés");
    await login(page, "Mireille"); await page.evaluate(() => A.go({ v: "day" })); await page.waitForSelector('[data-a="mkClose"]', { timeout: 4000 });
    ok(/Monnaie attendue/.test(await page.textContent("#app")) && /3\s?500/.test(await page.getAttribute("#mkr_" + await page.evaluate(() => V.mk.avances[0].id), "placeholder")), "monnaie attendue incorrecte");
    await page.click('[data-a="mkClose"]'); await page.waitForFunction(() => V.mk && V.mk.tiroir_jour === 1500, null, { timeout: 4000 });
    ok(await lit() === avant - 1500, `espèces attendues après la monnaie rendue (${avant} → ${await lit()})`);
    ok(/Juste/.test(await page.textContent("#app")), "argent du marché soldé sans écart non affiché");
    const r = await rpc(page, "gb_day_close", { p_counted: avant - 1500, p_force: true }); ok(r.ok, "clôture : " + r.e);
    ok(r.v.ecart === 0 && r.v.depenses_caisse === 1500 && r.v.plats.qte >= 2 && r.v.boissons === r.v.ventes - r.v.plats.montant, "rapport de clôture : " + JSON.stringify({ e: r.v.ecart, d: r.v.depenses_caisse, p: r.v.plats }));
    await page.evaluate(s => { V.modal = { type: "summary", s }; render(); }, r.v); await page.waitForTimeout(100);
    const rap = await page.evaluate(() => document.body.textContent);
    ok(/Plats vendus/.test(rap) && /dont plats/.test(rap) && /Courses payées avec le tiroir/.test(rap), "le rapport n'affiche pas plats, boissons et courses");
  });

  await test("Saisie d'un montant : le curseur reste à la fin malgré l'actualisation", async page => {
    await login(page, "Brigitte");
    const id = await page.evaluate(() => crypto.randomUUID());
    const p = await page.evaluate(() => S.products.find(p => p.category !== "Cuisine" && p.active && !p.parent_id).id);
    await rpc(page, "gb_ticket_create", { p_id: id, p_client: "Table curseur" }); await rpc(page, "gb_ticket_set_qty", { p_ticket: id, p_product: p, p_qty: 2 });
    ok((await rpc(page, "gb_ticket_send", { p_ticket: id })).ok, "envoi");
    await page.evaluate(id => { V.open[id] = true; render(); }, id); await page.waitForTimeout(150);
    const sel = `[id="rcv_${id}"]`; await page.click(sel);
    for (const ch of "15000") { await page.keyboard.type(ch); await page.waitForTimeout(320); }   // une actualisation entre chaque chiffre
    const v = await page.inputValue(sel); ok(v === "15000", `montant saisi « ${v} » au lieu de « 15000 »`);
    await page.keyboard.type("a"); await page.waitForTimeout(320); ok(await page.inputValue(sel) === "15000", "une lettre a été acceptée dans le montant");
  });

  await test("Rappel de versement : bandeau serveuse, retard visible à la caisse, réglage du PDG", async page => {
    await login(page, "Brigitte");
    const id = await page.evaluate(() => crypto.randomUUID());
    const p = await page.evaluate(() => S.products.find(p => p.category !== "Cuisine" && p.active && !p.parent_id).id);
    await rpc(page, "gb_ticket_create", { p_id: id, p_client: "Table rappel" }); await rpc(page, "gb_ticket_set_qty", { p_ticket: id, p_product: p, p_qty: 1 });
    await rpc(page, "gb_ticket_send", { p_ticket: id }); const tot = await page.evaluate(id => S.tickets.find(t => t.id === id).total, id);
    ok((await rpc(page, "gb_ticket_cash", { p_ticket: id, p_method: "cash", p_received: tot })).ok, "encaissement");
    await page.evaluate(() => A.go({ v: "service" })); await page.waitForTimeout(100);
    ok(!/Pensez à verser/.test(await page.textContent("#app")), "rappel affiché trop tôt");
    // L'encaissement date de 50 minutes
    await page.evaluate(id => { const k = Object.keys(localStorage).find(x => /^gesco-demo-v\d+$/.test(x)); const d = JSON.parse(localStorage.getItem(k));
      d.tickets.filter(t => t.status === "cashed" && t.pay_method === "cash").forEach(t => t.cashed_at = new Date(Date.now() - 50 * 60000).toISOString()); localStorage.setItem(k, JSON.stringify(d)); }, id);
    await login(page, "Brigitte"); await page.evaluate(() => A.go({ v: "service" })); await page.waitForTimeout(100);
    ok(/Pensez à verser/.test(await page.textContent("#app")), "bandeau de rappel absent chez la serveuse");
    await login(page, "Mireille"); await page.evaluate(() => A.go({ v: "direct" })); await page.waitForTimeout(100);
    ok(/depuis 5\d min/.test(await page.textContent("#app")), "retard de versement non signalé à la caisse");
    await login(page, "Marcel"); await page.evaluate(() => A.go({ v: "settings" })); await page.waitForTimeout(100);
    ok(/Rappel de versement des espèces/.test(await page.textContent("#app")), "réglage des rappels absent");
    await page.fill("#rr2", "10"); await page.click('[data-a="saveRemit"]'); await page.waitForTimeout(150);
    ok(await page.evaluate(() => (S.bar.opts || {}).remit_r2 === undefined), "délais non croissants acceptés");
    await page.fill("#rr1", "15"); await page.fill("#rr2", "30"); await page.fill("#rr3", "60"); await page.click('[data-a="saveRemit"]'); await page.waitForTimeout(150);
    ok(await page.evaluate(() => S.bar.opts.remit_r1 === 15 && S.bar.opts.remit_r3 === 60), "délais non enregistrés");
    // « Ma paie » cachée sans salaire ni paiement (cuisinier de la démo)
    await login(page, "Paul"); await page.evaluate(() => A.go({ v: "moi" })); await page.waitForTimeout(100);
    ok(!/Ma paie/.test(await page.textContent("#app")), "« Ma paie » affichée sans aucun salaire");
    await login(page, "Aline"); await page.evaluate(() => A.go({ v: "moi" })); await page.waitForTimeout(100);
    ok(/Ma paie/.test(await page.textContent("#app")), "« Ma paie » absente alors qu'un salaire existe");
  });

  await test("PDF : logo du snack, rapport de clôture et bon de commande ; le directeur voit les rapports", async page => {
    const lirePdf = () => page.evaluate(async () => { const b = window.__lastPdf; window.__lastPdf = null; const t = await b.text(); return { n: b.size, pdf: t.startsWith("%PDF"), img: /\/Subtype\s*\/Image/.test(t) }; });
    await login(page, "Marcel"); await page.evaluate(() => A.go({ v: "settings" })); await page.waitForTimeout(100);
    await page.setInputFiles("#logo_file", path.resolve(__dirname, "logo-test.png")); await page.waitForTimeout(100); await page.click('[data-a="logoSave"]');
    await page.waitForFunction(() => /^data:image\/png/.test(S.bar.logo_path || ""), null, { timeout: 5000 });
    await page.fill("#doc_tel", "6 90 12 34 56"); await page.click('[data-a="docTelSave"]'); await page.waitForTimeout(150);
    ok(await page.evaluate(() => S.bar.opts.phone === "6 90 12 34 56"), "téléphone des documents non enregistré");
    await login(page, "Mireille");
    const r = await rpc(page, "gb_day_close", { p_counted: 0, p_force: true }); ok(r.ok, "clôture : " + r.e);
    await page.evaluate(s => { V.modal = { type: "summary", s: { ...s, par: S.me.name } }; render(); }, r.v);
    await page.click('[data-a="repPdf"]:not([data-wa])'); await page.waitForFunction(() => !!window.__lastPdf, null, { timeout: 15000 });
    const p1 = await lirePdf(); ok(p1.pdf && p1.img && p1.n > 3000 && p1.n < 200000, "PDF du rapport invalide : " + JSON.stringify(p1));
    await page.evaluate(() => { V.modal = null; A.go({ v: "stock" }); }); await page.evaluate(() => A.reaLoad(true)); await page.waitForTimeout(300);
    await page.click('[data-a="poCreate"]'); await page.waitForSelector('[data-a="poPdf"]', { timeout: 5000 });
    await page.click('[data-a="poPdf"]:not([data-wa])'); await page.waitForFunction(() => !!window.__lastPdf, null, { timeout: 15000 });
    const p2 = await lirePdf(); ok(p2.pdf && p2.img, "PDF du bon de commande invalide : " + JSON.stringify(p2));
    await login(page, "Hervé"); ok(await page.evaluate(() => navFor().includes("day") && S.days.length > 0), "le directeur n'a pas les rapports de clôture");
    await page.evaluate(() => A.go({ v: "day" })); await page.click('[data-a="showDay"]'); await page.waitForTimeout(100);
    ok(await page.$('[data-a="repPdf"][data-wa]'), "bouton WhatsApp du rapport absent chez le directeur");
  }, { ctx: { viewport: { width: 360, height: 780 }, acceptDownloads: true } });

  await test("Cuisinier : production du jour et coût matière", async page => {
    await login(page, "Brigitte");
    const id = await page.evaluate(() => crypto.randomUUID()), plat = await page.evaluate(() => S.products.find(p => p.name === "Ndolé"));
    await rpc(page, "gb_ticket_create", { p_id: id, p_client: "Table prod" }); await rpc(page, "gb_ticket_set_qty", { p_ticket: id, p_product: plat.id, p_qty: 2 });
    await rpc(page, "gb_ticket_send", { p_ticket: id });
    await login(page, "Paul"); const bons = await page.evaluate(id => S.kitchen.filter(o => o.ticket_id === id).map(o => o.id), id);
    for (const b of bons) { await rpc(page, "gb_kitchen_step", { p_id: b, p_status: "prep" }); await rpc(page, "gb_kitchen_step", { p_id: b, p_status: "pret" }); }
    await rpc(page, "gb_market_add", { p_items: [{ a: "Feuilles de ndolé", m: 2100 }], p_method: "cash" });
    await page.evaluate(() => A.go({ v: "kitchen" })); await page.waitForFunction(() => V.ks && V.mk && V.mk.items, null, { timeout: 4000 }); await page.waitForTimeout(100);
    const t = await page.textContent("#app");
    ok(/Ma production du jour/.test(t) && /Ndolé/.test(t), "carte de production absente");
    ok(await page.evaluate(n => (document.body.textContent.match(/(\d+) plats? ·/) || [])[1] >= 2, plat.price), "plats sortis mal comptés");
    ok(/Coût matière/.test(t), "coût matière absent");
    await login(page, "Brigitte"); const tot = await page.evaluate(id => S.tickets.find(t => t.id === id).total, id);
    await rpc(page, "gb_ticket_cash", { p_ticket: id, p_method: "cash", p_received: tot });
    await login(page, "Hervé"); await page.evaluate(() => A.go({ v: "kitchen" })); await page.waitForFunction(() => V.ks && V.mk && V.mk.items, null, { timeout: 4000 }); await page.waitForTimeout(100);
    ok(!(await page.$('[data-a="kdsOn"]')) && await page.evaluate(() => { A.kdsOn(); return !V.kds; }), "le directeur peut ouvrir l'écran mural de la cuisine");
    await login(page, "Paul"); await page.evaluate(() => A.go({ v: "kitchen" })); await page.waitForTimeout(100);
    ok(!!(await page.$('[data-a="kdsOn"]')), "le cuisinier n'a pas l'écran mural");
    await login(page, "Hervé"); await page.evaluate(() => { V.ks = null; A.go({ v: "kitchen" }); }); await page.waitForFunction(() => V.ks && V.mk && V.mk.items, null, { timeout: 4000 }); await page.waitForTimeout(100);
    ok(/Production de la cuisine/.test(await page.textContent("#app")) && await page.$(".card .pill.ok, .card .pill.warn, .card .pill.bad"), "coût matière (%) absent chez le directeur");
    const st = await page.evaluate(() => V.ks[0]); ok(st.courses >= 2100 && st.montant >= 2 * 3500 && st.sortis >= 2, "statistiques du jour fausses : " + JSON.stringify(st));
  });

  await test("Menu du jour : le cuisinier le compose, la serveuse ne voit que ses plats, épuisé bloqué, image à partager", async page => {
    await login(page, "Paul");
    ok(await page.evaluate(() => navFor().includes("menu")), "rubrique Menu du jour absente pour le cuisinier");
    await page.evaluate(() => A.go({ v: "menu" })); await page.waitForTimeout(250);
    ok(await page.evaluate(() => document.querySelectorAll(".mrow").length) === 9 && await page.evaluate(() => document.querySelectorAll('[data-a="menuAdd"]').length) > 0, "éditeur du menu incomplet");
    const P = n => page.evaluate(n => S.products.find(p => p.name === n).id, n), eru = await P("Eru"), spa = await P("Spaghetti bolognaise"), nd = await P("Ndolé");
    ok((await rpc(page, "gb_menu_set", { p_product: eru, p_services: ["midi"], p_portions: 8, p_epuise: true })).ok, "le cuisinier ne peut pas marquer un plat épuisé");
    await page.evaluate(nd => A.menuPorEd({ p: nd }), nd); await page.fill("#mpor", "3"); await page.click('[data-a="menuPorGo"]:not([data-v])'); await page.waitForTimeout(300);
    ok(await page.evaluate(nd => S.menu.items.find(i => i.product_id === nd).portions, nd) === 3, "portions non enregistrées");
    await page.evaluate(() => A.menuImg()); await page.waitForFunction(() => V.modal && V.modal.type === "menuimg", null, { timeout: 4000 }).catch(async () => { throw new Error("image du menu : " + await page.evaluate(() => JSON.stringify([V.modal, V.toast, typeof document.fonts]))); });
    ok(await page.evaluate(() => /^data:image\/png/.test(V.modal.url) && !/Eru/.test(menuText()) && /Ndolé/.test(menuText())), "image ou texte du menu incorrect (plat épuisé affiché ?)");
    await page.evaluate(() => { V.modal = null; render(); });
    await login(page, "Brigitte");
    const id = await page.evaluate(() => crypto.randomUUID()); await rpc(page, "gb_ticket_create", { p_id: id, p_client: "Table menu" });
    let r = await rpc(page, "gb_ticket_set_qty", { p_ticket: id, p_product: eru, p_qty: 1 }); ok(!r.ok && /épuisé/.test(r.e), "un plat épuisé a pu être commandé");
    r = await rpc(page, "gb_ticket_set_qty", { p_ticket: id, p_product: spa, p_qty: 1 }); ok(!r.ok && /pas au menu du jour/.test(r.e), "un plat hors menu a pu être commandé");
    r = await rpc(page, "gb_ticket_set_qty", { p_ticket: id, p_product: nd, p_qty: 4 }); ok(!r.ok && /Il ne reste que 3/.test(r.e), "plus de portions que prévu commandées");
    ok((await rpc(page, "gb_ticket_set_qty", { p_ticket: id, p_product: nd, p_qty: 3 })).ok, "les 3 portions de Ndolé refusées");
    await page.evaluate(id => { V.open[id] = true; render(); }, id); await page.waitForTimeout(200);
    ok(await page.evaluate(([id, eru, spa]) => !!document.querySelector(`.pcard.off[data-t="${id}"][data-p="${eru}"]`) && !document.querySelector(`.pcard[data-t="${id}"][data-p="${spa}"]`), [id, eru, spa]),
      "catalogue de la serveuse : plat épuisé non grisé ou plat hors menu visible");
    await page.evaluate(id => document.querySelector(`.pcard[data-t="${id}"][data-p]`) && A.qty({ t: id, p: S.products.find(p => p.name === "Ndolé").id, d: "1" }), id); await page.waitForTimeout(150);
    ok(/épuisé|plus aucune/.test(await page.textContent(".toast")), "aucun message quand la serveuse touche un plat épuisé");
    await login(page, "Paul"); ok((await rpc(page, "gb_menu_clear", {})).ok, "vider le menu");
    await login(page, "Brigitte"); ok((await rpc(page, "gb_ticket_set_qty", { p_ticket: id, p_product: spa, p_qty: 1 })).ok, "menu vidé : le plat de la carte reste bloqué");
    await login(page, "Marcel"); await page.evaluate(() => A.go({ v: "menu" })); await page.waitForFunction(() => /Bilan du menu/.test(document.body.textContent), null, { timeout: 4000 });
  });

  await test("Ardoise : la serveuse demande, la caisse valide, plafond, remboursement dans le tiroir", async page => {
    const nouveau = async (cl, q) => { const id = await page.evaluate(() => crypto.randomUUID()), p = await page.evaluate(() => S.products.find(p => p.name.startsWith("Castel")).id);
      await rpc(page, "gb_ticket_create", { p_id: id, p_client: cl }); await rpc(page, "gb_ticket_set_qty", { p_ticket: id, p_product: p, p_qty: q }); await rpc(page, "gb_ticket_send", { p_ticket: id }); return id; };
    await login(page, "Brigitte"); const t1 = await nouveau("Table ardoise", 2);
    await page.evaluate(id => { V.open[id] = true; A.go({ v: "service" }); }, t1); await page.waitForTimeout(100);
    await page.click(`[data-a="credPick"][data-t="${t1}"]`); const tonton = await page.evaluate(() => S.credit.find(c => c.name === "Tonton Paul").id);
    await page.selectOption(`#cr_${t1}`, tonton); await page.click(`[data-a="credReq"][data-t="${t1}"]`); await page.waitForTimeout(250);
    ok(await page.evaluate(id => { const t = S.tickets.find(x => x.id === id); return t.status === "cashed" && t.pay_method === "credit"; }, t1), "demande d'ardoise non enregistrée");
    const t2 = await nouveau("Table Essomba", 3); const ess = await page.evaluate(() => S.credit.find(c => c.name === "M. Essomba").id);
    ok((await rpc(page, "gb_ticket_credit", { p_ticket: t2, p_client: ess })).ok, "2e demande");
    await login(page, "Mireille"); await page.evaluate(() => A.go({ v: "direct" })); await page.waitForTimeout(100);
    ok(/Ardoise demandée/.test(await page.textContent("#app")), "la caisse ne voit pas la demande d'ardoise");
    await page.click(`[data-a="credOk"][data-t="${t1}"]`); await page.waitForTimeout(250);
    ok(await page.evaluate(id => S.tickets.find(x => x.id === id).status === "paid", t1), "ardoise non validée par la caisse");
    const r = await rpc(page, "gb_credit_validate", { p_ticket: t2, p_ok: true }); ok(!r.ok && /Plafond dépassé/.test(r.e), "plafond non respecté : " + JSON.stringify(r));
    ok(await page.evaluate(() => navFor().includes("ardoise")), "onglet Ardoise absent chez la caissière");
    const avant = await page.evaluate(() => sum(S.remits, r => r.received));
    await page.evaluate(() => A.go({ v: "ardoise" })); await page.waitForFunction(() => Array.isArray(V.cr), null, { timeout: 4000 });
    ok(/Tonton Paul/.test(await page.textContent("#app")), "liste des ardoises vide");
    await page.click(`[data-a="crPay"][data-id="${tonton}"]`); await page.fill("#crm", "2000"); await page.click(`[data-a="crPayGo"][data-id="${tonton}"]`); await page.waitForTimeout(300);
    ok(await page.evaluate(a => sum(S.remits, r => r.received) === a + 2000, avant), "le remboursement en espèces n'entre pas dans le tiroir");
    await login(page, "Marcel"); ok((await rpc(page, "gb_credit_validate", { p_ticket: t2, p_ok: true })).ok, "le PDG ne peut pas valider au-delà du plafond");
    await login(page, "Brigitte"); const rs = await rpc(page, "gb_credit_client_save", { p_id: null, p_name: "Moi-même", p_phone: "", p_limit: 999999 }); ok(!rs.ok, "une serveuse a ouvert une ardoise");
    await login(page, "Marcel"); await page.evaluate(() => A.go({ v: "settings" })); await page.waitForTimeout(100);
    await page.click('[data-a="optTog"][data-k="f_ardoise"]'); await page.waitForTimeout(200);
    ok(await page.evaluate(() => !navFor().includes("ardoise")), "l'ardoise reste visible après désactivation");
  });

  await test("Emballages : vides calculés, comptage avec écart, vides rendus avec le bon de commande", async page => {
    await login(page, "Brigitte"); const id = await page.evaluate(() => crypto.randomUUID()), p = await page.evaluate(() => S.products.find(p => p.name.startsWith("Castel")).id);
    await rpc(page, "gb_ticket_create", { p_id: id, p_client: "Table vides" }); await rpc(page, "gb_ticket_set_qty", { p_ticket: id, p_product: p, p_qty: 4 }); await rpc(page, "gb_ticket_send", { p_ticket: id });
    const tot = await page.evaluate(id => S.tickets.find(t => t.id === id).total, id); await rpc(page, "gb_ticket_cash", { p_ticket: id, p_method: "cash", p_received: tot });
    await login(page, "Mireille"); await page.evaluate(() => A.go({ v: "stock" })); await page.waitForFunction(() => Array.isArray(V.pk), null, { timeout: 4000 });
    const k = await page.evaluate(() => V.pk.find(x => x.name === "Casier 65 cl")); ok(k && k.theo >= 52, "vides théoriques faux : " + JSON.stringify(k && k.theo));
    ok(/Emballages consignés/.test(await page.textContent("#app")), "carte des emballages absente");
    await page.click(`[data-a="pkAct"][data-id="${k.id}"][data-k="comptage"]`); await page.fill("#pkq", String(k.theo - 3)); await page.click(`[data-a="pkGo"][data-id="${k.id}"]`);
    await page.waitForFunction(() => Array.isArray(V.pk), null, { timeout: 4000 }); await page.waitForTimeout(100);
    const k2 = await page.evaluate(id => V.pk.find(x => x.id === id), k.id); ok(k2.theo === k.theo - 3 && k2.last_count.qty - k2.last_count.theo === -3, "écart de comptage non enregistré");
    await page.evaluate(() => A.reaLoad(true)); await page.waitForTimeout(300); await page.click('[data-a="poCreate"]'); await page.waitForSelector('[data-a="poE"]', { timeout: 5000 });
    await page.click('[data-a="poE"]'); await page.fill(`#pe_${k.id}`, "24"); await page.click('[data-a="poEGo"]'); await page.waitForTimeout(200);
    const po = await page.evaluate(() => V.pos[0]); ok((po.empties || []).length === 1 && po.empties[0].q === 24, "vides non enregistrés sur le bon");
    ok(/Vides rendus : 24 Casier 65 cl/.test(await page.evaluate(id => poText(V.pos.find(x => x.id === id)), po.id)), "vides absents du message au fournisseur");
    await page.evaluate(() => { window.__lastPdf = null; }); await page.click('[data-a="poPdf"]:not([data-wa])'); await page.waitForFunction(() => !!window.__lastPdf, null, { timeout: 15000 });
    ok((await rpc(page, "gb_po_receive", { p_id: po.id, p_items: null })).ok, "réception du bon");
    const th = await page.evaluate(id => B.rpc("gb_pack_state", {}).then(L => L.find(x => x.id === id).theo), k.id); ok(th === k2.theo - 24, `vides non retirés à la livraison (${k2.theo} → ${th})`);
  }, { ctx: { viewport: { width: 360, height: 780 }, acceptDownloads: true } });

  await test("Lounge : prix de nuit, entrées à la porte, réservation VIP, bouteille gardée, rapport", async page => {
    await login(page, "Marcel"); await page.evaluate(() => A.go({ v: "settings" })); await page.waitForTimeout(100);
    const h = await page.evaluate(() => { const d = new Date(Date.now() + (new Date().getTimezoneOffset() + 60) * 60000 - 60000); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); });
    ok((await rpc(page, "gb_bar_opts", { p_patch: { nuit_debut: h } })).ok, "heure de nuit");
    await page.evaluate(() => render()); ok(await page.$('[data-a="dtSave"]') && await page.$("#nuit_h"), "réglages de nuit ou de porte absents");
    await login(page, "Brigitte"); const castel = await page.evaluate(() => S.products.find(p => p.name.startsWith("Castel")));
    ok(await page.evaluate(() => nightNow()), "le tarif de nuit n'est pas actif à l'heure choisie");
    const id = await page.evaluate(() => crypto.randomUUID()); await rpc(page, "gb_ticket_create", { p_id: id, p_client: "Table nuit" }); await rpc(page, "gb_ticket_set_qty", { p_ticket: id, p_product: castel.id, p_qty: 2 });
    ok(await page.evaluate(([id, np]) => S.tickets.find(t => t.id === id).items[0].unit_price === np, [id, castel.night_price]), "le prix de nuit n'est pas appliqué au ticket");
    ok(await page.evaluate(() => navFor().includes("resa")), "la serveuse ne voit pas les réservations");
    await page.evaluate(() => A.go({ v: "resa" })); await page.waitForTimeout(100);
    await page.click('[data-a="rsOpen"]'); await page.waitForTimeout(300);
    const rs = await page.evaluate(() => S.resas.find(r => r.name === "M. Ngono")); ok(rs.status === "arrivee" && rs.ticket_id, "le ticket de la table réservée n'est pas ouvert");
    await page.evaluate(() => A.go({ v: "resa" })); await page.waitForTimeout(100); ok(/Il manque/.test(await page.textContent("#app")), "minimum de consommation non signalé");
    await login(page, "Mireille"); ok(await page.evaluate(() => navFor().includes("porte")), "onglet Porte absent");
    await page.evaluate(() => A.go({ v: "porte" })); await page.waitForTimeout(100);
    const avant = await page.evaluate(() => sum(S.remits, r => r.received));
    await page.click('[data-a="dqStep"][data-v="1"]'); await page.click('[data-a="doorSell"][data-i="0"]'); await page.waitForTimeout(300);
    ok(await page.evaluate(a => sum(S.remits, r => r.received) === a + 4000, avant), "les entrées en espèces n'entrent pas dans le tiroir");
    await page.click('[data-a="doorX"]'); await page.waitForTimeout(300); ok(await page.evaluate(a => sum(S.remits, r => r.received) === a, avant), "annulation d'entrée sans effet");
    await page.click('[data-a="doorSell"][data-i="2"]'); await page.waitForTimeout(250);
    await page.evaluate(() => A.go({ v: "vouch" })); await page.waitForTimeout(100); await page.click('[data-a="kpNew"]');
    await page.fill("#kpc", "M. Kamga"); await page.selectOption("#kpp", castel.id); await page.click('[data-a="kpAdd"]'); await page.waitForTimeout(250);
    ok(await page.evaluate(() => S.kept.some(k => k.client === "M. Kamga")), "bouteille non gardée");
    const kid = await page.evaluate(() => S.kept.find(k => k.client === "M. Kamga").id); await page.click(`[data-a="kpClose"][data-id="${kid}"]`); await page.waitForTimeout(250);
    ok(await page.evaluate(() => !S.kept.some(k => k.client === "M. Kamga")), "bouteille non rendue");
    const r = await rpc(page, "gb_day_close", { p_counted: 0, p_force: true }); ok(r.ok && r.v.entrees.n >= 5 && r.v.entrees.montant >= 16000, "entrées absentes du rapport : " + JSON.stringify(r.v && r.v.entrees));
  });

  await test("Impression en caisse : addition dès l'envoi, reçu, bon de reliquat ; la serveuse n'imprime pas", async page => {
    await login(page, "Brigitte"); const id = await page.evaluate(() => crypto.randomUUID()), p = await page.evaluate(() => S.products.find(p => p.name.startsWith("Castel")).id);
    await rpc(page, "gb_ticket_create", { p_id: id, p_client: "Table imprimée" }); await rpc(page, "gb_ticket_set_qty", { p_ticket: id, p_product: p, p_qty: 3 }); await rpc(page, "gb_ticket_send", { p_ticket: id });
    await page.evaluate(id => { V.open[id] = true; A.go({ v: "service" }); }, id); await page.waitForTimeout(100);
    ok(!(await page.$('[data-a="prTk"]')), "la serveuse voit un bouton d'impression");
    await login(page, "Mireille");
    await page.evaluate(() => { localStorage.setItem("gesco-printer", JSON.stringify("systeme")); window.print = () => { window.__printed = (window.__printed || 0) + 1; }; });
    await page.evaluate(() => A.go({ v: "direct" })); await page.waitForTimeout(100);
    await page.click(`.tk-pr [data-a="prTk"][data-t="${id}"]`); await page.waitForTimeout(200);
    ok(/Réimprimer/.test(await page.textContent(`.tk-pr [data-a="prTk"][data-t="${id}"]`)), "l'addition imprimée n'est pas signalée");
    const r = await page.evaluate(() => ({ n: window.__printed, mode: window.__lastPrint.mode, txt: window.__lastPrint.lines.map(l => l[1]).join("\n"), len: Math.max(...window.__lastPrint.lines.map(l => l[1].length)), b0: [...window.__lastPrint.bytes.slice(0, 2)] }));
    ok(r.n === 1 && r.mode === "systeme", "impression du système non lancée");
    ok(/ADDITION/.test(r.txt) && /TOTAL/.test(r.txt) && /Table imprim/.test(r.txt) && r.len <= 32, "contenu de l'addition incorrect : " + r.txt);
    ok(r.b0[0] === 27 && r.b0[1] === 64, "commandes ESC/POS absentes");
    await login(page, "Brigitte"); const tot = await page.evaluate(id => S.tickets.find(t => t.id === id).total, id), moi = await page.evaluate(() => S.me.id);
    await rpc(page, "gb_ticket_cash", { p_ticket: id, p_method: "cash", p_received: tot + 500 });
    await login(page, "Mireille"); await page.evaluate(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1; }; });
    ok((await rpc(page, "gb_remit", { p_waitress: moi, p_received: tot + 500, p_tickets: [id] })).ok, "versement");
    await page.evaluate(id => A.prTk({ t: id, k: "recu" }), id); await page.waitForTimeout(150);
    const r2 = await page.evaluate(() => window.__lastPrint.lines.map(l => l[1]).join("\n")); ok(/RECU/.test(r2) && /Monnaie rendue/.test(r2), "reçu incorrect : " + r2);
    // Pas de monnaie : la caissière émet le bon de reliquat et l'imprime pour la serveuse
    await page.evaluate(id => A.voucher({ t: id }), id); await page.waitForFunction(() => V.modal && V.modal.type === "voucher", null, { timeout: 4000 });
    await page.click('[data-a="prV"]'); await page.waitForTimeout(150);
    const r3 = await page.evaluate(() => ({ txt: window.__lastPrint.lines.map(l => l[1]).join("\n"), code: V.modal.v.code, len: Math.max(...window.__lastPrint.lines.map(l => l[1].length)) }));
    ok(/BON DE RELIQUAT/.test(r3.txt) && r3.txt.includes(r3.code) && /500 F/.test(r3.txt) && /Brigitte/.test(r3.txt) && r3.len <= 32, "bon de reliquat imprimé incorrect : " + r3.txt);
    await page.evaluate(() => A.go({ v: "moi" })); await page.waitForTimeout(100); ok(/Imprimante de cet appareil/.test(await page.textContent("#app")), "réglage de l'imprimante absent");
    await login(page, "Brigitte"); const vid = await page.evaluate(id => S.tickets.find(t => t.id === id).voucher_id, id);
    await page.evaluate(v => A.showV({ v }), vid); await page.waitForTimeout(100);
    ok(!(await page.$('[data-a="prV"]')) && /Bon de reliquat/.test(await page.textContent(".modal, #app")), "la serveuse peut imprimer le bon (ou ne le voit pas)");
  });

  await test("Abonnement : mode test caché (petit montant, 1 mois)", async page => {
    await login(page, "Marcel");
    await page.evaluate(() => { S.bar.sub_test_price = 200; V.f.ab_p = "resto"; A.go({ v: "abo" }); }); await page.waitForTimeout(150);
    ok(await page.evaluate(() => /Mode test/.test(document.body.innerText)), "bandeau « Mode test » absent");
    ok(await page.evaluate(() => document.querySelectorAll('[data-k2="ab_m"]').length) === 0, "les durées sont proposées en mode test");
    await page.evaluate(() => { S.bar.sub_test_price = null; render(); }); await page.waitForTimeout(100);
    ok(await page.evaluate(() => document.querySelectorAll('[data-k2="ab_m"]').length) === 4, "les 4 durées ne reviennent pas");
  });

  await test("Formules : Snack-Bar sans cuisine ni paie, options Lounge verrouillées", async page => {
    await login(page, "Marcel");
    const setPlan = pl => page.evaluate(async pl => { const k = "gesco-demo-v20", d = JSON.parse(localStorage.getItem(k)); Object.assign(d.bar, { plan: pl, plan_until: "2099-01-01", plan_trial_until: null, trial_plan: null });
      localStorage.setItem(k, JSON.stringify(d)); await B.rpc("gb_bar_opts", { p_patch: {} }); await refresh(); }, pl);
    await setPlan("bar");
    ok(await page.evaluate(() => tier() === 1 && !S.bar.kitchen_on && !navFor().includes("kitchen")), "Snack-Bar : le module Cuisine reste visible");
    await page.evaluate(() => A.go({ v: "paie" })); await page.waitForTimeout(100);
    ok(/incluse à partir de la formule Snack-Restaurant/.test(await page.textContent("#app")), "Snack-Bar : la paie n'est pas verrouillée");
    await page.evaluate(() => A.go({ v: "acc" })); await page.waitForTimeout(100);
    ok(/Snack-Restaurant/.test(await page.textContent("#app")) && !!(await page.$(".lockc")), "Snack-Bar : la compta n'est pas verrouillée");
    const r = await rpc(page, "gb_kitchen_toggle", { p_on: true }); ok(!r.ok && /Snack-Restaurant/.test(r.e), "Snack-Bar : la cuisine s'active quand même");
    const r2 = await rpc(page, "gb_bar_opts", { p_patch: { f_vip: true } }); ok(!r2.ok && /Lounge/.test(r2.e), "Snack-Bar : les réservations VIP s'activent quand même");
    const r3 = await rpc(page, "gb_bar_opts", { p_patch: { f_ardoise: true } }); ok(r3.ok, "Snack-Bar : l'ardoise est refusée");
    ok(await page.evaluate(() => !opt("f_nuit") && !opt("f_vip") && opt("f_ardoise")), "options mal filtrées par la formule");
    await page.evaluate(() => A.go({ v: "settings" })); await page.waitForTimeout(100);
    ok(await page.evaluate(() => document.querySelectorAll(".li.locked").length) === 5, "les 5 options hors formule ne sont pas verrouillées");
    await page.click('.li.locked [data-a="aboPick"]'); await page.waitForTimeout(150);
    const ab = await page.textContent("#app");
    ok(/Snack-Bar/.test(ab) && /Snack-Restaurant/.test(ab) && /35\s?000/.test(ab), "les 3 formules et leurs prix ne s'affichent pas");
    ok(await page.evaluate(() => V.tab === "abo" && document.querySelector('.plan.on') && document.querySelector('.plan.on').classList.contains("pl-lounge")), "« Voir la formule » ne présélectionne pas la bonne formule");
    // Snack-Bar : anti-vol, établissements, WhatsApp et bon en photo verrouillés (écran et moteur)
    for (const [v, mot] of [["ctrl", "Contrôle anti-vol"], ["groupe", "Plusieurs établissements"]]) {
      await page.evaluate(v => A.go({ v }), v); await page.waitForTimeout(100);
      ok(!!(await page.$(".lockc")) && (await page.textContent("#app")).includes(mot), `Snack-Bar : ${mot} n'est pas verrouillé`); }
    for (const [fn, a] of [["gb_vigilance", { p_days: 7 }], ["gb_group_overview", {}], ["gb_wa_link_start", {}]]) {
      const x = await rpc(page, fn, a); ok(!x.ok && /Snack-Restaurant/.test(x.e), `Snack-Bar : ${fn} accepté`); }
    ok(await page.evaluate(() => !blCan()), "Snack-Bar : le bon de livraison en photo est proposé");
    await setPlan("resto");
    ok(await page.evaluate(() => tier() === 2 && opt("f_recettes") === !!S.bar.opts.f_recettes && !opt("f_vip")), "Snack-Restaurant : options mal filtrées");
    ok((await rpc(page, "gb_vigilance", { p_days: 7 })).ok && await page.evaluate(() => blCan()), "Snack-Restaurant : anti-vol ou bon en photo refusés");
    const r4 = await rpc(page, "gb_kitchen_toggle", { p_on: true }); ok(r4.ok, "Snack-Restaurant : la cuisine est refusée");
    await setPlan("beta");
  });

  await test("Reçu d'abonnement : créé après paiement, PDF au nom du bar, e-mail de facturation", async page => {
    await login(page, "Marcel");
    const r0 = await rpc(page, "gb_bar_opts", { p_patch: { billing_email: "pas-un-mail" } }); ok(!r0.ok, "un e-mail de facturation invalide est accepté");
    const r1 = await rpc(page, "gb_bar_opts", { p_patch: { billing_email: "compta@exemple.cm" } }); ok(r1.ok, "e-mail de facturation refusé : " + r1.e);
    const id = await page.evaluate(async () => (await B.subPush("resto", 12, "mtn", "670000001")).id);
    await page.waitForTimeout(6300);
    await page.evaluate(async id => { await B.subStatus(id); await refresh(); A.go({ v: "abo" }); }, id); await page.waitForTimeout(200);
    const iv = await page.evaluate(() => S.invoices[0]);
    ok(iv && /^R-\d{4}-0001$/.test(iv.number) && iv.amount === 200000 && iv.months === 12, "reçu non créé ou numéro incorrect : " + JSON.stringify(iv && iv.number));
    ok(iv.email_to.includes("compta@exemple.cm") && iv.client.bar && iv.payer.role === "pdg", "destinataires ou payeur incorrects");
    ok(/Reçu de paiement n° R-/.test(await page.textContent("#app")), "le numéro du reçu n'apparaît pas dans l'historique");
    await page.click(`[data-a="invPdf"][data-id="${iv.id}"]`); await page.waitForFunction(() => window.__lastPdf, null, { timeout: 15000 });
    const pdf = await page.evaluate(async () => { const b = window.__lastPdf, t = await b.slice(0, 5).text(); return { t, n: b.size }; });
    ok(pdf.t === "%PDF-" && pdf.n > 3000, "PDF du reçu invalide : " + JSON.stringify(pdf));
  });

  await test("Notifications bloquées : la fenêtre d'aide s'ouvre", async page => {
    await login(page, "Carine");
    await page.evaluate(() => { V.menu = true; render(); }); await page.waitForTimeout(100);
    ok(/Débloquer/.test(await page.textContent('[data-a="notifOn"]')), "le bouton ne dit pas « Débloquer »");
    await page.click('[data-a="notifOn"]'); await page.waitForTimeout(200);
    ok(await page.evaluate(() => /bloquées sur cet appareil/.test(document.body.innerText)), "les étapes ne s'affichent pas");
  }, { init: () => { Object.defineProperty(Notification, "permission", { get: () => "denied" }); Notification.requestPermission = async () => "denied"; } });

  await test("Bar suspendu : motif, demande de réactivation avec preuve, message à l'équipe", async page => {
    const img = path.join(os.tmpdir(), "gesco-preuve.png");
    fs.writeFileSync(img, Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64"));
    await login(page, "Marcel");
    await page.evaluate(() => { const k = Object.keys(localStorage).find(x => /^gesco-demo-v\d+$/.test(x)); const d = JSON.parse(localStorage.getItem(k));
      Object.assign(d.bar, { suspended: true, suspend_reason: "Abonnement impayé", suspended_at: new Date().toISOString() }); localStorage.setItem(k, JSON.stringify(d)); });
    await page.reload(); await page.waitForFunction(() => document.querySelector(".lockv"), null, { timeout: 8000 });
    ok(/Motif : Abonnement impayé/.test(await page.textContent(".lockv")), "motif absent");
    await page.fill("#re_msg", "Nous avons payé, voici la preuve."); await page.dispatchEvent("#re_msg", "input");
    await page.setInputFiles("#re_files", img); await page.waitForTimeout(150);
    await page.click('[data-a="reactSend"]');
    await page.waitForFunction(() => /Transmise à BISMO Agency/.test(document.body.innerText), null, { timeout: 5000 });
    ok(await page.$('[data-a="reactFile"]'), "la preuve n'apparaît pas dans l'échange");
    await login(page, "Carine");
    ok(/Prévenez votre PDG/.test(await page.textContent(".lockv")), "la serveuse ne voit pas la consigne");
    ok(!(await page.$("#re_msg")), "la serveuse peut envoyer une demande");
  });

  await test("Démarrage normal : aucun écran de secours", async page => {
    await login(page, "Brigitte"); await page.waitForTimeout(8600);
    ok(!(await page.$("#gesco-rescue")), "l'écran de secours s'affiche alors que l'application marche");
    ok(await page.evaluate(() => window.__gescoOK === true), "l'application ne signale pas son démarrage");
  });

  await test("Écran blanc : la garde prévient BISMO et propose de réparer", async page => {
    const recu = [];
    await page.route(/cdn\.jsdelivr\.net/, r => r.abort());   // bibliothèque introuvable = l'application ne peut pas démarrer
    await page.route(/supabase\.co\/rest\/v1\/rpc\/gb_log_error/, r => { recu.push(r.request().postDataJSON()); r.fulfill({ status: 204, body: "" }); });
    page.removeAllListeners("pageerror");   // ici les erreurs JavaScript sont voulues
    await page.goto("file://" + path.resolve(__dirname, "../dist/web/app/index.html"));
    await page.waitForSelector("#gesco-rescue", { timeout: 15000 });
    ok(/n’a pas pu démarrer/.test(await page.textContent("#gesco-rescue")), "message de l'écran de secours absent");
    ok(await page.$('#gesco-rescue button[onclick*="__gescoRepair"]'), "bouton « Réparer » absent");
    await page.waitForTimeout(500);
    ok(recu.length === 1 && /^DÉMARRAGE/.test(recu[0].p_message), "le rapport de démarrage n'a pas été envoyé");
    ok(/Fichier non chargé|createClient|supabase/i.test(recu[0].p_stack || recu[0].p_message), "la cause n'est pas dans le rapport");
  }, { ctx: MOBILE });

  await test("Erreur hors réseau : gardée puis envoyée au retour du réseau", async page => {
    await login(page, "Brigitte");
    const ctx = page.context(); await ctx.setOffline(true);
    await page.evaluate(() => { window.__envoyes = []; B.logError = a => { if (!navigator.onLine) return errKeep(a); window.__envoyes.push(a); }; reportErr(new TypeError("panne simulée hors réseau")); });
    ok(await page.evaluate(() => JSON.parse(localStorage.getItem("gesco-errq") || "[]").length) === 1, "l'erreur n'est pas gardée hors réseau");
    await ctx.setOffline(false); await page.evaluate(() => errFlush());
    ok(await page.evaluate(() => window.__envoyes.length === 1 && /hors réseau/.test(window.__envoyes[0].p_stack)), "l'erreur n'est pas envoyée au retour du réseau");
    ok(await page.evaluate(() => !localStorage.getItem("gesco-errq")), "la file n'est pas vidée");
  });

  // Coupure de réseau simulée : le moteur répond « connexion impossible » tant que window.__off est vrai
  const couper = page => page.evaluate(() => { if (!window.__vrai) window.__vrai = { rpc: B.rpc, load: B.load };
    const net = () => { const x = bizErr("Connexion impossible. Vérifiez internet."); x.net = true; return x; };
    B.rpc = async (n, a) => { if (window.__off) throw net(); return window.__vrai.rpc(n, a); };
    B.load = async () => { if (window.__off) throw net(); return window.__vrai.load(); };
    window.__off = true; V.online = false; render(); });
  const retablir = page => page.evaluate(async () => { window.__off = false; V.online = true; await flush(); await new Promise(r => setTimeout(r, 300)); await refresh(); });

  await test("Caisse hors ligne : versement, monnaie et entrées gardés puis envoyés une seule fois", async page => {
    await login(page, "Brigitte");
    const id = await page.evaluate(() => crypto.randomUUID()), moi = await page.evaluate(() => S.me.id);
    const biere = await page.evaluate(() => S.products.find(p => p.name.startsWith("Castel")).id);
    for (const [n, a] of [["gb_ticket_create", { p_id: id, p_client: "Coupure" }], ["gb_ticket_set_qty", { p_ticket: id, p_product: biere, p_qty: 2 }], ["gb_ticket_send", { p_ticket: id }]])
      ok((await rpc(page, n, a)).ok, n);
    const total = await page.evaluate(id => S.tickets.find(t => t.id === id).total, id);
    ok((await rpc(page, "gb_ticket_cash", { p_ticket: id, p_method: "cash", p_received: total + 500 })).ok, "encaissement avec reliquat");
    await login(page, "Mireille");
    const avant = await page.evaluate(w => S.tickets.filter(t => t.waitress_id === w && t.status === "cashed" && t.pay_method === "cash").reduce((a, t) => a + (t.received ?? t.total), 0), moi);
    await couper(page);
    // Versement hors ligne : saisi dans le champ, bouton « Valider »
    await page.evaluate(([w, v]) => { A.go({ v: navFor().includes("cash") ? "cash" : navFor()[0] }); V.f["rem_" + w] = String(v); A.remit({ w }); }, [moi, avant]);
    await page.waitForTimeout(300);
    ok(await page.evaluate(id => S.tickets.find(t => t.id === id).status, id) === "paid", "hors ligne, le ticket n'apparaît pas payé");
    ok(await page.evaluate(() => V.outbox.length === 1 && JSON.parse(localStorage.getItem("gesco-outbox")).length === 1), "le versement n'est pas gardé sur l'appareil");
    ok(await page.evaluate(() => /Hors ligne/.test((V.toast || {}).msg || "")), "le message ne dit pas que l'envoi se fera au retour du réseau");
    // Monnaie remise et entrée à la porte, toujours hors ligne ; le bon de reliquat est refusé avec une explication
    await page.evaluate(id => A.voucher({ t: id }), id); await page.waitForTimeout(200);
    ok(await page.evaluate(() => /besoin du réseau/.test((V.toast || {}).msg || "")), "le bon de reliquat hors ligne n'est pas expliqué");
    await page.evaluate(id => A.changeGiven({ t: id }), id); await page.waitForTimeout(200);
    await page.evaluate(() => { V.f.dq_m = "cash"; V.f.dq_n = 2; A.doorSell({ i: 0 }); }); await page.waitForTimeout(200);
    ok(await page.evaluate(() => V.outbox.length === 3), "les trois gestes ne sont pas tous en attente");
    const nDoor = await page.evaluate(() => (S.door || []).length);
    // Retour du réseau : tout part, une seule fois
    await retablir(page);
    ok(await page.evaluate(() => V.outbox.length === 0), "des gestes restent en attente après le retour du réseau");
    const etat = await page.evaluate(id => { const t = S.tickets.find(x => x.id === id); return { st: t.status, ch: t.change_status }; }, id);
    ok(etat.st === "paid" && etat.ch === "given", "le serveur n'a pas reçu le versement et la monnaie : " + JSON.stringify(etat));
    ok(await page.evaluate(() => (S.door || []).length) === nDoor, "l'entrée vendue hors ligne est absente ou en double");
    // Même versement renvoyé une deuxième fois (réponse perdue) : pas de doublon
    const r1 = await page.evaluate(() => S.remits.length);
    const rejoue = await page.evaluate(async ([w, v, id]) => { const r = S.remits.find(x => x.waitress_id === w); return window.__vrai.rpc("gb_remit", { p_waitress: w, p_received: v, p_tickets: [id], p_id: r.id }); }, [moi, avant, id]);
    await page.evaluate(() => refresh());
    ok(rejoue.replay && await page.evaluate(() => S.remits.length) === r1, "le versement rejoué a été compté deux fois");
  });

  await test("Cuisine hors ligne : plat commencé puis prêt, envoyé au retour du réseau", async page => {
    await login(page, "Aline");
    const plat = await page.evaluate(() => (S.products.find(p => isDishP(p) && p.active !== false) || {}).id);
    ok(plat, "aucun plat dans la démo");
    const id = await page.evaluate(() => crypto.randomUUID());
    for (const [n, a] of [["gb_ticket_create", { p_id: id, p_client: "Plat coupure" }], ["gb_ticket_set_qty", { p_ticket: id, p_product: plat, p_qty: 1 }], ["gb_ticket_send", { p_ticket: id }]])
      ok((await rpc(page, n, a)).ok, n);
    await login(page, "Paul");
    const bon = await page.evaluate(id => (S.kitchen.find(o => o.ticket_id === id) || {}).id, id); ok(bon, "le bon cuisine n'existe pas");
    await couper(page);
    await page.evaluate(b => A.kStep({ id: b, v: "prep" }), bon); await page.waitForTimeout(200);
    await page.evaluate(b => A.kStep({ id: b, v: "pret" }), bon); await page.waitForTimeout(200);
    ok(await page.evaluate(b => S.kitchen.find(o => o.id === b).status, bon) === "pret", "hors ligne, le plat n'apparaît pas prêt");
    ok(await page.evaluate(() => V.outbox.length === 2), "les étapes ne sont pas gardées");
    await retablir(page);
    ok(await page.evaluate(() => V.outbox.length === 0), "des étapes restent en attente");
    ok(await page.evaluate(b => S.kitchen.find(o => o.id === b).status, bon) === "pret", "le serveur n'a pas reçu « prêt »");
    const again = await page.evaluate(b => window.__vrai.rpc("gb_kitchen_step", { p_id: b, p_status: "pret" }).then(() => "ok", e => e.message), bon);
    ok(again === "ok", "rejouer « prêt » provoque une erreur : " + again);
  });

  await test("Bilan de la semaine : prêt pour le PDG, demandé en cours de semaine, verrouillé en Snack-Bar", async page => {
    await login(page, "Marcel");
    ok(await page.evaluate(() => navFor().includes("bilan")), "le PDG n'a pas la rubrique Bilan");
    await page.evaluate(() => A.go({ v: "bilan" })); await page.waitForTimeout(150);
    let txt = await page.textContent("#app");
    ok(/Semaine du \d\d\/\d\d au \d\d\/\d\d/.test(txt) && /À faire cette semaine/.test(txt) && /Jour par jour/.test(txt), "le bilan de la semaine passée ne s'affiche pas");
    ok(!!(await page.$('a[href^="https://wa.me/?text="]')), "le bouton WhatsApp manque");
    const n0 = await page.evaluate(() => S.reports.length);
    await page.click('[data-a="bilanAsk"]'); await page.waitForTimeout(400);
    txt = await page.textContent("#app");
    // Le dimanche, la semaine en cours est complète : le titre dit alors « Semaine du… » et non « Semaine en cours »
    const cur = await page.evaluate(() => { const r = bilanSel(); return { n: S.reports.length, debut: r.week_start, fin: r.week_end, today: today() }; });
    ok(cur.n === n0 + 1 && cur.fin === cur.today && /Semaine( en cours)? du/.test(txt), "le bilan de la semaine en cours n'est pas créé : " + JSON.stringify(cur));
    ok(await page.evaluate(() => { const r = bilanSel(); return BILAN.chiffresInconnus(r.summary, r.stats).length === 0; }), "le texte du bilan cite un chiffre absent des données");
    for (const w of [360, 1280]) {
      await page.setViewportSize({ width: w, height: 800 }); await page.waitForTimeout(150);
      ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `le bilan déborde en largeur à ${w} px`);
    }
    await page.setViewportSize({ width: 360, height: 780 });
    await page.evaluate(async () => { const k = "gesco-demo-v20", d = JSON.parse(localStorage.getItem(k)); Object.assign(d.bar, { plan: "bar", plan_until: "2099-01-01", plan_trial_until: null, trial_plan: null });
      localStorage.setItem(k, JSON.stringify(d)); await B.rpc("gb_bar_opts", { p_patch: {} }); await refresh(); A.go({ v: "bilan" }); });
    await page.waitForTimeout(150);
    ok(!!(await page.$(".lockc")) && /Snack-Restaurant/.test(await page.textContent("#app")), "Snack-Bar : le bilan n'est pas verrouillé");
    const r = await rpc(page, "gb_report_request", {}); ok(!r.ok && /Snack-Restaurant/.test(r.e), "Snack-Bar : le bilan se demande quand même");
    await login(page, "Aline");
    ok(await page.evaluate(() => !navFor().includes("bilan")), "une serveuse voit le bilan");
  });

  await test("Bon de livraison en photo : lu, vérifié, ajouté au stock une seule fois ; bon de commande rempli ; photo au journal", async page => {
    const photo = { name: "bon.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64") };
    await login(page, "Aline");
    ok(await page.evaluate(async () => { try { await B.blRead("x", "image/jpeg"); return false; } catch (e) { return /caisse/.test(e.message); } }), "une serveuse peut faire lire un bon");
    await login(page, "Mireille"); await page.evaluate(() => A.go({ v: "stock" })); await page.waitForTimeout(150);
    const avant = await page.evaluate(() => { const p = S.products.find(p => /^Castel/.test(p.name) && !p.parent_id); return { id: p.id, stock: p.stock }; });
    await page.setInputFiles("#blf_stock", photo); await page.waitForFunction(() => V.bl && document.getElementById("bl_card"), null, { timeout: 6000 });
    const vue = await page.evaluate(() => ({ txt: document.getElementById("bl_card").innerText, doutes: document.querySelectorAll("#bl_card .blr.doute").length, off: document.querySelectorAll("#bl_card .blr.off").length,
      q0: document.getElementById("bl_q_0").value, c0: document.getElementById("bl_c_0").value }));
    ok(/CASTEL BEER/.test(vue.txt) && /consigne/i.test(vue.txt) && vue.q0 === "60" && vue.c0 === "650", "lecture mal présentée : " + JSON.stringify(vue));
    ok(vue.doutes >= 2 && vue.off === 1, "lignes à vérifier ou produit inconnu non signalés : " + JSON.stringify(vue));
    await page.fill("#bl_q_1", "35"); await page.dispatchEvent("#bl_q_1", "input");
    await page.click('[data-a="blApply"]'); await page.waitForFunction(() => !V.bl, null, { timeout: 4000 });
    const apres = await page.evaluate(id => S.products.find(p => p.id === id), avant.id);
    ok(apres.stock === avant.stock + 60 && apres.cost === 650, "stock ou prix d'achat non mis à jour : " + JSON.stringify(apres));
    const exp = await page.evaluate(() => S.products.find(p => /^33 Export/.test(p.name) && !p.parent_id).stock);
    const scan = await page.evaluate(() => { const k = Object.keys(localStorage).find(x => /^gesco-demo-v\d+$/.test(x)); return JSON.parse(localStorage.getItem(k)).scans[0]; });
    ok(scan.status === "applique" && scan.items.length === 3 && scan.items.some(i => i.q === 35), "bon non enregistré tel que corrigé : " + JSON.stringify(scan.items));
    const deux = await rpc(page, "gb_bl_apply", { p_scan: scan.id, p_supplier: "", p_items: [{ p: avant.id, q: 60, c: 650 }] });
    ok(!deux.ok && /déjà/.test(deux.e) && await page.evaluate(id => S.products.find(p => p.id === id).stock, avant.id) === avant.stock + 60, "le même bon a été ajouté deux fois");
    ok(exp > 0, "33 Export absent");
    // Bon de commande reçu : la photo remplit les quantités
    const po = await rpc(page, "gb_po_create", { p_supplier: "Dépôt", p_phone: "", p_items: [{ p: avant.id, q: 24, c: 600 }] }); ok(po.ok, "bon de commande : " + po.e);
    await page.evaluate(async () => { await A.reaLoad(true); }); await page.evaluate(id => A.poRecv({ id }), po.v.id); await page.waitForTimeout(100);
    await page.setInputFiles(`#blf_${po.v.id}`, photo); await page.waitForFunction(() => V.blPo, null, { timeout: 6000 });
    ok(await page.evaluate(() => V.f.pr_q_0 === "60" && V.f.pr_c_0 === "650" && V.blPo.extra.length === 3), "bon de commande mal rempli : " + JSON.stringify(await page.evaluate(() => [V.f.pr_q_0, V.blPo])));
    await page.click(`[data-a="poRecvGo"][data-id="${po.v.id}"]`); await page.waitForTimeout(300);
    const lie = await page.evaluate(() => { const k = Object.keys(localStorage).find(x => /^gesco-demo-v\d+$/.test(x)); const d = JSON.parse(localStorage.getItem(k)); return { s: d.scans[0], po: d.pos.find(p => p.number === Math.max(...d.pos.map(x => x.number))) }; });
    ok(lie.po.status === "recu" && lie.s.status === "applique" && lie.s.po_id === lie.po.id, "photo non jointe au bon de commande");
    // Le PDG retrouve la photo dans le journal (la démo ne garde pas l'image)
    await login(page, "Marcel"); await page.evaluate(() => A.go({ v: "log" })); await page.waitForTimeout(150);
    ok(await page.$$eval('[data-a="blPhoto"]', b => b.length) >= 2 && /Livraison saisie avec la photo du bon/.test(await page.textContent("#app")), "photo du bon absente du journal");
  });

  await test("Contrôle : score de vigilance, commande jamais envoyée, anomalies, réservé à la direction", async page => {
    await login(page, "Aline"); const id = await page.evaluate(() => crypto.randomUUID()), p = await page.evaluate(() => S.products.find(p => p.name.startsWith("Castel")).id);
    await rpc(page, "gb_ticket_create", { p_id: id, p_client: "Table oubliée" }); await rpc(page, "gb_ticket_set_qty", { p_ticket: id, p_product: p, p_qty: 2 });
    ok(!(await rpc(page, "gb_vigilance", { p_days: 14 })).ok, "une serveuse voit le contrôle");
    await page.evaluate(id => { const k = Object.keys(localStorage).find(x => /^gesco-demo-v\d+$/.test(x)); const d = JSON.parse(localStorage.getItem(k));
      d.tickets.find(t => t.id === id).created_at = new Date(Date.now() - 3 * 36e5).toISOString(); localStorage.setItem(k, JSON.stringify(d)); }, id);
    await login(page, "Mireille"); ok(await page.evaluate(() => !navFor().includes("ctrl")), "la caissière voit le contrôle");
    await login(page, "Marcel"); ok(await page.evaluate(() => navFor().includes("ctrl")), "le PDG n'a pas le contrôle");
    await page.evaluate(() => A.go({ v: "ctrl" })); await page.waitForFunction(() => V.vig && V.vig.rang && document.querySelector(".vg-s"), null, { timeout: 5000 });
    const r = await page.evaluate(() => V.vig.rang.map(w => ({ nom: w.nom, score: w.score, niveau: w.niveau, codes: w.signaux.map(s => s.code) })));
    ok(r[0].nom === "Carine" && r[0].niveau === "verifier" && r[0].codes[0] === "manque", "classement incorrect : " + JSON.stringify(r));
    const aline = r.find(w => w.nom === "Aline"); ok(aline && aline.codes.includes("brouillons"), "commande jamais envoyée non signalée : " + JSON.stringify(aline));
    const txt = await page.textContent("#app"); ok(/Anomalies du bar/.test(txt) && /il manque 3\s500 FCFA/.test(txt) && /pas des preuves/.test(txt), "anomalies ou avertissement absents");
    await page.click('.vg-s.verifier .vg-h'); await page.waitForTimeout(100);
    ok(/À faire : Comptez chaque versement/.test(await page.textContent(".vg-s.verifier")), "conseil absent");
    await page.click('[data-a="vigDays"][data-v="7"]'); await page.waitForFunction(() => V.vig && V.vig.days === 7 && V.vig.rang, null, { timeout: 5000 });
    ok(await page.evaluate(() => V.vig.data.periode.jours === 7), "période de 7 jours non appliquée");
    await page.evaluate(() => A.go({ v: "home" })); await page.waitForTimeout(150);
    ok(/Contrôle : \d serveuse\(s\) à vérifier/.test(await page.textContent("#app")), "le PDG n'est pas prévenu sur l'accueil");
    await login(page, "Hervé"); ok(await page.evaluate(() => navFor().includes("ctrl")), "le directeur n'a pas le contrôle");
  });

  await test("Établissements : un seul bar, relier un second, chiffres de tous les bars, renommer ; réservé au PDG", async page => {
    await login(page, "Hervé"); ok(await page.evaluate(() => !navFor().includes("groupe")), "le directeur voit les établissements");
    ok(!(await rpc(page, "gb_group_overview", {})).ok, "le directeur lit la vue d'ensemble");
    await login(page, "Marcel"); ok(await page.evaluate(() => navFor().includes("groupe")), "rubrique Établissements absente pour le PDG");
    await page.evaluate(() => A.go({ v: "groupe" })); await page.waitForFunction(() => V.grp && V.grp.data && document.querySelector(".grp-bar"), null, { timeout: 5000 });
    let txt = await page.textContent("#app");
    ok(/Regroupez-les ici/.test(txt) && /Vous êtes ici/.test(txt) && !/tous vos bars/.test(txt) && (await page.$$(".grp-bar")).length === 1, "écran d'un seul établissement incorrect");
    await page.click('[data-a="grpForm"][data-v="link"]'); await page.fill("#gl_code", "BASTO2"); await page.dispatchEvent("#gl_code", "input");
    await page.fill("#gl_pin", "12"); await page.dispatchEvent("#gl_pin", "input"); await page.click('[data-a="grpLink"]'); await page.waitForTimeout(150);
    ok((await page.$$(".grp-bar")).length === 1, "un PIN invalide a relié le bar");
    await page.fill("#gl_pin", "1234"); await page.dispatchEvent("#gl_pin", "input"); await page.click('[data-a="grpLink"]');
    await page.waitForFunction(() => document.querySelectorAll(".grp-bar").length === 2, null, { timeout: 5000 });
    txt = await page.textContent("#app");
    ok(/Aujourd’hui, tous vos bars/.test(txt) && /Le Manguier Bastos/.test(txt) && /Abonnement : fin le/.test(txt) && /2 produit\(s\) en rupture/.test(txt), "vue d'ensemble incomplète");
    const tot = await page.evaluate(() => { const b = V.grp.data.bars; return [b.reduce((a, x) => a + x.aujourdhui, 0), document.querySelector(".kpis .kpi .v").textContent]; });
    ok(tot[1].replace(/\D/g, "") === String(tot[0]), "total du jour faux : " + JSON.stringify(tot));
    await page.click('[data-a="grpGo"]'); await page.waitForTimeout(200);
    ok(/second établissement est un exemple/.test(await page.textContent("body")), "le changement d'établissement de démo n'est pas expliqué");
    await page.click('[data-a="grpRename"]'); await page.fill("#grp_nom", "Groupe Marcel"); await page.dispatchEvent("#grp_nom", "input"); await page.click('[data-a="grpRenameGo"]');
    await page.waitForFunction(() => V.grp && V.grp.data && V.grp.data.groupe && V.grp.data.groupe.nom === "Groupe Marcel", null, { timeout: 4000 });
    ok(/Groupe Marcel/.test(await page.textContent("#app")), "nom du groupe non affiché");
  });

  await test("Page de présentation : lisible par Google, liens vers /app/, rien ne déborde sur téléphone", async page => {
    await page.goto("file://" + path.resolve(__dirname, "../dist/web/index.html"));
    ok(/Logiciel de gestion de bar/.test(await page.title()), "titre de page");
    ok((await page.$$("h1")).length === 1 && /serveuse par serveuse/.test(await page.textContent("h1")), "un seul titre principal");
    const ld = await page.$$eval('script[type="application/ld+json"]', s => s.map(x => JSON.parse(x.textContent)));
    const g = ld[0]["@graph"], app = g.find(x => x["@type"] === "SoftwareApplication");
    ok(app && app.offers.map(o => +o.price).join() === "10000,20000,35000" && app.offers.every(o => o.priceCurrency === "XAF"), "prix des formules dans les données pour Google");
    const nq = (await page.$$("details")).length;
    ok(g.some(x => x["@type"] === "FAQPage" && x.mainEntity.length === nq), "questions fréquentes : page et données identiques");
    ok(!(await page.content()).includes("__SITE__"), "adresse du site non remplacée");
    ok((await page.$$('a[href="/app/?creer=1"]')).length >= 3 && !!(await page.$('a[href="/app/"]')), "liens vers l'application");
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "la page déborde en largeur");
    ok(!(await page.content()).includes("prefers-color-scheme"), "la page doit rester claire, même si le téléphone est en mode sombre");
    await page.click(".drink[data-i='0']"); await page.click(".drink[data-i='2']"); await page.click("#send"); await page.click(".order [data-k='cash']");
    ok(/2 000 FCFA/.test(await page.textContent(".order")) && /1 450 FCFA · écart 0/.test(await page.textContent(".close")), "démo de commande : " + await page.textContent("#inbox"));
    await page.click(".dtabs [data-t='p']"); await page.click(".drink[data-i='4']"); await page.click("#send");
    await page.click("#kbox [data-s='prep']"); await page.click("#kbox [data-s='pret']");
    ok(/Poulet DG prêt/.test(await page.textContent("#pings")) && /Brigitte prévenue/.test(await page.textContent("#kbox")), "démo cuisine : le plat prêt ne prévient pas la serveuse");
    ok(/wa\.me\/237673383951/.test(await page.getAttribute("#waFloat", "href")) && !!(await page.$("#toTop")), "bulle WhatsApp ou retour en haut absent");
    ok((await page.$$("#stage .scr img")).length === 4 && !!(await page.$("#cuisine .klist")), "écran qui change ou section cuisine absente");
    ok((await page.$$("#gvid source")).length === 2 && ["gescobar-16x9.mp4", "gescobar-9x16.mp4", "video-16x9.jpg", "video-9x16.jpg"].every(f => fs.existsSync(path.resolve(__dirname, "../dist/web/site/" + f))), "vidéo de présentation absente");
    ok(await page.evaluate(() => { const ev = new MouseEvent("contextmenu", { bubbles: true, cancelable: true }); document.querySelector("#stage img").dispatchEvent(ev); const c = new Event("copy", { bubbles: true, cancelable: true }); document.querySelector("h1").dispatchEvent(c);
      return ev.defaultPrevented && c.defaultPrevented && getComputedStyle(document.body).userSelect === "none" && /nodownload/.test(document.getElementById("gvid").getAttribute("controlslist")); }), "protection du contenu (copie, clic droit, téléchargement de la vidéo)");
    await page.evaluate(async () => { try { await B.logout(); } catch (e) {} }).catch(() => {});
    await page.goto("file://" + path.resolve(__dirname, "../dist/demo.html") + "?creer=1");
    await page.waitForFunction(() => typeof V !== "undefined" && V.screen === "login", null, { timeout: 8000 }).catch(() => {});
    ok(await page.evaluate(() => typeof V !== "undefined" && (V.screen !== "login" || V.ltab === "reg")), "« Essai gratuit » n'ouvre pas « Créer mon bar »");
  }, { ctx: MOBILE });

  await test("Ordinateur : l'écran de connexion est centré, le menu latéral n'apparaît qu'une fois connecté", async page => {
    await page.goto("file://" + path.resolve(__dirname, "../dist/demo.html"));
    await page.evaluate(async () => { try { await B.logout(); } catch (e) {} }).catch(() => {}); await page.reload();
    await page.waitForSelector(".login", { timeout: 8000 });
    const c = await page.evaluate(() => { const r = document.querySelector(".login").getBoundingClientRect(); return [r.left, innerWidth - r.right]; });
    ok(Math.abs(c[0] - c[1]) < 4, "carte de connexion décalée : " + c.join(" / "));
    await login(page, "Marcel");
    ok(await page.evaluate(() => document.body.classList.contains("has-nav") && parseFloat(getComputedStyle(document.getElementById("app")).paddingLeft) > 200), "place du menu latéral absente une fois connecté");
  }, { ctx: PC });

  await test("Assistant : réponses mises en forme sans astérisques ; sur téléphone, le clavier ne s'ouvre pas tout seul", async page => {
    await login(page, "Hervé");
    await page.evaluate(() => { B.assistHistory = async () => ({}); B.assist = async (m) => ({ thread: "t1", status: "ia", messages: [{ sender: "client", body: m }, { sender: "ia", body: "Oui :\n1. **Supervision** : les ventes par serveuse\n- **Contrôle** : le score" }] }); A.help(); });
    await page.waitForSelector("#hq"); await page.evaluate(() => A.helpSend({ q: "Suivre les serveuses ?" })); await page.waitForTimeout(300);
    const r = await page.evaluate(() => { const l = document.getElementById("hlog"); return { b: l.querySelectorAll("b").length, star: /\*\*/.test(l.textContent), focus: document.activeElement && document.activeElement.id }; });
    ok(r.b >= 2 && !r.star, "mise en forme de la réponse : " + JSON.stringify(r)); ok(r.focus !== "hq", "le champ de saisie reprend le focus (clavier qui surgit) sur téléphone");
  }, { ctx: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } });

  await test("Rôles : le PDG sans cuisine ni courses, le directeur gère le stock sans payer l'abonnement", async page => {
    await login(page, "Marcel");
    ok(await page.evaluate(() => !navFor().includes("kitchen") && navFor().includes("abo")), "menu du PDG : " + await page.evaluate(() => navFor().join(",")));
    ok(!(await rpc(page, "gb_market_add", { p_items: [{ a: "Riz", m: 1000 }] })).ok, "le PDG saisit encore les courses du marché");
    await login(page, "Hervé");
    const nav = await page.evaluate(() => navFor()); ok(nav.includes("stock") && nav.includes("kitchen") && !nav.includes("abo"), "menu du directeur : " + nav.join(","));
    await page.evaluate(() => A.go({ v: "kitchen" })); await page.waitForTimeout(150);
    ok(!(await page.$("#mk_a0")) && !(await page.$("#mka_m")), "le directeur voit un formulaire d'argent du marché");
    const p = await page.evaluate(() => S.products.find(x => !x.parent_id && x.category !== "Cuisine"));
    ok((await rpc(page, "gb_product_set_alert", { p_product: p.id, p_low: 6 })).ok, "le directeur ne peut pas régler le stock");
    await page.evaluate(() => A.go({ v: "stock" })); await page.waitForTimeout(150);
    ok(/Inventaire/.test(await page.textContent("#app")), "rubrique Stock absente pour le directeur");
    const sr = await rpc(page, "gb_sub_request", { p_plan: "resto", p_months: 1, p_method: "orange", p_reference: "TEST1234" }); ok(!sr.ok && /PDG/.test(sr.e), "le directeur peut payer l'abonnement");
  });

  await test("WhatsApp : relier le PDG par code, couper les alertes, délier ; directeur dans Mon espace ; caissière exclue", async page => {
    await login(page, "Marcel"); await page.evaluate(() => A.go({ v: "settings" })); await page.waitForSelector('[data-a="waStart"]', { timeout: 5000 });
    await page.click('[data-a="waStart"]'); await page.waitForSelector('[data-a="waCheck"]', { timeout: 4000 });
    const txt = await page.textContent("#app"); ok(/GESCO \d{6}/.test(txt), "code de liaison absent");
    ok(/wa\.me\/237673383951\?text=GESCO%20\d{6}/.test(await page.getAttribute('a[href*="wa.me"]', "href")), "lien WhatsApp incorrect");
    await page.click('[data-a="waCheck"]'); await page.waitForFunction(() => V.wa && V.wa.lie, null, { timeout: 4000 });
    ok(/Relié/.test(await page.textContent("#app")) && await page.isChecked('[data-a="waNotify"]'), "carte reliée incorrecte");
    await page.click('[data-a="waNotify"]'); await page.waitForTimeout(200); ok(await page.evaluate(() => V.wa.alertes === false), "alertes non coupées");
    await page.click('[data-a="waUnlink"]'); await page.waitForSelector('[data-a="waStart"]', { timeout: 4000 });
    await login(page, "Hervé"); await page.evaluate(() => A.go({ v: "moi" })); await page.waitForSelector('[data-a="waStart"]', { timeout: 5000 });
    await login(page, "Mireille"); ok(!(await rpc(page, "gb_wa_link_start", {})).ok, "la caissière peut relier un WhatsApp de direction");
  });

  await browser.close();
  const ko = bilan.filter(b => !b[1]).length;
  console.log(`\n${bilan.length - ko} réussi(s), ${ko} échoué(s) sur ${bilan.length}.`);
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error("Erreur du lanceur de tests :", e); process.exit(2); });
