/** node --experimental-transform-types --test scripts/test-inline-assistant.mjs (Node 24; mock auth/OpenAI, isolated SQLite). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dir = mkdtempSync(path.join(tmpdir(), "lp-inline-ai-"));
process.env.CHAT_DB_PATH = path.join(dir, "test.db");
process.env.OPENAI_API_KEY = "mock-only";
process.env.LP_AI_MONTHLY_USD = "8";
delete process.env.LP_AI_ACCESS;
delete process.env.LP_AI_ENABLED;
let signedIn = true;
let identity = "member@example.test";
let premium = true;
globalThis.inlineUser = () => signedIn ? {id: "inline-test-user", email: identity} : null;
globalThis.inlineFields = () => ({ _accountEmail: signedIn ? identity : null, ActiveSubscription: signedIn && premium });
globalThis.inlinePremium = () => premium;
const stub = (source) => ({ url: "data:text/javascript," + encodeURIComponent(source), shortCircuit: true });
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "@/lib/auth/chat") return stub("export const accountFields=async()=>globalThis.inlineFields();export const withAccount=(session,fields)=>({...session,fields:{...session.fields,...fields}})");
    if (specifier === "@/lib/auth/session") return stub("export const currentUser=async()=>globalThis.inlineUser(); export const appUrl=()=> 'http://localhost'");
    if (specifier === "@/lib/billing") return stub("export const isPremium=async()=>globalThis.inlinePremium()");
    if (specifier === "@/lib/i18n/server") return stub("export const getLang=async()=> 'de'");
    if (specifier === "@/lib/flow/handlers") return stub("export const externalContext={run:async()=>{throw new Error('unexpected external action')}}");
    if (specifier === "next/server") return next(pathToFileURL(path.join(root, "node_modules/next/server.js")).href, context);
    if (specifier.startsWith("@/")) return next(pathToFileURL(path.join(root, "src", specifier.slice(2) + ".ts")).href, context);
    if (specifier === "./flows.generated" || (specifier.startsWith(".") && context.parentURL?.endsWith(".ts") && !path.extname(specifier))) return next(specifier + ".ts", context);
    return next(specifier, context);
  },
});
const { POST: chat, GET: getChat } = await import("../src/app/api/chat/route.ts");
const { POST: assistant } = await import("../src/app/api/assistent/route.ts");
const { FlowEngine } = await import("../src/lib/flow/engine.ts");
const { currentFlows } = await import("../src/lib/flow/overrides.ts");
const { AGB_FIELD, ACCOUNT_FIELD } = await import("../src/lib/flow/flows.ts");
const { translateFlows } = await import("../src/lib/i18n/flows.ts");
const { store } = await import("../src/lib/store.ts");
const { db } = await import("../src/lib/db.ts");
const { assistantHistory } = await import("../src/lib/assistant/history.ts");
hooks.deregister();

function setup(id, lang = "de", accepted = true) {
  const engine = new FlowEngine(translateFlows(currentFlows(), lang));
  const {session, messages} = engine.start(id, { [ACCOUNT_FIELD]: identity, ...(accepted ? { [AGB_FIELD]: true } : {}) });
  store.save(session);
  store.appendMessages(id, messages);
  return {engine, session, messages};
}
function request(id, body, lang="de") {
  return new Request("http://localhost/api/chat", {method:"POST",headers:{"content-type":"application/json",cookie:"chat_session="+id+"; lp_lang="+lang},body:JSON.stringify(body)});
}
function aiRequest(body) {
  return new Request("http://localhost/api/assistent",{method:"POST",headers:{"content-type":"application/json",origin:"http://localhost","sec-fetch-site":"same-origin"},body:JSON.stringify(body)});
}
let providerRequests = [];
globalThis.fetch = async (url, init) => {
  assert.equal(url, "https://api.openai.com/v1/responses");
  providerRequests.push(JSON.parse(init.body));
  return Response.json({status:"completed",usage:{input_tokens:100,output_tokens:50},output:[{type:"message",role:"assistant",content:[{type:"output_text",text:"Suche auf Wohnungsportalen und bereite deine Unterlagen vor. https://erfunden.example/wohnung"}]}]});
};

test("anonymous preview is minimal, never reads old history or creates a session, and cannot advance via any POST", async () => {
  const id="guest-existing"; setup(id); const saved=store.load(id), history=store.history(id);
  signedIn=false;
  try {
    const result=await getChat(new Request("http://localhost/api/chat",{headers:{cookie:"chat_session="+id}}));
    const preview=await result.json();
    assert.equal(result.status,200);
    assert.equal(preview.loginRequired,true);
    assert.equal(preview.sessionId,"");
    assert.equal(preview.awaiting,null);
    assert.equal(preview.messages[0].buttons.length,4);
    assert.ok(preview.messages[0].buttons.every(b=>!b.url));
    assert.equal(result.headers.get("set-cookie"),null);
    for (const input of [{buttonIndex:0},{text:"Hauptmenü"},{text:"Frage",inlineAssistant:true},{acceptTerms:true,buttonIndex:0},{back:true},{reset:true},{clear:true}]) {
      const response=await chat(request(id,input));
      assert.equal(response.status,401);
      assert.equal((await response.json()).loginRequired,true);
      assert.deepEqual(store.load(id),saved);
      assert.deepEqual(store.history(id),history);
    }
  } finally { signedIn=true; }
  identity="other-member@example.test";
  try {
    const result=await (await getChat(new Request("http://localhost/api/chat",{headers:{cookie:"chat_session="+id}}))).json();
    assert.notEqual(result.sessionId,id);
    assert.equal(result.termsRequired,true);
    assert.deepEqual(store.history(id),history);
    const clear=await (await chat(request(id,{clear:true}))).json();
    assert.notEqual(clear.sessionId,id);
    assert.deepEqual(store.load(id),saved);
  } finally { identity="member@example.test"; }
});

test("fresh menu preview, explicit agreement and safe first action in all three languages", async () => {
  for (const lang of ["de", "en", "ru"]) {
    const cookie = "lp_lang=" + lang;
    const before = await (await getChat(new Request("http://localhost/api/chat",{headers:{cookie}}))).json();
    const id = before.sessionId;
    assert.equal(before.termsRequired, true);
    assert.equal(before.awaiting.flowId, "tg_welcome");
    assert.ok(before.messages.some(m=>m.kind==="choices" && m.buttons.length>=8));
    assert.equal(store.load(id).fields[AGB_FIELD],undefined);
    const original=store.load(id), history=store.history(id);
    for (const input of [{buttonIndex:0},{text:"Hauptmenü"},{text:"Meine Frage",inlineAssistant:true},{acceptTerms:"true",buttonIndex:0}]) {
      const blocked=await (await chat(request(id,input,lang))).json();
      assert.equal(blocked.termsRequired,true);
      assert.equal(blocked.inlineAssistant,undefined);
      assert.deepEqual(store.load(id),original);
      assert.deepEqual(store.history(id),history);
      assert.equal(store.hasSnapshot(id),false);
    }
    const consent=await (await chat(request(id,{acceptTerms:true,buttonIndex:0},lang))).json();
    assert.equal(consent.termsRequired,false);
    assert.equal(consent.inlineAssistant,undefined);
    assert.ok(consent.messages.some(m=>m.kind==="choices"));
    assert.equal(store.load(id).fields[AGB_FIELD],true);
    assert.ok(store.load(id).tags.includes("AGB_ACCEPTED"));
    const back=await (await chat(request(id,{back:true},lang))).json();
    assert.equal(back.termsRequired,false);
    assert.equal(store.load(id).fields[AGB_FIELD],true);
    const reset=await (await chat(request(id,{reset:true},lang))).json();
    assert.equal(reset.termsRequired,false);
    assert.equal(store.load(reset.sessionId).fields[AGB_FIELD],true);
  }
});

test("existing unaccepted gate opens a preview without altering history; explicit agreement opens the menu", async () => {
  const id="old-gate"; const {session}=setup(id,"ru",false);
  assert.notEqual(session.awaiting.flowId,"tg_welcome");
  const history=store.history(id);
  const before=await (await getChat(new Request("http://localhost/api/chat",{headers:{cookie:"chat_session="+id+"; lp_lang=en"}}))).json();
  assert.equal(before.termsRequired,true);
  assert.equal(before.awaiting.flowId,"tg_welcome");
  assert.deepEqual(store.history(id),history);
  assert.deepEqual(store.load(id),session);
  const consent=await (await chat(request(id,{acceptTerms:true},"en"))).json();
  assert.equal(consent.termsRequired,false);
  assert.equal(consent.awaiting.flowId,"tg_welcome");
  assert.equal(consent.full,true);
  assert.ok(!consent.messages.some(m=>m.kind==="choices" && m.buttons.some(b=>b.url?.endsWith("/agb.html"))));
  assert.deepEqual(store.history(id).slice(0,history.length),history);
});

test("explicit agreement is separate from the AI data-processing consent", async () => {
  const id="unaccepted-ai"; setup(id,"de",false);
  const before=providerRequests.length;
  const res=await (await chat(request(id,{acceptTerms:true,text:"Wie finde ich eine Wohnung?",inlineAssistant:true}))).json();
  assert.equal(res.termsRequired,false);
  assert.equal(res.inlineAssistant,"ready");
  assert.equal(providerRequests.length,before);
  assert.ok(!store.history(id).some(m=>m.text==="Wie finde ich eine Wohnung?"));
  assert.equal((await assistant(aiRequest({question:"Wie finde ich eine Wohnung?",consent:false}))).status,400);
  assert.equal(providerRequests.length,before);
});

test("free question routes to AI without a provider call or changes to SQLite flow or choices", async () => {
  const id="free-question"; const {session}=setup(id);
  const before=store.history(id); const current=store.load(id);
  assert.equal(session.awaiting.kind,"buttons");
  const res=await chat(request(id,{text:"Wie finde ich eine Wohnung?",inlineAssistant:true}));
  assert.equal(res.status,200); const payload=await res.json();
  assert.equal(payload.inlineAssistant,"ready");
  assert.deepEqual(payload.messages,[]);
  assert.deepEqual(payload.awaiting,session.awaiting);
  assert.deepEqual(store.history(id),before);
  assert.deepEqual(store.load(id),current);
  assert.equal(store.hasSnapshot(id),false);
  assert.equal(providerRequests.length,0);
});

test("login, premium, disabled AI, and explicit members configuration remain enforced", async () => {
  const id="access"; setup(id); const before=store.history(id);
  const route=async()=> (await (await chat(request(id,{text:"Meine Frage zur Schweiz",inlineAssistant:true}))).json()).inlineAssistant;
  signedIn=false; assert.equal((await chat(request(id,{text:"Meine Frage",inlineAssistant:true}))).status,401); signedIn=true;
  premium=false; assert.equal(await route(),"premium");
  process.env.LP_AI_ACCESS="members"; assert.equal(await route(),"ready");
  delete process.env.LP_AI_ACCESS; premium=true;
  process.env.LP_AI_ENABLED="false"; assert.equal(await route(),"unavailable"); delete process.env.LP_AI_ENABLED;
  assert.deepEqual(store.history(id),before);
  assert.equal(providerRequests.length,0);
});

test("known menu keywords in German, English and Russian use the guided flow", async () => {
  for (const [lang, text] of [["de","Hauptmenü"],["en","main menu"],["ru","меню"]]) {
    const id="keyword-"+lang; setup(id,lang);
    const res=await chat(request(id,{text,inlineAssistant:true},lang));
    assert.equal(res.status,200);
    const payload=await res.json();
    assert.equal(payload.inlineAssistant,undefined);
    assert.ok(payload.messages.some(m=>m.kind==="choices"));
    assert.equal(store.hasSnapshot(id),true);
  }
});
test("button index, expected free-form input, AGB and old clients stay in the guided engine", async () => {
  const id="button"; const {session}=setup(id);
  assert.equal(session.awaiting.kind,"buttons");
  const button=await chat(request(id,{buttonIndex:0,inlineAssistant:true}));
  assert.equal(button.status,200); assert.equal((await button.json()).inlineAssistant,undefined);

  // The imported app currently uses buttons/link forms; test the engine's ask
  // primitive independently so a future free-text form never routes to AI.
  const formEngine = new FlowEngine([{id:"form",name:"Synthetic form",entry:"ask",trigger:{isWelcome:true},nodes:[
    {id:"ask",type:"ask",text:"Input",field:"answer",validate:"text",next:{node:"end"}},
    {id:"end",type:"end",text:"Done"},
  ]}]);
  const {session:formSession}=formEngine.start("form",{[AGB_FIELD]:true});
  assert.equal(formEngine.isFreeQuestion(formSession,{text:"Synthetic form response"}),false);
  const form=await formEngine.handleInput(formSession,{text:"Synthetic form response"});
  assert.equal(form.session.fields.answer,"Synthetic form response");

  setup("no-agb","de",false);
  assert.equal((await (await chat(request("no-agb",{text:"Freie Frage",inlineAssistant:true}))).json()).inlineAssistant,undefined);
  setup("old-client");
  const legacy=await (await chat(request("old-client",{text:"Freie Frage"}))).json();
  assert.equal(legacy.inlineAssistant,undefined);
  assert.ok(legacy.messages.length>0);
  assert.equal(providerRequests.length,0);
});
test("assistant endpoint requires consent, blocks ineligible members and returns curated sources", async () => {
  assert.equal((await assistant(aiRequest({question:"Wie finde ich eine Wohnung?",consent:false}))).status,400);
  signedIn=false;
  assert.equal((await assistant(aiRequest({question:"Wie finde ich eine Wohnung?",consent:true}))).status,401); signedIn=true;
  premium=false;
  assert.equal((await assistant(aiRequest({question:"Wie finde ich eine Wohnung?",consent:true}))).status,403); premium=true;
  assert.equal(providerRequests.length,0);
  const res=await assistant(aiRequest({question:"Wie finde ich eine Wohnung?",history:[],consent:true}));
  assert.equal(res.status,200); const payload=await res.json();
  assert.match(payload.answer,/Wohnungsportalen/);
  assert.doesNotMatch(payload.answer,/https?:\/\/|www\./);
  assert.ok(payload.sources.filter(s=>s.type==="official").length<=1);
  assert.ok(payload.sources.some(s=>s.url==="/gruppen/wohnen"));
  assert.ok(!payload.sources.some(s=>s.type==="service"));
  assert.ok(payload.sources.some(s=>s.url==="/tools/wohnungsfinder/index.html"));
  assert.equal(providerRequests.length,1);
  assert.equal(providerRequests[0].store,false);
  assert.match(providerRequests[0].instructions,/Hilf zuerst fachlich und konkret, ohne Werbesprache/);
  assert.match(providerRequests[0].instructions,/35–80 Wörter/);
  assert.match(providerRequests[0].instructions,/Bei aktiver Jobsuche oder Schwierigkeiten/);
  assert.equal(providerRequests[0].input.length,1);
});
test("only bounded recent KI turns are sent as context", () => {
  const turns=Array.from({length:10},(_,i)=>({role:i%2===0?"user":"assistant",text:"turn "+i}));
  assert.deepEqual(assistantHistory(turns),turns.slice(-6));
  const long=turns.map(t=>({...t,text:"🟡".repeat(1800)}));
  assert.ok(assistantHistory(long).reduce((sum,t)=>sum+Buffer.byteLength(t.text),0)<=5500);
});
test.after(()=>{db.close();rmSync(dir,{recursive:true,force:true});});
