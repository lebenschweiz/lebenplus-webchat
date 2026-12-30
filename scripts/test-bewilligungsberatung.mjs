// Run with Node 24: node --test scripts/test-bewilligungsberatung.mjs
// Exercises the actual route and Brevo payload; no network calls or real mails.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { test } from "node:test";
import vm from "node:vm";

let userId = "test-user";
globalThis.testPermitUser = () => userId ? { id: userId } : null;
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "@/lib/auth/session") return { url: "data:text/javascript,export const currentUser=async()=>globalThis.testPermitUser()", shortCircuit: true };
    if (specifier === "@/lib/mail/send") return { url: new URL("../src/lib/mail/send.ts", import.meta.url).href, shortCircuit: true };
    return nextResolve(specifier, context);
  },
});
process.env.BREVO_API_KEY = "test-only";
process.env.BEWILLIGUNGSBERATUNG_TO = "team@example.test";
const { POST } = await import("../src/app/api/bewilligungsberatung/route.ts");
hooks.deregister();
const payload = { name: "Test <Name>", email: "person@example.test", phone: "123", message: "<script>alert(1)</script>", distance: 60, nonReturnDays: 15 };
const request = (overrides = {}) => new Request("http://localhost/api/bewilligungsberatung", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...payload, ...overrides }) });
let calls = [];
let providerStatus = 201;
globalThis.fetch = async (url, init) => {
  assert.equal(url, "https://api.brevo.com/v3/smtp/email");
  calls.push(JSON.parse(init.body));
  return new Response("{}", { status: providerStatus });
};

test("authenticated form forwards all fields via Brevo, sanitizes HTML and sets reply-to", async () => {
  const res = await POST(request());
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
  assert.deepEqual(calls[0].to, [{ email: "team@example.test" }]);
  assert.equal(calls[0].replyTo.email, payload.email);
  assert.match(calls[0].textContent, /Grenzgänger \(G-Status\)/);
  assert.match(calls[0].textContent, /60 km/);
  assert.match(calls[0].htmlContent, /&lt;script&gt;/);
  assert.doesNotMatch(calls[0].htmlContent, /<script>/);
});
test("analysis thresholds match the form", async () => {
  assert.equal((await POST(request({ distance: 105 }))).status, 200);
  assert.match(calls.at(-1).textContent, /Wochenaufenthalter/);
  assert.equal((await POST(request({ distance: 105, nonReturnDays: 61 }))).status, 200);
  assert.match(calls.at(-1).textContent, /Nichtrückkehrer Status/);
});
test("rejects unauthenticated, invalid and oversized input without sending mail", async () => {
  const before = calls.length;
  userId = null;
  assert.equal((await POST(request())).status, 401);
  userId = "test-user";
  for (const overrides of [{ email: "invalid" }, { name: " " }, { distance: 251 }, { nonReturnDays: -1 }]) assert.equal((await POST(request(overrides))).status, 400);
  assert.equal((await POST(request({ message: "x".repeat(33000) }))).status, 413);
  assert.equal(calls.length, before);
});
test("provider failure is not reported as success; rate limit blocks repeated submissions", async () => {
  providerStatus = 500;
  assert.equal((await POST(request())).status, 502);
  providerStatus = 201;
  assert.equal((await POST(request())).status, 200);
  const before = calls.length;
  assert.equal((await POST(request())).status, 429);
  assert.equal(calls.length, before);
});
test("browser submit handler sends form to own API and distinguishes failure from success", async () => {
  const html = readFileSync(new URL("../tools/bewilligungsberatung/index.html", import.meta.url), "utf8");
  assert.doesNotMatch(html, /emailjs/i);
  const code = html.slice(html.indexOf("const handleSubmit = async"), html.indexOf("\n            return (", html.indexOf("const handleSubmit = async")));
  for (const ok of [true, false]) {
    let status, error;
    const sandbox = { status: "idle", formData: payload, setStatus: (s) => status = s, setErrorDetails: (e) => error = e,
      fetch: async (url, init) => {
        assert.equal(url, "/api/bewilligungsberatung");
        assert.deepEqual(JSON.parse(init.body), payload);
        return { ok, json: async () => ok ? { ok: true } : { error: "Versandfehler" } };
      } };
    await vm.runInNewContext(`${code}\nhandleSubmit({preventDefault(){}})`, sandbox);
    assert.equal(status, ok ? "success" : "error");
    assert.equal(error, ok ? "" : "Versandfehler");
  }
});
