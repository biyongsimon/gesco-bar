// GesCo Bar · agent WhatsApp (numéro de BISMO Agency, en coexistence avec l'application WhatsApp Business).
// • GET  : vérification du webhook par Meta (hub.verify_token = WA_VERIFY_TOKEN).
// • POST de Meta (signé avec WA_APP_SECRET) : messages reçus et « échos » (réponses de BISMO depuis son téléphone).
//     - « GESCO 123456 » : relie ce WhatsApp au PDG ou au directeur qui a demandé le code dans GesCo ;
//     - direction reliée : réponses avec les chiffres de son bar (gb_admin_wa_snapshot), chaque chiffre vérifié ;
//     - autre numéro : aide sur GesCo, prix et inscription pour les prospects, relais vers BISMO Agency ;
//     - dès que BISMO répond elle-même, l'agent se tait 12 h avec cette personne.
// • POST de la base (en-tête x-hook) : flush (envoi des modèles en file), modeles (création chez Meta), etat.
// Secrets : WA_TOKEN, WA_PHONE_ID, WA_WABA_ID, WA_APP_SECRET, WA_VERIFY_TOKEN, ANTHROPIC_API_KEY ; facultatifs WA_MODEL, WA_API_VERSION.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { KB } from "../gesco-admin/kb.ts";
import { chiffresInconnus } from "../gesco-rapport/bilan.js";
import { extraire, pourWhatsApp, repli, MODELES, corpsModele, lireJSON } from "./agent.js";

const EDGE = (globalThis as { EdgeRuntime?: { waitUntil(p: Promise<unknown>): void } }).EdgeRuntime;
const URL = Deno.env.get("SUPABASE_URL")!;
function pickKey(legacy: string, modern: string): string | undefined {
  const v = Deno.env.get(legacy);
  if (v) return v;
  const raw = Deno.env.get(modern);
  if (!raw) return undefined;
  try { const o = JSON.parse(raw); return o.default ?? Object.values(o)[0] as string; } catch { return raw; }
}
const admin = createClient(URL, pickKey("SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEYS")!, { auth: { persistSession: false, autoRefreshToken: false } });
const env = (k: string) => Deno.env.get(k) ?? "";
const GRAPH = () => `https://graph.facebook.com/${env("WA_API_VERSION") || "v23.0"}`;
const MODEL = () => env("WA_MODEL") || "claude-haiku-5-5";
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json" } });
const pret = () => !!(env("WA_TOKEN") && env("WA_PHONE_ID"));

async function signatureOk(raw: string, header: string | null) {
  const secret = env("WA_APP_SECRET");
  if (!secret || !header?.startsWith("sha256=")) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw)));
  const hex = Array.from(sig).map(b => b.toString(16).padStart(2, "0")).join(""), got = header.slice(7);
  if (got.length !== hex.length) return false;
  let d = 0; for (let i = 0; i < hex.length; i++) d |= hex.charCodeAt(i) ^ got.charCodeAt(i);
  return d === 0;
}

