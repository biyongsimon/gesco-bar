/* ═══════════════ Rendu : composants ═══════════════ */
function kpi(l, v, cls, extra) { return `<div class="kpi ${cls || ""}"><div class="l">${l}</div><div class="v">${v}</div>${extra ? `<div class="mu">${extra}</div>` : ""}</div>`; }
function statusPill(t) {
  if (t.status === "draft") return `<span class="pill">Brouillon</span>`;
  if (t.status === "sent") return t.cancel_requested ? `<span class="pill bad">Annulation demandée</span>` : `<span class="pill brand">Envoyé</span>`;
  if (t.status === "cashed") return t.pay_method === "momo" ? `<span class="pill amber">MoMo à confirmer</span>` : t.pay_method === "credit" ? `<span class="pill amber">Ardoise à valider</span>` : `<span class="pill amber">Espèces à remettre</span>`;
  if (t.status === "paid" && t.pay_method === "credit") return `<span class="pill ok">Ardoise ✓</span>`;
  if (t.status === "paid") return t.change_status === "pending" ? `<span class="pill warn">Reliquat à rendre</span>` : `<span class="pill ok">Payé ✓</span>`;
  return `<span class="pill">Annulé</span>`;
}
function lines(t) { return `<div class="lines">${t.items.map(i => `<div class="ln"><span>${i.qty} × ${esc(prodName(i.product_id))}</span><span class="num">${F(i.qty * i.unit_price)}</span></div>`).join("") || '<span class="mu">Aucune boisson.</span>'}</div>`; }
function changeBlock(t) {
  if (!t.change_due || t.change_status === "none") return t.received != null && t.pay_method === "cash" ? `<div class="mu">Reçu du client : ${F(t.received)} (compte exact)</div>` : "";
  const head = `<div class="ln between"><span>Reçu du client</span><b class="num">${F(t.received)}</b></div>`;
  if (t.change_status === "pending") return `<div class="note warn">${head}<div class="between"><span>Reliquat à rendre</span><b class="num">${F(t.change_due)}</b></div><div>${t.status === "paid" ? "La caisse doit remettre la monnaie ou un bon." : "Remettez l’argent à la caisse : elle rendra la monnaie ou un bon."}</div></div>`;
  if (t.change_status === "given") return `<div class="note ok">${head}<div class="between"><span>Monnaie remise par la caisse</span><b class="num">${F(t.change_due)}</b></div><div>Rendez-la au client.</div></div>`;
  const v = S.vouchers.find(x => x.id === t.voucher_id);
  return `<div class="note info">${head}<div class="between"><span>Bon de reliquat ${v ? esc(v.number) : ""}</span><b class="num">${F(t.change_due)}</b></div>
    ${v ? `<div class="row" style="margin-top:6px"><span>Code : <b class="num">${esc(v.code)}</b></span><button class="btn soft sm" data-a="showV" data-v="${v.id}">Voir le bon</button></div>` : ""}</div>`;
}
/* ── Photothèque des boissons : photos détourées (dossier produits/) et bouteilles dessinées pour le reste ── */
// [clé, nom, catégorie, mots repérés dans le nom du produit, photo disponible, forme, couleur]
const CATALOG = [
  ["castel", "Castel Beer 65 cl", "Bières", ["castel"], 1], ["33-export", "33 Export", "Bières", ["33 export", "33"], 1], ["mutzig", "Mützig", "Bières", ["mutzig", "mützig"], 1],
  ["doppel-munich", "Doppel Munich", "Bières", ["doppel"], 1], ["heineken", "Heineken", "Bières", ["heineken"], 1], ["orijin", "Orijin", "Bières", ["orijin"], 1],
  ["guinness-grande", "Grande Guinness 65 cl", "Bières", ["guinness", "guiness", "grande guinness", "guinness grande", "guinness 65"], 1],
  ["guinness-petite", "Petite Guinness 33 cl", "Bières", ["petite guinness", "guinness petite", "guinness 33", "guinness 33cl"], 1],
  ["beaufort-light", "Beaufort Light", "Bières", ["beaufort light"], 1], ["beaufort", "Beaufort Lager", "Bières", ["beaufort", "beaufort ordinaire", "beaufort lager"], 1],
  ["isenbeck", "Isenbeck", "Bières", ["isenbeck", "isembeck"], 1], ["kadji", "Kadji Beer", "Bières", ["kadji"], 1],
  ["booster-whisky-cola", "Booster Whisky Cola", "Bières", ["booster whisky", "whisky cola"], 1], ["booster-mangue-orange", "Booster Mangue Orange", "Bières", ["booster mangue", "mangue orange"], 1],
  ["booster-gin-tonic", "Booster Gin Tonic", "Bières", ["booster gin", "gin tonic"], 1],
  ["malta", "Malta Guinness", "Sucreries", ["malta", "malta guinness"], 1],
  ["top-orange", "Top Orange", "Sucreries", ["top orange"], 1], ["top-pamplemousse", "Top Pamplemousse", "Sucreries", ["top pamplemousse", "top pample"], 1],
  ["top-ananas", "Top Ananas", "Sucreries", ["top ananas"], 1], ["top-grenadine", "Top Grenadine", "Sucreries", ["top grenadine"], 1],
  ["coca-cola", "Coca-Cola", "Sucreries", ["coca"], 1], ["world-cola", "World Cola", "Sucreries", ["world cola"], 1], ["vimto", "Vimto", "Sucreries", ["vimto"], 1],
  ["orangina", "Orangina", "Sucreries", ["orangina"], 1], ["djino", "D’jino Cocktail", "Jus", ["djino", "d’jino", "d'jino", "d jino"], 1],
  ["fanta", "Fanta Orange", "Sucreries", ["fanta"], 1], ["sprite", "Sprite", "Sucreries", ["sprite"], 0, "pet", "#2a9d4a"],
  ["planet-orange", "Planet Orange", "Sucreries", ["planet", "planete", "planète", "planet orange", "planete orange"], 1],
  ["planet-ananas", "Planet Ananas", "Sucreries", ["planet ananas", "planete ananas"], 1], ["planet-pomme", "Planet Pomme", "Sucreries", ["planet pomme", "planete pomme"], 1],
  ["planet-cocktail", "Planet Cocktail", "Sucreries", ["planet cocktail", "planete cocktail"], 1],
  ["tangui", "Tangui", "Eaux", ["tangui"], 1], ["supermont", "Supermont", "Eaux", ["supermont"], 1],
  ["opur", "Opur", "Eaux", ["opur"], 1], ["vitale", "Eau Vitale", "Eaux", ["vitale", "eau vitale"], 1],
  ["grants", "Grant’s", "Spiritueux", ["grant's", "grants", "grant"], 1], ["ballantines", "Ballantine’s", "Spiritueux", ["ballantine's", "ballantines", "ballantine"], 1],
  ["chivas", "Chivas Regal 12 ans", "Spiritueux", ["chivas"], 1], ["johnnie-walker-black", "Johnnie Walker Black Label", "Spiritueux", ["black label", "johnnie walker", "johnny walker"], 1],
  ["jack-daniels", "Jack Daniel’s", "Spiritueux", ["jack daniel's", "jack daniels", "jack"], 1], ["absolut", "Absolut Vodka", "Spiritueux", ["absolut"], 1],
  ["martini-rosso", "Martini Rosso", "Liqueurs", ["martini", "martini rosso", "martini rouge"], 1], ["martini-bianco", "Martini Bianco", "Liqueurs", ["martini bianco", "martini blanc"], 1],
  ["martini-rosato", "Martini Rosato", "Liqueurs", ["martini rosato", "martini rose"], 1], ["martini-extra-dry", "Martini Extra Dry", "Liqueurs", ["martini extra dry", "martini dry"], 1],
  ["martini-fiero", "Martini Fiero", "Liqueurs", ["martini fiero"], 1],
  ["castillo-rouge", "Castillo de Ferrer rouge", "Vins rouges", ["castillo", "castillo rouge", "castillo de ferrer", "castillo de ferrer rouge"], 1],
  ["castillo-blanc", "Castillo de Ferrer blanc", "Vins blancs", ["castillo blanc", "castillo de ferrer blanc"], 1],
  ["castillo-mousseux", "Castillo de Ferrer mousseux", "Champagnes", ["castillo mousseux", "castillo sparkling", "castillo petillant", "castillo de ferrer mousseux"], 1],
  ["bordeaux", "Bordeaux rouge", "Vins rouges", ["bordeaux"], 1],
  // Plats (photos d'assiettes, module Cuisine)
  ["plat-poulet-dg", "Poulet DG", "Cuisine", ["poulet dg"], 1], ["plat-ndole", "Ndolé", "Cuisine", ["ndole"], 1], ["plat-eru", "Eru", "Cuisine", ["eru"], 1],
  ["plat-mbongo-tchobi", "Mbongo tchobi", "Cuisine", ["mbongo", "mbongo tchobi"], 1], ["plat-koki", "Koki", "Cuisine", ["koki"], 1], ["plat-okok", "Okok", "Cuisine", ["okok"], 1],
  ["plat-taro-sauce-jaune", "Taro sauce jaune", "Cuisine", ["taro", "sauce jaune", "achu"], 1], ["plat-poisson-braise", "Poisson braisé", "Cuisine", ["poisson braise", "tilapia braise", "carpe braisee"], 1],
  ["plat-bar-braise", "Bar braisé", "Cuisine", ["bar braise"], 1], ["plat-porc-braise", "Porc braisé", "Cuisine", ["porc braise", "porc"], 1],
  ["plat-poulet-braise", "Poulet braisé", "Cuisine", ["poulet braise", "poulet grille", "poulet roti"], 1], ["plat-soya", "Soya (brochettes)", "Cuisine", ["soya", "suya", "soya brochettes"], 1],
  ["plat-kondre", "Kondre", "Cuisine", ["kondre"], 1], ["plat-sauce-arachide", "Sauce arachide", "Cuisine", ["sauce arachide", "arachide"], 1], ["plat-poisson-frit", "Poisson frit", "Cuisine", ["poisson frit"], 1],
  ["plat-spaghetti-bolognaise", "Spaghetti bolognaise", "Cuisine", ["spaghetti", "spaghettis", "bolognaise"], 1], ["plat-tagliatelles-carbonara", "Tagliatelles à la carbonara", "Cuisine", ["carbonara", "tagliatelle", "tagliatelles"], 1],
  ["plat-gigot-agneau", "Tranches de gigot d’agneau", "Cuisine", ["gigot"], 1], ["plat-cotelettes-agneau", "Côtelettes d’agneau", "Cuisine", ["cotelette", "cotelettes"], 1],
  ["plat-steak-frites", "Steak frites", "Cuisine", ["steak", "steak frites"], 1], ["plat-brochettes-boeuf", "Brochettes de bœuf", "Cuisine", ["brochette", "brochettes", "brochettes de boeuf"], 1],
  ["plat-emince-boeuf", "Émincé de bœuf", "Cuisine", ["emince", "emince de boeuf"], 1], ["plat-ailes-poulet", "Ailes de poulet", "Cuisine", ["ailes de poulet", "ailes", "chicken wings"], 1],
  ["plat-escalope-poulet", "Escalope de poulet panée", "Cuisine", ["escalope", "poulet pane"], 1], ["plat-burger", "Burger maison", "Cuisine", ["burger", "hamburger"], 1],
  ["plat-salade-composee", "Salade composée", "Cuisine", ["salade"], 1], ["plat-omelette", "Omelette garnie", "Cuisine", ["omelette"], 1],
  ["plat-riz-blanc", "Riz blanc", "Cuisine", ["riz", "riz blanc"], 1], ["plat-riz-saute", "Riz sauté", "Cuisine", ["riz saute", "riz cantonais"], 1],
  ["plat-frites-pommes", "Frites de pommes", "Cuisine", ["frites", "frites de pommes", "pommes frites"], 1], ["plat-frites-plantain", "Frites de plantain", "Cuisine", ["frites de plantain", "plantain frit"], 1],
  ["plat-plantain-mur-frit", "Plantain mûr frit", "Cuisine", ["plantain mur frit", "plantain mur", "alloco", "dodo"], 1],
  ["plat-baton-manioc", "Bâton de manioc", "Cuisine", ["baton de manioc", "baton", "bobolo"], 1], ["plat-miondo", "Miondo", "Cuisine", ["miondo"], 1],
  ["plat-pile-pommes", "Pilé pommes", "Cuisine", ["pile pommes", "pile"], 1], ["plat-haricots", "Haricots", "Cuisine", ["haricots", "haricot"], 1]
].map(([k, n, c, kw, ph, sh, col]) => ({ k, n, c, kw, ph: !!ph, sh, col }));
const CAT_BY = Object.fromEntries(CATALOG.map(x => [x.k, x])); CAT_BY.guinness = CAT_BY["guinness-grande"]; CAT_BY.planete = CAT_BY["planet-orange"];
const KW = CATALOG.flatMap(x => x.kw.map(w => [w, x])).sort((a, b) => b[0].length - a[0].length);
const nrm = s => " " + String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’']/g, "'").replace(/[^a-z0-9']+/g, " ").trim() + " ";
const autoCat = name => { const n = nrm(name); const hit = KW.find(([w]) => n.includes(" " + nrm(w).trim() + " ")); return hit ? hit[1] : null; };
const PIMG = /*PIMG*/null;
const photoUrl = k => (PIMG && PIMG[k]) || "/produits/" + k + ".webp";
const userUrl = path => CFG.mode === "demo" || !CFG.url ? path : `${CFG.url}/storage/v1/object/public/produits/${path}`;
// Ce qui s'affiche pour un produit : photo choisie, photo reconnue d'après le nom, sinon bouteille dessinée
function pVis(p) {
  const im = p.image || "";
  if (im.startsWith("c:") && CAT_BY[im.slice(2)]) return { c: CAT_BY[im.slice(2)] };
  if (im && !im.startsWith("c:")) return { url: im.startsWith("data:") ? im : userUrl(im) };
  const c = autoCat(p.name);
  // une photo de plat ne va qu'à un plat (l'ingrédient « Plantain mûr » garde son dessin)
  if (c && c.c === "Cuisine" && p.category !== "Cuisine" && !/plat|portion/.test(p.unit || "")) return { c: null };
  return { c };
}
function pShape(p, c) {
  if (c && c.sh) return [c.sh, c.col];
  const u = unitOf(p) || "", cat = p.category || "", h = [...String(p.name)].reduce((a, x) => (a * 31 + x.charCodeAt(0)) % 360, 11);
  if (/verre/.test(u)) return ["verre", /Vin/.test(cat) ? "#8e1b2e" : "#c98a12"];
  if (/plat|portion/.test(u) || cat === "Cuisine") return ["plat", `hsl(${h} 60% 45%)`];
  if (/canette/.test(u)) return ["canette", `hsl(${h} 65% 45%)`];
  if (/Vins rouges/.test(cat)) return ["vin", "#5c0f1f"]; if (/Vins blancs/.test(cat)) return ["vin", "#c9b458"]; if (/Vins rosés/.test(cat)) return ["vin", "#e48aa0"];
  if (/Champagne/.test(cat)) return ["vin", "#2d3b2a"]; if (/Spiritueux|Liqueur/.test(cat)) return ["spirit", `hsl(${h} 45% 35%)`];
  if (/Eau/.test(cat)) return ["eau", "#2a8fd6"]; if (/Sucreries|Jus/.test(cat)) return ["pet", `hsl(${h} 70% 48%)`];
  return ["biere", "#7a4a12"];
}
const initials = n => { const w = String(n).replace(/\d+\s*(cl|l|ml)\b/gi, "").trim().split(/\s+/).filter(Boolean); return (w.length > 1 ? w[0][0] + w[1][0] : (w[0] || "?").slice(0, 3)).toUpperCase(); };
function drawn(p, c) {
  const [sh, col] = pShape(p, c), t = esc(initials(c ? c.n : p.name)), lab = (y, h) => `<rect x="27" y="${y}" width="46" height="${h}" rx="5" fill="#fff" fill-opacity=".94"/><text x="50" y="${y + h / 2 + 5}" text-anchor="middle" font-family="Bricolage Grotesque,Trebuchet MS,sans-serif" font-weight="800" font-size="${t.length > 2 ? 13 : 16}" fill="${col}">${t}</text>`;
  const shine = `<path d="M35 ${sh === "verre" ? 60 : 92}v70" stroke="#fff" stroke-opacity=".38" stroke-width="5" stroke-linecap="round"/>`;
  const B = {
    biere: `<rect x="41" y="4" width="18" height="9" rx="2.5" fill="#cfd3d1"/><path d="M42 12h16v12c0 12 5 20 9 29 3 7 5 13 5 22v106c0 6-4 10-10 10H38c-6 0-10-4-10-10V75c0-9 2-15 5-22 4-9 9-17 9-29z" fill="${col}"/>${shine}${lab(104, 46)}`,
    biere33: `<rect x="41" y="34" width="18" height="9" rx="2.5" fill="#cfd3d1"/><path d="M42 42h16v10c0 10 6 16 10 24 3 6 4 11 4 18v87c0 6-4 10-10 10H38c-6 0-10-4-10-10V94c0-7 1-12 4-18 4-8 10-14 10-24z" fill="${col}"/>${shine}${lab(116, 40)}`,
    pet: `<rect x="41" y="4" width="18" height="11" rx="2.5" fill="${col}"/><path d="M44 15h12v8c0 7 16 12 16 28v128c0 8-4 12-11 12H39c-7 0-11-4-11-12V51c0-16 16-21 16-28z" fill="${col}" fill-opacity=".88"/>${shine}${lab(84, 40)}`,
    eau: `<rect x="41" y="4" width="18" height="11" rx="2.5" fill="${col}"/><path d="M44 15h12v8c0 7 16 12 16 28v128c0 8-4 12-11 12H39c-7 0-11-4-11-12V51c0-16 16-21 16-28z" fill="#e9f4fc" stroke="${col}" stroke-width="2.5"/><rect x="28" y="86" width="44" height="36" fill="${col}"/><text x="50" y="110" text-anchor="middle" font-family="Bricolage Grotesque,Trebuchet MS,sans-serif" font-weight="800" font-size="${t.length > 2 ? 13 : 16}" fill="#fff">${t}</text>${shine}`,
    canette: `<rect x="30" y="44" width="40" height="146" rx="8" fill="${col}"/><rect x="33" y="40" width="34" height="8" rx="3" fill="#cfd3d1"/>${shine}${lab(100, 42)}`,
    vin: `<rect x="42" y="4" width="16" height="22" rx="2" fill="#2a2a2a"/><path d="M43 24h14v28c0 10 15 15 15 32v100c0 6-4 9-10 9H38c-6 0-10-3-10-9V84c0-17 15-22 15-32z" fill="${col}"/>${shine}${lab(116, 46)}`,
    spirit: `<rect x="40" y="10" width="20" height="16" rx="3" fill="#2a2a2a"/><path d="M42 26h16v14c0 6 16 8 16 20v124c0 6-4 9-10 9H36c-6 0-10-3-10-9V60c0-12 16-14 16-20z" fill="${col}"/>${shine}${lab(104, 52)}`,
    verre: `<path d="M24 46h52l-7 132c0 7-4 11-11 11H42c-7 0-11-4-11-11z" fill="#eef3f1" fill-opacity=".85" stroke="#b9c6c0" stroke-width="2"/><path d="M28 98h44l-4 80c0 6-3 9-9 9H41c-6 0-9-3-9-9z" fill="${col}"/>${shine}`,
    plat: `<ellipse cx="50" cy="150" rx="47" ry="22" fill="#e9ecea"/><ellipse cx="50" cy="146" rx="47" ry="20" fill="#fff"/><ellipse cx="50" cy="143" rx="30" ry="12" fill="${col}"/><circle cx="40" cy="138" r="5" fill="#fff" fill-opacity=".5"/><text x="50" y="112" text-anchor="middle" font-family="Bricolage Grotesque,Trebuchet MS,sans-serif" font-weight="800" font-size="16" fill="${col}">${t}</text>`
  };
  return `<svg viewBox="0 0 100 200" aria-hidden="true">${B[sh] || B.biere}</svg>`;
}
function pImg(p) { const v = pVis(p);
  if (v.url) return `<img src="${esc(v.url)}" alt="" loading="lazy" decoding="async">`;
  if (v.c && v.c.ph) return `<img src="${photoUrl(v.c.k)}" alt="" loading="lazy" decoding="async"${v.c.c === "Cuisine" ? ` class="dish"` : ""}>`;
  return drawn(p, v.c); }

