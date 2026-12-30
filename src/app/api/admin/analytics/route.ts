import { currentAdmin } from "@/lib/auth/admin";
import { appUrl } from "@/lib/auth/session";
import { validAssistantOrigin } from "@/lib/assistant/origin";
import { getLeads, historicalCv } from "@/lib/analytics/brevo";
import { cvRows,listVideos,trackingStarted,saveVideo,deleteVideo,setManualCv,reviewedBaseline,setReviewedBaseline,importLeadSnapshot,leadSnapshot } from "@/lib/analytics/store";
import { localDay,validDay,shift,span,summarize,type Analytics } from "@/lib/analytics/model";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const response=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store","X-Robots-Tag":"noindex"}});
export async function GET(request:Request){
  if(!await currentAdmin())return response({error:"Nur für Moderatoren."},403);
  const q=new URL(request.url).searchParams,today=localDay(),from=q.get("from")??shift(today,-29),to=q.get("to")??today;
  if(!validDay(from)||!validDay(to)||to>today||span(from,to)<1||span(from,to)>366)return response({error:"Bitte Zeitraum von maximal 366 Tagen wählen."},400);
  const started=trackingStarted(),force=q.get("refresh")==="1",includeFlagged=q.get("includeFlagged")==="1";
  const reviewed=reviewedBaseline();
  const [leads,archive]=await Promise.all([getLeads(force,reviewed),historicalCv(started,today,force)]);
  const snapshot=leads.updated?null:leadSnapshot();
  const result:Analytics={from,to,today,includeFlagged,leadsUpdated:leads.updated??snapshot?.updated??null,leadsSource:leads.updated?"brevo":snapshot?"sheet":"none",leadsError:leads.error,cvSince:localDay(started),cvArchiveFrom:archive.from,cvArchiveError:archive.error,lists:leads.lists,reviewedThrough:reviewed?.through??null,reviewedCount:reviewed?.ids.length??0,...summarize(snapshot?.rows??leads.rows,[...cvRows(),...archive.rows],listVideos(),from,to,today,includeFlagged)};
  return response(result);
}
export async function POST(request:Request){
  if(!await currentAdmin())return response({error:"Nur für Moderatoren."},403);
  if(!validAssistantOrigin(request,appUrl(request))||!request.headers.get("content-type")?.startsWith("application/json"))return response({error:"Nicht erlaubt."},403);
  try{
    const raw=await request.text();if(raw.length>35000)return response({error:"Anfrage zu gross."},413);
    const body=JSON.parse(raw) as Record<string,unknown>;
    if(body.action==="saveVideo")saveVideo(body);
    else if(body.action==="deleteVideo")deleteVideo(body.id);
    else if(body.action==="setManualCv")setManualCv(body.day,body.count);
    else if(body.action==="reviewedBaseline")setReviewedBaseline(body.through,body.ids);
    else if(body.action==="importLeadSnapshot")importLeadSnapshot(body.rows);
    else return response({error:"Unbekannte Aktion."},400);
    return response({ok:true});
  }catch{return response({error:"Die Angaben konnten nicht gespeichert werden. Bitte prüfe Datum, Titel und HTTPS-Link."},400);}
}
