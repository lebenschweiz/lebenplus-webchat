/** Run with Node 24: node --experimental-transform-types --test scripts/test-group-counts.mjs */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { registerHooks } from "node:module";

const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dir=mkdtempSync(path.join(tmpdir(),"lp-group-counts-"));
process.env.CHAT_DB_PATH=path.join(dir,"test.db");
process.env.ADMIN_EMAILS="moderator@example.test";
delete process.env.BREVO_API_KEY;
let signedIn=true;
globalThis.groupViewer=()=>signedIn ? { id:"reader", email:"reader@example.test" } : null;
const hooks=registerHooks({
  resolve(specifier,context,next) {
    if (specifier==="@/lib/auth/session")
      return {url:"data:text/javascript,"+encodeURIComponent("export const currentUser=async()=>globalThis.groupViewer()"),shortCircuit:true};
    if(specifier.startsWith("@/"))return next(pathToFileURL(path.join(root,"src",specifier.slice(2)+".ts")).href,context);
    if(specifier.startsWith(".")&&context.parentURL?.endsWith(".ts")&&!path.extname(specifier))return next(specifier+".ts",context);
    return next(specifier,context);
  }
});
const { db }=await import("../src/lib/db.ts");
const { getUser }=await import("../src/lib/auth/accounts.ts");
const { GROUPS, groupParticipantCounts, addMessage, deleteMessage, groupAccess, isModerator }=await import("../src/lib/groups.ts");
const { GET }=await import("../src/app/api/gruppen/teilnehmer/route.ts");
hooks.deregister();

const stamp="2026-12-31T12:00:00.000Z";
for(const id of ["reader","alice","bob","moderator","deleted-only"]) {
  db.prepare("INSERT INTO users(id,email,name,created_at) VALUES(?,?,?,?)").run(id,id+"@example.test",id,stamp);
}
const message=(slug,user,deleted=0)=>db.prepare(
  "INSERT INTO group_messages(group_slug,user_id,author,text,created_at,deleted) VALUES(?,?,?,?,?,?)"
).run(slug,user,"unused name","test message",stamp,deleted);

test("empty groups and registered-only accounts (including moderator) count zero",()=>{
  assert.deepEqual(groupParticipantCounts(),Object.fromEntries(GROUPS.map(g=>[g.slug,0])));
  assert.equal(isModerator(getUser("moderator")),true);
});
test("distinct valid authors counted once per known group; deleted-only, orphan and unknown group ignored",()=>{
  message("jobs","alice");message("jobs","alice");message("jobs","bob");
  message("wohnen","alice");message("jobs","deleted-only",1);
  message("jobs","orphan");message("lpg-core","orphan");
  message("unknown","alice");
  assert.deepEqual(groupParticipantCounts(),{jobs:2,wohnen:1,selbststaendige:0,eltern:0,"lpg-core":0});
});
test("actual logged-in post changes count; additional posts and moderation do not inflate it",()=>{
  const moderator=getUser("moderator");
  const initial=groupParticipantCounts();
  assert.equal(initial.jobs,2);
  const first=addMessage("jobs",moderator,"actual participation");
  assert.equal(groupParticipantCounts().jobs,3);
  const second=addMessage("jobs",moderator,"another message");
  assert.equal(groupParticipantCounts().jobs,3);
  // Removing one visible post retains membership in the aggregate; removing the last removes it.
  assert.equal(deleteMessage("jobs",first.id,moderator),true);
  assert.equal(groupParticipantCounts().jobs,3);
  assert.equal(deleteMessage("jobs",second.id,moderator),true);
  assert.deepEqual(groupParticipantCounts(),initial);
});
test("aggregate endpoint requires login and returns counts only, not names, emails, IDs or messages",async()=>{
  signedIn=true;
  const response=await GET();
  assert.equal(response.status,200);
  assert.equal(response.headers.get("cache-control"),"private, no-store");
  const data=await response.json();
  assert.deepEqual(data,{counts:{jobs:2,wohnen:1,selbststaendige:0,eltern:0,"lpg-core":0}});
  assert.doesNotMatch(JSON.stringify(data),/alice|moderator|@example|test message/);
  message("selbststaendige","bob");
  assert.equal((await (await GET()).json()).counts.selbststaendige,1);
  signedIn=false;
  const blocked=await GET();
  assert.equal(blocked.status,401);
  assert.equal(blocked.headers.get("cache-control"),"private, no-store");
  assert.equal("counts" in await blocked.json(),false);
});
test("free and premium group permissions unchanged, moderators not given automatic access",()=>{
  const reader=getUser("reader"),moderator=getUser("moderator");
  const jobs=GROUPS.find(g=>g.slug==="jobs"),home=GROUPS.find(g=>g.slug==="wohnen");
  assert.equal(groupAccess(jobs,null,false),"login");
  assert.equal(groupAccess(jobs,reader,false),"ok");
  assert.equal(groupAccess(home,reader,false),"premium");
  assert.equal(groupAccess(home,moderator,false),"premium");
  assert.equal(groupAccess(home,moderator,true),"ok");
});
after(()=>{hooks.deregister();db.close();rmSync(dir,{recursive:true,force:true})});
