import { db } from "@/lib/db";
import { randomBytes } from "node:crypto";
import { localDay, validDay, shift, PLATFORMS, type Video, type CvRow, type CvSource } from "./model";
db.exec(`
CREATE TABLE IF NOT EXISTS analytics_video (id TEXT PRIMARY KEY, day TEXT NOT NULL, platform TEXT NOT NULL, title TEXT NOT NULL, url TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS analytics_cv_daily (day TEXT NOT NULL, source TEXT NOT NULL, count INTEGER NOT NULL, PRIMARY KEY(day, source));
CREATE TABLE IF NOT EXISTS analytics_state (name TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS analytics_reviewed_lead (id INTEGER PRIMARY KEY);
`);
function setStarted() {
  db.prepare("INSERT OR IGNORE INTO analytics_state(name,value) VALUES ('cv_started',?)").run(new Date().toISOString());
}
export function trackingStarted():string {
  setStarted();
  return (db.prepare("SELECT value FROM analytics_state WHERE name='cv_started'").get() as {value:string}).value;
}
/** A count, not a CV file, email address, name or identifier. Never disrupt submission if analytics fails. */
export function recordCv(source:Exclude<CvSource,"manual"|"archive">) {
  try {
    setStarted();
    db.prepare("INSERT INTO analytics_cv_daily(day,source,count) VALUES(?,?,1) ON CONFLICT(day,source) DO UPDATE SET count=count+1").run(localDay(),source);
  } catch { console.warn("LebenPlus Analytics: CV count could not be recorded"); }
}
export function cvRows():CvRow[] { return db.prepare("SELECT day,source,count FROM analytics_cv_daily ORDER BY day").all() as unknown as CvRow[]; }
export function setManualCv(day:unknown,count:unknown) {
  if(!validDay(day)||day>localDay()||typeof count!=="number"||!Number.isSafeInteger(count)||count<0||count>10000) throw new Error("Ungültiger Tageswert.");
  db.prepare("INSERT INTO analytics_cv_daily(day,source,count) VALUES(?,'manual',?) ON CONFLICT(day,source) DO UPDATE SET count=excluded.count").run(day,count);
}
export function listVideos():Video[] { return db.prepare("SELECT id,day,platform,title,url FROM analytics_video ORDER BY day DESC").all() as unknown as Video[]; }
export function saveVideo(data:Record<string,unknown>) {
  const {day,platform,title,url,id}=data;
  if(!validDay(day)||day>shift(localDay(),365)||!(PLATFORMS as readonly unknown[]).includes(platform)||typeof title!=="string"||!title.trim()||title.length>160||typeof url!=="string"||url.length>500) throw new Error("Ungültige Videodaten.");
  if(url){ const parsed=new URL(url);if(parsed.protocol!=="https:"||parsed.username||parsed.password)throw new Error("Bitte einen HTTPS-Videolink angeben.");}
  if(id!==undefined) {
    if(typeof id!=="string"||!/^lpv-[0-9a-f]{16}$/.test(id))throw new Error("Ungültiges Video.");
    if(!db.prepare("UPDATE analytics_video SET day=?,platform=?,title=?,url=? WHERE id=?").run(day,platform as string,title.trim(),url,id).changes)throw new Error("Video nicht gefunden.");
    return;
  }
  db.prepare("INSERT INTO analytics_video(id,day,platform,title,url) VALUES(?,?,?,?,?)").run("lpv-"+randomBytes(8).toString("hex"),day,platform as string,title.trim(),url);
}
export function deleteVideo(id:unknown) {
  if(typeof id!=="string"||!/^lpv-[0-9a-f]{16}$/.test(id))throw new Error("Ungültiges Video.");
  db.prepare("DELETE FROM analytics_video WHERE id=?").run(id);
}

export function reviewedBaseline():{through:string;ids:number[]}|null {
  const row=db.prepare("SELECT value FROM analytics_state WHERE name='lead_review_through'").get() as {value:string}|undefined;
  if(!row)return null;
  return {through:row.value,ids:(db.prepare("SELECT id FROM analytics_reviewed_lead").all() as {id:number}[]).map(r=>r.id)};
}
export function setReviewedBaseline(through:unknown,ids:unknown) {
  if(!validDay(through)||through>=localDay()||typeof ids!=="string"||ids.length>30000)throw new Error("Ungültiger Abgleich.");
  const values=[...new Set(ids.trim().split(/[\s,;]+/).filter(Boolean).map(Number))];
  if(values.length>5000||values.some(n=>!Number.isSafeInteger(n)||n<1))throw new Error("Nur Brevo-IDs eingeben.");
  db.exec("BEGIN IMMEDIATE");
  try{
    db.exec("DELETE FROM analytics_reviewed_lead");
    const insert=db.prepare("INSERT INTO analytics_reviewed_lead(id) VALUES(?)");for(const id of values)insert.run(id);
    db.prepare("INSERT INTO analytics_state(name,value) VALUES('lead_review_through',?) ON CONFLICT(name) DO UPDATE SET value=excluded.value").run(through);
    db.exec("COMMIT");
  } catch(e){db.exec("ROLLBACK");throw e;}
}
