"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BrandMark } from "@/components/Brand";
import ThemeToggle from "@/components/ThemeToggle";
import { localDay,shift,PLATFORMS,type Analytics,type VideoStats,type Day } from "@/lib/analytics/model";
const num=new Intl.NumberFormat("de-CH");
const format=(v:number)=>num.format(v);
const dateLabel=(s:string)=>s.split("-").reverse().join(".");
const sourceNames={app:"App · Unterlagen",jobs:"Jobportal · CV",recruiter:"Recruiter Match",manual:"Manuell ergänzt",archive:"Brevo Altbestand"};
const box="min-w-0 rounded-2xl border border-line bg-surface p-4 shadow-[var(--shadow-sm)] sm:p-6";
const button="inline-flex items-center justify-center rounded-xl border border-line px-3 py-2 text-sm font-semibold text-ink hover:border-accent disabled:opacity-50";
const goldButton=button+" bg-accent text-accent-fg border-accent hover:bg-accent-hover";
const field="min-w-0 rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-accent";
const emptyVideo={day:localDay(),platform:"Instagram",title:"",url:"",id:undefined as string|undefined};
export default function AnalyticsDashboard(){
 const today=localDay();
 const [from,setFrom]=useState(shift(today,-29)),[to,setTo]=useState(today),[includeFlagged,setIncludeFlagged]=useState(false);
 const sequence=useRef(0);
 const chartRef=useRef<HTMLDivElement>(null);
 const [review,setReview]=useState({through:shift(today,-1),ids:""});
 const [data,setData]=useState<Analytics|null>(null),[busy,setBusy]=useState(true),[error,setError]=useState(""),[selected,setSelected]=useState(today);
 const [video,setVideo]=useState(emptyVideo),[manual,setManual]=useState({day:today,count:"0"}),[saving,setSaving]=useState(false),[feedback,setFeedback]=useState("");
 const load=useCallback(async(force=false)=>{
  const request=++sequence.current;setBusy(true);setError("");
  try{
   const q=new URLSearchParams({from,to,includeFlagged:includeFlagged?"1":"0",refresh:force?"1":"0"});
   const res=await fetch("/api/admin/analytics?"+q,{cache:"no-store"});
   const body=await res.json();if(!res.ok)throw Error(body.error??"Daten konnten nicht geladen werden.");
   if(request===sequence.current)setData(body);
  }catch(e){if(request===sequence.current)setError(e instanceof Error?e.message:"Daten konnten nicht geladen werden.");}
  finally{if(request===sequence.current)setBusy(false);}
 },[from,to,includeFlagged]);
 useEffect(()=>{void load();},[load]);
 useEffect(()=>{const chart=chartRef.current;if(chart)chart.scrollLeft=chart.scrollWidth;},[data?.from,data?.to]);
 const selectRange=(days:number)=>{setFrom(shift(today,-days+1));setTo(today);setSelected(today);};
 async function mutate(body:Record<string,unknown>){
  setSaving(true);setFeedback("");
  try{
   const r=await fetch("/api/admin/analytics",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const out=await r.json();if(!r.ok)throw Error(out.error??"Speichern fehlgeschlagen.");
   setFeedback("Gespeichert.");await load();return true;
  }catch(e){setFeedback(e instanceof Error?e.message:"Speichern fehlgeschlagen.");return false;}
  finally{setSaving(false);}
 }
 const selectedDay=data?.days.find(d=>d.day===selected)??data?.days.at(-1);
 const selectedVideos=data?.videos.filter(v=>v.day===selectedDay?.day)??[];
 const previous=data?.previous??0,delta=data?data.leads-previous:0,peak=useMemo(()=>data?.days.reduce<Day|null>((peak,d)=>!peak||d.leads>peak.leads?d:peak,null),[data]);
 const maxCount=Math.max(1,...(data?.days??[]).map(d=>Math.max(d.leads,d.cvs)));
 async function copyLink(link:string){try{await navigator.clipboard.writeText(link);setFeedback("Tracking-Link kopiert.");}catch{setFeedback("Link bitte direkt markieren und kopieren.");}}
 function exportCsv(){if(!data)return;const rows=["Datum;Leads;Brevo roh;Unterlagen;Videos",...data.days.map(d=>[d.day,d.leads,d.raw,d.cvs,d.videos].join(";"))];const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\uFEFF",rows.join("\n")],{type:"text/csv;charset=utf-8"}));a.download="lebenplus-analytics-"+data.from+"-"+data.to+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
 return <div className="min-h-dvh bg-bg text-ink"><header className="sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur">
  <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3 sm:px-7"><BrandMark size={38}/><div className="min-w-0 flex-1"><p className="text-xs font-semibold tracking-widest text-accent">LEBENPLUS · INTERN</p><h1 className="text-xl font-bold tracking-tight">Analytics</h1></div><Link className={button} href="/konto">Zum Konto</Link><ThemeToggle/></div>
 </header><main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-7 sm:py-8">
 <section className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm text-muted">Marketing & Recruiting</p><h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Was bringt uns neue Leads?</h2><p className="mt-2 max-w-2xl text-sm text-muted">Brevo-Kontakte, eingereichte Unterlagen und veröffentlichte Videos im Zeitverlauf. Direkte Tracking-Zuordnung und zeitliche Hinweise werden getrennt gezeigt.</p></div><button type="button" onClick={()=>void load(true)} disabled={busy} className={goldButton}>{busy?"Lädt …":"Daten aktualisieren"}</button></section>
 <section className={box}><div className="flex flex-wrap items-end gap-3"><div className="flex flex-wrap gap-2">{[7,30,90].map(n=><button key={n} onClick={()=>selectRange(n)} type="button" className={button+(from===shift(today,-n+1)&&to===today?" border-accent bg-accent-soft":"")}>{n} Tage</button>)}</div>
 <label className="flex flex-col gap-1 text-xs text-muted">Von<input className={field} type="date" value={from} max={to} onChange={e=>setFrom(e.target.value)}/></label>
 <label className="flex flex-col gap-1 text-xs text-muted">Bis<input className={field} type="date" value={to} min={from} max={today} onChange={e=>setTo(e.target.value)}/></label>
 <label className="flex items-center gap-2 py-2 text-sm text-muted"><input type="checkbox" className="accent-accent" checked={includeFlagged} onChange={e=>setIncludeFlagged(e.target.checked)}/> Test-/Verdachtskontakte einbeziehen</label><button type="button" className={button+" ml-auto"} onClick={exportCsv} disabled={!data||busy}>CSV exportieren</button>
 </div><p className="mt-3 text-xs text-muted">Schweizer Zeit · Brevo-Listen {data?.lists.join(" / ")||"3 / 7"} · {data?.leadsUpdated?"Stand "+new Date(data.leadsUpdated).toLocaleString("de-CH",{timeZone:"Europe/Zurich"}):"Noch nicht abgerufen"}{data?.leadsError&&data.leadsUpdated?" · letzter erfolgreicher Stand":""}</p></section>
 {error&&<p role="alert" className="rounded-xl border border-line bg-surface p-4 text-sm text-ink">{error}</p>}
 {!data&&busy&&<p role="status" className={box}>Daten werden geladen …</p>}
 {data&&<>
 {data.leadsError&&<p role="alert" className="rounded-xl border border-amber-600/50 bg-surface p-4 text-sm text-ink">Brevo: {data.leadsError} {data.leadsUpdated?"Angezeigt wird der letzte erfolgreiche Stand.":"Leads sind derzeit nicht verfügbar; 0 ist hier kein bestätigter Wert."}</p>}
 <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
 <Kpi label="Neue Leads" value={data.leadsUpdated?format(data.leads):"–"} sub={data.leadsUpdated?(delta>=0?"+":"")+format(delta)+" ggü. vorherigem gleich langen Zeitraum":"Brevo nicht verfügbar"} accent/>
 <Kpi label="Unterlagen / CVs" value={format(data.cvs)} sub="Einsendungen, nicht einzelne Dateien"/>
 <Kpi label="Direkt zugeordnet" value={data.leadsUpdated?format(data.exact):"–"} sub="Leads mit eindeutiger Video-ID"/>
 <Kpi label="Veröffentlichte Videos" value={format(data.videos.filter(v=>v.day<=today).length)} sub={peak&&data.leadsUpdated&&peak.leads>0?"Lead-Spitze: "+dateLabel(peak.day):"Videos selbst eintragen"}/>
 </div>
 <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(250px,1fr)]">
 <section className={box}><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg font-semibold">Tagesverlauf</h3><p className="mt-1 text-xs text-muted">Datum antippen für Tagesdetails</p></div><div className="flex gap-3 text-xs text-muted"><span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-accent"/>Leads</span><span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-sky-500"/>CVs</span><span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-emerald-500"/>Video</span></div></div>
 <div ref={chartRef} className="max-w-full overflow-x-auto pb-2"><div className="flex gap-1" style={{minWidth:Math.max(data.days.length*24,300)}}><div className="flex h-40 w-7 shrink-0 flex-col justify-between text-right text-[11px] text-muted"><span>{maxCount}</span><span>{Math.round(maxCount/2)}</span><span>0</span></div><div className="flex flex-1 gap-0.5">{data.days.map((d,i)=><button key={d.day} title={dateLabel(d.day)+": "+d.leads+" Leads, "+d.cvs+" CVs"} aria-label={dateLabel(d.day)+", "+d.leads+" Leads, "+d.cvs+" Unterlagen, "+d.videos+" Videos"} type="button" onClick={()=>setSelected(d.day)} className={"group relative flex min-w-[20px] flex-1 flex-col items-center rounded border border-transparent focus:border-accent "+(selectedDay?.day===d.day?"bg-accent-soft":"hover:bg-surface-2")}><div className="flex h-40 w-full items-end justify-center gap-[2px] border-b border-line px-1"><span className="w-2 rounded-t bg-accent" style={{height:d.leads?100*d.leads/maxCount+"%":"2px",opacity:d.leads?1:0.2}}/><span className="w-2 rounded-t bg-sky-500" style={{height:d.cvs?100*d.cvs/maxCount+"%":"2px",opacity:d.cvs?1:0.2}}/>{d.videos>0&&<span className="absolute top-1 h-2 w-2 rounded-full bg-emerald-500"/>}</div><span className="mt-1 text-[10px] tabular-nums text-muted">{data.days.length<=14||i%Math.max(2,Math.floor(data.days.length/15))===0||i===data.days.length-1?d.day.slice(8)+"."+d.day.slice(5,7):" "}</span></button>)}</div></div></div>
 {selectedDay&&<div className="mt-4 rounded-xl bg-surface-2 p-4"><p className="font-semibold text-ink">{dateLabel(selectedDay.day)}</p><div className="mt-2 flex flex-wrap gap-4 text-sm"><span><strong className="text-accent">{data.leadsUpdated?selectedDay.leads:"–"}</strong> neue Leads</span><span><strong className="text-sky-500">{selectedDay.cvs}</strong> Unterlagen</span><span><strong>{selectedDay.videos}</strong> Videos</span></div>{selectedVideos.length>0?<ul className="mt-3 space-y-1 text-sm">{selectedVideos.map(v=><li key={v.id}>{v.platform}: {v.title} · {v.exact} direkt zugeordnet</li>)}</ul>:<p className="mt-2 text-xs text-muted">Für diesen Tag ist kein Video eingetragen.</p>}</div>}
 </section>
 <section className={box}><h3 className="text-lg font-semibold">Lead-Quellen</h3><p className="mb-4 mt-1 text-xs text-muted">Quelle aus Brevo-UTM-Daten</p>{data.channels.length?data.channels.map(c=><div key={c.channel} className="mb-3"><div className="mb-1 flex justify-between text-sm"><span>{c.channel}</span><strong>{c.count}</strong></div><div className="h-2 rounded-full bg-surface-2"><div className="h-2 rounded-full bg-accent" style={{width:(c.count/Math.max(1,data.leads)*100)+"%"}}/></div></div>):<p className="text-sm text-muted">Keine bestätigten Quellen im Zeitraum.</p>}<div className="mt-5 border-t border-line pt-4 text-xs text-muted">Rohe Brevo-Kontakte: {data.leadsUpdated?data.raw:"–"}<br/>Technisch markiert: {data.leadsUpdated?data.excluded:"–"}<br/>{data.reviewedThrough?"Manuell geprüft bis "+dateLabel(data.reviewedThrough)+" ("+data.reviewedCount+" IDs). Danach technische Filter.":"Technischer Filter; manuell bereinigtes Lead-Sheet kann abweichen."}</div></section>
 </div>
 <section className={box}><h3 className="text-lg font-semibold">Video-Auswertung</h3><p className="mt-1 text-sm text-muted">Ein eigener Tracking-Link verbindet Leads über die eindeutige UTM-Video-ID. Tagesanstiege ohne Tracking-ID sind zeitliche Hinweise, kein Wirkungsnachweis.</p>
 <form className="mt-4 grid gap-3 rounded-xl bg-surface-2 p-4 md:grid-cols-4" onSubmit={async e=>{e.preventDefault();if(await mutate({action:"saveVideo",...video})){setVideo({...emptyVideo,day:today});setSelected(video.day);}}}>
 <label className="flex flex-col gap-1 text-xs text-muted">Veröffentlichung / Planung<input className={field} type="date" required value={video.day} max={shift(today,365)} onChange={e=>setVideo({...video,day:e.target.value})}/></label>
 <label className="flex flex-col gap-1 text-xs text-muted">Plattform<select className={field} value={video.platform} onChange={e=>setVideo({...video,platform:e.target.value})}>{PLATFORMS.map(p=><option key={p}>{p}</option>)}</select></label>
 <label className="flex flex-col gap-1 text-xs text-muted">Video-Titel<input className={field} required maxLength={160} value={video.title} placeholder="z. B. Auswandern in 90 Tagen" onChange={e=>setVideo({...video,title:e.target.value})}/></label>
 <label className="flex flex-col gap-1 text-xs text-muted">Video-URL (optional)<input className={field} type="url" maxLength={500} value={video.url} placeholder="https://…" onChange={e=>setVideo({...video,url:e.target.value})}/></label>
 <div className="flex flex-wrap gap-2 md:col-span-4"><button className={goldButton} disabled={saving} type="submit">{video.id?"Änderungen speichern":"Video eintragen & Tracking-Link erstellen"}</button>{video.id&&<button type="button" className={button} onClick={()=>setVideo(emptyVideo)}>Abbrechen</button>}</div>
 </form>
 <div className="mt-4 max-w-full overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="border-b border-line text-xs text-muted"><tr>{["Video / Datum","Direkte Leads","Leads am Tag","Tag 0–2","Ø 7 Tage davor","Tracking / Aktion"].map(x=><th key={x} className="px-2 py-3">{x}</th>)}</tr></thead><tbody>{data.videos.map(v=><VideoRow key={v.id} video={v} unavailable={!data.leadsUpdated} onCopy={()=>void copyLink(v.tracking)} onEdit={()=>{setVideo({day:v.day,platform:v.platform,title:v.title,url:v.url,id:v.id});}} onDelete={()=>{if(confirm("Dieses Video aus der internen Liste entfernen? Bestehende Brevo-Leads bleiben erhalten."))void mutate({action:"deleteVideo",id:v.id});}}/>)}</tbody></table>{!data.videos.length&&<p className="py-5 text-center text-sm text-muted">Noch keine Videos im gewählten Zeitraum oder in Planung.</p>}</div>
 <p className="mt-3 text-xs text-muted">Tracking-Link als CTA verwenden. Der Fahrplan auf der Startseite erfasst utm_content in Brevo; Bio-Links ohne Video-ID erlauben nur Kanalzuordnung.</p></section>
 <section className={box}><details><summary className="cursor-pointer font-semibold text-ink">Abgleich mit dem bereinigten Brevo-Lead-Sheet</summary><p className="mt-2 text-sm text-muted">Optional: Vorhandene, bereits geprüfte Brevo-IDs bis zu einem abgeschlossenen Datum importieren. Für diese historischen Tage werden dann exakt die bestätigten Kontakte gezählt. Nur numerische Brevo-IDs, keine Namen oder E-Mails. Neue Leads bleiben automatisch sichtbar.</p><form className="mt-3 flex flex-wrap items-end gap-3" onSubmit={async e=>{e.preventDefault();if(await mutate({action:"reviewedBaseline",...review}))setReview({...review,ids:""});}}><label className="flex flex-col gap-1 text-xs text-muted">Abgleich bis<input className={field} type="date" required max={shift(today,-1)} value={review.through} onChange={e=>setReview({...review,through:e.target.value})}/></label><label className="flex flex-1 flex-col gap-1 text-xs text-muted">Geprüfte Brevo-IDs<textarea className={field} rows={2} required value={review.ids} placeholder="Brevo-ID-Spalte aus dem Sheet einfügen" onChange={e=>setReview({...review,ids:e.target.value})}/></label><button type="submit" className={button} disabled={saving}>Geprüfte Liste übernehmen</button></form>{data.reviewedThrough&&<p className="mt-2 text-xs text-muted">Aktiv: {data.reviewedCount} bestätigte IDs bis {dateLabel(data.reviewedThrough)}.</p>}</details></section>
 <section className={box}><h3 className="text-lg font-semibold">Lebensläufe & Unterlagen</h3><p className="mt-1 text-sm text-muted">Jede erfolgreiche Formularsendung mit CV zählt einmal. Keine Lebenslaufdateien, Namen oder E-Mails werden hier gespeichert oder angezeigt.</p><div className="my-4 grid grid-cols-2 gap-2 sm:grid-cols-5">{data.cvBySource.map(x=><div className="rounded-xl bg-surface-2 p-3" key={x.source}><p className="text-xs text-muted">{sourceNames[x.source]}</p><strong className="mt-1 block text-2xl">{x.count}</strong></div>)}</div><p className="text-xs leading-relaxed text-muted">Automatische Zählung ab {dateLabel(data.cvSince)}. {data.cvArchiveFrom?"Frühere, belegte App-Unterlagen aus Brevo-Mail-Metadaten ab "+dateLabel(data.cvArchiveFrom)+".":"Kein bestätigter historischer Brevo-Altbestand."} Frühere Jobs-/Recruiter-Anfragen ohne bestätigten Anhang und per Mail eingegangene CVs bitte als zusätzliche manuelle Tageswerte ergänzen. Keine Doppelzählung.</p>{data.cvArchiveError&&<p className="mt-2 text-xs text-muted">{data.cvArchiveError}</p>}
 <form onSubmit={async e=>{e.preventDefault();await mutate({action:"setManualCv",day:manual.day,count:Number(manual.count)});setSelected(manual.day);}} className="mt-4 flex flex-wrap items-end gap-3"><label className="flex flex-col gap-1 text-xs text-muted">Datum<input className={field} type="date" required max={today} value={manual.day} onChange={e=>setManual({...manual,day:e.target.value})}/></label><label className="flex flex-col gap-1 text-xs text-muted">Zusätzliche manuelle CVs<input className={field+" w-36"} required type="number" min={0} max={10000} value={manual.count} onChange={e=>setManual({...manual,count:e.target.value})}/></label><button className={button} type="submit" disabled={saving}>Zusätzlichen Tageswert ersetzen</button></form></section>
 {feedback&&<div role="status" className="sticky bottom-4 z-10 rounded-xl border border-line bg-surface p-3 text-sm text-ink">{feedback}</div>}
 </>}
 <footer className="pb-6 text-sm text-muted">Interner Bereich · Keine personenbezogenen Daten in der Ansicht</footer>
 </main></div>;
}
function Kpi({label,value,sub,accent=false}:{label:string;value:string;sub:string;accent?:boolean}){
 return <div className={box}><p className="text-sm font-medium text-muted">{label}</p><p className={"my-2 text-4xl font-bold tabular-nums sm:text-5xl "+(accent?"text-accent":"text-ink")}>{value}</p><p className="text-xs leading-relaxed text-muted">{sub}</p></div>;
}
function VideoRow({video:v,unavailable,onCopy,onEdit,onDelete}:{video:VideoStats;unavailable:boolean;onCopy:()=>void;onEdit:()=>void;onDelete:()=>void}){
 return <tr className="border-b border-line align-top"><td className="px-2 py-3"><strong className="block">{v.title}</strong><span className="text-xs text-muted">{dateLabel(v.day)} · {v.platform}{v.day>localDay()?" · geplant":""}</span>{v.url&&<a className="ml-2 text-xs text-accent underline" href={v.url} target="_blank" rel="noreferrer">Video ansehen</a>}</td><td className="px-2 py-3 font-semibold text-accent">{unavailable?"–":v.exact}</td><td className="px-2 py-3">{unavailable?"–":v.dayLeads}</td><td className="px-2 py-3">{unavailable?"–":v.next3}{!v.complete&&<span className="block text-[11px] text-muted">noch offen</span>}</td><td className="px-2 py-3">{unavailable?"–":v.previousAvg.toLocaleString("de-CH",{maximumFractionDigits:1})}</td><td className="px-2 py-3"><div className="flex flex-wrap gap-1"><button type="button" className={button} onClick={onCopy}>Link kopieren</button><button type="button" className={button} onClick={onEdit}>Bearbeiten</button><button type="button" className={button} onClick={onDelete}>Löschen</button></div><input readOnly aria-label={"Tracking-Link "+v.title} value={v.tracking} className={field+" mt-2 w-full max-w-[260px]"}/></td></tr>;
}
