/* ═══════════════ Poste caisse : grand écran d'ordinateur ═══════════════ */
const DESK_MQ = window.matchMedia ? matchMedia("(min-width:900px)") : { matches: false };
const desk = () => !!DESK_MQ.matches;
try { DESK_MQ.addEventListener("change", () => { if (V.screen === "app") render(); }); } catch (e) {}
/* ═══════════════ Impression en caisse : addition, reçu, bon de reliquat (imprimante thermique 58 mm) ═══════════════
   C'est la caissière qui imprime : elle remet le papier à la serveuse, qui le donne au client. Disponible dans toutes les formules.
   3 façons : Bluetooth direct (Chrome Android / ordinateur, imprimante « BLE »), appli RawBT (Android, toutes imprimantes Bluetooth),
   impression du système (imprimante installée sur le téléphone ou l'ordinateur). Le choix est gardé sur l'appareil. */
const PR_W = 32, prMode = () => LS.get("gesco-printer", "") || ("bluetooth" in navigator ? "ble" : /Android/.test(navigator.userAgent) ? "rawbt" : "systeme");
const asc = v => String(v ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’‘]/g, "'").replace(/[«»“”]/g, '"').replace(/[  ]/g, " ").replace(/[^\x20-\x7e]/g, "");
const prLine = (l, r) => { l = asc(l); r = asc(r); const w = PR_W - r.length - 1; return (l.length > w ? l.slice(0, w) : l.padEnd(w)) + " " + r; };
function receiptLines(t, kind) {
  const b = S.bar, o = b.opts || {}, items = (t.items || []).filter(i => i.qty > 0), L = [];
  L.push(["c2", asc(b.name).slice(0, 16)]); if (b.city) L.push(["c", asc(b.city)]); if (o.phone) L.push(["c", "Tel. " + asc(o.phone)]); if (b.niu) L.push(["c", "NIU " + asc(b.niu)]);
  L.push(["", "-".repeat(PR_W)]);
  L.push(["b", kind === "recu" ? "RECU" + (t.number ? " N" + t.number : "") : "ADDITION" + (t.number ? " N" + t.number : "")]);
  L.push(["", asc(new Date().toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }))]);
  L.push(["", prLine("Table : " + (t.client_label || ""), "")]); L.push(["", "Serveuse : " + asc(staffName(t.waitress_id))]);
  L.push(["", "-".repeat(PR_W)]);
  items.forEach(i => { L.push(["", asc(prodName(i.product_id)).slice(0, PR_W)]); L.push(["", prLine(`  ${i.qty} x ${Fs(i.unit_price)}`, Fs(i.qty * i.unit_price))]); });
  L.push(["", "-".repeat(PR_W)]); L.push(["b2", prLine("TOTAL", Fs(t.total) + " F").slice(-PR_W)]);
  if (kind === "recu" && t.pay_method) { L.push(["", prLine("Paye par", t.pay_method === "momo" ? "Mobile Money" : t.pay_method === "credit" ? "Ardoise" : "Especes")]);
    if (t.pay_method === "cash" && t.received) { L.push(["", prLine("Recu", Fs(t.received) + " F")]); if (t.change_due) L.push(["", prLine("Monnaie rendue", Fs(t.change_due) + " F")]); } }
  L.push(["", ""]); L.push(["c", kind === "recu" ? "Merci de votre visite !" : "Merci ! A regler a la serveuse."]); L.push(["c", "GesCo Bar"]);
  return L;
}
function escpos(lines) {
  const out = [0x1b, 0x40], push = s => { for (const ch of s) out.push(ch.charCodeAt(0)); out.push(0x0a); };
  lines.forEach(([f, s]) => { out.push(0x1b, 0x61, /c/.test(f) ? 1 : 0); out.push(0x1b, 0x45, /b/.test(f) ? 1 : 0); out.push(0x1d, 0x21, /2/.test(f) ? 0x11 : 0x00); push(s); });
  out.push(0x1b, 0x45, 0, 0x1d, 0x21, 0, 0x1b, 0x61, 0, 0x0a, 0x0a, 0x0a, 0x1d, 0x56, 0x42, 0x00); return new Uint8Array(out);
}
const BLE_SV = ["000018f0-0000-1000-8000-00805f9b34fb", "e7810a71-73ae-499d-8c15-faa9aef0c3f2", "49535343-fe7d-4ae5-8fa9-9fafd205e455", "0000ff00-0000-1000-8000-00805f9b34fb", "0000ae30-0000-1000-8000-00805f9b34fb", "0000ffe0-0000-1000-8000-00805f9b34fb"];
async function bleWrite(bytes) {
  if (!("bluetooth" in navigator)) throw bizErr("Bluetooth direct indisponible sur cet appareil : choisissez « Appli RawBT » ou « Impression du système » dans le menu de l’imprimante.");
  let ch = window.__bleChr;
  if (!ch || !ch.service.device.gatt.connected) {
    const dev = window.__bleDev && !window.__bleDev.gatt.connected ? window.__bleDev : await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: BLE_SV });
    window.__bleDev = dev; const srv = await dev.gatt.connect(); ch = null;
    for (const u of BLE_SV) { try { const s = await srv.getPrimaryService(u); for (const c of await s.getCharacteristics()) if (c.properties.writeWithoutResponse || c.properties.write) { ch = c; break; } } catch (e) {} if (ch) break; }
    if (!ch) throw bizErr("Imprimante non reconnue en Bluetooth direct. Essayez le mode « Appli RawBT » (Android)."); window.__bleChr = ch;
  }
  for (let i = 0; i < bytes.length; i += 100) { const part = bytes.slice(i, i + 100); if (ch.properties.writeWithoutResponse) await ch.writeValueWithoutResponse(part); else await ch.writeValue(part); }
}
function systemPrint(lines) {
  const el = document.createElement("div"); el.className = "receipt printable"; el.style.cssText = "position:fixed;left:-9999px;top:0;font:12px/1.35 ui-monospace,Menlo,Consolas,monospace;white-space:pre;background:#fff;color:#000";
  el.textContent = lines.map(([f, s]) => /c/.test(f) ? " ".repeat(Math.max(0, Math.floor((PR_W - s.length) / 2))) + s : s).join("\n"); document.body.appendChild(el);
  const done = () => { el.remove(); removeEventListener("afterprint", done); }; addEventListener("afterprint", done); window.print(); setTimeout(done, 60000);
}
// Bon de reliquat : la monnaie due au client, avec le code que la caisse vérifie quand il revient
function voucherLines(v) {
  const b = S.bar, L = [];
  L.push(["c2", asc(b.name).slice(0, 16)]); if (b.city) L.push(["c", asc(b.city)]);
  L.push(["", "-".repeat(PR_W)]); L.push(["cb", "BON DE RELIQUAT"]); L.push(["c", "N " + asc(v.number)]);
  L.push(["", asc(new Date(v.issued_at || Date.now()).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }))]);
  L.push(["", "Client : " + asc(v.client_label).slice(0, PR_W - 9)]); L.push(["", "Serveuse : " + asc(staffName(v.waitress_id)).slice(0, PR_W - 11)]);
  L.push(["", "-".repeat(PR_W)]); L.push(["b2", prLine("DU", Fs(v.amount) + " F").slice(-PR_W)]); L.push(["", "-".repeat(PR_W)]);
  L.push(["c", "Code de verification"]); L.push(["c2", asc(v.code)]);
  L.push(["", ""]); L.push(["c", "A presenter en caisse."]); L.push(["c", "Valable une seule fois."]); L.push(["c", "GesCo Bar"]);
  return L;
}
async function printLines(lines, done) {
  const bytes = escpos(lines), m = prMode(); window.__lastPrint = { mode: m, lines, bytes };
  if (m === "ble") { await bleWrite(bytes); return toast(done); }
  if (m === "rawbt") { let s = ""; bytes.forEach(b => s += String.fromCharCode(b)); location.href = "intent:base64," + btoa(s) + "#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;"; return; }
  systemPrint(lines);
}
const printTicket = (t, kind) => printLines(receiptLines(t, kind), kind === "recu" ? "Reçu imprimé." : "Addition imprimée.");
A.prTk = d => run(async () => { const t = S.tickets.find(x => x.id === d.t); if (!t) return; await printTicket(t, d.k || "addition");
  (V.printed || (V.printed = {}))[t.id + (d.k || "addition")] = t.total; render(); });
