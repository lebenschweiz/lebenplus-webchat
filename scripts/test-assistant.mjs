/**
 * Node 24: node --test scripts/test-assistant.mjs
 * No API key, network, existing user database or paid calls required.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith("@/")) return next(pathToFileURL(path.join(root, "src", specifier.slice(2) + ".ts")).href, context);
    if (specifier.startsWith("./") && context.parentURL?.endsWith(".ts") && !path.extname(specifier)) return next(specifier + ".ts", context);
    return next(specifier, context);
  },
});
const dir = mkdtempSync(path.join(tmpdir(), "lp-assistant-test-"));
process.env.CHAT_DB_PATH = path.join(dir, "test.db");
process.env.LP_AI_MONTHLY_USD = "8";
const { retrieve, removeModelLinks } = await import("../src/lib/assistant/knowledge.ts");
const { reserve, settle } = await import("../src/lib/assistant/quota.ts");
const { db } = await import("../src/lib/db.ts");

const questions = [
  ["Welche Aufenthaltsbewilligung brauche ich?", "einwanderungscheckliste"],
  ["Wie funktioniert Anmeldung bei der Gemeinde?", "einwanderungscheckliste"],
  ["Do I need a residence permit?", "einwanderungscheckliste"],
  ["Как получить разрешение на работу?", "einwanderungscheckliste"],
  ["Wann brauche ich eine Krankenkasse?", "versicherungsguide"],
  ["Welche Franchise passt zu mir?", "versicherungsguide"],
  ["How does health insurance work?", "versicherungsguide"],
  ["Как выбрать медицинскую страховку?", "versicherungsguide"],
  ["Wie finde ich eine Wohnung?", "wohnungsfinder"],
  ["Wie hoch darf die Kaution sein?", "wohnungsfinder"],
  ["How do I rent an apartment?", "wohnungsfinder"],
  ["Как найти жильё?", "wohnungsfinder"],
  ["Wie viel Netto bleibt vom Brutto?", "bruttonettorechner"],
  ["Muss ich Quellensteuer bezahlen?", "bruttonettorechner"],
  ["What salary do I need?", "bruttonettorechner"],
  ["Как рассчитать налог на доход?", "bruttonettorechner"],
  ["Wie funktioniert die Zollanmeldung beim Umzug?", "umzugsratgeber"],
  ["Wie kann ich mein Auto importieren?", "autoguideswiss"],
  ["Can I bring my car when relocating?", "autoguideswiss"],
  ["Как ввезти автомобиль?", "autoguideswiss"],
  ["Wie finde ich einen Job?", "jobportaleswiss"],
  ["Muss ich mein Diplom anerkennen lassen?", "jobportaleswiss"],
  ["How do I write a CV?", "bewerbungstraining"],
  ["Как искать вакансии?", "jobportaleswiss"],
  ["Was kostet die Kita?", "kitakostenrechner"],
  ["Wann beginnt die Schule?", "kitakostenrechner"],
  ["How much does childcare cost?", "kitakostenrechner"],
  ["Сколько стоит детский садик?", "kitakostenrechner"],
  ["Wie werde ich selbstständig?", "selbststaendigkeitsguide"],
  ["Wie gründe ich eine Firma?", "selbststaendigkeitsguide"],
  ["Can I start a business?", "selbststaendigkeitsguide"],
  ["Как открыть бизнес?", "selbststaendigkeitsguide"],
  ["Wie finanziere ich eine Immobilie?", "immobilieninvestmentguide"],
  ["Wie viel Eigenkapital für eine Hypothek?", "immobilieninvestmentguide"],
  ["Can I get a mortgage?", "immobilieninvestmentguide"],
  ["Как получить ипотеку?", "immobilieninvestmentguide"],
];

test("36 representative German/English/Russian questions find relevant tools and bounded sources", () => {
  for (const [text, tool] of questions) {
    const { facts, sources } = retrieve(text, true);
    assert.ok(facts, text);
    assert.ok(sources.some((s) => s.url === "/tools/" + tool + "/index.html"), text);
    assert.ok(sources.filter((s) => s.type === "official").length <= 1, text);
    assert.ok(sources.filter((s) => s.type !== "official").length <= 3, text);
    assert.notEqual(sources[0]?.type, "official", text);
  }
});
test("Free members never get premium tool or group links; unmatched topics have no irrelevant links", () => {
  for (const q of ["Immobilien und Hypothek", "Bewerbung und Recruiter", "Selbstständig Firma gründen", "Wohnort und Wohnung"]) {
    const { sources } = retrieve(q, false);
    for (const s of sources) assert.ok(!/immobilien|bewerbungstraining|bewerbungsenden|recruiteranfrage|selbststaendigkeitsguide|wohnortwahlanalyse|gruppen\/(wohnen|eltern|selbststaendige|lpg-core)/.test(s.url), s.url);
  }
  const fallback = retrieve("xyzzy", true);
  assert.equal(fallback.facts, "");
  assert.deepEqual(fallback.sources, []);
});

test("LebenPlus network and appropriate tools come first for housing and jobs, no unsolicited sales", () => {
  const housing = retrieve("Wie finde ich eine Wohnung in der Schweiz?", true);
  assert.ok(housing.sources.some(s=>s.url === "/tools/wohnungsfinder/index.html"));
  assert.ok(housing.sources.some(s=>s.url === "/gruppen/wohnen"));
  assert.match(housing.facts, /Community-Netzwerk/);
  assert.ok(!housing.sources.some(s=>s.type === "service" || s.type === "official"));
  const jobs = retrieve("Wie finde ich einen Job in der Schweiz?", true);
  assert.ok(jobs.sources.some(s=>s.url === "/tools/jobportaleswiss/index.html"));
  assert.ok(jobs.sources.some(s=>s.url === "/gruppen/jobs"));
  assert.match(jobs.facts, /Community-Netzwerk/);
  assert.ok(jobs.sources.some(s=>s.type === "service"));
  assert.ok(!jobs.sources.some(s=>s.type === "official"));
  const recruit = retrieve("Könnt ihr mich mit einem Recruiter bei der Jobsuche unterstützen?", true);
  assert.ok(recruit.sources.some(s=>s.url === "/tools/recruiteranfrage/index.html"));
  const cv = retrieve("Könnt ihr meinen Lebenslauf prüfen?", true);
  assert.ok(cv.sources.some(s=>s.url === "/tools/bewerbungsenden/index.html"));
});

test("career coaching offers relevant next steps without advertising on factual questions", () => {
  for (const q of ["Wie finde ich einen Job in der Schweiz?", "Ich suche eine Stelle in der Schweiz", "How do I find a job?", "Как искать вакансии?"]) {
    const result = retrieve(q,true);
    assert.ok(result.sources.some(s=>s.url==="/tools/jobportaleswiss/index.html"),q);
    assert.ok(result.sources.some(s=>s.url==="/gruppen/jobs"),q);
    assert.ok(result.sources.some(s=>s.type==="service"),q);
    assert.ok(!result.sources.some(s=>s.type==="official"),q);
  }
  const setback=retrieve("Ich erhalte nur Absagen auf meine Bewerbungen",true);
  assert.ok(retrieve("Warum klappt es mit meinen Bewerbungen nicht?",true).sources.some(s=>s.type==="service"));
  assert.ok(setback.sources.some(s=>s.url==="/tools/bewerbungsenden/index.html"));
  assert.ok(setback.sources.some(s=>s.type==="service"));
  assert.match(setback.facts,/LebenPlus-Team/);
  const after=retrieve("Ich bekomme keine Rückmeldungen",true,["Wie finde ich einen Job?"]);
  assert.ok(after.sources.some(s=>s.url==="/tools/bewerbungsenden/index.html"));
  assert.ok(!after.sources.some(s=>s.type==="service"));
  const factual=retrieve("Muss ich mein Diplom anerkennen lassen?",true);
  assert.ok(factual.sources.some(s=>s.type==="official"));
  assert.ok(!factual.sources.some(s=>s.type==="service"));
  const free=retrieve("Ich erhalte nur Absagen auf meine Bewerbungen",false);
  assert.ok(free.sources.some(s=>s.url==="/gruppen/jobs"));
  assert.ok(!free.sources.some(s=>/bewerbungstraining|bewerbungsenden/.test(s.url)));
});

test("only one independent official link on factual questions; consultation when relevant or explicitly requested", () => {
  const lease=retrieve("Wie hoch darf meine Kaution sein und wie prüfe ich den Mietvertrag?",true);
  assert.equal(lease.sources.filter(s=>s.type==="official").length,1);
  assert.match(lease.sources.at(-1).url,/mietvertrag/);
  assert.ok(!lease.sources.some(s=>s.type==="service"));
  const complex=retrieve("Ich möchte in die Schweiz auswandern. Wie fange ich an?",true);
  assert.ok(complex.sources.some(s=>s.url==="https://lebenplus-community.ch/gespraech/"));
  assert.ok(complex.sources.filter(s=>s.type==="official").length<=1);
  const support=retrieve("Ich brauche Hilfe bei der Wohnungssuche",true);
  assert.ok(support.sources.some(s=>s.url==="https://lebenplus-community.ch/gespraech/"));
  assert.ok(support.sources.some(s=>s.url==="/tools/wohnungsfinder/index.html"));
  const booking=retrieve("Wie buche ich ein Perspektivgespräch?",true);
  assert.deepEqual(booking.sources.map(s=>s.url),["https://lebenplus-community.ch/gespraech/"]);
  assert.match(booking.facts,/kostenlos und unverbindlich/);
});
test("current topic takes priority over unrelated earlier questions; short follow-ups retain context", () => {
  const newer=retrieve("Wie finde ich eine Wohnung?",true,["Wie finde ich Jobs?","Was gilt beim Arzt-Diplom?"]);
  assert.ok(newer.sources.some(s=>s.url==="/tools/wohnungsfinder/index.html"));
  assert.ok(!newer.sources.some(s=>/jobportaleswiss|gruppen\/jobs/.test(s.url)));
  const followup=retrieve("Und wie geht es weiter?",true,["Wie finde ich einen Job?"]);
  assert.ok(followup.sources.some(s=>s.url==="/tools/jobportaleswiss/index.html"));
  assert.equal(followup.sources.length,1);
  assert.deepEqual(retrieve("Erzähl mir einen Witz",true,["Wie finde ich einen Job?"]).sources, []);
  assert.ok(retrieve("Ich möchte in die Schweiz ziehen",true).sources.some(s=>s.type==="service"));
  const repeated=retrieve("Ich brauche Hilfe bei der Wohnungssuche",true,["Ich brauche Hilfe bei der Wohnungssuche"]);
  assert.ok(!repeated.sources.some(s=>s.type==="service"));
  const explicit=retrieve("Ich möchte jetzt ein Perspektivgespräch buchen",true,["Ich brauche Hilfe bei der Wohnungssuche"]);
  assert.ok(explicit.sources.some(s=>s.type==="service"));
  assert.equal(removeModelLinks("Nutze [diese Seite](https://fremd.example). Und www.fremd.example"),"Nutze diese Seite. Und");
});

test("Reservation, settlement, cooldown, daily and monthly limits, and global budget", () => {
  const start = new Date("2026-12-01T10:00:00Z");
  const first = reserve("member", 2000, start);
  assert.ok("id" in first);
  assert.ok(first.reserved > 400);
  settle(first.id, {input_tokens:1000, output_tokens:200});
  assert.equal(db.prepare("SELECT micros FROM assistant_usage WHERE id=?").get(first.id).micros, 400);
  assert.deepEqual(reserve("member", 2000, start), {error:"rate"});
  for (let day = 0; day < 6; day++) {
    for (let i = day === 0 ? 1 : 0; i < 20; i++) {
      assert.ok("id" in reserve("member", 2000, new Date(+start + day * 86400000 + i * 9000)));
    }
    assert.deepEqual(reserve("member", 2000, new Date(+start + day * 86400000 + 190000)), {error:"rate"});
  }
  assert.deepEqual(reserve("member", 2000, new Date("2026-12-10T10:00:00Z")), {error:"rate"});
  process.env.LP_AI_MONTHLY_USD = "0";
  assert.deepEqual(reserve("another", 2000, start), {error:"budget"});
  process.env.LP_AI_MONTHLY_USD = "invalid";
  assert.deepEqual(reserve("another", 2000, start), {error:"budget"});
  process.env.LP_AI_MONTHLY_USD = "8";
  assert.ok("id" in reserve("member", 2000, new Date("2027-01-01T10:00:00Z")));
});

test("Canonical and Railway origins work; cross-origin browser requests are blocked", async () => {
  const { validAssistantOrigin } = await import("../src/lib/assistant/origin.ts");
  const canonical = "https://app.example.ch";
  const endpoint = "http://internal:3000/api/assistent";
  const request = (origin, site, host) => new Request(endpoint, {headers:{origin, ...(site ? {"sec-fetch-site":site}:{}), ...(host?{host}:{})}});
  process.env.RAILWAY_PUBLIC_DOMAIN = "project.up.railway.app";
  assert.ok(validAssistantOrigin(request(canonical, "same-origin"), canonical));
  assert.ok(validAssistantOrigin(request("https://project.up.railway.app", null), canonical));
  assert.ok(validAssistantOrigin(request("https://other.example.ch", "same-origin"), canonical));
  assert.ok(validAssistantOrigin(request("https://other.example.ch", null, "other.example.ch"), canonical));
  assert.equal(validAssistantOrigin(request("https://evil.example", "cross-site"), canonical), false);
  assert.equal(validAssistantOrigin(request("https://sibling.example.ch", "same-site"), canonical), false);
  assert.equal(validAssistantOrigin(request("https://evil.example", null), canonical), false);
  delete process.env.RAILWAY_PUBLIC_DOMAIN;
});

test("Provider failures are classified without disclosing raw error details", async () => {
  const { providerError } = await import("../src/lib/assistant/provider.ts");
  assert.equal(providerError(429, "insufficient_quota"), "provider_quota");
  assert.equal(providerError(429, "rate_limit_exceeded"), "provider_rate");
  assert.equal(providerError(401, "invalid_api_key"), "provider_auth");
  assert.equal(providerError(404, "model_not_found"), "provider_model");
  assert.equal(providerError(400, "unsupported_parameter"), "provider_request");
  assert.equal(providerError(500, "arbitrary sensitive input"), "provider");
});

test.after(() => {db.close(); rmSync(dir, {recursive:true, force:true});});
