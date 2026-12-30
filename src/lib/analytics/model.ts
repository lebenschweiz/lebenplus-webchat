export const ZONE = "Europe/Zurich";
export const CHANNELS = ["Instagram","TikTok","YouTube","Telegram","Facebook","Website","E-Mail","Andere","Unbekannt"] as const;
export const PLATFORMS = ["Instagram","TikTok","YouTube","Telegram","Facebook","Andere"] as const;
export type Channel = typeof CHANNELS[number];
export type Platform = typeof PLATFORMS[number];
export type CvSource = "app" | "jobs" | "recruiter" | "manual" | "archive";
export type Lead = { day: string; channel: Channel; video: string | null; excluded: boolean };
export type Video = { id: string; day: string; platform: Platform; title: string; url: string };
export type CvRow = { day: string; source: CvSource; count: number };
export type Day = { day: string; leads: number; raw: number; cvs: number; videos: number };
export type VideoStats = Video & { tracking: string; exact: number; dayLeads: number; next3: number; previousAvg: number; complete: boolean };
export type Analytics = { from: string; to: string; today: string; days: Day[]; leads: number; raw: number; excluded: number; previous: number; cvs: number; cvBySource: {source:CvSource;count:number}[]; exact: number; channels: {channel:Channel;count:number}[]; videos: VideoStats[]; leadsUpdated: string | null; leadsSource: "brevo"|"sheet"|"none"; leadsError: string | null; cvSince: string; cvArchiveFrom: string | null; cvArchiveError: string | null; lists: number[]; includeFlagged: boolean; reviewedThrough: string|null; reviewedCount: number };
const dateFormat = new Intl.DateTimeFormat("en-CA", {timeZone:ZONE,year:"numeric",month:"2-digit",day:"2-digit"});
export function localDay(input: string | Date = new Date()): string {
  const d = new Date(input);
  if (Number.isNaN(d.valueOf())) return "";
  const parts = dateFormat.formatToParts(d);
  return ["year","month","day"].map(k=>parts.find(p=>p.type===k)?.value).join("-");
}
export function validDay(s: unknown): s is string {
  return typeof s==="string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && localDay(s+"T12:00:00Z") === s;
}
export function shift(day: string, delta: number): string {
  const d = new Date(day+"T12:00:00Z"); d.setUTCDate(d.getUTCDate()+delta); return d.toISOString().slice(0,10);
}
export function span(from:string,to:string) { return Math.round((Date.parse(to)-Date.parse(from))/86400000)+1; }
export function inRange(day:string,from:string,to:string){return day>=from&&day<=to;}
export function channel(raw: unknown): Channel {
  const s=typeof raw==="string"?raw.toLowerCase().split("|").map(v=>v.trim()):[];
  if(s.some(v=>["instagram","ig"].includes(v))) return "Instagram";
  if(s.some(v=>["tiktok","tt"].includes(v))) return "TikTok";
  if(s.some(v=>["youtube","yt"].includes(v))) return "YouTube";
  if(s.some(v=>["telegram","tg"].includes(v))) return "Telegram";
  if(s.some(v=>["facebook","fb","meta"].includes(v))) return "Facebook";
  if(s.some(v=>["brevo","email","newsletter","mail"].includes(v))) return "E-Mail";
  if(s.some(v=>["website","web","google","direct","exit-popup"].includes(v))) return "Website";
  return s.some(Boolean)?"Andere":"Unbekannt";
}
export function videoKey(value: unknown): string | null {
  return typeof value==="string"&&/^lpv-[0-9a-f]{16}$/.test(value)?value:null;
}
export function trackingLink(video:Video) {
  const u=new URL("https://lebenplus-community.ch/");
  u.searchParams.set("utm_source",video.platform==="Andere"?"andere":video.platform.toLowerCase());
  u.searchParams.set("utm_medium","social");u.searchParams.set("utm_campaign","video");u.searchParams.set("utm_content",video.id);
  return u.toString();
}
export function summarize(leads:Lead[],cv:CvRow[],videos:Video[],from:string,to:string,today:string,includeFlagged=false) {
  const clean = leads.filter(l=>includeFlagged||!l.excluded);
  const selected=clean.filter(l=>inRange(l.day,from,to));
  const raw=leads.filter(l=>inRange(l.day,from,to)).length;
  const selectedCV=cv.filter(r=>inRange(r.day,from,to));
  const count=(a:string,b:string)=>clean.filter(l=>inRange(l.day,a,b)).length;
  const n=span(from,to);
  const days:Day[]=Array.from({length:n},(_,i)=>{
    const day=shift(from,i);
    return {day,leads:count(day,day),raw:leads.filter(l=>l.day===day).length,cvs:selectedCV.filter(c=>c.day===day).reduce((s,c)=>s+c.count,0),videos:videos.filter(v=>v.day===day).length};
  });
  const exact=selected.filter(l=>l.video&&videos.some(v=>v.id===l.video)).length;
  return {days,leads:selected.length,raw,excluded:leads.filter(l=>l.excluded&&inRange(l.day,from,to)).length,
    previous:count(shift(from,-n),shift(from,-1)),cvs:selectedCV.reduce((s,c)=>s+c.count,0),exact,
    cvBySource:(["app","jobs","recruiter","manual","archive"] as const).map(source=>({source,count:selectedCV.filter(r=>r.source===source).reduce((s,r)=>s+r.count,0)})),
    channels:CHANNELS.map(channel=>({channel,count:selected.filter(l=>l.channel===channel).length})).filter(x=>x.count>0).sort((a,b)=>b.count-a.count),
    videos:videos.filter(v=>inRange(v.day,from,to)||v.day>today).sort((a,b)=>b.day.localeCompare(a.day)).map(v=>({...v,tracking:trackingLink(v),exact:selected.filter(l=>l.video===v.id).length,dayLeads:count(v.day,v.day),next3:count(v.day,shift(v.day,2)),previousAvg:count(shift(v.day,-7),shift(v.day,-1))/7,complete:shift(v.day,2)<=today}))};
}