A.prMode = d => { LS.set("gesco-printer", d.v); if (d.v !== "ble") { window.__bleChr = null; } toast("Imprimante : " + PR_MODES[d.v] + "."); render(); };
const PR_MODES = { ble: "Bluetooth direct", rawbt: "Appli RawBT (Android)", systeme: "Impression du système" };
A.prV = d => run(async () => { const v = S.vouchers.find(x => x.id === d.v) || (V.modal && V.modal.v); if (v) await printLines(voucherLines(v), "Bon de reliquat imprimé."); });
const prBtn = (t, kind) => isCaisse() && t.total > 0 ? `<button class="btn ${kind === "addition" ? "" : "soft "}sm" data-a="prTk" data-t="${t.id}" data-k="${kind}">🖨 ${(V.printed || {})[t.id + kind] === t.total ? "Réimprimer" : "Imprimer"} ${kind === "recu" ? "le reçu" : "l’addition du client"}</button>` : "";
function printCard() {
  if (!isCaisse() && !isPdg()) return ""; const m = prMode();
  return `<div class="card stack"><h3>Imprimante de cet appareil</h3><p class="mu" style="margin:0">Petite imprimante thermique 58 mm (ticket de caisse), sur le poste de la caisse : addition, reçu et bon de reliquat. Le choix vaut pour ce téléphone ou cet ordinateur.</p>
    <div class="segs">${Object.entries(PR_MODES).map(([k, l]) => `<button class="${m === k ? "on" : ""}" data-a="prMode" data-v="${k}" aria-pressed="${m === k}">${l}</button>`).join("")}</div>
    <p class="mu" style="margin:0">${{ ble: "Chrome sur Android ou ordinateur : à la première impression, choisissez l’imprimante dans la liste. Fonctionne avec les imprimantes Bluetooth « BLE ». Pas sur iPhone.",
      rawbt: "Installez l’application gratuite RawBT (Play Store) et associez-y votre imprimante Bluetooth une fois : GesCo lui envoie le ticket. Fonctionne avec presque toutes les imprimantes Bluetooth.",
      systeme: "Utilise l’imprimante installée sur l’appareil (Wi-Fi, USB ou service d’impression Android)." }[m]}</p></div>`;
}

