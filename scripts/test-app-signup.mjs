/** Node 24, kein echter Brevo-Aufruf: node --test scripts/test-app-signup.mjs */
import {test,beforeEach} from "node:test";
import assert from "node:assert/strict";
process.env.BREVO_API_KEY="test-key";
const calls=[];let handler;
globalThis.fetch=async(url,init={})=>{const c={url:String(url),method:init.method??"GET",body:init.body?JSON.parse(init.body):undefined};calls.push(c);const [status,body]=handler(c);return new Response(body==null?"":JSON.stringify(body),{status});};
const {addAppSignup,nameAttributes,missingAttributes}=await import("../src/lib/mail/contacts.ts");
beforeEach(()=>{calls.length=0;});
const lists={lists:[{id:3,name:"Lebenplus Leads",folderId:1},{id:7,name:"Webinar",folderId:1}]};
test("Namen aufteilen",()=>{
  assert.deepEqual(nameAttributes("Max  Muster Meier"),{VORNAME:"Max",NACHNAME:"Muster Meier"});
  assert.deepEqual(nameAttributes("Anna"),{VORNAME:"Anna"});
  assert.deepEqual(nameAttributes(null),{});
});
test("nur leere Felder füllen",()=>{
  assert.deepEqual(missingAttributes({SOURCE:"instagram",VORNAME:""},{VORNAME:"Max",SOURCE:"app"}),{VORNAME:"Max"});
});
test("neuer Kontakt: Liste anlegen, Kontakt mit SOURCE=app, ohne SMS",async()=>{
  handler=c=>c.url.includes("contacts/lists?")?[200,lists]:c.url.endsWith("contacts/lists")?[201,{id:11}]:[201,{id:99}];
  await addAppSignup("neu@example.ch","Max Muster");
  assert.deepEqual(calls.map(c=>c.method+" "+c.url.replace("https://api.brevo.com/v3/","")),["GET contacts/lists?limit=50&offset=0","POST contacts/lists","POST contacts"]);
  assert.deepEqual(calls[1].body,{name:"App-Nutzer",folderId:1});
  assert.deepEqual(calls[2].body,{email:"neu@example.ch",attributes:{VORNAME:"Max",NACHNAME:"Muster",SOURCE:"app"},listIds:[11]});
  assert.equal(calls[2].body.updateEnabled,undefined);
});
test("bestehender Kontakt: SOURCE bleibt, Liste wird ergänzt, Listen-ID gemerkt",async()=>{
  handler=c=>c.method==="POST"?[400,{code:"duplicate_parameter",message:"Contact already exist"}]:c.method==="GET"?[200,{attributes:{SOURCE:"instagram",VORNAME:"Maxi"}}]:[204,null];
  await addAppSignup("alt@example.ch","Max Muster");
  assert.deepEqual(calls.map(c=>c.method),["POST","GET","PUT"]);
  assert.ok(calls[2].url.endsWith("contacts/alt%40example.ch"));
  assert.deepEqual(calls[2].body,{listIds:[11],attributes:{NACHNAME:"Muster"}});
});
test("Brevo-Fehler bricht nichts ab",async()=>{
  handler=()=>[500,{message:"down"}];
  const err=console.error;console.error=()=>{};
  try{await addAppSignup("x@example.ch",null);}finally{console.error=err;}
  assert.equal(calls.length,1);
});
