"""Génère docs/index-sql.md : chaque table et chaque fonction SQL, avec la migration qui la crée
et la dernière qui la modifie. Lancement : python3 tools/index_sql.py (ou npm run docs).
Le CI vérifie que le fichier est à jour (comme dist/)."""
import pathlib
import re
from collections import OrderedDict

ROOT = pathlib.Path(__file__).resolve().parent.parent
MIG = ROOT / "supabase/migrations"
OUT = ROOT / "docs/index-sql.md"

RE_TABLE = re.compile(r"create table (?:if not exists )?((?:public|gb_private)\.\w+)", re.I)
RE_FUNC = re.compile(r"create (?:or replace )?function ((?:public|gb_private)\.\w+)\s*\(", re.I)
RE_COMMENT = re.compile(r"^--\s*(.+)$", re.M)

tables, funcs, titles = OrderedDict(), OrderedDict(), OrderedDict()
for f in sorted(MIG.glob("*.sql")):
    sql = f.read_text(encoding="utf-8")
    m = RE_COMMENT.search(sql)
    titles[f.stem] = (m.group(1).strip() if m else "").replace("|", "/")
    for name in RE_TABLE.findall(sql):
        tables.setdefault(name.lower(), [f.stem, f.stem])[1] = f.stem
    for name in RE_FUNC.findall(sql):
        funcs.setdefault(name.lower(), [f.stem, f.stem])[1] = f.stem
    # Fonctions modifiées par « injection » (bloc DO qui relit pg_get_functiondef puis le réécrit) :
    # leur texte complet n'apparaît pas dans la migration ; on le signale par un astérisque.
    if "pg_get_functiondef" in sql:
        for name in re.findall(r"'((?:public|gb_private)\.\w+)\s*\(", sql):
            if name.lower() in funcs and funcs[name.lower()][1] != f.stem:
                funcs[name.lower()][1] = f.stem + " *"


def family(name):
    n = name.split(".", 1)[1]
    if name.startswith("gb_private."):
        return "Fonctions internes (gb_private) : contrôles, déclencheurs, tâches planifiées"
    for p, label in [("gb_admin_", "Appelées par les fonctions serveur (service role uniquement)"),
                     ("gb_pf_", "Console éditeur BISMO (need_admin)")]:
        if n.startswith(p):
            return label
    return "API de l'application (appelées par B.rpc, contrôle du rôle à l'intérieur)"


lines = ["# Index SQL (généré)", "",
         "Fichier produit par `python3 tools/index_sql.py` à partir de `supabase/migrations/`. Ne pas modifier à la main.",
         "Pour lire le code actuel et exact d'une fonction : `supabase/schema.sql` (instantané complet de la base),",
         "ou la **dernière** migration indiquée ci-dessous, ou dans la base `select pg_get_functiondef('public.gb_xxx'::regproc);`.",
         "Un astérisque (*) signale une modification par injection (la migration retouche le texte existant de la fonction",
         "au lieu de le réécrire en entier) : le texte exact se lit alors dans la base.", "",
         "## Migrations", "", "| Fichier | Objet |", "|---|---|"]
lines += [f"| `{k}.sql` | {v} |" for k, v in titles.items()]
lines += ["", f"## Tables ({len(tables)})", "", "| Table | Créée dans | Dernière modification de la définition |", "|---|---|---|"]
lines += [f"| `{t}` | {a} | {b} |" for t, (a, b) in sorted(tables.items())]
groups = OrderedDict()
for fn, v in sorted(funcs.items()):
    groups.setdefault(family(fn), []).append((fn, v))
lines += ["", f"## Fonctions ({len(funcs)})"]
for g in ["API de l'application (appelées par B.rpc, contrôle du rôle à l'intérieur)", "Console éditeur BISMO (need_admin)",
          "Appelées par les fonctions serveur (service role uniquement)", "Fonctions internes (gb_private) : contrôles, déclencheurs, tâches planifiées"]:
    if g not in groups:
        continue
    lines += ["", f"### {g} ({len(groups[g])})", "", "| Fonction | Créée dans | Dernière version dans |", "|---|---|---|"]
    lines += [f"| `{fn}` | {a} | {b} |" for fn, (a, b) in groups[g]]
OUT.write_text("\n".join(lines) + "\n", encoding="utf-8")
print("ok", len(tables), "tables,", len(funcs), "fonctions")
