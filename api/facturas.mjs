import './_seguro.mjs';
import { verifyAdmin, supabaseReady } from './_solicitudes.mjs';
import { sendEmail, emailReady, escapeHtml, brandHeader, EMAIL_HEAD, EMAIL_FONT } from './_pagos.mjs';
import { facturaPdf, pdfTextSupported } from './_factura_pdf.mjs';

const MAX_BODY=3*1024*1024;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAIL=/^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z]{2,}$/i;
const STATUS=new Set(['all','pending','partial','paid','void']);
const errors={invalid:400,required:400,invalid_pdf:400,invalid_legacy:400,invalid_payment:409,cannot_void:409,cannot_send:409,not_found:404,idempotency_mismatch:409,duplicate:409,email_limit:429,setup:503,issuer:409,email_config:503,email_delivery:502,email_pending:409,unsupported_text:400,upstream:502};
const json=(status,body)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex'}});
function fail(code){const e=new Error(code);e.code=code;throw e;}
function str(v,max=200,required=false){
 if(v==null)v='';
 if(typeof v!=='string')fail('invalid');
 const s=v.replace(/\r\n?/g,'\n').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g,'').trim().normalize('NFC');
 if(s.length>max || (required&&!s))fail(required&&!s?'required':'invalid');
 if(!pdfTextSupported(s))fail('unsupported_text');
 return s;
}
function email(v){const s=str(v,180,true).toLowerCase();if(!MAIL.test(s))fail('invalid');return s;}
function emails(v){if(!Array.isArray(v)||v.length>4)fail('invalid');return [...new Set(v.filter(Boolean).map(email))];}
function date(v){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)||v<'1900-01-01'||v>'2100-12-31')fail('invalid');const d=new Date(v+'T00:00:00Z');if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==v)fail('invalid');return v;}
function uuid(v){if(typeof v!=='string'||!UUID.test(v))fail('invalid');return v;}
function num(v,min,max){if(!Number.isSafeInteger(v)||v<min||v>max)fail('invalid');return v;}
function invoiceNumber(v){return num(v,1,2147483646);}
function cents(v,min=0){return num(v,min,99999999999);}
function cleanIssuer(v){
 if(!v||typeof v!=='object')fail('issuer');
 const brand=str(v.brand||'Navas Visual',80,true);
 return {brand,name:str(v.name,120,true),tax_id:str(v.tax_id,60,true),address:str(v.address,420,true),phone:str(v.phone,50),email:email(v.email),website:'navasvisual.com'};
}
function cleanClient(v){
 if(!v||typeof v!=='object')fail('required');
 return {name:str(v.name,180,true),tax_id:str(v.tax_id,80),address:str(v.address,500),phone:str(v.phone,60),emails:emails(v.emails||[])};
}
export function cleanInvoice(v,issuer){
 if(!v||typeof v!=='object')fail('required');
 if(!['EUR','USD','VES'].includes(v.currency))fail('invalid');
 if(!Array.isArray(v.items)||!v.items.length||v.items.length>35)fail('required');
 const items=v.items.map(i=>{
   if(!i||typeof i!=='object')fail('invalid');
   const q=Number(i.quantity);
   if(!Number.isFinite(q)||q<=0||q>10000||Math.abs(q*1000-Math.round(q*1000))>1e-7)fail('invalid');
   const unit=cents(i.unit_cents,0), amount=Math.round(q*unit);
   cents(amount,0);
   return {name:str(i.name,150,true),description:str(i.description,3000),quantity:q,unit_cents:unit,amount_cents:amount};
 });
 const subtotal=cents(items.reduce((a,i)=>a+i.amount_cents,0),1),tax=cents(v.tax_cents??0);
 cents(subtotal+tax,1);
 return {version:1,issuer:cleanIssuer(issuer),client:cleanClient(v.client),issued_on:date(v.issued_on),currency:v.currency,items,subtotal_cents:subtotal,tax_cents:tax,terms:str(v.terms||'Pago según lo acordado.',1000),notes:str(v.notes,1500)};
}
function pdfOriginal(v){
 if(typeof v!=='string'||v.length>2800000||!/^[A-Za-z0-9+/]+={0,2}$/.test(v))fail('invalid_pdf');
 const bytes=Buffer.from(v,'base64');
 if(bytes.length<20||bytes.length>2*1024*1024||bytes.subarray(0,5).toString()!=='%PDF-'||!bytes.subarray(Math.max(0,bytes.length-1024)).toString().includes('%%EOF'))fail('invalid_pdf');
 return bytes.toString('base64');
}
async function bounded(request){
 if(Number(request.headers.get('content-length'))>MAX_BODY)fail('invalid');
 const reader=request.body?.getReader();if(!reader)fail('invalid');
 const chunks=[];let total=0;
 while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX_BODY){await reader.cancel();fail('invalid');}chunks.push(Buffer.from(value));}
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{fail('invalid');}
}
async function db(env,path,{method='GET',body,prefer}={},fetcher){
 const secret=env.SUPABASE_SERVICE_ROLE_KEY.trim();
 const r=await fetcher(env.SUPABASE_URL.trim().replace(/\/$/,'')+'/rest/v1/'+path,{
  method,headers:{apikey:secret,Authorization:'Bearer '+secret,'Content-Type':'application/json',...(prefer?{Prefer:prefer}:{})},
  ...(body!==undefined?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(12000)
 });
 const data=await r.json().catch(()=>null);
 if(!r.ok){
  if(['42P01','42883','PGRST202','PGRST205'].includes(data?.code)||r.status===404)fail('setup');
  if(data?.code==='23505')fail('duplicate');
  if(data?.code==='22023'&&Object.hasOwn(errors,data.message))fail(data.message);
  fail('upstream');
 }
 return data;
}
const rpc=(env,name,body,fetcher)=>db(env,'rpc/'+name,{method:'POST',body},fetcher);
const single=r=>Array.isArray(r)?r[0]:r;
const CONFIG='nv_invoice_settings?id=eq.1&select=issuer,next_number';
const DETAIL_COLS='number,issued_on,currency,client_name,title,payload,subtotal_cents,tax_cents,total_cents,paid_cents,void_at,void_reason,legacy,created_at';
async function config(env,fetcher){const c=single(await db(env,CONFIG,{},fetcher));if(!c)fail('setup');return c;}
async function getInvoice(env,n,fetcher,withPdf=false){
 const cols=DETAIL_COLS+(withPdf?',pdf_original':'');
 const r=single(await db(env,'nv_invoices?number=eq.'+n+'&select='+cols,{},fetcher));if(!r)fail('not_found');return r;
}
function pdfResponse(bytes,name){return new Response(bytes,{headers:{'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="'+name+'"','Cache-Control':'no-store','X-Robots-Tag':'noindex','X-Content-Type-Options':'nosniff'}});}
function pdfFor(row){
 if(row.legacy){if(!row.pdf_original)fail('invalid_pdf');return Buffer.from(row.pdf_original,'base64');}
 return facturaPdf(row);
}
function formatted(row){return (Number(row.total_cents)/100).toLocaleString('es-ES',{style:'currency',currency:row.currency});}
function domainEmailReady(env){
 return emailReady(env)&&/@(?:[a-z0-9-]+\.)*navasvisual\.com(?=[>\s]|$)/i.test(env.BRIEF_EMAIL_FROM||'');
}
function invoiceEmail(row){
 const client=row.payload.client.name,amount=formatted(row),number=row.number;
 const subject='Factura n.º '+number+' · Navas Visual';
 const text='Hola, '+client+'.\n\nAdjuntamos la factura n.º '+number+', por un total de '+amount+'.\n\n'+row.payload.terms+'\n\nQuedamos atentos a cualquier consulta.\nLuis Navas · Navas Visual\nnavasvisual.com';
 const html='<!doctype html><html lang="es">'+EMAIL_HEAD+'<body style="margin:0;background:#f2f1ee;font-family:'+EMAIL_FONT+';color:#111"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:28px 12px;background:#f2f1ee"><tr><td align="center"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:18px;overflow:hidden">'+brandHeader('Diseño visual digital')+'<tr><td style="padding:28px 32px"><p style="font-size:12px;color:#666;text-transform:uppercase">FACTURA N.º '+number+'</p><h1 style="font-size:32px;font-weight:500;letter-spacing:-.04em;margin:5px 0 18px">'+escapeHtml(amount)+'</h1><p style="font-size:15px;line-height:1.6">Hola, '+escapeHtml(client)+'. Adjuntamos tu factura en PDF.</p><p style="font-size:14px;line-height:1.6;color:#555;white-space:pre-line">'+escapeHtml(row.payload.terms)+'</p><p style="font-size:14px;line-height:1.6">Quedamos atentos a cualquier consulta.<br><strong>Luis Navas · Navas Visual</strong><br>navasvisual.com</p></td></tr></table></td></tr></table></body></html>';
 return {subject,text,html};
}
export async function handleFacturas(request,{env=process.env,fetcher=fetch}={}){
 if(request.method!=='POST')return json(405,{error:'method'});
 const origin=request.headers.get('origin');
 if(origin&&origin!==new URL(request.url).origin)return json(403,{error:'origin'});
 if(!String(request.headers.get('content-type')||'').includes('application/json'))return json(415,{error:'format'});
 const auth=await verifyAdmin(env,request,fetcher).catch(()=>({ok:false,status:503}));
 if(!auth.ok)return json(auth.status,{error:auth.status===503?'config':'auth'});
 if(!supabaseReady(env))return json(503,{error:'config'});
 try {
  const b=await bounded(request);
  if(!b||typeof b!=='object')fail('invalid');
  if(b.action==='list'){
   const search=str(b.search,160),status=STATUS.has(b.status)?b.status:'all',offset=num(b.offset??0,0,1000000);
   const [cfg,list,summary,clients]=await Promise.all([
    config(env,fetcher),rpc(env,'nv_invoice_list',{p_search:search,p_status:status,p_offset:offset},fetcher),
    rpc(env,'nv_invoice_summary',{},fetcher),rpc(env,'nv_invoice_clients',{},fetcher)
   ]);
   return json(200,{...list,summary,clients,issuer:cfg.issuer,next_number:cfg.next_number,email_ready:domainEmailReady(env)});
  }
  if(b.action==='settings'){
   const issuer=cleanIssuer(b.issuer);
   await db(env,'nv_invoice_settings?id=eq.1',{method:'PATCH',body:{issuer,updated_at:new Date().toISOString()}},fetcher);
   return json(200,{issuer});
  }
  if(b.action==='issue'||b.action==='import'||b.action==='preview'){
   const cfg=await config(env,fetcher);
   if(!cfg.issuer?.name||!cfg.issuer?.tax_id||!cfg.issuer?.address)fail('issuer');
   const payload=cleanInvoice(b.invoice,cfg.issuer);
   if(b.action==='preview')return pdfResponse(facturaPdf(payload,{preview:true}),'Vista_previa_factura.pdf');
   const legacy=b.action==='import'?num(b.number,1,85):null;
   const original=legacy===null?null:pdfOriginal(b.pdf);
   const row=single(await rpc(env,'nv_invoice_issue',{p_request:uuid(b.request_id),p_payload:payload,p_legacy_number:legacy,p_pdf_original:original},fetcher));
   if(!row)fail('upstream');
   return json(200,{number:row.number});
  }
  const n=invoiceNumber(b.number);
  if(b.action==='detail'){
   const [invoice,payments,sends]=await Promise.all([getInvoice(env,n,fetcher),
    db(env,'nv_invoice_payments?invoice_number=eq.'+n+'&order=created_at.desc',{},fetcher),
    db(env,'nv_invoice_emails?invoice_number=eq.'+n+'&select=id,recipient,status,created_at,sent_at&order=created_at.desc',{},fetcher)]);
   return json(200,{invoice,payments,sends,email_ready:domainEmailReady(env)});
  }
  if(b.action==='pdf'){
   const row=await getInvoice(env,n,fetcher,true);
   return pdfResponse(pdfFor(row),'Factura_'+n+'_Navas_Visual.pdf');
  }
  if(b.action==='payment'){
   const row=single(await rpc(env,'nv_invoice_add_payment',{p_id:uuid(b.request_id),p_number:n,p_amount:cents(b.amount_cents,1),p_date:date(b.paid_on),p_method:str(b.method,80,true),p_reference:str(b.reference,160)},fetcher));
   return json(200,{number:row.number,paid_cents:row.paid_cents});
  }
  if(b.action==='void'){
   const row=single(await rpc(env,'nv_invoice_void',{p_number:n,p_reason:str(b.reason,300,true)},fetcher));
   return json(200,{number:row.number,void_at:row.void_at});
  }
  if(b.action==='send'){
   if(!domainEmailReady(env))fail('email_config');
   const row=await getInvoice(env,n,fetcher,true);
   const to=email(b.to),id=uuid(b.request_id);
   // El destinatario debe ser uno de los correos guardados en la factura emitida.
   if(!row.payload?.client?.emails?.includes(to))fail('invalid');
   const bytes=pdfFor(row);
   const claim=await rpc(env,'nv_invoice_claim_email',{p_id:id,p_number:n,p_recipient:to},fetcher);
   if(!claim?.claimed){if(claim?.status==='sent')return json(200,{ok:true,already_sent:true});fail('email_pending');}
   let provider;
   try{
    provider=await sendEmail(env,{to,...invoiceEmail(row),attachments:[{name:'Factura_'+n+'_Navas_Visual.pdf',type:'application/pdf',bytes}],key:'nv-factura-'+id,replyTo:row.payload.issuer.email},fetcher);
   }catch{
    await db(env,'nv_invoice_emails?id=eq.'+id,{method:'PATCH',body:{status:'failed'}},fetcher).catch(()=>{});
    fail('email_delivery');
   }
   // Si el proveedor aceptó el envío, no declarar un fallo de entrega aunque falle el registro.
   const recorded=await db(env,'nv_invoice_emails?id=eq.'+id,{method:'PATCH',body:{status:'sent',provider_id:provider,sent_at:new Date().toISOString()}},fetcher).then(()=>true).catch(()=>false);
   return json(200,{ok:true,recorded});
  }
  fail('invalid');
 }catch(e){
  const code=Object.hasOwn(errors,e.code)?e.code:'upstream';
  if(code==='upstream')console.error('Facturas: error de servicio');
  return json(errors[code]||502,{error:code});
 }
}
export default {fetch(request){return handleFacturas(request);}};
