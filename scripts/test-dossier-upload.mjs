/** Node 24: node --test scripts/test-dossier-upload.mjs — no real mail or account data. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
let signedIn = true;
let premium = true;
globalThis.dossierUser = () => signedIn ? { id: "dossier-test-user", email: "account@example.test", name: "Test Person" } : null;
globalThis.dossierPremium = () => premium;
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "@/lib/auth/session") return { url: "data:text/javascript,export const currentUser=async()=>globalThis.dossierUser()", shortCircuit: true };
    if (specifier === "@/lib/billing") return { url: "data:text/javascript,export const isPremium=async()=>globalThis.dossierPremium()", shortCircuit: true };
    if (specifier.startsWith("@/")) return next(pathToFileURL(path.join(root, "src", specifier.slice(2) + ".ts")).href, context);
    if (specifier.startsWith(".") && context.parentURL?.endsWith(".ts") && !path.extname(specifier)) return next(specifier + ".ts", context);
    // "flows.generated" is a filename stem rather than an actual file extension.
    if (specifier === "./flows.generated") return next(specifier + ".ts", context);
    return next(specifier, context);
  },
});
process.env.BREVO_API_KEY = "dossier-test-key";
process.env.UNTERLAGEN_TO = "team@example.test";
const { flows } = await import("../src/lib/flow/flows.ts");
const { generatedFlows } = await import("../src/lib/flow/flows.generated.ts");
const { DOSSIER_UPLOAD_LABEL, DOSSIER_UPLOAD_URL, DOSSIER_UPLOAD_TEXT } = await import("../src/lib/flow/dossier.ts");
const { flowText, translateFlows, translateMessages } = await import("../src/lib/i18n/flows.ts");
const { POST } = await import("../src/app/api/unterlagen/route.ts");
const { toolNeedsPremium } = await import("../src/lib/tools.ts");
hooks.deregister();

const ids = ["a46afb4c-2995-4956-ae9c-f2b54d1add66", "7ee66d37-e65a-450a-8958-115ca32eaa6e"];
for (const lang of ["de", "en", "ru"]) {
  test(`both dossier nodes expose the direct upload in ${lang}`, () => {
    const nodes = translateFlows(flows, lang).flatMap((flow) => flow.nodes).filter((node) => ids.includes(node.id));
    assert.equal(nodes.length, 2);
    for (const node of nodes) {
      assert.equal(node.type, "message");
      assert.equal(node.text, flowText(lang, DOSSIER_UPLOAD_TEXT));
      assert.doesNotMatch(node.text, /@/);
      assert.match(node.text, /PDF, DOC/);
      assert.deepEqual(node.buttons[0], { label: flowText(lang, DOSSIER_UPLOAD_LABEL), url: DOSSIER_UPLOAD_URL });
      assert.ok(node.buttons[1]?.goto, "keep navigation back to the main menu");
    }
    if (lang !== "de") assert.notEqual(flowText(lang, DOSSIER_UPLOAD_LABEL), DOSSIER_UPLOAD_LABEL);
  });
  test(`saved legacy dossier messages refresh in ${lang}, preserving other choices`, () => {
    const originals = generatedFlows.flatMap((f) => f.nodes).filter((node) => ids.includes(node.id));
    for (const original of originals) {
      const oldText = original.text.replace(/\n\nFalls du Fragen hast,[\s\S]*$/, "\n\nÜber „Lebenslauf senden“ lädst du deine Unterlagen direkt hier hoch, sie gehen per Mail an unser Team. Falls du Fragen hast, schreib an lebenschweizconsulting@gmail.com.");
      for (const storedLanguage of ["de", "en", "ru"]) {
        const old = { role: "bot", kind: "choices", text: flowText(storedLanguage, oldText), buttons: [{ label: flowText(storedLanguage, "Lebenslauf senden"), url: "/tools/bewerbungsenden" }, { label: flowText(storedLanguage, "Zum Hauptmenü") }] };
        const [updated] = translateMessages([old], lang);
        assert.equal(updated.text, flowText(lang, DOSSIER_UPLOAD_TEXT));
        assert.deepEqual(updated.buttons, [{ label: flowText(lang, DOSSIER_UPLOAD_LABEL), url: DOSSIER_UPLOAD_URL }, { label: flowText(lang, "Zum Hauptmenü") }]);
      }
    }
    const custom = { role: "bot", kind: "choices", text: "Individueller Text im Prozessboard", buttons: [{ label: "Mein Link", url: "/tools/bewerbungsenden" }] };
    assert.deepEqual(translateMessages([custom], lang), [custom]);
  });
}

let sent = [];
let providerStatus = 201;
globalThis.fetch = async (url, init) => {
  assert.equal(url, "https://api.brevo.com/v3/smtp/email");
  sent.push(JSON.parse(init.body));
  return new Response("{}", { status: providerStatus });
};
const fixtures = [
  new File(["%PDF-1.7\nTest CV"], "test-cv.pdf", { type: "application/pdf" }),
  new File([Uint8Array.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 1])], "test-reference.doc", { type: "application/msword" }),
  new File([Uint8Array.from([0x50, 0x4b, 0x03, 0x04, 1])], "test-cover-letter.docx", { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }),
];
function upload(files = fixtures, consent = true) {
  const form = new FormData();
  form.set("name", "Test Candidate");
  form.set("email", "reply@example.test");
  if (consent) form.set("consent", "on");
  for (const file of files) form.append("files", file);
  return new Request("http://localhost/api/unterlagen", { method: "POST", body: form });
}

test("authenticated premium upload sends PDF, DOC and DOCX attachments via the existing actual route", async () => {
  assert.equal(toolNeedsPremium("bewerbungsenden"), true);
  const res = await POST(upload());
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, files: fixtures.map((f) => f.name) });
  assert.deepEqual(sent[0].to, [{ email: "team@example.test" }]);
  assert.equal(sent[0].replyTo.email, "reply@example.test");
  assert.deepEqual(sent[0].attachment, await Promise.all(fixtures.map(async (f) => ({ name: f.name, content: Buffer.from(await f.arrayBuffer()).toString("base64") }))));
  assert.deepEqual(sent[1].to, [{ email: "account@example.test" }]);
  assert.equal(sent[1].attachment, undefined, "confirmation must not include dossier files");
});

test("authentication, subscription eligibility, consent and file type checks still reject invalid submissions", async () => {
  const before = sent.length;
  signedIn = false;
  assert.equal((await POST(upload())).status, 401);
  signedIn = true;
  premium = false;
  assert.equal((await POST(upload())).status, 403);
  premium = true;
  assert.equal((await POST(upload(fixtures, false))).status, 400);
  assert.equal((await POST(upload([]))).status, 400);
  assert.equal((await POST(upload([new File(["invalid"], "not-a-pdf.pdf")]))).status, 400);
  assert.equal(sent.length, before);
});

test("failed provider upload cannot report success and form no longer exposes a manual inbox link", async () => {
  providerStatus = 502;
  assert.equal((await POST(upload([fixtures[0]]))).status, 502);
  const html = readFileSync(new URL("../tools/bewerbungsenden/index.html", import.meta.url), "utf8");
  const js = readFileSync(new URL("../tools/bewerbungsenden/app.js", import.meta.url), "utf8");
  assert.doesNotMatch(html, /mailto:|lebenschweizconsulting@gmail\.com/);
  assert.doesNotMatch(js, /mailto:|lebenschweizconsulting@gmail\.com/);
  assert.match(js, /data\.append\("files", f, f\.name\)/);
});
