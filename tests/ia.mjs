// Classement des réponses d'Anthropic par la fonction gesco-ia (sans réseau)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("../supabase/functions/gesco-ia/index.ts", import.meta.url), "utf8");
const body = src.slice(src.indexOf("export function classer"), src.indexOf("\nDeno.serve")).replace("export function classer(status: number, message: string): [string, string]", "function classer(status, message)");
const classer = new Function(body + "; return classer;")();
const cas = [[200, "", "ok"], [400, "Your credit balance is too low to access the Anthropic API.", "credit"], [401, "invalid x-api-key", "cle"],
  [429, "rate limited", "surcharge"], [529, "Overloaded", "surcharge"], [400, "messages: field required", "erreur"]];
for (const [s, m, attendu] of cas) assert.equal(classer(s, m)[0], attendu, `${s} « ${m} »`);
console.log(`✓ ${cas.length} réponses d'Anthropic bien classées`);
