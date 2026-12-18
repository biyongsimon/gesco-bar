/* ═══════════════ Cadre commun : rubriques par rôle, menu, recherche ═══════════════ */
const IC = { plus: '<path d="M12 5v14M5 12h14"/>', groupe: '<path d="M3 21V9l6-4 6 4v12"/><path d="M15 21V12l3-2 3 2v9"/><path d="M7 13h4M7 17h4"/><path d="M2 21h20"/>', ctrl:'<path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>', bilan:'<path d="M4 4v15h16"/><path d="M8 15l3-4 3 2 4-6"/><path d="M18.5 2.5l.5 1.5 1.5.5-1.5.5-.5 1.5-.5-1.5-1.5-.5 1.5-.5z"/>', resa: '<path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/>', porte: '<path d="M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17"/><path d="M3 21h18M15 12h.01"/>', ardoise: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3v18M12 8h4M12 12h4M12 16h2"/>', phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  carte: '<path d="M3 18h18"/><path d="M4.5 18a7.5 7.5 0 0 1 15 0"/><path d="M12 10.5V8.5M10 8.5h4"/><path d="M8 15a4 4 0 0 1 2.5-2.6"/>',
  kitchen: '<path d="M5 12h14v6a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z"/><path d="M3 12h18"/><path d="M8.5 8.5c0-1.6 1-1.6 1-3.2M12 8.5c0-1.6 1-1.6 1-3.2M15.5 8.5c0-1.6 1-1.6 1-3.2"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
  service: '<path d="M4 7h16l-1.5 11a2 2 0 0 1-2 1.7H7.5a2 2 0 0 1-2-1.7z"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/>',
  orders: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  stock: '<path d="M3 7l9-4 9 4-9 4z"/><path d="M3 7v10l9 4 9-4V7"/><path d="M12 11v10"/>',
  bon: '<path d="M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4z"/><path d="M14 7v10" stroke-dasharray="2 3"/>',
  sales: '<path d="M5 20V11M11 20V5M17 20v-6M3 20h18"/>',
  rev: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  acc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>',
  team: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M7.5 14h3M13.5 14h3M7.5 17.5h3"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  pay: '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M16 13.5h2"/>',
  log: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  day: '<path d="M12 3v2M5.6 5.6 7 7M3 12h2M19 12h2M17 7l1.4-1.4"/><path d="M7 16a5 5 0 0 1 10 0"/><path d="M3 20h18"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9 7 7M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  check: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h10"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  out: '<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4"/><path d="M10 17l5-5-5-5M15 12H3"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
  dl: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
  left: '<path d="M15 6l-6 6 6 6"/>', right: '<path d="M9 6l6 6-6 6"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h10"/>',
  alert: '<path d="M12 3 2 21h20z"/><path d="M12 10v4M12 17.5v.01"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7M12 17h.01"/>',
  send: '<path d="M4 12 20 4l-6 16-3-7z"/><path d="m11 13 9-9"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'
};
const ico = n => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n] || ""}</svg>`;
const SEC = {
  service: ["Service", "service", "Mes tickets, mes clients, mes bouteilles"],
  direct: ["Commandes", "orders", "Commandes en direct, versements, comptoir et dotations"],
  sup: ["Supervision", "eye", "Commandes prises et servies, équipe du jour"],
  home: ["Accueil", "home", "Vue d’ensemble de votre bar"],
  bilan: ["Bilan", "bilan", "Bilan intelligent de la semaine : ventes, ruptures, écarts, quoi faire"],
  ctrl: ["Contrôle", "ctrl", "Anti-vol : anomalies du bar et score de vigilance de chaque serveuse"],
  groupe: ["Établissements", "groupe", "Tous vos bars sur un écran, et passer de l’un à l’autre"],
  stock: ["Stock", "stock", "Inventaire, approvisionnement, carte des produits"],
  vouch: ["Bons", "bon", "Vérifier et suivre les bons de reliquat"],
  ardoise: ["Ardoise", "ardoise", "Clients qui paient plus tard : soldes, plafonds, remboursements"],
  resa: ["Réservations", "resa", "Tables réservées et minimum de consommation"],
  porte: ["Porte", "porte", "Entrées payantes de la soirée"],
  sales: ["Ventes", "sales", "Ventes du jour par serveuse et par boisson"],
  rev: ["Revenus", "rev", "Revenus mensuels et jour par jour"],
  acc: ["Compta", "acc", "Comptabilité automatique du mois"],
  paie: ["Paie", "pay", "Salaires, primes, retenues et fiches de paie"],
  pres: ["Présences", "check", "Présences, retards, absences et permissions"],
  planning: ["Planning", "cal", "Jours de travail, horaires et repos"],
  team: ["Équipe", "team", "Membres, rôles, codes PIN et installation"],
  day: ["Journée", "day", "Clôture de caisse et rapports"],
  log: ["Journal", "log", "Toutes les actions et les mouvements de stock"],
  settings: ["Réglages", "gear", "Paiements Mobile Money, identité légale et réglages du bar"],
  moi: ["Mon espace", "user", "Pointage, permissions et fiches de paie"],
  qr: ["Paiement QR", "qr", "QR code marchand et paiement par numéro du client"],
  abo: ["Abonnement", "star", "Votre formule GesCo Bar et son paiement"],
  kitchen: ["Cuisine", "kitchen", "Plats à préparer, en préparation et prêts à servir"],
  plats: ["Plats", "kitchen", "Plats commandés et payés aujourd’hui"],
  menu: ["Menu du jour", "carte", "Petit-déjeuner, déjeuner et soir : les plats du jour et les portions restantes"]
};
const NAV = {
  serveuse: ["service", "qr", "planning", "moi"],
  cuisine: ["kitchen", "menu", "planning", "moi"],
  caisse: ["direct", "stock", "vouch", "sales", "day", "planning", "moi"],
  directeur: ["sup", "ctrl", "stock", "pres", "planning", "team", "sales", "bilan", "day", "log", "moi"],
  pdg: ["home", "groupe", "bilan", "ctrl", "paie", "acc", "team", "sales", "rev", "pres", "planning", "day", "log", "abo", "settings"]
};
function barBlock() { if (!S || !S.bar) return null; const b = S.bar; if (b.suspended) return "suspendu";
  if (b.plan && b.plan !== "beta" && b.plan_until) { const lim = new Date(b.plan_until + "T23:59:59"); lim.setDate(lim.getDate() + 3);
    if (lim < Date.now() && !(b.plan_trial_until && new Date(b.plan_trial_until) > Date.now())) return "expire"; } return null; }
const navFor = () => { if (barBlock() === "expire" && isPdg()) return ["abo"]; const n = NAV[ROLE()] || NAV.serveuse;
  let r = [...n]; const ins = (after, k) => { const i = r.indexOf(after); r.splice(i < 0 ? r.length : i + 1, 0, k); };
  if (S && S.bar && S.bar.kitchen_on) { if (ROLE() === "caisse") r.splice(1, 0, "plats"); else if (ROLE() === "directeur") r.splice(1, 0, "kitchen"); }
  if (opt("f_ardoise") && ["caisse", "directeur", "pdg"].includes(ROLE())) ins(ROLE() === "caisse" ? "vouch" : "sales", "ardoise");
  if (opt("f_porte") && ROLE() === "caisse") ins("direct", "porte");
  if (opt("f_vip")) ins({ serveuse: "service", caisse: "direct", directeur: "sup", pdg: "home" }[ROLE()] || "", "resa");
  if (S && S.bar && S.bar.kitchen_on) { const after = { serveuse: "service", caisse: "plats", directeur: "kitchen", pdg: "home" }[ROLE()]; if (after) ins(after, "menu"); }
  return r; };
