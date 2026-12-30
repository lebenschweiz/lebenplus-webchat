import { channel, localDay, shift, videoKey, type Lead, type CvRow } from "./model";
const LISTS_DEFAULT=[3,7]; // Fahrplan und Webinar 22.12., dokumentierte LebenPlus-Listen.
export function configuredLists():number[] {
  const s=process.env.ANALYTICS_BREVO_LIST_IDS;
  if(!s) return LISTS_DEFAULT;
  const items=s.split(",").map(s=>Number(s.trim()));
  if(!items.length||items.length>10||items.some(n=>!Number.isSafeInteger(n)||n<1)) throw new Error("Ungültige Brevo-Listen-Konfiguration.");
  return [...new Set(items)];
}
type Contact={id?:number;email?:string;createdAt?:string;attributes?:Record<string,unknown>};
const string=(v:unknown)=>typeof v==="string"?v.trim():"";
export function normalizeContacts(contacts:Contact[],excludedEmails:string[]=[],reviewed?:{through:string;ids:number[]} | null):Lead[] {
  const unique=new Map<string,Contact>(), blacklist=new Set(excludedEmails.map(s=>s.trim().toLowerCase()).filter(Boolean));
  for(const c of contacts) {
    const email=string(c.email).toLowerCase(), key=c.id!=null?"id:"+c.id:email?"email:"+email:"";
    if(key&&!unique.has(key))unique.set(key,c);
  }
  const approvedIds=new Set(reviewed?.ids??[]);
  return Array.from(unique.values()).flatMap(c=>{
    const day=localDay(c.createdAt??"");if(!day)return [];
    const a=c.attributes??{},email=string(c.email).toLowerCase(),name=string(a.VORNAME||a.FIRSTNAME).toLowerCase(),phone=string(a.TELEFON||a.SMS).replace(/[\s()-]/g,"");
    const technical=blacklist.has(email)||email.endsWith("@lebenplus-community.ch")||email.endsWith("@lebenplus-consulting.ch")||/^(formtest|wtest|test[0-9._+-]*)(?:@|[._+-])/.test(email)||/@example\.(com|org|net)$/.test(email)||/^test(?:\d+)?$/.test(name)||name==="bruce wayne"||/^\+1202555/.test(phone)||/^\+491512345678/.test(phone)||/^\+41791234567$/.test(phone);
    const excluded=reviewed&&day<=reviewed.through?!(typeof c.id==="number"&&approvedIds.has(c.id)):technical;
    const content=videoKey(a.CONTENT)||string(a.SOURCE).split("|").map(videoKey).find(Boolean)||null;
    return [{day,channel:channel(a.SOURCE),video:content,excluded}];
  });
}
async function get<T>(pathname:string,params:Record<string,string>):Promise<T>{
  const key=(pathname.startsWith("contacts/")?process.env.ANALYTICS_BREVO_API_KEY?.trim()||process.env.BREVO_API_KEY?.trim():process.env.BREVO_API_KEY?.trim());if(!key)throw Error("Brevo-API-Schlüssel fehlt.");
  const url=new URL("https://api.brevo.com/v3/"+pathname);url.search=new URLSearchParams(params).toString();
  const res=await fetch(url,{headers:{"api-key":key,Accept:"application/json"},cache:"no-store",signal:AbortSignal.timeout(12000)});
  if(!res.ok)throw Error("Brevo HTTP "+res.status);
  return res.json() as Promise<T>;
}
let leadCache:{rows:Lead[];updated:string;key:string}|null=null;
export async function getLeads(force=false,reviewed?:{through:string;ids:number[]} | null):Promise<{rows:Lead[];updated:string|null;error:string|null;lists:number[]}>{
  let lists:number[];try{lists=configuredLists();}catch{return {rows:[],updated:null,error:"Brevo-Listen-Konfiguration ungültig.",lists:[]};}
  const exclusions=[...(process.env.ANALYTICS_EXCLUDE_EMAILS??"").split(","),...(process.env.ADMIN_EMAILS??"").split(",")];
  const key=JSON.stringify([lists,exclusions,reviewed]);
  if(!force&&leadCache?.key===key&&Date.now()-Date.parse(leadCache.updated)<120000)return {...leadCache,error:null,lists};
  try {
    const pages=await Promise.all(lists.map(async list=>{
      const all:Contact[]=[];
      for(let offset=0;offset<10000;offset+=500){
        const data=await get<{contacts?:Contact[];count?:number}>("contacts/lists/"+list+"/contacts",{limit:"500",offset:String(offset),sort:"asc"});
        const chunk=data.contacts;if(!Array.isArray(chunk))throw Error("Ungültige Brevo-Daten.");
        all.push(...chunk);if(chunk.length<500||(typeof data.count==="number"&&all.length>=data.count))return all;
      }
      throw Error("Brevo-Liste zu gross; Abruf begrenzt.");
    }));
    leadCache={rows:normalizeContacts(pages.flat(),exclusions,reviewed),updated:new Date().toISOString(),key};
    return {...leadCache,error:null,lists};
  } catch(error) {
    const message=error instanceof Error&&/^Brevo HTTP \d+$/.test(error.message)?error.message:"Brevo konnte nicht vollständig gelesen werden.";
    return {rows:leadCache?.key===key?leadCache.rows:[],updated:leadCache?.key===key?leadCache.updated:null,error:message,lists};
  }
}
let archiveCache:{rows:CvRow[];from:string;started:string;updated:number}|null=null;
/** Metadata only, restricted to the dossier inbox. Subject prefix proves an
 * upload from /api/unterlagen; historical Job-Anfragen may not have a CV.
 */
export async function historicalCv(started:string,today:string,force=false):Promise<{rows:CvRow[];from:string|null;error:string|null}>{
  const from=shift(today,-29),end=localDay(started);
  if(end<from)return {rows:[],from:null,error:null};
  if(!force&&archiveCache?.started===started&&archiveCache.from===from&&Date.now()-archiveCache.updated<120000)return {...archiveCache,error:null};
  try{
    const email=process.env.UNTERLAGEN_TO?.trim()||"lebenschweizconsulting@gmail.com",seen=new Set<string>(),counts=new Map<string,number>();
    for(let offset=0;offset<5000;offset+=500){
      const data=await get<{transactionalEmails?:{date?:string;subject?:string;messageId?:string;uuid?:string}[];count?:number}>("smtp/emails",{email,startDate:from,endDate:end,limit:"500",offset:String(offset),sort:"desc"});
      const records=data.transactionalEmails;if(!Array.isArray(records))throw Error("Ungültige Mail-Metadaten.");
      for(const row of records){
        if(!row.date||Date.parse(row.date)>=Date.parse(started)||!row.subject?.startsWith("Unterlagen-Check:"))continue;
        const id=row.messageId||row.uuid;if(!id||seen.has(id))continue;seen.add(id);
        const day=localDay(row.date);if(day)counts.set(day,(counts.get(day)??0)+1);
      }
      if(records.length<500||(typeof data.count==="number"&&offset+records.length>=data.count)){
        archiveCache={rows:[...counts].map(([day,count])=>({day,count,source:"archive"})),from,started,updated:Date.now()};return {...archiveCache,error:null};
      }
    }
    throw Error("Archiv zu gross.");
  }catch{return {rows:archiveCache?.started===started?archiveCache.rows:[],from:archiveCache?.started===started?archiveCache.from:null,error:"Historische Brevo-Mail-Metadaten nicht vollständig verfügbar."};}
}
