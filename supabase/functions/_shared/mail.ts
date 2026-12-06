// GesCo Bar · envoi des e-mails, partagé par les fonctions edge (gesco-factures, gesco-rapport).
// Resend si un domaine d'envoi est vérifié (secret RESEND_API_KEY, adresse d'expédition INVOICE_FROM),
// sinon Gmail (secrets GMAIL_APP_PASSWORD et GMAIL_USER, SMTP chiffré port 465 ; SMTP_HOST / SMTP_PORT modifiables).
// Les secrets sont saisis par l'éditeur dans Supabase ; ils ne passent jamais par le code ni par le dépôt.

export type Attachment = { filename: string; content: Uint8Array; type: string };
export type Mail = { to: string[]; subject: string; html: string; fromName: string; replyTo?: string; attachments?: Attachment[] };

const enc = new TextEncoder();
export const b64 = (u: Uint8Array) => { let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
const b64u = (s: string) => b64(enc.encode(s));
const wrap76 = (s: string) => s.replace(/.{1,76}/g, "$&\r\n");

const resendKey = () => Deno.env.get("RESEND_API_KEY") ?? "";
const gmailPass = () => (Deno.env.get("GMAIL_APP_PASSWORD") ?? "").replace(/\s+/g, "");
const gmailUser = () => Deno.env.get("GMAIL_USER") ?? "biyongsimonsteve@gmail.com";

/** Un moyen d'envoi est-il configuré ? (sinon les documents restent disponibles dans l'application) */
export const mailReady = () => !!(resendKey() || gmailPass());

/** Ouvre la connexion SMTP chiffrée ; `cmd` envoie une ligne et vérifie le code de réponse attendu. */
export async function smtpOpen() {
  const conn = await Promise.race([Deno.connectTls({ hostname: Deno.env.get("SMTP_HOST") ?? "smtp.gmail.com", port: Number(Deno.env.get("SMTP_PORT") ?? 465) }),
    new Promise<never>((_, no) => setTimeout(() => no(new Error("SMTP : délai de connexion dépassé")), 10000))]);
  const dec = new TextDecoder(); let buf = "";
  const writeAll = async (u: Uint8Array) => { let o = 0; while (o < u.length) o += await conn.write(u.subarray(o)); }; // write() peut n'écrire qu'une partie
  const read = async () => { // une réponse complète : lignes « 250- » puis « 250 »
    for (;;) {
      const L = buf.split("\r\n");
      for (let i = 0; i < L.length - 1; i++) if (/^\d{3} /.test(L[i])) { buf = L.slice(i + 1).join("\r\n"); return L.slice(0, i + 1).join("\n"); }
      const chunk = new Uint8Array(4096); const n = await conn.read(chunk); if (n === null) throw new Error("SMTP : connexion fermée");
      buf += dec.decode(chunk.subarray(0, n));
    }
  };
  const cmd = async (line: string | null, ok: string, hide = false) => {
    if (line !== null) await writeAll(enc.encode(line + "\r\n"));
    const r = await read(); if (!r.split("\n").pop()!.startsWith(ok)) throw new Error(hide ? `Gmail a refusé l'identification (${r.slice(0, 3)}) : vérifiez GMAIL_USER et le mot de passe d'application.` : `SMTP : ${r.slice(0, 200)}`); return r;
  };
  return { conn, cmd, writeAll };
}

async function smtpSend(m: Mail) {
  const user = gmailUser(), pass = gmailPass();
  const { conn, cmd, writeAll } = await smtpOpen();
  try {
    await cmd(null, "220"); await cmd("EHLO gescobar-cm.pages.dev", "250");
    await cmd("AUTH LOGIN", "334"); await cmd(btoa(user), "334", true); await cmd(btoa(pass), "235", true);
    await cmd(`MAIL FROM:<${user}>`, "250"); for (const t of m.to) await cmd(`RCPT TO:<${t}>`, "25");
    await cmd("DATA", "354");
    const bd = "gesco" + crypto.randomUUID().replace(/-/g, "");
    const head = [`From: =?UTF-8?B?${b64u(m.fromName)}?= <${user}>`, `To: ${m.to.join(", ")}`];
    if (m.replyTo) head.push(`Reply-To: ${m.replyTo}`);
    head.push(`Subject: =?UTF-8?B?${b64u(m.subject)}?=`, `Date: ${new Date().toUTCString()}`, `Message-ID: <${crypto.randomUUID()}@gescobar-cm.pages.dev>`,
      "MIME-Version: 1.0", `Content-Type: multipart/mixed; boundary="${bd}"`);
    const body = [`--${bd}`, "Content-Type: text/html; charset=UTF-8", "Content-Transfer-Encoding: base64", "", wrap76(b64u(m.html))];
    for (const a of m.attachments ?? [])
      body.push(`--${bd}`, `Content-Type: ${a.type}; name="${a.filename}"`, "Content-Transfer-Encoding: base64", `Content-Disposition: attachment; filename="${a.filename}"`, "", wrap76(b64(a.content)));
    body.push(`--${bd}--`);
    await writeAll(enc.encode(head.join("\r\n") + "\r\n\r\n" + body.join("\r\n") + "\r\n"));
    await cmd(".", "250"); await cmd("QUIT", "221").catch(() => {});
  } finally { try { conn.close(); } catch { /* déjà fermée */ } }
}

/** Envoie l'e-mail par Resend si configuré, sinon par Gmail. Renvoie le moyen utilisé ; lève une erreur lisible en cas d'échec. */
export async function sendMail(m: Mail): Promise<"resend" | "gmail"> {
  if (!m.to.length) throw new Error("aucun destinataire");
  const KEY = resendKey();
  if (!KEY) {
    if (!gmailPass()) throw new Error("Clé d'envoi des e-mails non configurée");
    await smtpSend(m); return "gmail";
  }
  const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: "Bearer " + KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ from: Deno.env.get("INVOICE_FROM") ?? "GesCo Bar <factures@biyongsimon.com>", to: m.to, reply_to: m.replyTo,
      subject: m.subject, html: m.html, attachments: (m.attachments ?? []).map(a => ({ filename: a.filename, content: b64(a.content) })) }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`e-mail refusé (${r.status}) : ${j?.message ?? ""}`);
  return "resend";
}
