// GesCo Bar · bilan intelligent de la semaine du PDG.
// Appelée par la base (en-tête x-hook) : le lundi matin pour chaque bar, ou quand le PDG demande le bilan en cours de semaine.
// 1. prend le bilan à rédiger (chiffres déjà calculés par gb_private.week_stats) ;
// 2. demande à Claude un commentaire court, en français simple, au format JSON ;
// 3. refuse tout commentaire qui cite un chiffre absent des données (un nouvel essai, puis texte automatique sans IA) ;
// 4. enregistre, prévient le PDG et les directeurs (notification), et envoie une copie par e-mail au PDG.
// Secrets : ANTHROPIC_API_KEY (déjà utilisé par l'assistant), RAPPORT_MODEL (facultatif), secrets d'e-mail (voir _shared/mail.ts).
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { resumeCalcule, chiffresInconnus, normaliserBilan, fcfa, dateFr } from "./bilan.js";
import { sendMail, mailReady } from "../_shared/mail.ts";

const URL = Deno.env.get("SUPABASE_URL")!;
const raw = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_SECRET_KEYS") ?? "";
let SERVICE = raw; try { const o = JSON.parse(raw); SERVICE = o.default ?? Object.values(o)[0]; } catch { /* clé simple */ }
const admin = createClient(URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
const SITE = "https://gescobar-cm.pages.dev";
const MODEL = Deno.env.get("RAPPORT_MODEL") ?? "claude-sonnet-5-5";
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json" } });
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

const CONSIGNE = `Tu es un gérant de bar expérimenté au Cameroun. Tu écris le bilan de la semaine pour le patron (PDG) d'un bar, d'un snack ou d'un lounge.
On te donne les chiffres exacts de la semaine, calculés par le logiciel GesCo Bar. Écris en français simple et direct, vouvoie le patron.

Règles absolues :
- N'utilise QUE les chiffres présents dans les données, recopiés tels quels (montants avec « FCFA »). Ne calcule rien : pas de somme, pas de différence, pas de pourcentage nouveau.
- N'invente aucun fait. Si une donnée manque, n'en parle pas.
- Ne traite personne de voleur : pour une serveuse, dis « à vérifier » ou « à surveiller ».
- Si « complete » vaut false, c'est une semaine en cours : dis-le.
- Les actions sont concrètes et faisables cette semaine (commander, recompter, parler à quelqu'un, clôturer chaque soir…).

Réponds UNIQUEMENT avec un objet JSON, sans texte autour :
{"resume": "2 ou 3 phrases", "points_forts": ["…", "… (3 au plus)"], "alertes": ["… (5 au plus, les plus graves d'abord)"], "actions": ["… (3 à 5, la plus utile d'abord)"]}
Chaque élément de liste fait une phrase de 25 mots au plus.`;

async function demanderIA(stats: unknown, interdits: string[]) {
  const KEY = Deno.env.get("ANTHROPIC_API_KEY");
  if (!KEY) throw new Error("clé IA absente");
  const msg = `Données de la semaine (JSON) :\n${JSON.stringify(stats)}` +
    (interdits.length ? `\n\nTa réponse précédente citait des chiffres absents des données (${interdits.join(", ")}). Recommence sans aucun chiffre qui ne figure pas dans les données.` : "");
  const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST",
    headers: { "x-api-key": KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL, max_tokens: 1200, system: CONSIGNE, messages: [{ role: "user", content: msg }] }),
    signal: AbortSignal.timeout(45000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`IA (${r.status}) : ${j?.error?.message ?? ""}`.slice(0, 300));
  const text = (j.content ?? []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("");
  const m = text.match(/\{[\s\S]*\}/);
  return normaliserBilan(m ? JSON.parse(m[0]) : null);
}

function mailHtml(b: Record<string, unknown>, s: Record<string, any>) {
  const st = b.stats as Record<string, any>, v = st.ventes ?? {}, p = st.periode ?? {};
  const li = (a: string[]) => a.map(x => `<li style="margin:4px 0">${esc(x)}</li>`).join("");
  const ligne = (k: string, val: string) => `<tr><td style="padding:5px 0;color:#5b6a62">${k}</td><td style="text-align:right"><b>${val}</b></td></tr>`;
  return `<div style="font-family:Arial,Helvetica,sans-serif;color:#13201a;max-width:560px;margin:auto">
    <div style="height:6px;background:#0f5c3c"></div>
    <h2 style="margin:16px 0 4px">Bilan de la semaine · ${esc(st.bar)}</h2>
    <p style="color:#5b6a62;margin:0 0 12px">${p.complete ? "Semaine" : "Semaine en cours"} du ${dateFr(p.du)} au ${dateFr(p.au)}</p>
    <p style="font-size:15px">${esc(s.resume)}</p>
    <table style="border-collapse:collapse;width:100%;font-size:14px;margin:8px 0 14px">
      ${ligne("Ventes", fcfa(v.total))}${v.evol_pct != null ? ligne("Évolution", (v.evol_pct > 0 ? "+" : "") + v.evol_pct + " %") : ""}
      ${ligne("Tickets", String(v.tickets ?? 0))}${v.panier_moyen ? ligne("Panier moyen", fcfa(v.panier_moyen)) : ""}
    </table>
    ${s.alertes?.length ? `<h3 style="color:#b42318;margin:14px 0 4px">À surveiller</h3><ul style="padding-left:18px">${li(s.alertes)}</ul>` : ""}
    <h3 style="margin:14px 0 4px">À faire cette semaine</h3><ul style="padding-left:18px">${li(s.actions ?? [])}</ul>
    ${s.points_forts?.length ? `<h3 style="color:#0f5c3c;margin:14px 0 4px">Ce qui marche</h3><ul style="padding-left:18px">${li(s.points_forts)}</ul>` : ""}
    <p><a href="${SITE}/?tab=bilan" style="background:#0f5c3c;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;display:inline-block">Voir le bilan complet dans GesCo</a></p>
    <p style="font-size:12px;color:#5b6a62;border-top:1px solid #dde3df;padding-top:10px">Tous les chiffres viennent de votre caisse GesCo. Le commentaire est rédigé par une intelligence artificielle à partir de ces chiffres : vérifiez avant de prendre une décision importante.</p>
  </div>`;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Méthode non autorisée." }, 405);
  const { data: cfg } = await admin.rpc("gb_admin_push_config");
  if (!cfg?.hook || req.headers.get("x-hook") !== cfg.hook) return json({ error: "Non autorisé." }, 401);
  let body: Record<string, unknown>; try { body = await req.json(); } catch { return json({ error: "Requête invalide." }, 400); }
  const id = String(body.id ?? "");
  const { data: b, error } = await admin.rpc("gb_admin_report_claim", { p_id: id });
  if (error) return json({ error: error.message }, 500);
  if (!b) return json({ ok: true, skipped: true });

  // Commentaire de l'IA, vérifié ; sinon texte automatique (les chiffres restent ceux de la base dans tous les cas)
  let summary = null, source = "calcul", note: string | null = null;
  try {
    let interdits: string[] = [];
    for (let essai = 0; essai < 2 && !summary; essai++) {
      const s = await demanderIA(b.stats, interdits);
      if (!s) { note = "réponse de l'IA illisible"; continue; }
      interdits = chiffresInconnus(s, b.stats);
      if (interdits.length) { note = "chiffres non vérifiables : " + interdits.join(", "); continue; }
      summary = s; source = "ia"; note = null;
    }
  } catch (e) { note = e instanceof Error ? e.message : String(e); }
  if (!summary) summary = resumeCalcule(b.stats);
  const { error: e2 } = await admin.rpc("gb_admin_report_done", { p_id: id, p_summary: summary, p_source: source, p_model: source === "ia" ? MODEL : null, p_error: note });
  if (e2) return json({ error: e2.message }, 500);

  // Copie par e-mail au PDG (facultative : le bilan reste dans l'application)
  let mail = "sans_adresse";
  if ((b.email_to ?? []).length && mailReady()) {
    try {
      await sendMail({ to: b.email_to, fromName: "GesCo Bar · BISMO AGENCY", subject: `Bilan de la semaine · ${b.stats?.bar ?? "votre bar"}${b.partiel ? " (en cours)" : ""}`,
        html: mailHtml(b, summary) });
      mail = "envoye";
    } catch (e) { mail = "echec"; console.error("bilan_mail", id, e instanceof Error ? e.message : String(e)); }
  } else if ((b.email_to ?? []).length) mail = "sans_cle";
  return json({ ok: true, source, mail, note });
});
