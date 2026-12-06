// GesCo Bar · plusieurs établissements pour un même patron (migration 043).
// Appelée par l'application avec la session du PDG :
//   switch { bar }            → session du compte PDG d'un autre bar du groupe (sans mot de passe)
//   add    { name, city, pin } → nouvel établissement rattaché au groupe (compte PDG sans e-mail réelle)
//   link   { code, pin }       → relie un bar existant, avec la preuve qu'on en est le PDG (son PIN)
// Toutes les vérifications de droits sont dans la base (gb_private.group_caller et suivantes).
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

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
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
const fail = (msg: string, status = 400) => json({ error: msg }, status);
const pinOk = (p: unknown) => typeof p === "string" && /^[0-9]{4,6}$/.test(p);
function randomSecret(n = 32) {
  const b = new Uint8Array(n); crypto.getRandomValues(b);
  return btoa(String.fromCharCode(...b)).replace(/[^a-zA-Z0-9]/g, "").slice(0, n) + "Aa1!";
}

// Même méthode que gesco-admin : lien magique généré côté serveur, jamais envoyé, échangé aussitôt contre une session
async function sessionFor(userId: string, publicKey: string) {
  const { data: u, error: e1 } = await admin.auth.admin.getUserById(userId);
  if (e1 || !u?.user?.email) throw new Error("Compte introuvable.");
  const { data: link, error: e2 } = await admin.auth.admin.generateLink({ type: "magiclink", email: u.user.email });
  if (e2 || !link?.properties?.hashed_token) throw new Error("Connexion impossible pour le moment.");
  const pub = createClient(URL, publicKey, { auth: { persistSession: false, autoRefreshToken: false } });
  let r = await pub.auth.verifyOtp({ type: "magiclink", token_hash: link.properties.hashed_token });
  if (r.error) r = await pub.auth.verifyOtp({ type: "email", token_hash: link.properties.hashed_token });
  if (r.error || !r.data.session) throw new Error("Connexion impossible pour le moment.");
  return { access_token: r.data.session.access_token, refresh_token: r.data.session.refresh_token };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return fail("Méthode non autorisée.", 405);
  const publicKey = req.headers.get("apikey") ?? pickKey("SUPABASE_ANON_KEY", "SUPABASE_PUBLISHABLE_KEYS") ?? "";
  const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (jwt.length < 20) return fail("Session expirée. Reconnectez-vous.", 401);
  const { data: me, error: e0 } = await admin.auth.getUser(jwt);
  if (e0 || !me?.user) return fail("Session expirée. Reconnectez-vous.", 401);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return fail("Requête invalide."); }

  try {
    switch (body.action) {
      case "switch": {
        const { data, error } = await admin.rpc("gb_admin_group_target", { p_user: me.user.id, p_bar: String(body.bar ?? "") });
        if (error) return fail(error.message, 403);
        return json({ ...(await sessionFor(data.user_id, publicKey)), nom: data.nom });
      }
      case "add": {
        const name = String(body.name ?? "").trim(), city = String(body.city ?? "").trim(), pin = String(body.pin ?? "");
        if (!name) return fail("Indiquez le nom du nouvel établissement.");
        if (!pinOk(pin)) return fail("Le PIN doit contenir 4 à 6 chiffres.");
        // Vérifie les droits avant de créer quoi que ce soit
        const { data: cl } = await admin.rpc("gb_admin_caller", { p_user: me.user.id });
        if (!cl || cl.role !== "pdg") return fail("Réservé au PDG.", 403);
        const { data: u, error } = await admin.auth.admin.createUser({
          email: `${crypto.randomUUID()}@staff.gescobar.app`, password: randomSecret(), email_confirm: true,
          user_metadata: { pdg_de_groupe: true },
        });
        if (error || !u.user) return fail("Création impossible : " + (error?.message ?? ""));
        const { data, error: e2 } = await admin.rpc("gb_admin_group_new_bar", { p_user: me.user.id, p_new_user: u.user.id, p_name: name, p_city: city, p_pin: pin });
        if (e2) { await admin.auth.admin.deleteUser(u.user.id); return fail(e2.message, 403); }
        return json({ ok: true, bar_id: data.bar_id, code: data.code });
      }
      case "link": {
        const code = String(body.code ?? "").trim().toUpperCase(), pin = String(body.pin ?? "");
        if (!/^[A-Z0-9]{4,10}$/.test(code)) return fail("Code du bar invalide.");
        if (!pinOk(pin)) return fail("Le PIN doit contenir 4 à 6 chiffres.");
        const { data: t, error: e1 } = await admin.rpc("gb_admin_bar_pdg", { p_code: code });
        if (e1) return fail(e1.message);
        if (!t) return fail("Aucun bar ne correspond à ce code.", 404);
        // Preuve de propriété : le PIN du PDG de ce bar (mêmes protections que la connexion : 5 essais puis blocage)
        const { data: ck, error: e2 } = await admin.rpc("gb_admin_check_pin", { p_code: code, p_staff: t.staff_id, p_pin: pin });
        if (e2) return fail(e2.message);
        if (!ck?.ok) return fail(ck?.error ?? "PIN incorrect.", 401);
        const { data, error: e3 } = await admin.rpc("gb_admin_group_link", { p_user: me.user.id, p_bar: t.bar_id });
        if (e3) return fail(e3.message, 403);
        return json({ ok: true, ...data });
      }
      default: return fail("Action inconnue.");
    }
  } catch (e) {
    console.error("groupe", String(e));
    return fail((e as Error).message || "Erreur du serveur.", 500);
  }
});
