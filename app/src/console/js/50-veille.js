/* Verrouillage après 1 minute d'inactivité : mot de passe à retaper */
let lastAct = Date.now();
["pointerdown", "keydown", "touchstart", "wheel", "scroll"].forEach(ev => addEventListener(ev, () => { if (V.view === "app") lastAct = Date.now(); }, { passive: true, capture: true }));
const lockIfIdle = auto => { if (V.view === "app" && Date.now() - lastAct > 60000) { V.view = "relock"; V.panel = null; V.sheet = null; V.qp = null; V.err = ""; V.lk = ""; V.lkMode = ""; render(); if (auto && bio() && qpin()) setTimeout(A.bio, 350); } };
setInterval(lockIfIdle, 5000);
async function loadMsgs(id) { const { data } = await sb.from("support_messages").select("*").eq("thread_id", id).order("id"); if (V.thr === id) V.msgs = data || []; }
/* Nouvelles demandes d'assistance : vérification toutes les 30 s + signal sonore */
let supSeen = null;
setInterval(async () => { if (V.view !== "app" || document.visibilityState !== "visible") return;
  try { const sup = await rpc("gb_pf_support_list"), n = sup.filter(supNew).length, sig = sup.map(t => t.id + t.last_msg_at).join();
    if (sig === (V.data.sup || []).map(t => t.id + t.last_msg_at).join()) return;
    V.data.sup = sup; if (V.thr) await loadMsgs(V.thr);
    if (supSeen != null && n > supSeen) { toast("Nouvelle demande d’assistance transmise par l’IA."); try { const c = new AudioContext(), o = c.createOscillator(), g = c.createGain(); o.connect(g); g.connect(c.destination); o.frequency.value = 880; g.gain.setValueAtTime(.15, c.currentTime); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + .5); o.start(); o.stop(c.currentTime + .5); } catch (e) {} }
    supSeen = n; if (!V.busy) render(); } catch (e) {} }, 30000); document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") lockIfIdle(true); });
A.unlock = () => run(async () => { V.err = ""; const { error } = await sb.auth.signInWithPassword({ email: V.me, password: val("pw") });
  if (error) { V.err = "Mot de passe incorrect."; return; } const p = lsGet(QK); if (p && p.u === V.me) { p.n = 0; lsSet(QK, p); }
  V.view = "app"; V.lkMode = ""; lastAct = Date.now(); if (V.loadP) { await V.loadP; V.loadP = null; } await loadAll(); offerQp(); });
V.view = "loading"; render(); boot();
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("/sw.js").catch(() => {});
