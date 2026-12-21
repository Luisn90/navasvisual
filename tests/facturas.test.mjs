import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {handleFacturas,cleanInvoice} from '../api/facturas.mjs';
import {facturaPdf} from '../api/_factura_pdf.mjs';
const issuer={brand:'Navas Visual',name:'Emisor de prueba',tax_id:'J-00000000-0',address:'Valencia, Venezuela',phone:'+58 000 000 0000',email:'prueba@navasvisual.com'};
const invoice={issued_on:'2026-12-21',currency:'EUR',client:{name:'Estudio de prueba',tax_id:'L-000000-X',address:'Carrer de prova, Andorra',emails:['cliente@example.com']},items:[{name:'Identidad visual y rediseño web',description:'Diseño editorial, adaptación móvil y publicación en WordPress.',quantity:1,unit_cents:50000}],terms:'Pago al finalizar la entrega.',notes:''};
const env={SUPABASE_URL:'https://example.invalid',SUPABASE_SERVICE_ROLE_KEY:'test',ADMIN_EMAILS:'admin@example.com',BRIEF_EMAIL_FROM:'Navas Visual <facturas@navasvisual.com>',RESEND_API_KEY:'test'};
let row,claim,emailsSent=0;
const fetcher=async (url,init)=>{
 const u=new URL(url),path=u.pathname.replace('/rest/v1/',''),body=init.body?JSON.parse(init.body):{};
 if(path==='/auth/v1/user')return Response.json({email:init.headers.Authorization==='Bearer test'?'admin@example.com':'other@example.com'});
 if(path==='nv_invoice_settings')return Response.json([{issuer,next_number:86}]);
 if(path==='rpc/nv_invoice_list')return Response.json({count:row?1:0,rows:row?[row]:[]});
 if(path==='rpc/nv_invoice_summary'||path==='rpc/nv_invoice_clients')return Response.json([]);
 if(path==='rpc/nv_invoice_issue'){row={number:body.p_legacy_number||86,payload:body.p_payload,currency:body.p_payload.currency,issued_on:body.p_payload.issued_on,total_cents:body.p_payload.subtotal_cents,paid_cents:0,tax_cents:0,legacy:!!body.p_legacy_number,pdf_original:body.p_pdf_original};return Response.json(row);}
 if(path==='nv_invoices')return Response.json(row?[row]:[]);
 if(path==='nv_invoice_payments')return Response.json([]);
 if(path==='nv_invoice_emails')return init.method==='PATCH'?new Response(null,{status:204}):Response.json([]);
 if(path==='rpc/nv_invoice_add_payment'){row.paid_cents+=body.p_amount;return Response.json(row);}
 if(path==='rpc/nv_invoice_claim_email'){if(claim===body.p_id)return Response.json({claimed:false,status:'sent'});claim=body.p_id;return Response.json({claimed:true,status:'sending'});}
 if(u.hostname==='api.resend.com'){assert.equal(body.to[0],'cliente@example.com');assert.equal(body.from,env.BRIEF_EMAIL_FROM);assert.equal(Buffer.from(body.attachments[0].content,'base64').subarray(0,5).toString(),'%PDF-');emailsSent++;return Response.json({id:'mock-email'});}
 throw Error('Unexpected '+path);
};
async function call(body,token='test',origin='https://navasvisual.com'){return handleFacturas(new Request('https://navasvisual.com/api/facturas',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token,Origin:origin},body:JSON.stringify(body)}),{env,fetcher});}
assert.equal((await call({action:'list'},'wrong')).status,403);
assert.equal((await call({action:'list'},'test','https://example.com')).status,403);
let r=await call({action:'list'});assert.equal(r.status,200);assert.equal((await r.json()).next_number,86);
assert.equal((await call({action:'issue',invoice:{...invoice,items:[]},request_id:randomUUID()})).status,400);
r=await call({action:'preview',invoice});assert.equal(r.headers.get('Content-Type'),'application/pdf');const sample=Buffer.from(await r.arrayBuffer());writeFileSync('/tmp/nvf-preview.pdf',sample);
r=await call({action:'import',number:85,invoice,pdf:sample.toString('base64'),request_id:randomUUID()});assert.equal((await r.json()).number,85);
r=await call({action:'pdf',number:85});assert.deepEqual(Buffer.from(await r.arrayBuffer()),sample);
r=await call({action:'issue',invoice,request_id:randomUUID()});assert.equal((await r.json()).number,86);
r=await call({action:'pdf',number:86});writeFileSync('/tmp/nvf-invoice.pdf',Buffer.from(await r.arrayBuffer()));
r=await call({action:'detail',number:86});assert.equal((await r.json()).invoice.number,86);
r=await call({action:'payment',number:86,amount_cents:10000,paid_on:'2026-12-21',method:'Transferencia',reference:'',request_id:randomUUID()});assert.equal((await r.json()).paid_cents,10000);
assert.equal((await call({action:'send',number:86,to:'otro@example.com',request_id:randomUUID()})).status,400);
const request_id=randomUUID();r=await call({action:'send',number:86,to:'cliente@example.com',request_id});assert.equal(r.status,200);r=await call({action:'send',number:86,to:'cliente@example.com',request_id});assert.equal((await r.json()).already_sent,true);assert.equal(emailsSent,1);
const long=cleanInvoice({...invoice,items:Array.from({length:12},(_,i)=>({...invoice.items[0],name:'Concepto '+i,description:'Descripción extensa, en varias líneas para comprobar el salto de página. '.repeat(24)}))},issuer);
writeFileSync('/tmp/nvf-long.pdf',facturaPdf({number:87,payload:long}));console.log('PASS: autenticación, servidor, historial, importación exacta, numeración, PDF, abonos y envío simulado.');