/* ── Prise de commande en cartes : toucher = +1, animation, badge de quantité ── */
function editor(t) {
  const inT = new Map(t.items.map(i => [i.product_id, i.qty])), hmap = new Map(S.holdings.filter(h => h.waitress_id === t.waitress_id).map(h => [h.product_id, h.qty]));
  const q = (V.f["q_" + t.id] || "").toLowerCase().trim(), cat = V.f["cat_" + t.id] || "", counter = isCounter(t);
  const AV = new Map(S.products.map(p => [p.id, dishAvail(p)]));
  const avail = S.products.filter(p => (p.active || inT.has(p.id)) && p.category !== "Ingrédients" && !(AV.get(p.id) && AV.get(p.id).hide && !inT.has(p.id))), allCats = [...new Set(avail.map(p => p.category))];
  const ps = avail.filter(p => (!q || nrm(p.name).includes(nrm(q).trim())) && (!cat || p.category === cat)).sort((a, b) => (AV.get(a.id) && !AV.get(a.id).ok ? 1 : 0) - (AV.get(b.id) && !AV.get(b.id).ok ? 1 : 0));
  const bump = V.bump && V.bump.t === t.id && Date.now() - V.bump.at < 700 ? V.bump : null;
  const card = p => { const n = inT.get(p.id) || 0, h = hmap.get(p.id) || 0, u = unitOf(p), b = bump && bump.p === p.id;
    const av = AV.get(p.id), off = !!(av && !av.ok);
    const info = off ? `<span class="bad-t">${av.hide ? "hors service" : "épuisé"}</span>` : av ? menuDishInfo(av) : isDishP(p) ? "préparé en cuisine" : counter ? `stock ${p.stock}` : h > 0 ? `${h} en main` : h < 0 ? `<span class="warn-t">${-h} à prendre</span>` : "à prendre en caisse";
    return `<div class="pcw"><button type="button" class="pcard ${n ? "on" : ""} ${off ? "off" : ""} ${b && bump.d > 0 ? "bump" : ""} ${b && bump.d < 0 ? "dip" : ""}" data-a="qty" data-t="${t.id}" data-p="${p.id}" data-d="1" ${off ? `aria-disabled="true" aria-label="${esc(av.why)}"` : `aria-label="Ajouter ${esc(p.name)}${n ? `, ${n} dans le ticket` : ""}"`}>${off && !av.hide ? `<i class="pout">Épuisé</i>` : ""}
      <span class="pi">${pImg(p)}</span>${n ? `<i class="pn num">${n}</i>` : ""}${b && bump.d > 0 ? `<i class="fly">+1</i>` : ""}
      <b>${esc(p.name)}</b><span class="pp num">${priceNow(p) !== p.price ? "🌙 " : ""}${F(priceNow(p))}${u ? `<small> / ${esc(u)}</small>` : ""}</span><span class="ps">${info}</span></button>
      ${n ? `<button type="button" class="pcm" data-a="qty" data-t="${t.id}" data-p="${p.id}" data-d="-1" aria-label="Retirer une ${esc(p.name)}">−</button>` : ""}</div>`; };
  const chosen = t.items.map(i => S.products.find(p => p.id === i.product_id)).filter(Boolean);
  const groups = cat || q ? [[cat || "", ps]] : allCats.map(c => [c, ps.filter(p => p.category === c)]).filter(([, l]) => l.length);
  return `<div class="pfind">${avail.length > 8 ? `<label class="psearch">${ico("search")}<input id="q_${t.id}" data-k="q_${t.id}" value="${val("q_" + t.id)}" placeholder="Chercher : castel, top, eau…" autocomplete="off" enterkeyhint="search" aria-label="Chercher une boisson"></label>` : ""}
    ${allCats.length > 1 ? `<div class="catsc" role="group" aria-label="Catégories">${[["", "Tout"], ...allCats.map(c => [c, c])].map(([v, l]) => `<button type="button" data-a="cat" data-t="${t.id}" data-v="${esc(v)}" class="${cat === v ? "on" : ""}" aria-pressed="${cat === v}">${esc(l)}${v && avail.some(p => p.category === v && inT.has(p.id)) ? "<i></i>" : ""}</button>`).join("")}</div>` : ""}</div>
    ${chosen.length ? `<div class="pchosen">${chosen.map(p => `<span class="pch"><span class="pci">${pImg(p)}</span><b class="num">${inT.get(p.id)}×</b> ${esc(p.name)}</span>`).join("")}</div>` : ""}
    ${groups.map(([c, l]) => `${!cat && !q ? `<div class="cat">${esc(c)}${menuOn() && l.some(isDishP) ? ` <span class="catm">· menu du ${esc(MSV_L[menuSvc()].toLowerCase())}</span>` : ""}</div>` : ""}<div class="pgrid">${l.map(card).join("")}</div>`).join("")}
    ${!ps.length ? `<div class="empty">Aucun produit ne correspond.${q ? ` <button class="btn ghost sm" data-a="clrQ" data-t="${t.id}">Effacer la recherche</button>` : ""}</div>` : ""}`;
}
A.clrQ = d => { V.f["q_" + d.t] = ""; render(); };

