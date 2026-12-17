// GesCo Bar · état de l'IA (appelée par la base toutes les 6 h, en-tête x-hook, ou depuis la console via gb_pf_ai_check).
// Pose une question d'un mot au modèle le moins cher et classe la réponse : ok, crédit épuisé, clé refusée, clé absente,
// surcharge passagère ou autre erreur. Le résultat va dans gb_private.ai_health ; un changement grave prévient l'éditeur.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const URL = Deno.env.get("SUPABASE_URL")!;
const raw = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_SECRET_KEYS") ?? "";
let SERVICE = raw; try { const o = JSON.parse(raw); SERVICE = o.default ?? Object.values(o)[0]; } catch { /* clé simple */ }
const admin = createClient(URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json" } });
const MODEL = Deno.env.get("IA_CHECK_MODEL") ?? "claude-haiku-5-5";

export function classer(status: number, message: string): [string, string] {
  const m = message.toLowerCase();
  if (status === 200) return ["ok", "Réponse reçue."];
  if (/credit balance|crédit|billing|purchase credits/.test(m)) return ["credit", "Crédit Anthropic épuisé : " + message.slice(0, 200)];
  if (status === 401 || status === 403 || /api key|x-api-key|authentication/.test(m)) return ["cle", "Clé refusée (" + status + ") : " + message.slice(0, 200)];
  if (status === 429 || status === 529 || status >= 500) return ["surcharge", "Service momentanément saturé (" + status + ")."];
  return ["erreur", "Erreur " + status + " : " + message.slice(0, 200)];
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Méthode non autorisée." }, 405);
  const { data: c } = await admin.rpc("gb_admin_push_config");
  if (!c?.hook || req.headers.get("x-hook") !== c.hook) return json({ error: "Non autorisé." }, 401);
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  let st: string, detail: string;
  if (!key) [st, detail] = ["absente", "ANTHROPIC_API_KEY n'est pas enregistrée dans les secrets Supabase."];
  else {
    try {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", signal: AbortSignal.timeout(15000),
        headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
        body: JSON.stringify({ model: MODEL, max_tokens: 1, messages: [{ role: "user", content: "ok" }] }),
      });
      let msg = ""; try { const j = await r.json(); msg = j?.error?.message ?? ""; } catch { /* corps vide */ }
      [st, detail] = classer(r.status, msg);
    } catch (e) { [st, detail] = ["surcharge", "Pas de réponse d'Anthropic : " + String((e as Error).message).slice(0, 150)]; }
  }
  const { error } = await admin.rpc("gb_admin_ai_health", { p_status: st, p_detail: detail });
  if (error) return json({ error: error.message }, 500);
  return json({ status: st, detail });
});
