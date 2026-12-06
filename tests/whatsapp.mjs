// Agent WhatsApp (supabase/functions/gesco-whatsapp/agent.js), sans réseau ni base.
// Lancement : node tests/whatsapp.mjs
import { extraire, pourWhatsApp, repli, codeLiaison, corpsModele, lireJSON, MODELES } from "../supabase/functions/gesco-whatsapp/agent.js";

let ko = 0;
const ok = (c, m) => { if (c) console.log("✔ " + m); else { ko++; console.log("✘ " + m); } };

const meta = { object: "whatsapp_business_account", entry: [{ id: "WABA", changes: [
  { field: "messages", value: { messaging_product: "whatsapp", metadata: { phone_number_id: "1" },
    contacts: [{ wa_id: "237699000111", profile: { name: "Paul" } }],
    messages: [{ from: "237699000111", id: "wamid.A", type: "text", text: { body: "Ventes d'aujourd'hui ?" } },
      { from: "237699000111", id: "wamid.B", type: "audio", audio: { id: "x" } },
      { from: "237699000111", id: "wamid.C", type: "interactive", interactive: { button_reply: { title: "Oui" } } }] } },
  { field: "messages", value: { statuses: [{ id: "wamid.Z", status: "delivered" }] } },
  { field: "smb_message_echoes", value: { message_echoes: [{ from: "237673383951", to: "237699000222", id: "wamid.E", type: "text", text: { body: "Bonjour, ici Dylan" } }] } }] }] };
const x = extraire(meta);
ok(x.messages.length === 3 && x.messages[0].texte === "Ventes d'aujourd'hui ?" && x.messages[0].nom === "Paul", "message texte et nom du contact lus");
ok(x.messages[1].type === "audio" && x.messages[1].texte === null && x.messages[2].texte === "Oui", "note vocale sans texte ; réponse à un bouton lue");
ok(x.echos.length === 1 && x.echos[0].to === "237699000222" && x.echos[0].texte === "Bonjour, ici Dylan", "réponse de BISMO depuis son téléphone reconnue (pause de l'agent)");
ok(extraire(null).messages.length === 0 && extraire({ entry: [{ changes: [{ field: "messages", value: { statuses: [{}] } }] }] }).messages.length === 0, "accusés de réception et notifications vides ignorés");

ok(pourWhatsApp("## Bilan\n**Ventes** : 12 000 FCFA\n- Castel\n\n\n\nFin") === "Bilan\n*Ventes* : 12 000 FCFA\n• Castel\n\nFin", "markdown converti en mise en forme WhatsApp");
ok(pourWhatsApp("mot ".repeat(1000), 100).length <= 100 && pourWhatsApp("mot ".repeat(1000), 100).endsWith("…"), "message trop long coupé proprement");

const snap = { heure: "21:15", bar: { nom: "Le Manguier", aujourdhui: 87500, tickets_jour: 41, mois: 1250000, chez_serveuses: 7200 },
  a_commander: [{ nom: "Castel", conseil_qte: 48 }, { nom: "Guinness", conseil_qte: 24 }], controle_14_jours: { anomalies: [{ texte: "Clôture : il manque 3 500 FCFA dans la caisse." }] } };
const r = repli(snap);
ok(/Le Manguier/.test(r) && /87 500 FCFA/.test(r) && /41 ticket/.test(r) && /1 250 000 FCFA/.test(r) && /Castel \(48\)/.test(r) && /il manque 3 500/.test(r), "réponse de secours avec les chiffres clés");
ok(/Ventes du jour : 0 FCFA/.test(repli({})), "réponse de secours sans données");

ok(codeLiaison("GESCO 123456") === "123456" && codeLiaison(" gesco-654321 ") === "654321" && codeLiaison("gesco 12345") === null && codeLiaison("bonjour gesco 123456") === null, "code de liaison reconnu seulement seul");

const c = corpsModele("237699000111", "gesco_alerte", ["Le Manguier", "Clôture : il manque 3 500 FCFA.", ""]);
ok(c.template.name === "gesco_alerte" && c.template.language.code === "fr" && c.template.components[0].parameters.length === 3 && c.template.components[0].parameters[2].text === "-", "envoi d'un modèle : paramètres jamais vides");
for (const m of MODELES) {
  const t = m.components[0].text, n = (t.match(/\{\{\d\}\}/g) || []).length;
  ok(m.category === "UTILITY" && n === m.components[0].example.body_text[0].length && !/\n/.test(t), `modèle ${m.name} : ${n} paramètre(s) avec exemples, catégorie utilité`);
}
ok(lireJSON('Voici : {"reponse": "Bonjour", "humain": true}').humain === true && lireJSON("pas de json") === null && lireJSON('{"reponse": ""}') === null, "réponse JSON de l'IA lue avec prudence");

console.log(ko ? `\n${ko} échec(s).` : "\nAgent WhatsApp : tout est juste.");
process.exit(ko ? 1 : 0);
