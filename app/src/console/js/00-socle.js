const CFG = { url: "__URL__", key: "__KEY__" }, LOGO = "data:image/png;base64,__LOGO_B64__";
const sb = supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, storageKey: "gesco-console" } });
const $ = document.getElementById("app");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const F = n => (Math.round(+n || 0)).toLocaleString("fr-FR").replace(/ | /g, " ") + " FCFA";
const D = d => d ? new Date(d.length === 10 ? d + "T12:00:00" : d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "—";
const ago = d => { if (!d) return "jamais"; const m = Math.round((Date.now() - new Date(d)) / 60000); return m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : `il y a ${Math.round(m / 1440)} j`; };
const PLANS = { beta: ["Bêta gratuite", 0, ""], essai: ["Essai gratuit", 0, "warn"], bar: ["Snack-Bar", 10000, "sky"], resto: ["Snack-Restaurant", 20000, "warn"], lounge: ["Lounge", 35000, "night"], simple: ["Snack Simple (ancienne)", 10000, "sky"], premium: ["Snack Premium (ancienne)", 15000, "sky"], gold: ["Snack Gold (ancienne)", 20000, "warn"] };
const MONTH = m => new Date(m + "-15").toLocaleDateString("fr-FR", { month: "short" });
const V = { view: "login", tab: (location.hash || "#apercu").slice(1), f: {}, data: {}, filter: "tous", q: "", panel: null, busy: false, toast: null, setup: false };
const SECT = [["apercu", "Vue d’ensemble", "home", "Accueil"], ["paiements", "Paiements", "card"], ["assistance", "Assistance", "chat"], ["avis", "Avis", "star"], ["bars", "Bars", "store"], ["erreurs", "Erreurs", "alert"], ["reglages", "Réglages", "sliders"], ["journal", "Journal", "list"]];
const BNAV = ["apercu", "paiements", "assistance", "bars"];

function toast(msg, kind) { V.toast = { msg, kind }; render(); clearTimeout(window.__t); window.__t = setTimeout(() => { V.toast = null; render(); }, kind === "err" ? 5000 : 2800); }
async function rpc(n, a) { const { data, error } = await sb.rpc(n, a || {}); if (error) throw new Error(error.message); return data; }
async function fn(action, body) { const r = await fetch(CFG.url + "/functions/v1/gesco-admin", { method: "POST", headers: { "Content-Type": "application/json", apikey: CFG.key, Authorization: "Bearer " + CFG.key }, body: JSON.stringify({ action, ...body }) });
  const j = await r.json().catch(() => ({})); if (!r.ok || j.error) throw new Error(j.error || "Erreur réseau."); return j; }
// Les champs sont relus AVANT le re-rendu (sinon le bouton « en cours » efface ce qui vient d'être tapé).
const APP_BUILD = "__BUILD__";
const ERR_SEEN = {};
function reportErr(e) { try { const msg = String((e && e.message) || e || "").slice(0, 500);
  if (!msg || /^Script error\.?$|ResizeObserver loop|Failed to fetch|NetworkError|Load failed|network/i.test(msg)) return;
  const k = msg.slice(0, 120); if (ERR_SEEN[k] && Date.now() - ERR_SEEN[k] < 600000) return; ERR_SEEN[k] = Date.now();
  sb.rpc("gb_log_error", { p_message: msg, p_stack: String((e && e.stack) || "").slice(0, 2000), p_source: "console", p_url: location.pathname, p_tab: String(V.tab || V.view || ""), p_version: APP_BUILD, p_ua: navigator.userAgent.slice(0, 200) }).then(() => {}, () => {}); } catch (x) {} }
addEventListener("error", ev => reportErr(ev.error || ev.message));
addEventListener("unhandledrejection", ev => reportErr(ev.reason));
const run = async f => { if (V.busy) return; const snap = {}; document.querySelectorAll("input,select,textarea").forEach(e => { if (e.id) snap[e.id] = e.type === "checkbox" ? e.checked : e.value; }); V.snap = snap;
  V.busy = true; render(); try { await f(); } catch (e) { if (e instanceof TypeError || e instanceof ReferenceError || e instanceof RangeError) reportErr(e); toast(e.message, "err"); } V.snap = null; V.busy = false; render(); };

async function loadAll() {
  const [ov, bars, subs, log] = await Promise.all([rpc("gb_pf_overview"), rpc("gb_pf_bars"), rpc("gb_pf_subs"), sb.from("platform_log").select("*").order("created_at", { ascending: false }).limit(100).then(r => r.data || [])]);
  const { data: pc } = await sb.from("platform_config").select("*").limit(1);
  V.data = { ov, bars, subs, log, pc: (pc || [])[0] || {}, inv: await rpc("gb_pf_invoices").catch(() => []), sup: await rpc("gb_pf_support_list").catch(() => []), avis: await rpc("gb_pf_feedback").catch(() => []), errs: await rpc("gb_pf_errors").catch(() => []), ai: await rpc("gb_pf_ai").catch(() => null), plans: await rpc("gb_pf_plans").catch(() => null) };
  const need = subs.filter(s => s.status === "en_attente" && s.proof_path && !V.urls?.[s.proof_path]); V.urls = V.urls || {};
  await Promise.all(need.map(async s => { const { data } = await sb.storage.from("preuves").createSignedUrl(s.proof_path, 3600); if (data) V.urls[s.proof_path] = data.signedUrl; }));
}
async function boot() {
  const { data } = await sb.auth.getSession();
  if (data.session) { try { const w = await rpc("gb_pf_whoami"); if (w.admin) { V.me = w.email;
      if (qpin()) { V.loadP = loadAll().catch(() => {}); V.view = "relock"; V.lk = ""; render(); if (bio()) setTimeout(A.bio, 350); return; }
      V.view = "app"; await loadAll(); render(); return; } await sb.auth.signOut(); V.err = "Ce compte n’est pas un compte éditeur."; } catch (e) { V.err = e.message; } }
  try { V.setup = (await fn("admin_setup_open", {})).open; } catch (e) {}
  V.view = "login"; render();
}

