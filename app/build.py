"""Assemble GesCo Bar à partir des sources découpées en modules.

Sorties (dossier dist/, à envoyer sur GitHub avec les sources : le CI vérifie qu'il est à jour) :
- dist/web/index.html    page de présentation publique (app/src/site), lue par Google
- dist/web/app/index.html application en ligne (PWA) branchée sur Supabase, publiée par Cloudflare Pages sous /app/
- dist/web/console.html  console éditeur (BISMO Agency)
- dist/web/*             fichiers statiques de app/public (pages légales, icônes, service worker, bibliothèques)
- dist/demo.html         version démo autonome (données locales, sans réseau), publiée comme page Claude
- dist/build-map.json    correspondance lignes générées → fichier source (utilisée par tests/lint.mjs)

Sources :
- app/src/app/index.html      squelette de l'application ; chaque ligne <!--#include chemin--> est remplacée
                              par le contenu du fichier (css/*.css, js/*.js), dans l'ordre écrit
- app/src/console/index.html  squelette de la console, même principe
- app/src/logo.b64            logo BISMO (base64), partagé
- supabase/functions/gesco-factures/render.js  mise en page des reçus, partagée avec le serveur

Lancement : python3 app/build.py   (ou npm run build)
"""
import base64
import hashlib
import json
import pathlib
import re
import shutil

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / "src"
OUT = ROOT.parent / "dist"
# Adresse publique du site (présentation, plan du site, aperçus de partage). À changer ici le jour où le domaine change.
SITE_URL = "https://gescobar-cm.pages.dev"
INCLUDE = re.compile(r"^<!--#include (\S+)-->$")

# Projet Supabase. La clé « publishable » est publique par nature (faite pour le navigateur) ; aucune clé secrète ici.
SUPABASE_URL = "https://tkiuepleshsvptranoik.supabase.co"
SUPABASE_KEY = "sb_publishable_GF4euX-Zbx3Bve-WSkgBWA_u4JoBY6w"
SB_JS = '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>'


def assemble(shell: pathlib.Path):
    """Remplace les lignes <!--#include x--> du squelette par les fichiers. Renvoie (texte, segments).
    segments : [{file, line, from, lines}] → la ligne `from` (1 = première) du texte assemblé est la ligne `line` de `file`."""
    out, segs, n = [], [], 1
    lines = shell.read_text(encoding="utf-8").split("\n")
    for i, ln in enumerate(lines[:-1] if lines[-1] == "" else lines, 1):
        m = INCLUDE.match(ln)
        if not m:
            out.append(ln); segs.append({"file": str(shell.relative_to(ROOT.parent)), "line": i, "from": n, "lines": 1}); n += 1
            continue
        part = shell.parent / m.group(1)
        if not part.is_file():
            raise SystemExit(f"Fichier inclus introuvable : {part} (ligne {i} de {shell})")
        body = part.read_text(encoding="utf-8")
        if not body.endswith("\n"):
            raise SystemExit(f"{part} doit se terminer par un retour à la ligne")
        body_lines = body[:-1].split("\n")
        out.extend(body_lines)
        segs.append({"file": str(part.relative_to(ROOT.parent)), "line": 1, "from": n, "lines": len(body_lines)}); n += len(body_lines)
    return "\n".join(out) + "\n", segs


def build_hash(text: str) -> str:
    return hashlib.sha1(text.encode()).hexdigest()[:8]


LOGO = (SRC / "logo.b64").read_text().strip()

# ── Application ──────────────────────────────────────────────────────────────
APP_RAW, APP_SEGS = assemble(SRC / "app/index.html")
# Modules partagés avec les fonctions serveur : le même fichier sert au serveur et à l'application.
# Chaque repère est remplacé par le fichier, sans ses « export ».
SHARED = {
    "/*FACTURE_RENDER*/": ROOT.parent / "supabase/functions/gesco-factures/render.js",   # mise en page des reçus
    "/*BILAN_JS*/": ROOT.parent / "supabase/functions/gesco-rapport/bilan.js",           # textes du bilan de la semaine
    "/*BON_JS*/": ROOT.parent / "supabase/functions/gesco-bons/lecture.js",              # bon de livraison lu en photo
    "/*VIGILANCE_JS*/": ROOT / "src/regles/vigilance.js",                                 # score de vigilance des serveuses
}
APP = APP_RAW.replace("__LOGO_B64__", LOGO)
for mark, path in SHARED.items():
    code = re.sub(r"^export (async function|function|const) ", r"\1 ", path.read_text(encoding="utf-8"), flags=re.M)
    APP = APP.replace(mark, code)
APP = APP.replace("__BUILD__", build_hash(APP))

live_cfg = '{ mode: /[?&]demo\\b/.test(location.search) ? "demo" : "live", url: %s, key: %s }' % (json.dumps(SUPABASE_URL), json.dumps(SUPABASE_KEY))
live = APP.replace("/*CONFIG*/", live_cfg).replace("<!--SUPABASE-->", SB_JS).replace("<!--VIEWPORT_SIDES-->", "")
head, body = live.split('<div id="app">', 1)
doc = f"""<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#0f5c3c">
<meta name="description" content="GesCo Bar : tickets par serveuse, caisse, stock et reliquats pour les bars et snacks.">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="icon-192.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<style>:root{{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}}</style>
{head.strip()}
</head>
<body>
<div id="app">{body}
<script>
// Mise à jour automatique : dès qu'une nouvelle version est publiée, l'application se recharge toute seule (les tickets non envoyés restent gardés sur le téléphone).
if ("serviceWorker" in navigator && location.protocol === "https:") {{
  const had = !!navigator.serviceWorker.controller; let done = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {{ if (!had || done) return; done = true;
    const go = () => {{ const a = document.activeElement; if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return setTimeout(go, 4000); location.reload(); }}; go(); }});
  navigator.serviceWorker.register("sw.js").then(r => {{ setInterval(() => r.update().catch(() => {{}}), 15 * 60000);
    document.addEventListener("visibilitychange", () => {{ if (document.visibilityState === "visible") r.update().catch(() => {{}}); }}); }}).catch(() => {{}});
}}
</script>
</body>
</html>
"""
web = OUT / "web"
web.mkdir(parents=True, exist_ok=True)
for f in (ROOT / "public").iterdir():
    if f.is_dir():
        shutil.copytree(f, web / f.name, dirs_exist_ok=True)
    else:
        shutil.copy(f, web / f.name)
