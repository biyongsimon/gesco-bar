// Contrôle statique du code JavaScript (ESLint), lancé par « npm run lint » et par le CI.
// - Front-end : les scripts des pages générées (dist/web/app/index.html, dist/web/console.html) sont extraits
//   et analysés comme un seul programme, puisqu'ils partagent la même portée globale dans le navigateur.
// - Fonctions serveur (supabase/functions/*) : analysées une par une, en modules.
// Les numéros de ligne affichés renvoient au fichier source d'origine (app/src/...), grâce à la carte
// produite par app/build.py (dist/build-map.json).
import { ESLint } from "eslint";
import globals from "globals";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rel = p => path.relative(ROOT, p);

// Règles : uniquement des erreurs qui cassent l'application ou signalent un vrai bug.
const RULES = {
  "no-undef": "error",            // variable ou fonction inconnue (faute de frappe, oubli)
  "no-dupe-keys": "error",        // même clé deux fois dans un objet : la première est perdue
  "no-dupe-args": "error",
  "no-duplicate-case": "error",
  "no-func-assign": "error",
  "no-const-assign": "error",
  "no-redeclare": "error",        // même nom déclaré deux fois
  "no-unreachable": "error",
  "no-self-assign": "error",
  "no-unsafe-finally": "error",
  "no-unsafe-negation": "error",
  "use-isnan": "error",
  "valid-typeof": "error",
  "no-cond-assign": ["error", "except-parens"],
  "no-import-assign": "error",
  "getter-return": "error",
  "no-setter-return": "error",
  "no-loss-of-precision": "error",
  "no-compare-neg-zero": "error",
  "no-debugger": "error",
};

// Bibliothèques chargées par <script src> dans les pages
const LIBS = { supabase: "readonly", qrcode: "readonly", jspdf: "readonly", PDFLib: "readonly" };

function scriptsOf(html) {
  // Scripts en ligne seulement (pas les <script src>), avec leur ligne de départ dans la page
  const out = [];
  const re = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/g;
  let m;
  while ((m = re.exec(html))) {
    if (/\bsrc=/.test(m[1] || "")) continue;
    if (/type="(application\/ld\+json|module)"/.test(m[1] || "")) continue;
    const before = html.slice(0, m.index + m[0].indexOf(">") + 1);
    out.push({ code: m[2], line: before.split("\n").length });
  }
  return out;
}

const eslint = new ESLint({
  cwd: ROOT,
  overrideConfigFile: true,
  overrideConfig: [
    {
      files: ["**/*.js", "**/*.mjs", "**/*.ts"],
      languageOptions: { ecmaVersion: 2024, sourceType: "script", globals: { ...globals.browser, ...LIBS } },
      rules: RULES,
    },
  ],
});

let errors = 0;
function report(results, label, map) {
  for (const r of results) for (const m of r.messages) {
    if (m.severity < 2) continue;
    errors++;
    const where = map ? map(m.line) : `${label}:${m.line}`;
    console.log(`✗ ${where}  ${m.message}  (${m.ruleId || "syntaxe"})`);
  }
}

// --- Front-end : pages générées ---
const BUILD_MAP = path.join(ROOT, "dist/build-map.json");
const buildMap = fs.existsSync(BUILD_MAP) ? JSON.parse(fs.readFileSync(BUILD_MAP, "utf8")) : {};
for (const page of ["dist/web/app/index.html", "dist/web/console.html"]) {
  const file = path.join(ROOT, page);
  if (!fs.existsSync(file)) { console.log(`✗ ${page} absent : lancez d'abord « npm run build »`); errors++; continue; }
  const parts = scriptsOf(fs.readFileSync(file, "utf8"));
  // Un seul programme : les déclarations d'un bloc sont visibles dans les autres
  let code = "", offsets = [];
  for (const p of parts) { offsets.push({ from: code.split("\n").length, page: p.line }); code += p.code + "\n"; }
  const toPage = n => { let o = offsets[0]; for (const x of offsets) if (x.from <= n) o = x; return o.page + (n - o.from); };
  const segs = buildMap[page] || [];
  const toSource = n => {
    const pl = toPage(n);
    const s = segs.find(x => pl >= x.from && pl < x.from + x.lines);
    return s ? `${s.file}:${s.line + (pl - s.from)}` : `${page}:${pl}`;
  };
  const res = await eslint.lintText(code, { filePath: path.join(ROOT, page.replace(/\.html$/, ".js")) });
  report(res, page, toSource);
}

// --- Fonctions serveur (Deno) : TypeScript simple, analysé sans les types ---
for (const dir of fs.readdirSync(path.join(ROOT, "supabase/functions"))) {
  const d = path.join(ROOT, "supabase/functions", dir);
  if (!fs.statSync(d).isDirectory()) continue;
  for (const f of fs.readdirSync(d)) {
    if (!/\.(ts|js)$/.test(f)) continue;
    const file = path.join(d, f);
    let code = fs.readFileSync(file, "utf8");
    // TypeScript → JavaScript (types retirés, lignes conservées) pour l'analyse ; une erreur de syntaxe TS est signalée
    if (f.endsWith(".ts")) {
      const out = ts.transpileModule(code, { reportDiagnostics: true, compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, removeComments: false } });
      for (const d of out.diagnostics || []) { errors++; const { line } = d.file.getLineAndCharacterOfPosition(d.start); console.log(`✗ ${rel(file)}:${line + 1}  ${ts.flattenDiagnosticMessageText(d.messageText, " ")}  (typescript)`); }
      code = out.outputText;
    }
    const res = await new ESLint({
      cwd: ROOT, overrideConfigFile: true,
      overrideConfig: [{ files: ["**/*"], languageOptions: { ecmaVersion: 2024, sourceType: "module", globals: { ...globals.browser, Deno: "readonly" } }, rules: RULES }],
    }).lintText(code, { filePath: file.replace(/\.ts$/, ".mjs") });
    report(res, rel(file) + (f.endsWith(".ts") ? " (JS transpilé)" : ""));
  }
}


if (errors) { console.log(`\n${errors} problème(s) trouvé(s).`); process.exit(1); }
console.log("✓ Aucun problème trouvé par ESLint (front-end et fonctions serveur).");