async function graph(path: string, body?: unknown, method = "POST") {
  const r = await fetch(`${GRAPH()}/${path}`, { method, headers: { Authorization: `Bearer ${env("WA_TOKEN")}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(20000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(String(j?.error?.message ?? `Meta ${r.status}`).slice(0, 300));
  return j;
}
async function envoyer(to: string, texte: string, pause = false) {
  const body = pourWhatsApp(texte);
  const j = await graph(`${env("WA_PHONE_ID")}/messages`, { messaging_product: "whatsapp", to, type: "text", text: { body, preview_url: false } });
  await admin.rpc("gb_admin_wa_out", { p_phone: to, p_body: body, p_wa_id: j?.messages?.[0]?.id ?? null, p_pause: pause });
}

async function claude(system: unknown[], messages: { role: string; content: string }[], max = 600) {
  const KEY = env("ANTHROPIC_API_KEY");
  if (!KEY) throw new Error("clé IA absente");
  const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST",
    headers: { "x-api-key": KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL(), max_tokens: max, system, messages }), signal: AbortSignal.timeout(45000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`IA ${r.status} : ${String(j?.error?.message ?? "").slice(0, 200)}`);
  return (j.content ?? []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("\n").trim();
}

// Conversation récente → messages pour l'IA (alternance user / assistant)
async function fil(phone: string) {
  const { data } = await admin.rpc("gb_admin_wa_history", { p_phone: phone, p_n: 12 });
  const out: { role: string; content: string }[] = [];
  for (const m of (data ?? []) as { d: string; t: string }[]) {
    const role = m.d === "in" ? "user" : "assistant", text = m.d === "echo" ? `[Réponse de BISMO Agency] ${m.t}` : m.t;
    if (out.length && out[out.length - 1].role === role) out[out.length - 1].content += "\n" + text; else out.push({ role, content: text });
  }
  while (out.length && out[0].role !== "user") out.shift();
  if (out.length && out[out.length - 1].role !== "user") out.push({ role: "user", content: "(suite)" });
  return out;
}

const REGLES = `Règles :
- Français simple et chaleureux (anglais si la personne écrit en anglais). Messages courts adaptés à WhatsApp : 90 mots au plus, sauf une liste utile. Pas de titres, *gras* avec parcimonie.
- Tu ne fais aucune action dans GesCo : tu informes et tu expliques où faire les choses. Tu ne valides aucun paiement, ne promets aucun geste commercial.
- Ne demande jamais un PIN, un mot de passe ou un code secret Mobile Money ; si quelqu'un en envoie un, dis-lui de le changer.
- Ne traite personne de voleur : parle de points à vérifier.`;

async function repondreDirection(m: { from: string; texte: string }, qui: Record<string, string>) {
  const { data: snap } = await admin.rpc("gb_admin_wa_snapshot", { p_staff: qui.staff_id });
  if (!snap) return envoyer(m.from, "Votre accès GesCo n'est plus actif. Reliez à nouveau votre WhatsApp depuis GesCo, rubrique Réglages.");
  const system = [{ type: "text", text: `Tu es l'assistant WhatsApp de GesCo Bar (BISMO Agency). Tu parles à ${qui.nom}, ${qui.role === "pdg" ? "PDG" : "directeur"} de « ${qui.bar} ».
Tu réponds à ses questions sur son établissement avec UNIQUEMENT les chiffres des données ci-dessous (montants en FCFA, écrits comme dans les données). Si l'information n'y est pas, dis-le simplement et indique où la trouver dans GesCo. Pour une question sur l'utilisation de GesCo, appuie-toi sur le guide.
« chez_serveuses » = argent encaissé par les serveuses pas encore versé à la caisse. « controle_14_jours » = faits des 14 derniers jours (versements incomplets, commandes jamais envoyées, corrections, annulations) et anomalies du bar.
${REGLES}` }, { type: "text", text: KB, cache_control: { type: "ephemeral" } }, { type: "text", text: "Données du bar, maintenant (JSON) :\n" + JSON.stringify(snap) }];
  const msgs = await fil(m.from);
  let rep = "";
  for (let essai = 0; essai < 2 && !rep; essai++) {
    try {
      const q = essai ? msgs.map((x, i) => i === msgs.length - 1 ? { ...x, content: x.content + "\n\n(N'utilise que des chiffres présents dans les données du bar.)" } : x) : msgs;
      const t = await claude(system, q);
      if (t && chiffresInconnus({ resume: t }, { snap, kb: KB }).length === 0) rep = t;
    } catch (e) { console.error("wa_ia", String(e)); break; }
  }
  await envoyer(m.from, rep || repli(snap));
}

async function repondreInconnu(m: { from: string; texte: string; nom: string | null }, contact: Record<string, unknown>) {
  const system = [{ type: "text", text: `Tu es l'assistant WhatsApp de BISMO Agency pour GesCo Bar, l'application de gestion des bars, snacks, restaurants et lounges au Cameroun.
Tu réponds aux personnes qui écrivent à ce numéro : des bars qui utilisent déjà GesCo (questions d'utilisation) et des prospects (présentation, formules, prix, inscription).
- Appuie-toi uniquement sur le guide ci-dessous. N'invente ni fonction, ni prix, ni délai.
- Pour un prospect : explique simplement ce que GesCo apporte (suivi de chaque serveuse, caisse, stock, bilan), donne les formules et prix du guide, invite à essayer sur gescobar-cm.pages.dev ; demande poliment le nom de l'établissement et la ville.
- Un PDG qui veut ses chiffres ici : il relie son WhatsApp dans GesCo, rubrique Réglages → WhatsApp.
- Mets "humain": true si la personne demande un humain, conteste un paiement, signale une panne grave, ou si tu ne sais pas répondre. Dans ce cas, dis qu'un conseiller de BISMO Agency répond très vite.
${REGLES}
Réponds UNIQUEMENT avec un objet JSON : {"reponse": "texte du message", "humain": false, "prospect": null ou {"etablissement": "...", "ville": "...", "type": "bar|snack|restaurant|lounge|autre", "besoin": "..."}}` },
    { type: "text", text: KB, cache_control: { type: "ephemeral" } },
    { type: "text", text: `Personne : ${m.nom ?? "inconnue"}${contact?.prospect ? ` ; déjà noté : ${JSON.stringify(contact.prospect)}` : ""}.` }];
  let o: { reponse: string; humain?: boolean; prospect?: Record<string, unknown> | null } | null = null;
  try { o = lireJSON(await claude(system, await fil(m.from), 700)); } catch (e) { console.error("wa_ia", String(e)); }
  if (!o) return envoyer(m.from, "Bonjour ! Merci pour votre message. Un conseiller de BISMO Agency vous répond très vite. Pour découvrir GesCo Bar : gescobar-cm.pages.dev", true);
  if (o.prospect && typeof o.prospect === "object") await admin.rpc("gb_admin_wa_lead", { p_phone: m.from, p_lead: o.prospect });
  await envoyer(m.from, o.reponse, !!o.humain);
}

async function traiter(payload: unknown) {
  const { messages, echos } = extraire(payload);
  for (const e of echos) { try { await admin.rpc("gb_admin_wa_echo", { p_phone: e.to, p_wa_id: e.id, p_body: e.texte }); } catch (x) { console.error("wa_echo", String(x)); } }
  for (const m of messages) {
    try {
      const { data: r, error } = await admin.rpc("gb_admin_wa_inbound", { p_phone: m.from, p_name: m.nom, p_wa_id: m.id, p_kind: m.type, p_body: m.texte });
      if (error) { console.error("wa_inbound", error.message); continue; }
      if (r?.ignore || r?.doublon) continue;
      graph(`${env("WA_PHONE_ID")}/messages`, { messaging_product: "whatsapp", status: "read", message_id: m.id }).catch(() => {});
      if (r?.liaison === "ok") { await envoyer(m.from, `C'est fait : votre WhatsApp est relié à GesCo pour *${r.bar}*. Vous recevrez ici le bilan du lundi et les alertes importantes. Posez-moi vos questions, par exemple « ventes d'aujourd'hui ? » ou « quoi commander ? ».`); continue; }
      if (r?.liaison === "invalide") { await envoyer(m.from, "Ce code n'est pas valable ou a expiré (30 minutes). Demandez un nouveau code dans GesCo, rubrique Réglages → WhatsApp."); continue; }
      if (r?.contact?.pause) continue;                         // BISMO Agency a pris la main
      const quota = (await admin.rpc("gb_admin_assist_quota", { p_key: "wa:" + m.from, p_max: r?.qui ? 80 : 30 })).data;
      if (!quota) continue;
      if (!m.texte) { await envoyer(m.from, "Je lis seulement les messages écrits. Écrivez votre question, ou patientez : un conseiller de BISMO Agency vous répondra."); continue; }
      if (r?.qui) await repondreDirection({ from: m.from, texte: m.texte }, r.qui);
      else await repondreInconnu({ from: m.from, texte: m.texte, nom: m.nom }, r?.contact ?? {});
    } catch (e) { console.error("wa_message", String(e)); }
  }
}

async function flush() {
  if (!pret()) return { ok: false, raison: "WhatsApp pas encore configuré (WA_TOKEN, WA_PHONE_ID)." };
  const { data: lot } = await admin.rpc("gb_admin_wa_claim", { p_limit: 30 });
  let ok = 0, ko = 0;
  for (const o of (lot ?? []) as { id: string; phone: string; template: string; params: string[] }[]) {
    try { const j = await graph(`${env("WA_PHONE_ID")}/messages`, corpsModele(o.phone, o.template, o.params));
      await admin.rpc("gb_admin_wa_sent", { p_id: o.id, p_ok: true, p_error: null, p_wa_id: j?.messages?.[0]?.id ?? null }); ok++; }
    catch (e) { await admin.rpc("gb_admin_wa_sent", { p_id: o.id, p_ok: false, p_error: String((e as Error).message), p_wa_id: null }); ko++; }
  }
  return { ok: true, envoyes: ok, echecs: ko };
}

Deno.serve(async (req) => {
  const u = new globalThis.URL(req.url);
  if (req.method === "GET") {
    const vt = env("WA_VERIFY_TOKEN");
    if (u.searchParams.get("hub.mode") === "subscribe" && vt && u.searchParams.get("hub.verify_token") === vt) return new Response(u.searchParams.get("hub.challenge") ?? "", { status: 200 });
    return new Response("Interdit", { status: 403 });
  }
  if (req.method !== "POST") return json({ error: "Méthode non autorisée." }, 405);
  const raw = await req.text();

  // Appel de la base
  if (req.headers.get("x-hook")) {
    const { data: cfg } = await admin.rpc("gb_admin_push_config");
    if (!cfg?.hook || req.headers.get("x-hook") !== cfg.hook) return json({ error: "Non autorisé." }, 401);
    let body: Record<string, unknown> = {}; try { body = JSON.parse(raw || "{}"); } catch { /* corps vide */ }
    try {
      if (body.action === "flush") return json(await flush());
      if (body.action === "modeles") {
        if (!env("WA_WABA_ID") || !env("WA_TOKEN")) return json({ ok: false, raison: "WA_WABA_ID ou WA_TOKEN manquant." });
        const res = [];
        for (const m of MODELES) { try { const j = await graph(`${env("WA_WABA_ID")}/message_templates`, m); res.push({ nom: m.name, statut: j.status ?? "envoyé" }); }
          catch (e) { res.push({ nom: m.name, erreur: String((e as Error).message) }); } }
        return json({ ok: true, modeles: res });
      }
      if (body.action === "etat") {
        const st: Record<string, unknown> = { secrets: Object.fromEntries(["WA_TOKEN", "WA_PHONE_ID", "WA_WABA_ID", "WA_APP_SECRET", "WA_VERIFY_TOKEN", "ANTHROPIC_API_KEY"].map(k => [k, !!env(k)])) };
        if (pret()) { try { st.numero = await graph(`${env("WA_PHONE_ID")}?fields=display_phone_number,verified_name,quality_rating,platform_type`, undefined, "GET"); } catch (e) { st.numero = String((e as Error).message); } }
        if (env("WA_WABA_ID") && env("WA_TOKEN")) { try { st.modeles = (await graph(`${env("WA_WABA_ID")}/message_templates?fields=name,status&limit=50`, undefined, "GET")).data; } catch (e) { st.modeles = String((e as Error).message); } }
        return json(st);
      }
      return json({ error: "Action inconnue." }, 400);
    } catch (e) { return json({ error: String((e as Error).message) }, 500); }
  }

  // Notification de Meta : signature obligatoire, réponse immédiate, traitement en arrière-plan
  if (!(await signatureOk(raw, req.headers.get("x-hub-signature-256")))) return json({ error: "Signature invalide." }, 401);
  let payload: unknown; try { payload = JSON.parse(raw); } catch { return json({ ok: true }); }
  if (!pret()) { console.error("wa_non_configure"); return json({ ok: true }); }
  const travail = traiter(payload).catch(e => console.error("wa_traiter", String(e)));
  if (EDGE) EDGE.waitUntil(travail); else await travail;
  return json({ ok: true });
});
