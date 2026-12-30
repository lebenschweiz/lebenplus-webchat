/** Node 24, isolated DB, no real Brevo calls: node --test scripts/test-analytics.mjs */
import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import path from "node:path";
import {registerHooks} from "node:module";
import {fileURLToPath,pathToFileURL} from "node:url";
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
registerHooks({resolve(specifier,context,next){
 if(specifier.startsWith("@/"))return next(pathToFileURL(path.join(root,"src",specifier.slice(2)+".ts")).href,context);
 if(specifier.startsWith("./")&&context.parentURL?.endsWith(".ts")&&!path.extname(specifier))return next(specifier+".ts",context);
 return next(specifier,context);
}});
const dir=mkdtempSync(path.join(tmpdir(),"lp-analytics-test-"));process.env.CHAT_DB_PATH=path.join(dir,"test.db");
const {localDay,shift,validDay,summarize,trackingLink}=await import("../src/lib/analytics/model.ts");
const {normalizeContacts,configuredLists}=await import("../src/lib/analytics/brevo.ts");
const {saveVideo,listVideos,deleteVideo,setManualCv,recordCv,cvRows,reviewedBaseline,setReviewedBaseline,importLeadSnapshot,leadSnapshot}=await import("../src/lib/analytics/store.ts");
const {db}=await import("../src/lib/db.ts");
test("Zurich dates and time shifts",()=>{
 assert.equal(localDay("2027-01-06T23:05:00Z"),"2027-01-07");
 assert.equal(localDay("2026-07-06T22:01:00Z"),"2026-07-07");
 assert.equal(validDay("2026-02-30"),false);
 assert.equal(shift("2027-01-01",-1),"2026-12-31");
});
test("Brevo IDs deduplicate across source lists, test contacts excluded, no PII leaves normalization",()=>{
 const contacts=[
 {id:1,email:"person@real.example",createdAt:"2027-01-06T23:10:00Z",attributes:{SOURCE:"instagram",CONTENT:"lpv-0123456789abcdef",VORNAME:"Private"}},
 {id:1,email:"person@real.example",createdAt:"2027-01-06T23:10:00Z",attributes:{SOURCE:"instagram"}},
 {id:2,email:"test1@example.com",createdAt:"2027-01-07T06:00:00Z",attributes:{SOURCE:"instagram"}},
 {id:3,email:"new@real.example",createdAt:"2027-01-07T10:00:00Z",attributes:{SOURCE:"tiktok"}},
 ];
 const leads=normalizeContacts(contacts);
 assert.equal(leads.length,3);assert.equal(leads.filter(l=>l.excluded).length,1);
 assert.equal(leads[0].video,"lpv-0123456789abcdef");
 assert.equal(leads[0].day,"2027-01-07");assert.ok(!JSON.stringify(leads).includes("@"));
 const reviewed=normalizeContacts(contacts,[],{through:"2027-01-07",ids:[1]});
 assert.equal(reviewed.filter(l=>!l.excluded).length,1);
 assert.deepEqual(configuredLists(),[3,7]);
});
test("7 January: ten leads; direct attribution, date correlation and CVs are separate",()=>{
 const video={id:"lpv-0123456789abcdef",day:"2027-01-07",platform:"Instagram",title:"Auswandern",url:""};
 const leads=Array.from({length:10},(_,i)=>({day:"2027-01-07",channel:"Instagram",video:i<3?video.id:null,excluded:false}));
 leads.push({day:"2027-01-08",channel:"TikTok",video:null,excluded:false},{day:"2027-01-06",channel:"Instagram",video:null,excluded:false});
 const cv=[{day:"2027-01-07",source:"jobs",count:2}];
 const summary=summarize(leads,cv,[video],"2027-01-07","2027-01-08","2027-01-08");
 assert.equal(summary.days[0].leads,10);assert.equal(summary.days[0].cvs,2);assert.equal(summary.videos[0].exact,3);assert.equal(summary.videos[0].next3,11);assert.equal(summary.videos[0].previousAvg,1/7);assert.equal(summary.videos[0].complete,false);
 assert.match(trackingLink(video),/utm_content=lpv-0123456789abcdef/);
});
test("Videos, future planning, admin-reviewed historic lead IDs and manual/automatic CV counts persist",()=>{
 const today=localDay();saveVideo({day:shift(today,1),platform:"TikTok",title:"Testvideo",url:"https://www.tiktok.com/"});
 const [video]=listVideos();assert.ok(video.id.startsWith("lpv-"));
 saveVideo({...video,title:"Aktualisiert"});assert.equal(listVideos()[0].title,"Aktualisiert");
 assert.throws(()=>saveVideo({day:today,platform:"TikTok",title:"Unsafe",url:"javascript:alert(1)"}));
 deleteVideo(video.id);assert.equal(listVideos().length,0);
 setManualCv(today,3);setManualCv(today,4);recordCv("app");recordCv("jobs");recordCv("recruiter");
 assert.equal(cvRows().reduce((s,r)=>s+r.count,0),7);
 setReviewedBaseline(shift(today,-1),"1\n2,2;3");assert.equal(reviewedBaseline().ids.length,3);
 assert.throws(()=>setReviewedBaseline(today,"1"));
});
test("A reviewed Sheet snapshot is validated, replaces old rows and stores only dates and canonical channels",()=>{
 const d=shift(localDay(),-2),today=localDay();
 importLeadSnapshot(`1;${d};Instagram\n2;${d};TikTok\n3;${today};Unbekannt`);
 assert.equal(leadSnapshot().rows.length,3);
 assert.equal(reviewedBaseline().ids.length,2);
 assert.throws(()=>importLeadSnapshot(`1;${d};Instagram\ninvalid;${d};TikTok`));
 assert.equal(leadSnapshot().rows.length,3);
 importLeadSnapshot(`4;${d};Website`);
 assert.deepEqual(leadSnapshot().rows,[{day:d,channel:"Website",video:null,excluded:false}]);
 assert.deepEqual(reviewedBaseline().ids,[4]);
});
test.after(()=>{db.close();rmSync(dir,{recursive:true,force:true})});