/* ── Choisir la photo d'un produit (caisse, directeur, PDG) ── */
function vPimg(m) {
  const p = S.products.find(x => x.id === m.p); if (!p) return "";
  const cur = p.image || "", auto = autoCat(p.name), qq = nrm(V.f.pimg_q || "").trim();
  const list = CATALOG.filter(c => !qq || nrm(c.n).includes(qq));
  const tile = (val, label, inner, on) => `<button type="button" class="pt ${on ? "on" : ""}" data-a="pimgSet" data-p="${p.id}" data-v="${esc(val)}" aria-pressed="${on}"><span class="pi">${inner}</span><small>${esc(label)}</small></button>`;
  return `<h2>Photo de « ${esc(p.name)} »</h2>
    <p class="mu" style="margin:0">C’est l’image que les serveuses touchent pour prendre la commande.</p>
    <div class="row"><label class="btn soft grow" for="pimg_file" style="cursor:pointer">${ico("camera")} Prendre ou choisir une photo</label><input id="pimg_file" type="file" accept="image/*" capture="environment" hidden data-p="${p.id}"></div>
    <label class="psearch">${ico("search")}<input id="pimg_q" data-k="pimg_q" value="${val("pimg_q")}" placeholder="Chercher dans la photothèque" autocomplete="off"></label>
    <div class="ptiles">${tile("", auto ? "Automatique" : "Dessin", pImg({ ...p, image: null }), !cur)}
      ${cur && !cur.startsWith("c:") ? tile(cur, "Ma photo", pImg(p), true) : ""}
      ${list.map(c => tile("c:" + c.k, c.n, c.ph ? `<img src="${photoUrl(c.k)}" alt="" loading="lazy">` : drawn(p, c), cur === "c:" + c.k)).join("")}</div>
    <button class="btn ghost" data-a="close">Fermer</button>`;
}
A.pimg = d => { V.f.pimg_q = ""; V.modal = { type: "pimg", p: d.p }; render(); };
A.pimgSet = d => run(async () => { await B.productImage(d.p, d.v || null); V.modal = null; await refresh(); toast(d.v ? "Photo enregistrée." : "Photo automatique selon le nom."); });
// Photo prise par le bar : recadrée et allégée sur le téléphone (WebP 480 px) avant l'envoi
async function shrinkPhoto(file) {
  const bmp = await createImageBitmap(file), s = Math.min(1, 480 / Math.max(bmp.width, bmp.height));
  const cv = document.createElement("canvas"); cv.width = Math.round(bmp.width * s); cv.height = Math.round(bmp.height * s);
  cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height);
  return await new Promise((ok, ko) => cv.toBlob(b => b ? ok(b) : ko(new Error("Photo illisible.")), "image/webp", .82));
}
document.addEventListener("change", e => { const f = e.target; if (f.id !== "pimg_file" || !f.files || !f.files[0]) return;
  const file = f.files[0], pid = f.dataset.p;
  run(async () => { if (!/^image\//.test(file.type)) throw bizErr("Choisissez une image."); if (file.size > 15728640) throw bizErr("Photo trop lourde (15 Mo maximum).");
    const blob = await shrinkPhoto(file), path = await B.uploadProductPhoto(blob); await B.productImage(pid, path); V.modal = null; await refresh(); toast("Photo du produit enregistrée."); }); });
/* ── Réapprovisionnement intelligent : rythme de vente réel → jours restants, quantité conseillée, bon de commande ── */
const packOf = p => { if (+p.pack > 0) return +p.pack; const u = p.unit || "bouteille", n = nrm(p.name), c = p.category || "";
  if (u === "canette") return 24; if (u !== "bouteille") return 1;
  if (/Spiritueux|Liqueur|Vin|Champagne/.test(c)) return 1;
  if (/Eau/.test(c)) return / 1 5 ?l | 1 5l | 1l5 /.test(n) || / 1 5 /.test(n) ? 6 : 12;
  if (/ (25|30|33|35) ?cl /.test(n)) return 24;
  return 12; };
const packName = p => /Bière/.test(p.category || "") ? "casier" : "pack";
const packTxt = (p, q) => { const k = packOf(p); if (k <= 1 || !q) return ""; const n = Math.floor(q / k), r = q % k;
  return (n ? `${n} ${packName(p)}${n > 1 ? "s" : ""} de ${k}` : "") + (r ? `${n ? " + " : ""}${r} bouteille${r > 1 ? "s" : ""}` : ""); };
const REA_LV = [["ok", "Suffisant"], ["sky", "À prévoir"], ["warn", "Bientôt"], ["bad", "Urgent"]];
function reaRows() {
  const d = V.rea && V.rea.data; if (!d) return [];
  return d.items.map(x => ({ ...x, p: S.products.find(p => p.id === x.id) })).filter(x => x.p).map(x => {
    const pk = packOf(x.p), sug = x.conseil > 0 ? Math.ceil(x.conseil / pk) * pk : 0;
    let lvl = x.par_jour > 0 && x.dispo <= 0 ? 3 : x.jours != null && x.jours <= 2 ? 3 : x.jours != null && x.jours <= 5 ? 2 : sug ? 1 : 0;
    if (x.min > 0 && x.dispo < x.min) lvl = Math.max(lvl, x.dispo <= x.min / 2 ? 3 : 2);
    return { ...x, pack: pk, sug, lvl }; }).sort((a, b) => b.lvl - a.lvl || (a.jours ?? 1e9) - (b.jours ?? 1e9) || a.p.name.localeCompare(b.p.name));
}
A.reaLoad = async quiet => { if (!S || !["caisse", "directeur", "pdg"].includes(ROLE())) return; V.rea = V.rea || { days: 7 };
  try { const [r, pos] = await Promise.all([B.rpc("gb_reappro", { p_days: V.rea.days }), B.listPO()]); V.rea.data = r; V.rea.err = ""; V.pos = pos || [];
    V.rea.urgent = reaRows().filter(x => x.lvl === 3).length; V.rea.at = Date.now(); }
  catch (e) { V.rea.err = e.message; }
  if (!quiet || V.tab === "stock") render(); };
A.reaDays = d => { V.rea.days = +d.v; Object.keys(V.f).filter(k => k.startsWith("rq_")).forEach(k => delete V.f[k]); V.rea.data = null; render(); A.reaLoad(); };
A.reaAll = () => { V.rea.all = !V.rea.all; render(); };
A.ruleOpen = d => { V.ruleOpen = d.id; render(); };
A.ruleX = () => { V.ruleOpen = null; render(); };
A.ruleSave = d => run(async () => { const mn = num("rmin_" + d.id), pk = num("rpk_" + d.id);
  await B.rpc("gb_product_rule", { p_id: d.id, p_min: mn && mn > 0 ? mn : null, p_pack: pk && pk > 0 ? pk : null }); V.ruleOpen = null;
  ["rmin_", "rpk_"].forEach(k => delete V.f[k + d.id]); await refresh(); await A.reaLoad(true); toast("Règle enregistrée : elle s’applique au calcul de la commande."); });
const supKey = () => "gesco-sup-" + (S.bar ? S.bar.id : "");
function vReappro() {
  const R = V.rea || {}, rows = reaRows(), d = R.data;
  if (!d) return `<div class="card stack"><h3>Réapprovisionnement intelligent</h3><div class="mu">${R.err ? esc(R.err) : '<span class="spin"></span> Calcul du rythme de vente…'}</div></div>`;
  const need = rows.filter(x => x.sug > 0), shown = R.all ? rows : need, sup = LS.get(supKey(), {});
  const when = j => j == null ? "pas de vente récente" : j < 1 ? "rupture aujourd’hui" : `rupture ${j < 7 ? "vers " + new Date(Date.now() + j * 864e5).toLocaleDateString("fr-FR", { weekday: "long" }) + ` (dans ${Math.round(j)} j)` : `dans ${Math.round(j)} jours`}`;
  const nb = n => (+n).toLocaleString("fr-FR", { maximumFractionDigits: 1 });
  const row = x => { const q = V.f["rq_" + x.id] ?? x.sug;
    return `<div class="rea"><span class="pthumb">${pImg(x.p)}</span><div class="grow" style="min-width:0">
      <div class="between" style="gap:8px"><b>${esc(x.p.name)}</b><span class="pill ${REA_LV[x.lvl][0]}">${REA_LV[x.lvl][1]}</span></div>
      <div class="mu" style="font-size:13px">${nb(x.stock)} en stock${x.en_main ? ` + ${nb(x.en_main)} chez les serveuses` : ""} · ${x.par_jour > 0 ? `≈ ${nb(x.par_jour)} vendue(s) par jour · ${when(x.jours)}` : "pas de vente ces derniers jours"}</div>
      <div class="row" style="margin-top:6px;align-items:center"><label class="f" style="flex:0 1 130px" for="rq_${x.id}">À commander<input id="rq_${x.id}" type="number" inputmode="numeric" min="0" data-k="rq_${x.id}" value="${esc(q)}"></label>
        <span class="mu" style="font-size:12.5px;flex:1 1 120px">${x.sug ? `Conseil : ${x.sug}${packTxt(x.p, x.sug) ? " = " + packTxt(x.p, x.sug) : ""}` : x.pack > 1 ? `${packName(x.p)} de ${x.pack}` : ""}</span></div>
      ${V.ruleOpen === x.id ? `<div class="sub stack" style="margin-top:8px"><b>Règle pour ${esc(x.p.name)}</b>
        <div class="row"><label class="f grow" for="rmin_${x.id}">Toujours garder au moins<input id="rmin_${x.id}" type="number" inputmode="numeric" min="0" data-k="rmin_${x.id}" value="${esc(V.f["rmin_" + x.id] ?? (x.p.reorder_min || ""))}" placeholder="Ex. 24 bouteilles"></label>
        <label class="f grow" for="rpk_${x.id}">Bouteilles par ${packName(x.p)}<input id="rpk_${x.id}" type="number" inputmode="numeric" min="1" data-k="rpk_${x.id}" value="${esc(V.f["rpk_" + x.id] ?? (x.p.pack || packOf(x.p)))}"></label></div>
        <div class="row"><button class="btn ghost sm" data-a="ruleX">Fermer</button><span class="grow"></span><button class="btn sm" data-a="ruleSave" data-id="${x.id}">Enregistrer la règle</button></div></div>`
        : `<button class="lnk" data-a="ruleOpen" data-id="${x.id}" style="padding:4px 0;font-size:13px">${x.p.reorder_min ? `Règle : garder au moins ${x.p.reorder_min}` : "Ajouter une règle (stock minimum, casier)"}</button>`}</div></div>`; };
  return `<div class="card stack" id="rea_card"><div class="between"><h3>Réapprovisionnement intelligent</h3><button class="btn ghost sm" data-a="reaLoad">↻ Recalculer</button></div>
    <p class="mu" style="margin:0">GesCo calcule le rythme de vente réel de chaque boisson (${nb(d.fenetre)} derniers jours), le stock du comptoir et celui des serveuses, puis propose quoi commander pour tenir ${d.jours_couverts} jours. Les quantités sont arrondies au casier ou au pack.</p>
    <div class="catsc" role="group" aria-label="Durée à couvrir">${[3, 7, 14].map(n => `<button type="button" data-a="reaDays" data-v="${n}" class="${d.jours_couverts === n ? "on" : ""}">Tenir ${n} jours</button>`).join("")}</div>
    ${need.length ? `<div class="note ${need.some(x => x.lvl === 3) ? "bad" : "warn"}"><b>${need.length} produit(s) à commander</b>${need.filter(x => x.lvl === 3).length ? ` · dont ${need.filter(x => x.lvl === 3).length} urgent(s)` : ""}</div>`
      : `<div class="note ok">Le stock suffit pour ${d.jours_couverts} jours au rythme actuel. 👍</div>`}
    <div class="list">${shown.map(row).join("") || ""}</div>
    <button class="btn ghost sm" data-a="reaAll">${R.all ? "Ne montrer que les produits à commander" : `Voir tous les produits (${rows.length})`}</button>
    <div class="sub stack"><b>Bon de commande</b>
      <div class="row"><label class="f grow" for="po_sup">Fournisseur (dépôt)<input id="po_sup" data-k="po_sup" value="${esc(V.f.po_sup ?? sup.n ?? "")}" placeholder="Ex. Dépôt Ngousso"></label>
      <label class="f grow" for="po_tel">WhatsApp du fournisseur<input id="po_tel" type="tel" inputmode="tel" data-k="po_tel" value="${esc(V.f.po_tel ?? sup.t ?? "")}" placeholder="6XX XX XX XX"></label></div>
      <button class="btn" data-a="poCreate">Créer le bon de commande</button>
      <p class="mu" style="margin:0">Le bon est enregistré, puis envoyé au fournisseur sur WhatsApp. À la livraison, touchez « Livraison reçue » : le stock se met à jour tout seul.</p></div></div>
    ${vPOs()}`;
}
const PO_ST = { envoye: ["warn", "Envoyé"], recu: ["ok", "Reçu"], annule: ["", "Annulé"] };
function poText(po) {
  const lines = (po.items || []).map(i => { const p = S.products.find(x => x.id === i.p) || { name: i.n, category: "" }, pt = packTxt(p, i.q); return `• ${i.n} : ${i.q}${pt ? ` (${pt})` : ""}`; });
  return `Bonjour${po.supplier ? " " + po.supplier : ""}, voici le bon de commande N°${po.number} de ${S.bar.name}${S.bar.city ? " (" + S.bar.city + ")" : ""} :\n${lines.join("\n")}\n${opt("f_vides") && (po.empties || []).length ? `\nVides rendus : ${po.empties.map(x => `${x.q} ${x.n}`).join(", ")}` : ""}\nMerci de nous confirmer la livraison.`;
}
const waLink = (tel, txt) => { let t = String(tel || "").replace(/\D/g, ""); if (/^6\d{8}$/.test(t)) t = "237" + t; return `https://wa.me/${t}?text=${encodeURIComponent(txt)}`; };