# L'application vit sous /app/ (son manifeste, son service worker et ses icônes avec elle) ; la racine est la page de présentation.
appdir = web / "app"
appdir.mkdir(exist_ok=True)
(appdir / "index.html").write_text(doc, encoding="utf-8")
for f in (SRC / "app/static").iterdir():
    shutil.copy(f, appdir / f.name)
for n in ("icon.svg", "icon-192.png", "icon-512.png"):
    shutil.copy(ROOT / "public" / n, appdir / n)
site = (SRC / "site/index.html").read_text(encoding="utf-8").replace("__SITE__", SITE_URL)
(web / "index.html").write_text(site, encoding="utf-8")
(web / "robots.txt").write_text(f"User-agent: *\nAllow: /\nDisallow: /app/\nDisallow: /console\nSitemap: {SITE_URL}/sitemap.xml\n", encoding="utf-8")
PAGES = ["/", "/conditions", "/confidentialite", "/remboursement"]
(web / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + "".join(f"  <url><loc>{SITE_URL}{p}</loc></url>\n" for p in PAGES) + "</urlset>\n", encoding="utf-8")
(web / "_headers").write_text("/sw.js\n  Cache-Control: no-cache\n/\n  Cache-Control: no-cache\n/index.html\n  Cache-Control: no-cache\n/app/sw.js\n  Cache-Control: no-cache\n/app/\n  Cache-Control: no-cache\n/app/index.html\n  Cache-Control: no-cache\n/console\n  Cache-Control: no-cache\n  X-Robots-Tag: noindex\n/console.html\n  Cache-Control: no-cache\n  X-Robots-Tag: noindex\n", encoding="utf-8")

# ── Console éditeur (BISMO Agency) ───────────────────────────────────────────
CON_RAW, CON_SEGS = assemble(SRC / "console/index.html")
console = CON_RAW.replace("__BUILD__", build_hash(CON_RAW)).replace("__LOGO_B64__", LOGO).replace("__URL__", SUPABASE_URL).replace("__KEY__", SUPABASE_KEY)
(web / "console.html").write_text(console, encoding="utf-8")

# ── Démo autonome (photos des produits incluses, aucune connexion) ───────────
PIMG = {f.stem: "data:image/webp;base64," + base64.b64encode(f.read_bytes()).decode() for f in sorted((ROOT / "public/produits").glob("*.webp"))}
demo = APP.replace("/*PIMG*/null", json.dumps(PIMG)).replace("/*CONFIG*/", '{ mode: "demo" }').replace("<!--SUPABASE-->", "").replace(
    "<!--VIEWPORT_SIDES-->", '<meta name="claude:viewport-fit-sides" content="cover">')
(OUT / "demo.html").write_text(demo, encoding="utf-8")


# ── Carte des lignes (pour situer une erreur dans le bon fichier source) ─────
def page_map(final: str, assembled: str, segs, shared=None):
    """Positions des segments dans la page finale (la page ajoute quelques lignes autour du squelette).
    Un segment qui contient un repère de `shared` (remplacé par un fichier partagé) est coupé en trois
    pour que les numéros de ligne restent justes. Un seul repère par fichier source."""
    src = assembled.split("\n")
    lines = final.split("\n")
    expanded = []
    for s in segs:
        part_lines = (ROOT.parent / s["file"]).read_text(encoding="utf-8").split("\n") if s["lines"] > 1 else []
        hit = next(((i, m) for i, l in enumerate(part_lines) for m in (shared or {}) if m in l), None)
        if hit is None:
            expanded.append(dict(s, first=src[s["from"] - 1])); continue
        k, inserted = hit[0], shared[hit[1]]
        extra = inserted.read_text(encoding="utf-8").count("\n")
        expanded.append(dict(s, lines=k, first=part_lines[0]))
        expanded.append({"file": str(inserted.relative_to(ROOT.parent)), "line": 1, "lines": extra + 1, "first": None})
        expanded.append(dict(s, line=k + 2, lines=s["lines"] - k - 1, first=part_lines[k + 1]))
    res, cur = [], 0
    for s in expanded:
        # retrouve la première ligne du segment un peu plus loin si la page a ajouté des lignes
        hit = next((j for j in range(cur, min(cur + 40, len(lines))) if s["first"] is not None and (s["lines"] > 1 or len(s["first"]) >= 20) and lines[j] == s["first"]), cur)
        res.append({"file": s["file"], "line": s["line"], "from": hit + 1, "lines": s["lines"]})
        cur = hit + s["lines"]
    return res


(OUT / "build-map.json").write_text(json.dumps({
    "dist/web/app/index.html": page_map(doc, APP_RAW, APP_SEGS, SHARED),
    "dist/web/console.html": page_map(console, CON_RAW, CON_SEGS),
}, ensure_ascii=False, indent=0), encoding="utf-8")
print("ok", len(doc), len(demo))
