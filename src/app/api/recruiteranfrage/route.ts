import { currentUser,appUrl } from "@/lib/auth/session";
import { isPremium } from "@/lib/billing";
import { toolNeedsPremium } from "@/lib/tools";
import { validAssistantOrigin } from "@/lib/assistant/origin";
import { sendMail,mailEnabled,escapeHtml,type MailAttachment } from "@/lib/mail/send";
import { recordCv,trackingStarted } from "@/lib/analytics/store";
export const runtime="nodejs";
const team=process.env.RECRUITER_TO?.trim()||process.env.UNTERLAGEN_TO?.trim()||"lebenschweizconsulting@gmail.com";
const max=5*1024*1024;
const recent=new Map<string,number[]>();
const signatures:Record<string,number[]>={pdf:[0x25,0x50,0x44,0x46],docx:[0x50,0x4b,0x03,0x04],doc:[0xd0,0xcf,0x11,0xe0,0xa1,0xb1,0x1a,0xe1]};
const fail=(error:string,status:number)=>Response.json({error},{status});
export async function POST(request:Request){
 if(!validAssistantOrigin(request,appUrl(request)))return fail("Nicht erlaubt.",403);
 const user=await currentUser();if(!user)return fail("Bitte zuerst anmelden.",401);
 if(toolNeedsPremium("recruiteranfrage")&&!await isPremium(user))return fail("Nur für Mitglieder mit Abo.",403);
 if(!mailEnabled())return fail("Der Versand ist momentan nicht verfügbar.",503);
 if(Number(request.headers.get("content-length")??0)>max+256*1024)return fail("Datei zu gross (max. 5 MB).",413);
 let f:FormData;try{f=await request.formData();}catch{return fail("Formular konnte nicht gelesen werden.",400);}
 const text=(key:string,length:number)=>{const v=f.get(key);return typeof v==="string"?v.trim().slice(0,length):"";};
 const name=text("name",120),email=text("email",200),phone=text("phone",60),profession=text("profession",200),experience=text("experience",160),degree=text("degree",160);
 if(name.length<2||profession.length<3||!experience||!degree||(!email&&!phone)||(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))return fail("Bitte prüfe die Pflichtfelder und Kontaktdaten.",400);
 if(f.get("agb")!=="on"||f.get("partner")!=="on")return fail("Bitte stimme den Bedingungen und der Weitergabe zu.",400);
 const attachments:MailAttachment[]=[];const file=f.get("lebenslauf");
 if(file instanceof File&&file.size>0){
  const ext=file.name.split(".").pop()?.toLowerCase()||"",sig=signatures[ext];
  if(!sig||file.size>max)return fail("Lebenslauf als PDF, DOC oder DOCX (max. 5 MB) auswählen.",400);
  const bytes=new Uint8Array(await file.arrayBuffer());if(!sig.every((b,i)=>bytes[i]===b))return fail("Ungültiges Dateiformat.",400);
  const base=file.name.replace(/^.*[\\/]/,"").replace(/\.[^.]*$/,"").replace(/[^\p{L}\p{N} ._()-]/gu,"_").trim().slice(0,80);
  attachments.push({name:(base||"Lebenslauf")+"."+ext,content:Buffer.from(bytes).toString("base64")});
 }
 const now=Date.now(),times=(recent.get(user.id)??[]).filter(t=>t>now-3600000);
 if(times.length>=5)return fail("Zu viele Anfragen. Bitte warte etwas.",429);
 recent.set(user.id,[...times,now]);
 const rows=[["Name",name],["E-Mail",email||"–"],["Telefon",phone||"–"],["Berufsfeld",profession],["Erfahrung",experience],["Abschluss",degree],["Lebenslauf",attachments.length?"Beigefügt":"Kein Anhang"]];
 try{trackingStarted();}catch{console.warn("Analytics: tracking start unavailable");}
 try{
  await sendMail({to:[{email:team}],replyTo:email?{email,name:name.slice(0,70)}:undefined,subject:"Recruiter Match: "+profession+" ("+name+")",text:"Neue Anfrage aus LebenPlus Recruiter Match. Die Person hat der zulässigen Weitergabe zugestimmt.\n\n"+rows.map(([k,v])=>k+": "+v).join("\n"),html:"<p>Neue Anfrage aus LebenPlus Recruiter Match; Einwilligung zur Weitergabe erteilt.</p><table>"+rows.map(([k,v])=>"<tr><td>"+escapeHtml(k)+"</td><td>"+escapeHtml(v)+"</td></tr>").join("")+"</table>",attachments});
 }catch{console.error("Recruiter Match: Versand fehlgeschlagen");return fail("Die Anfrage konnte nicht gesendet werden. Bitte versuche es später erneut.",502);}
 if(attachments.length)recordCv("recruiter");
 return Response.json({ok:true});
}
