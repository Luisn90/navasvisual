import './_seguro.mjs';
import { createHash, timingSafeEqual } from 'node:crypto';
import { sendEmail, escapeHtml, brandHeader, EMAIL_FONT, EMAIL_HEAD } from './_pagos.mjs';
import { questions } from '../projects/zachi/questions.mjs';

const attempts = new Map();
const json = (status, body) => Response.json(body, {status,headers:{'Cache-Control':'no-store'}});
const clean = (v,n) => typeof v==='string' ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g,'').trim().slice(0,n) : '';
function access(request,env){
  const expected=env.ZACHI_ACCESS_TOKEN?.trim();
  if(!expected) return false;
  const supplied=(request.headers.get('authorization')||'').replace(/^Bearer /,'');
  const a=createHash('sha256').update(supplied).digest(),b=createHash('sha256').update(expected).digest();
  return timingSafeEqual(a,b);
}
async function readBody(request){
  const reader=request.body?.getReader();if(!reader)throw new Error('empty');
  const chunks=[];let size=0;
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>100000){await reader.cancel();throw new Error('size');}chunks.push(Buffer.from(value));}
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
export function validate(input){
  if(!input||!Array.isArray(input.answers)||input.answers.length!==questions.length||input.website)return null;
  const name=clean(input.name,120).replace(/\s+/g,' '),email=clean(input.email,160);
  if(!name||(email&&!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)))return null;
  const answers=[];
  for(let i=0;i<questions.length;i++){
    const a=input.answers[i];
    if(!a||!questions[i][4].includes(a.choice)||typeof a.note!=='string'||a.note.length>2000)return null;
    const creates=i===12&&a.choice.includes('crear nuevos');
    const note=i===12&&!creates?'':clean(a.note,2000);
    if(creates&&!note)return null;
    answers.push({section:questions[i][0],choice:a.choice,note});
  }
  return {name,email,answers};
}
export async function handleZachi(request,{env=process.env,fetcher=fetch,ip='unknown',now=Date.now()}={}){
  if(request.method!=='POST')return json(405,{error:'method'});
  if(request.headers.get('origin')!==new URL(request.url).origin)return json(403,{error:'origin'});
  if(!request.headers.get('content-type')?.includes('application/json'))return json(415,{error:'format'});
  if(!env.ZACHI_ACCESS_TOKEN?.trim())return json(503,{error:'unavailable'});
  for(const [k,v] of attempts)if(v.until<=now)attempts.delete(k);
  if(attempts.size>10000)attempts.clear();
  const limit=attempts.get(ip)||{count:0,until:now+600000};
  attempts.set(ip,limit);if(++limit.count>30)return json(429,{error:'rate'});
  if(!access(request,env))return json(401,{error:'access'});
  let input;try{input=await readBody(request)}catch(e){return json(e.message==='size'?413:400,{error:'invalid'});}
  if(input?.action==='verify')return json(200,{ok:true});
  if(input?.action!=='submit')return json(400,{error:'invalid'});
  const data=validate(input);if(!data)return json(400,{error:'invalid'});
  if(!env.RESEND_API_KEY?.trim()||!env.BRIEF_EMAIL_FROM?.trim()||!env.ZACHI_EMAIL_TO?.trim())return json(503,{error:'email_unavailable'});
  const id=createHash('sha256').update(JSON.stringify(data)).digest('hex'),reference=id.slice(0,12);
  const esc=escapeHtml;
  const text=['ZACHI CHOCOLATES · Validación de alcance','Referencia: '+reference,'Respondido por: '+data.name,'Correo: '+(data.email||'No indicado'),'No implica aprobación de presupuesto.',...data.answers.map((a,i)=>String(i+1).padStart(2,'0')+' — '+a.section+'\n'+a.choice+(a.note?'\n'+a.note:''))].join('\n\n');
  const rows=data.answers.map((a,i)=>'<tr><td style="border-top:1px solid #ddd;padding:18px 0"><div style="color:#777;font-size:11px;letter-spacing:.06em;text-transform:uppercase">'+String(i+1).padStart(2,'0')+' / '+esc(a.section)+'</div><div style="font-size:16px;font-weight:600;margin-top:6px">'+esc(a.choice)+'</div>'+(a.note?'<div style="font-size:14px;color:#444;white-space:pre-wrap;margin-top:6px">'+esc(a.note)+'</div>':'')+'</td></tr>').join('');
  const html='<!doctype html><html lang="es">'+EMAIL_HEAD+'<body style="margin:0;background:#f3f3f0;color:#111;font-family:'+EMAIL_FONT+'"><table role="presentation" width="100%" style="padding:24px 12px"><tr><td align="center"><table role="presentation" width="100%" style="max-width:640px;background:white">'+brandHeader('Client workspace / Zachi')+'<tr><td style="padding:24px 32px"><h1 style="font-size:32px;line-height:1.1;letter-spacing:-.04em;margin:0 0 12px">Validación de alcance.</h1><p style="font-size:14px;color:#666">Zachi Chocolates · '+esc(data.name)+' · '+esc(data.email||'Sin correo de contacto')+'<br>Referencia: '+reference+'</p><table role="presentation" width="100%">'+rows+'</table><p style="font-size:12px;color:#777">Estas respuestas no implican aprobación de presupuesto.</p></td></tr></table></td></tr></table></body></html>';
  try{await sendEmail(env,{to:env.ZACHI_EMAIL_TO,subject:'ZACHI · Respuestas para cotización · '+reference,html,text,key:'zachi-'+id,...(data.email?{replyTo:data.email}:{})},fetcher)}catch{console.error('Zachi: email delivery failed');return json(502,{error:'delivery'});}
  return json(200,{ok:true,reference});
}
export default {fetch(request){const ip=(request.headers.get('x-vercel-forwarded-for')||request.headers.get('x-real-ip')||'unknown').split(',')[0].trim().slice(0,100);return handleZachi(request,{ip});}};
