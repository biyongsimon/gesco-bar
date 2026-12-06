// GesCo Bar · lecture d'un bon de livraison en photo.
// Appelée par l'application (caisse ou PDG connectés) avec la photo déjà réduite sur le téléphone.
// 1. gb_bl_start (avec le jeton de la personne) : droits, limite du jour, produits du bar ;
// 2. la photo est gardée dans le compartiment privé « bons » (justificatif pour le PDG) ;
// 3. Claude recopie le bon en JSON ; lecture.js convertit et signale ce qui est à vérifier ;
// 4. rien n'entre dans le stock ici : la caisse vérifie à l'écran puis valide (gb_bl_apply).
// Sans IA (clé absente, crédit épuisé), la réponse le dit clairement et la saisie à la main reste possible.
// Secrets : ANTHROPIC_API_KEY, BON_MODEL (facultatif).
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { catalogueIA, lignesBon } from "./lecture.js";

const URL = Deno.env.get("SUPABASE_URL")!;
function pickKey(legacy: string, modern: string): string | undefined {
  const v = Deno.env.get(legacy);
  if (v) return v;
  const raw = Deno.env.get(modern);
  if (!raw) return undefined;
  try { const o = JSON.parse(raw); return o.default ?? Object.values(o)[0] as string; } catch { return raw; }
}
const SERVICE = pickKey("SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEYS")!;
const admin = createClient(URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
const MODEL = Deno.env.get("BON_MODEL") ?? "claude-sonnet-5-5";
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
const fail = (msg: string, status = 400) => json({ error: msg }, status);

const CONSIGNE = `Tu lis la photo d'un bon de livraison ou d'une facture de fournisseur de boissons au Cameroun (brasserie, distributeur, grossiste).
Tu recopies fidèlement ce qui est écrit, ligne par ligne. Tu ne calcules rien et tu n'inventes rien.

Pour chaque ligne d'article :
- "texte" : la désignation telle qu'écrite ;
- "produit" : la référence (P1, P2…) du produit du bar qui correspond, SEULEMENT si tu en es sûr (même marque et même format) ; sinon null ;
- "quantite" : le nombre écrit ; "unite" : casier, carton, pack, fardeau, bouteille ou autre ;
- "par_unite" : le nombre de bouteilles par casier/carton SEULEMENT s'il est écrit sur le bon, sinon null ;
- "prix_unitaire" et "montant" : en FCFA, tels qu'écrits (null s'ils sont absents) ;
- "doute" : true si un chiffre de la ligne est difficile à lire ;
- "emballage" : true pour une ligne de consigne, de vides, d'emballages ou de ristourne (pas une boisson).

Réponds UNIQUEMENT avec un objet JSON, sans texte autour :
{"lisible": true, "fournisseur": "…" ou null, "numero": "…" ou null, "date": "AAAA-MM-JJ" ou null, "total": nombre ou null,
 "lignes": [{"texte": "…", "produit": "P3", "quantite": 10, "unite": "casier", "par_unite": null, "prix_unitaire": 9600, "montant": 96000, "doute": false, "emballage": false}],
 "remarque": "une phrase si quelque chose gêne la lecture, sinon null"}
Si la photo n'est pas un bon de livraison ou une facture, ou si elle est illisible : {"lisible": false, "lignes": [], "remarque": "…"}.`;

async function lireIA(image: string, type: string, produits: unknown[]) {
  const KEY = Deno.env.get("ANTHROPIC_API_KEY");
  if (!KEY) throw Object.assign(new Error("clé IA absente"), { user: "La lecture des photos n'est pas encore activée. Saisissez la livraison à la main." });
  const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST",
    headers: { "x-api-key": KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL, max_tokens: 3000, system: CONSIGNE, messages: [{ role: "user", content: [
      { type: "image", source: { type: "base64", media_type: type, data: image } },
      { type: "text", text: `Produits du bar (JSON) :\n${JSON.stringify(catalogueIA(produits))}\n\nLis ce bon de livraison.` },
    ] }] }),
    signal: AbortSignal.timeout(90000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const m = String(j?.error?.message ?? "");
    const user = /credit balance/i.test(m) ? "La lecture des photos est momentanément indisponible (crédit IA épuisé). Saisissez la livraison à la main et prévenez BISMO Agency."
      : "La lecture du bon a échoué. Réessayez avec une photo plus nette, ou saisissez la livraison à la main.";
    throw Object.assign(new Error(`IA (${r.status}) : ${m}`.slice(0, 300)), { user });
  }
  const text = (j.content ?? []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("");
  const m = text.match(/\{[\s\S]*\}/);
  try { return m ? JSON.parse(m[0]) : null; } catch { return null; }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return fail("Méthode non autorisée.", 405);
  const auth = req.headers.get("Authorization") ?? "";
  const publicKey = req.headers.get("apikey") ?? pickKey("SUPABASE_ANON_KEY", "SUPABASE_PUBLISHABLE_KEYS") ?? "";
  if (!/^Bearer .{20,}/.test(auth)) return fail("Session invalide. Reconnectez-vous.", 401);
  let body: { image?: string; type?: string };
  try { body = await req.json(); } catch { return fail("Requête invalide."); }
  const type = String(body.type ?? ""), image = String(body.image ?? "");
  if (!TYPES[type]) return fail("Format de photo non pris en charge (JPEG, PNG ou WebP).");
  if (image.length < 1000 || image.length > 5_600_000 || !/^[A-Za-z0-9+/=]+$/.test(image.slice(0, 2000))) return fail("Photo invalide ou trop lourde.");

  // Droits et produits, avec le jeton de la personne (les règles de la base s'appliquent)
  const user = createClient(URL, publicKey, { global: { headers: { Authorization: auth } }, auth: { persistSession: false, autoRefreshToken: false } });
  const { data: ctx, error } = await user.rpc("gb_bl_start");
  if (error || !ctx?.id) return fail(error?.message ?? "Action réservée à la caisse.", 403);

  const done = (status: string, result: unknown, photo: string | null, err: string | null) =>
    admin.rpc("gb_admin_bl_done", { p_id: ctx.id, p_status: status, p_result: result, p_photo: photo, p_model: MODEL, p_error: err });
  let photo: string | null = `${ctx.bar}/${ctx.id}.${TYPES[type]}`;
  try {
    const bytes = Uint8Array.from(atob(image), c => c.charCodeAt(0));
    const up = await admin.storage.from("bons").upload(photo, bytes, { contentType: type, upsert: true });
    if (up.error) { console.error("bons_upload", up.error.message); photo = null; }
  } catch (e) { console.error("bons_photo", String(e)); photo = null; }

  try {
    let rep = await lireIA(image, type, ctx.produits);
    if (!rep) rep = await lireIA(image, type, ctx.produits);  // réponse illisible : un second essai
    if (!rep) throw Object.assign(new Error("réponse de l'IA illisible"), { user: "La lecture du bon a échoué. Réessayez avec une photo plus nette, ou saisissez la livraison à la main." });
    const res = lignesBon(rep, ctx.produits);
    if (!res.lisible) {
      await done("echec", res, photo, "bon illisible");
      return fail(res.remarque ? `Bon illisible : ${res.remarque}` : "Aucune ligne lisible sur cette photo. Reprenez-la bien à plat, avec de la lumière, ou saisissez la livraison à la main.", 422);
    }
    await done("lu", res, photo, null);
    return json({ id: ctx.id, ...res });
  } catch (e) {
    const err = e as Error & { user?: string };
    console.error("bons_lecture", err.message);
    await done("echec", null, photo, err.message);
    return fail(err.user ?? "La lecture du bon a échoué. Saisissez la livraison à la main.", 502);
  }
});
