// GesCo Bar · agent WhatsApp : règles sans réseau ni base (testées par tests/whatsapp.mjs).
// Lecture des notifications de Meta, mise en forme WhatsApp, réponse de secours sans IA, modèles à faire approuver.

const fcfaW = n => Math.round(n || 0).toLocaleString("fr-FR").replace(/[  ]/g, " ") + " FCFA";

// Notification Meta → messages reçus (clients) et « échos » (réponses envoyées par BISMO depuis son téléphone)
export function extraire(payload) {
  const messages = [], echos = [];
  for (const e of payload?.entry ?? []) for (const ch of e?.changes ?? []) {
    const v = ch?.value ?? {};
    if (ch.field === "messages") {
      const noms = new Map((v.contacts ?? []).map(c => [String(c.wa_id ?? ""), c.profile?.name ?? null]));
      for (const m of v.messages ?? []) {
        const type = String(m.type ?? "inconnu");
        const texte = type === "text" ? m.text?.body : type === "button" ? m.button?.text : type === "interactive" ? (m.interactive?.button_reply?.title ?? m.interactive?.list_reply?.title) : null;
        messages.push({ from: String(m.from ?? ""), id: String(m.id ?? ""), type, texte: texte == null ? null : String(texte).slice(0, 2000), nom: noms.get(String(m.from ?? "")) ?? null });
      }
    } else if (ch.field === "smb_message_echoes") {
      for (const m of v.message_echoes ?? []) echos.push({ to: String(m.to ?? ""), id: String(m.id ?? ""), texte: m.text?.body ? String(m.text.body).slice(0, 2000) : `[${m.type ?? "message"}]` });
    }
  }
  return { messages, echos };
}

// Markdown → WhatsApp (*gras*, pas de titres), longueur raisonnable
export function pourWhatsApp(t, max = 1500) {
  let s = String(t ?? "").replace(/\r/g, "").trim();
  s = s.replace(/^#{1,6}\s*/gm, "").replace(/\*\*(.+?)\*\*/g, "*$1*").replace(/__(.+?)__/g, "_$1_").replace(/^[-•]\s+/gm, "• ").replace(/\n{3,}/g, "\n\n");
  if (s.length > max) s = s.slice(0, max - 1).replace(/\s+\S*$/, "") + "…";
  return s;
}

// Réponse de secours (sans IA, ou si l'IA cite un chiffre qui n'existe pas) : les chiffres clés du bar
export function repli(snap) {
  const b = snap?.bar ?? {};
  const l = [`*${b.nom ?? "Votre bar"}* — aujourd'hui à ${snap?.heure ?? "?"}`,
    `• Ventes du jour : ${fcfaW(b.aujourdhui)} (${b.tickets_jour ?? 0} ticket(s))`,
    `• Ce mois-ci : ${fcfaW(b.mois)}`,
    `• Chez les serveuses (pas encore versé) : ${fcfaW(b.chez_serveuses)}`];
  const cmd = (snap?.a_commander ?? []).slice(0, 3);
  if (cmd.length) l.push(`• À commander : ${cmd.map(c => `${c.nom}${c.conseil_qte ? ` (${c.conseil_qte})` : ""}`).join(", ")}`);
  const an = snap?.controle_14_jours?.anomalies ?? [];
  if (an.length) l.push(`• À vérifier : ${an[0].texte}`);
  l.push("Le détail est dans GesCo.");
  return l.join("\n");
}

export const codeLiaison = t => { const m = String(t ?? "").match(/^\s*gesco\s*[-:]?\s*(\d{6})\s*$/i); return m ? m[1] : null; };

// Modèles « utilité » à faire approuver par Meta (envois à l'initiative de GesCo, hors fenêtre de 24 h)
export const MODELES = [
  { name: "gesco_bilan", category: "UTILITY", language: "fr",
    components: [{ type: "BODY", text: "Bonjour, le bilan de la semaine de {{1}} est prêt. {{2}} Le détail est dans GesCo, rubrique Bilan.",
      example: { body_text: [["Le Manguier", "Ventes en hausse de 8 % sur la semaine précédente ; 2 produits à commander avant vendredi."]] } }] },
  { name: "gesco_alerte", category: "UTILITY", language: "fr",
    components: [{ type: "BODY", text: "GesCo, {{1}} : {{2}} Ouvrez GesCo, rubrique Contrôle, pour vérifier.",
      example: { body_text: [["Le Manguier", "Clôture : il manque 3 500 FCFA dans la caisse."]] } }] },
  { name: "gesco_abonnement", category: "UTILITY", language: "fr",
    components: [{ type: "BODY", text: "Bonjour, l'abonnement GesCo de {{1}} se termine le {{2}}. Pour éviter toute coupure, renouvelez-le dans GesCo, rubrique Abonnement. Une question ? Répondez à ce message.",
      example: { body_text: [["Le Manguier", "15/12/2026"]] } }] },
];

// Envoi d'un modèle : corps de la requête à l'API Meta
export function corpsModele(to, name, params) {
  return { messaging_product: "whatsapp", to, type: "template",
    template: { name, language: { code: "fr" }, components: [{ type: "body", parameters: (params ?? []).map(p => ({ type: "text", text: String(p ?? "").slice(0, 1000) || "-" })) }] } };
}

// Réponse JSON de l'IA pour un inconnu : { reponse, humain, prospect }
export function lireJSON(t) {
  const m = String(t ?? "").match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { const o = JSON.parse(m[0]); return o && typeof o.reponse === "string" && o.reponse.trim() ? o : null; } catch { return null; }
}
