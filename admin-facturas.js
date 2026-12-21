/* Navas Visual: private invoice section. Uses existing Supabase session and server API. */
(function(){
'use strict';
const root=document.getElementById('page-facturas');
if(!root)return;
root.innerHTML=`<div class="nvf-head">
 <div><h1>Facturas</h1><p id="nvf-sub">Historial de facturas y control de cobros</p></div>
 <div class="nvf-actions"><button class="btn btn-ghost" data-nvf="settings">Datos del emisor</button><button class="btn btn-ghost" data-nvf="import">Importar anterior</button><button class="btn btn-primary" data-nvf="new">+ Nueva factura</button></div>
</div>
<div id="nvf-notice"></div>
<div class="nvf-totals" id="nvf-totals"></div>
<div class="table-wrap">
 <div class="nvf-toolbar"><input class="search-input" id="nvf-search" placeholder="Buscar por número, cliente o concepto…" aria-label="Buscar facturas">
 <div class="filter-tabs" id="nvf-filters">
 <button class="filter-tab active" data-filter="all">Todas</button><button class="filter-tab" data-filter="pending">Pendientes</button><button class="filter-tab" data-filter="partial">Parciales</button><button class="filter-tab" data-filter="paid">Pagadas</button><button class="filter-tab" data-filter="void">Anuladas</button>
 </div></div>
 <div class="nvf-scroll"><table class="nvf-table"><thead><tr><th>Factura</th><th>Cliente / concepto</th><th>Fecha</th><th>Importe</th><th>Pendiente</th><th>Estado</th><th></th></tr></thead><tbody id="nvf-rows"></tbody></table></div>
 <div class="nvf-empty" id="nvf-empty">Cargando facturas…</div>
 <div class="nvf-pagination"><span id="nvf-count" class="nvf-muted"></span><div class="nvf-actions"><button class="btn btn-ghost btn-sm" data-nvf="prev">Anterior</button><button class="btn btn-ghost btn-sm" data-nvf="next">Siguiente</button><button class="btn btn-ghost btn-sm" data-nvf="refresh">Actualizar</button></div></div>
</div>
<div class="nvf-overlay" id="nvf-overlay" role="dialog" aria-modal="true" aria-labelledby="nvf-dialog-title">
 <section class="nvf-dialog"><header class="nvf-dialog-header"><div><h2 id="nvf-dialog-title"></h2><p id="nvf-dialog-sub"></p></div><button class="nvf-close" data-nvf="close" aria-label="Cerrar">×</button></header>
 <div class="nvf-body" id="nvf-body"></div><div class="nvf-dfooter" id="nvf-footer"></div></section>
</div>`;
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=(c,cur='EUR')=>new Intl.NumberFormat('es-ES',{style:'currency',currency:cur}).format(Number(c||0)/100);
const date=v=>String(v||'').slice(0,10).split('-').reverse().join('/');
const today=()=>{const f=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Caracas',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const v=t=>f.find(p=>p.type===t).value;return v('year')+'-'+v('month')+'-'+v('day');};
const state={view:null,items:[],current:null,issuer:{},clients:[],offset:0,filter:'all',count:0,next:86,ready:false,emailReady:false,loading:0,busy:false,formId:null,legacy:false,setup:false,epoch:0,detailGeneration:0,paymentRequest:null,sendRequest:null};
const ERR={setup:'Falta activar la base de datos de Facturas en Supabase. Las demás secciones no se ven afectadas.',config:'No está disponible la configuración privada del servidor.',auth:'Tu sesión no tiene acceso. Vuelve a iniciar sesión.',issuer:'Completa primero los datos del emisor.',required:'Completa los datos obligatorios y al menos un concepto.',invalid:'Revisa los datos, cantidades, fechas y correos.',unsupported_text:'Hay caracteres que el PDF no admite. Utiliza texto en alfabeto latino.',invalid_pdf:'Selecciona un PDF válido de hasta 2 MB.',duplicate:'Ese número ya existe en el historial.',invalid_payment:'El pago excede el saldo pendiente o la factura está anulada.',cannot_void:'No se puede anular una factura que tenga pagos registrados.',cannot_send:'No se puede enviar una factura anulada.',email_config:'El remitente del dominio Navas Visual no está configurado en el servidor.',email_delivery:'El proveedor no confirmó el envío. Revisa el historial antes de volver a intentarlo.',email_pending:'Este envío ya fue registrado. Revisa su estado antes de reenviar.',email_limit:'Se alcanzó el límite de envíos de esta factura. Espera e inténtalo más tarde.',not_found:'No se encontró la factura.',idempotency_mismatch:'La solicitud ya había sido registrada con otros datos. Cierra y vuelve a abrir el formulario.'};
async function api(body,{pdf=false}={}){
 const {data}=await sb.auth.getSession();
 if(!data.session?.access_token)throw new Error(ERR.auth);
 const r=await fetch('/api/facturas',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+data.session.access_token},body:JSON.stringify(body)});
 if(r.ok&&pdf)return r.blob();
 const d=await r.json().catch(()=>({}));
 if(!r.ok){const e=new Error(ERR[d.error]||'No se pudo completar la operación. Inténtalo nuevamente.');e.code=d.error;throw e;}
 return d;
}
function status(r){if(r.void_at)return ['void','Anulada'];if(Number(r.paid_cents)===Number(r.total_cents))return ['paid','Pagada'];if(Number(r.paid_cents)>0)return ['partial','Parcial'];return ['pending','Pendiente'];}
const pill=r=>{const [k,s]=status(r);return '<span class="nvf-pill nvf-'+k+'">'+s+'</span>';};
function error(e){if($('nvf-overlay').classList.contains('open')&&$('nvf-modal-error')){$('nvf-modal-error').textContent=e.message;$('nvf-modal-error').classList.add('visible');}else showToast(e.message,'error');}
function busy(on){state.busy=on;$('nvf-overlay').querySelectorAll('button').forEach(el=>{if(on){el.dataset.nvfOldDisabled=el.disabled?'1':'0';el.disabled=true;}else if(Object.hasOwn(el.dataset,'nvfOldDisabled')){el.disabled=el.dataset.nvfOldDisabled==='1';delete el.dataset.nvfOldDisabled;}});}
function notice(s,kind=''){ $('nvf-notice').innerHTML=s?'<div class="nvf-notice">'+s+'</div>':''; }
function actionButton(label,action,klass='btn-ghost'){return '<button type="button" class="btn '+klass+'" data-nvf="'+action+'">'+label+'</button>';}
function currentNumber(n){return Number.isSafeInteger(n)&&n>=1?n:0;}
async function load(){
 const generation=++state.loading;
 $('nvf-empty').style.display='block';$('nvf-empty').textContent='Cargando facturas…';$('nvf-rows').innerHTML='';
 try{
  const d=await api({action:'list',search:$('nvf-search').value.trim(),status:state.filter,offset:state.offset});
  if(generation!==state.loading)return;
  state.ready=true;state.setup=false;state.issuer=d.issuer||{};state.clients=d.clients||[];state.count=Number(d.count||0);state.next=Number(d.next_number)||86;state.emailReady=!!d.email_ready;
  $('nvf-sub').textContent='Próxima factura: n.º '+state.next+' · '+state.count+' en esta vista';
  if(!state.issuer.name||!state.issuer.tax_id||!state.issuer.address)notice('Completa <b>Datos del emisor</b> antes de emitir o importar tu primera factura.');
  else if(!state.emailReady)notice('Los PDF y el historial están disponibles. El envío por correo requiere activar el remitente del dominio Navas Visual.');
  else notice('');
  $('nvf-totals').innerHTML=(d.summary||[]).map(s=>'<div class="nvf-total"><h3>'+esc(s.currency)+' · Pendiente de cobro</h3><strong>'+esc(money(s.pending_cents,s.currency))+'</strong><small>Facturado '+esc(money(s.total_cents,s.currency))+' · Cobrado '+esc(money(s.paid_cents,s.currency))+'</small></div>').join('');
  const rows=d.rows||[];
  $('nvf-rows').innerHTML=rows.map(r=>'<tr><td class="nvf-num">#'+currentNumber(r.number)+'</td><td><div class="nvf-name">'+esc(r.client_name)+'</div><div class="nvf-sub">'+esc(r.title)+'</div></td><td>'+esc(date(r.issued_on))+'</td><td class="nvf-num">'+esc(money(r.total_cents,r.currency))+'</td><td>'+esc(r.void_at?'—':money(r.total_cents-r.paid_cents,r.currency))+'</td><td>'+pill(r)+'</td><td><button class="btn btn-ghost btn-sm" data-nvf="open" data-number="'+currentNumber(r.number)+'">Ver factura</button></td></tr>').join('');
  $('nvf-empty').style.display=rows.length?'none':'block';$('nvf-empty').textContent='No hay facturas en esta vista.';
  $('nvf-count').textContent=state.count? (state.offset+1)+'–'+Math.min(state.offset+25,state.count)+' de '+state.count:'0 facturas';
  root.querySelector('[data-nvf="prev"]').disabled=state.offset===0;
  root.querySelector('[data-nvf="next"]').disabled=state.offset+25>=state.count;
 }catch(e){
  if(generation!==state.loading)return;
  state.ready=false;state.setup=e.code==='setup';$('nvf-sub').textContent='Facturación';$('nvf-totals').innerHTML='';$('nvf-count').textContent='';
  $('nvf-empty').textContent=e.message;
  notice(state.setup?'Falta ejecutar la migración de facturación en Supabase. <a href="https://github.com/Luisn90/navasvisual/blob/main/supabase/migrations/20261221_nv_facturas.sql" target="_blank" rel="noopener noreferrer">Ver SQL de instalación</a>. Después pulsa Actualizar.':'');
 }
}
function dialog(title,sub,body,footer,view){
 state.view=view;$('nvf-dialog-title').textContent=title;$('nvf-dialog-sub').textContent=sub;
 $('nvf-body').innerHTML=body+'<div class="nvf-error" id="nvf-modal-error" role="alert"></div>';
 $('nvf-footer').innerHTML=footer;$('nvf-overlay').classList.add('open');
 $('nvf-overlay').scrollTop=0;const focus=$('nvf-body').querySelector('input,textarea,select,button');if(focus)focus.focus();else $('nvf-overlay').querySelector('.nvf-close').focus();
}
function close(){if(state.busy)return;state.detailGeneration++;$('nvf-overlay').classList.remove('open');$('nvf-body').innerHTML='';$('nvf-footer').innerHTML='';state.view=null;state.current=null;}
function input(label,id,value='',type='text',required=false,wide=false,attrs=''){
 return '<div class="field '+(wide?'nvf-wide':'')+'"><label for="'+id+'">'+label+'</label><input id="'+id+'" type="'+type+'" value="'+esc(value)+'" '+(required?'required ':'')+attrs+'></div>';
}
function area(label,id,value='',wide=true,attrs=''){return '<div class="field '+(wide?'nvf-wide':'')+'"><label for="'+id+'">'+label+'</label><textarea id="'+id+'" '+attrs+'>'+esc(value)+'</textarea></div>';}
function settings(){
 if(!state.ready){showToast('Actualiza la conexión antes de configurar facturas.','error');return;}
 const i=state.issuer;
 dialog('Datos del emisor','Se guardan en privado. Se copiarán a cada factura nueva.', '<div class="nvf-fields">'+input('Marca','nvf-brand',i.brand||'Navas Visual','text',true)+input('Nombre o razón social','nvf-iname',i.name||'','text',true)+input('RIF / identificación fiscal','nvf-itax',i.tax_id||'','text',true)+input('Teléfono','nvf-iphone',i.phone||'')+area('Dirección fiscal','nvf-iaddress',i.address||'')+input('Correo de contacto','nvf-iemail',i.email||'hola@navasvisual.com','email',true,true)+'</div>',actionButton('Cancelar','close')+actionButton('Guardar datos','save-settings','btn-primary'),'settings');
}
async function saveSettings(){
 const val=id=>$(id).value.trim();
 const i={brand:val('nvf-brand'),name:val('nvf-iname'),tax_id:val('nvf-itax'),phone:val('nvf-iphone'),address:val('nvf-iaddress'),email:val('nvf-iemail')};
 busy(true);try{const d=await api({action:'settings',issuer:i});state.issuer=d.issuer;showToast('Datos del emisor guardados');busy(false);close();load();}catch(e){error(e);}finally{busy(false);}
}
const fieldVal=id=>$(id)?.value||'';
function newInvoice(legacy=false){
 if(!state.ready){showToast('La base de datos aún no está disponible.','error');return;}
 if(!state.issuer.name||!state.issuer.tax_id||!state.issuer.address){settings();return;}
 state.legacy=legacy;state.formId=crypto.randomUUID();
 const clients=state.clients.map((c,i)=>'<option value="'+i+'">'+esc(c.name)+'</option>').join('');
 dialog(legacy?'Importar factura anterior':'Nueva factura',legacy?'Registra una factura n.º 1–85 ya emitida y adjunta su PDF original.':'El consecutivo se asignará únicamente al emitir.',`
 <section><h3>Datos de facturación</h3><div class="nvf-fields">
 ${legacy?input('Número original','nvf-legacy-no','85','number',true,false,'min="1" max="85" step="1"'):''}
 ${input('Fecha de emisión','nvf-date',today(),'date',true)}
 <div class="field"><label for="nvf-currency">Moneda</label><select id="nvf-currency"><option value="EUR">EUR · Euro</option><option value="USD">USD · Dólar</option><option value="VES">VES · Bolívar</option></select></div>
 <div class="field nvf-wide"><label for="nvf-existing">Cliente anterior (opcional)</label><select id="nvf-existing"><option value="">Nuevo cliente</option>${clients}</select></div>
 ${input('Nombre o razón social','nvf-cname','','text',true)}${input('NIF / NRT / RIF','nvf-ctax')}
 ${area('Dirección','nvf-caddress')}${input('Teléfono','nvf-cphone')}${input('Correos (separados por coma)','nvf-cemail','','text')}
 </div></section>
 <section class="nvf-rule"><div class="nvf-info-row" style="justify-content:space-between"><h3>Conceptos</h3>${actionButton('+ Añadir concepto','add-item')}</div><div id="nvf-items" class="nvf-items"></div></section>
 <section class="nvf-rule"><div class="nvf-fields">${input('Impuestos / recargos (importe opcional)','nvf-tax','0','number',false,false,'min="0" step="0.01"')}${area('Condiciones de pago','nvf-terms','Pago único al finalizar y entregar los servicios.')}
 ${area('Observaciones','nvf-notes','')}
 ${legacy?'<div class="field nvf-wide"><label for="nvf-file">PDF original (máx. 2 MB)</label><input type="file" id="nvf-file" accept="application/pdf,.pdf" required></div>':''}</div>
 <div class="nvf-total-box" style="margin-top:14px"><div><span class="nvf-muted">Total a pagar</span><div class="nvf-muted" id="nvf-subtotal"></div></div><strong id="nvf-form-total">0,00 €</strong></div></section>`,
 actionButton('Cancelar','close')+(legacy?'':actionButton('Vista previa PDF','preview'))+actionButton(legacy?'Guardar factura anterior':'Emitir factura','issue','btn-primary'),'new');
 addItem();
}
let rowCounter=0;
function addItem(item={}){
 const box=$('nvf-items');if(box.children.length>=35){showToast('Máximo 35 conceptos.','error');return;}
 const n=++rowCounter, el=document.createElement('div');el.className='nvf-item';
 el.innerHTML='<div class="nvf-item-title">'+input('Concepto','nvf-item-name-'+n,item.name||'','text',true)+'<button type="button" class="nvf-delete" data-nvf="remove-item" aria-label="Eliminar concepto">×</button></div>'+area('Descripción (opcional)','nvf-item-desc-'+n,item.description||'',false)+'<div class="nvf-item-numbers">'+input('Cantidad','nvf-item-qty-'+n,item.quantity||1,'number',true,false,'min="0.001" max="10000" step="0.001"')+input('Precio unitario','nvf-item-price-'+n,item.unit_cents!=null?item.unit_cents/100:'','number',true,false,'min="0" step="0.01"')+'<div class="nvf-line-total" data-line-total></div></div>';
 el.dataset.row=n;box.append(el);calc();
}
function toCents(v){if(v===''||v==null)return 0;const n=Number(v);return Math.round(n*100);}
function getItems(){return [...$('nvf-items').children].map(el=>{const n=el.dataset.row;return {name:fieldVal('nvf-item-name-'+n).trim(),description:fieldVal('nvf-item-desc-'+n).trim(),quantity:Number(fieldVal('nvf-item-qty-'+n)),unit_cents:toCents(fieldVal('nvf-item-price-'+n))};});}
function calc(){
 if(!$('nvf-items'))return;const c=fieldVal('nvf-currency')||'EUR';const i=getItems();
 let sub=0;i.forEach((r,index)=>{const amt=Math.round(r.quantity*r.unit_cents)||0;sub+=amt;$('nvf-items').children[index].querySelector('[data-line-total]').textContent=money(amt,c);});
 $('nvf-form-total').textContent=money(sub+toCents(fieldVal('nvf-tax')),c);$('nvf-subtotal').textContent='Subtotal: '+money(sub,c);
}
function formInvoice(){
 for(const el of $('nvf-body').querySelectorAll('input,textarea,select')){if(!el.reportValidity())throw new Error('Revisa los campos obligatorios.');}
 const items=getItems();if(!items.length)throw new Error('Añade al menos un concepto.');
 return {issued_on:fieldVal('nvf-date'),currency:fieldVal('nvf-currency'),client:{name:fieldVal('nvf-cname'),tax_id:fieldVal('nvf-ctax'),address:fieldVal('nvf-caddress'),phone:fieldVal('nvf-cphone'),emails:fieldVal('nvf-cemail').split(/[,;\n]+/).map(s=>s.trim()).filter(Boolean)},items,tax_cents:toCents(fieldVal('nvf-tax')),terms:fieldVal('nvf-terms'),notes:fieldVal('nvf-notes')};
}
async function blobDownload(blob,name){
 const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);
}
async function preview(){
 try{const invoice=formInvoice();busy(true);const b=await api({action:'preview',invoice},{pdf:true});await blobDownload(b,'Vista_previa_factura.pdf');}catch(e){error(e);}finally{busy(false);}
}
async function issue(){
 let invoice;try{invoice=formInvoice();}catch(e){error(e);return;}
 if(!confirm(state.legacy?'¿Registrar esta factura anterior con su PDF original?':'¿Emitir esta factura? Recibirá un número definitivo y sus datos no se podrán modificar después.'))return;
 busy(true);
 try{
  const body={action:state.legacy?'import':'issue',invoice,request_id:state.formId};
  if(state.legacy){
   const f=$('nvf-file').files[0];if(!f||f.size>2*1024*1024)throw new Error(ERR.invalid_pdf);
   body.number=Number(fieldVal('nvf-legacy-no'));body.pdf=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]);r.onerror=()=>rej(new Error(ERR.invalid_pdf));r.readAsDataURL(f);});
  }
  const d=await api(body);showToast('Factura n.º '+d.number+' guardada');busy(false);await openInvoice(d.number);load();
 }catch(e){error(e);}finally{busy(false);}
}
async function openInvoice(number){
 const n=currentNumber(Number(number));if(!n)return;const epoch=state.epoch,generation=++state.detailGeneration;
 try{
  const d=await api({action:'detail',number:n});
  if(epoch!==state.epoch||generation!==state.detailGeneration)return;
  const r=d.invoice,p=r.payload;state.current=r;state.paymentRequest=null;state.sendRequest=null;
  const unpaid=r.void_at?0:Number(r.total_cents)-Number(r.paid_cents);
  const emails=(p.client.emails||[]).map(e=>'<option value="'+esc(e)+'">'+esc(e)+'</option>').join('');
  const pays=(d.payments||[]).map(v=>'<div class="nvf-details-line"><div>'+esc(v.method)+'<small>'+esc(date(v.paid_on))+(v.reference?' · '+esc(v.reference):'')+'</small></div><strong>'+esc(money(v.amount_cents,r.currency))+'</strong></div>').join('');
  const sends=(d.sends||[]).map(v=>'<div class="nvf-details-line"><div>'+esc(v.recipient)+'<small>'+esc(date(v.sent_at||v.created_at))+'</small></div><span class="nvf-pill nvf-'+(v.status==='sent'?'paid':v.status==='failed'?'void':'partial')+'">'+(v.status==='sent'?'Aceptado por correo':v.status==='failed'?'No confirmado':'Envío en proceso')+'</span></div>').join('');
  dialog('Factura n.º '+n,'Emitida '+date(r.issued_on)+(r.legacy?' · PDF original importado':''),`
   <div class="nvf-detail-top"><div class="nvf-detail-card"><strong>${esc(p.client.name)}</strong><p>${esc(p.client.tax_id)}\n${esc(p.client.address)}\n${esc((p.client.emails||[]).join('\n'))}</p></div><div class="nvf-detail-card">${pill(r)}<p>Total</p><strong>${esc(money(r.total_cents,r.currency))}</strong><p>Cobrado: ${esc(money(r.paid_cents,r.currency))}<br>Pendiente: ${r.void_at?'—':esc(money(unpaid,r.currency))}</p></div></div>
   ${r.void_at?'<div class="nvf-notice">Anulada en el registro interno: '+esc(r.void_reason||'')+'</div>':''}
   <section><h3>Conceptos</h3>${p.items.map(i=>'<div class="nvf-details-line"><div>'+esc(i.name)+'<small>'+esc(i.description||'')+'</small><small>'+esc(i.quantity+' × '+money(i.unit_cents,r.currency))+'</small></div><strong>'+esc(money(i.amount_cents,r.currency))+'</strong></div>').join('')}${r.tax_cents?'<div class="nvf-details-line"><div>Impuestos / recargos</div><strong>'+esc(money(r.tax_cents,r.currency))+'</strong></div>':''}<p class="nvf-muted" style="margin-top:12px">${esc(p.terms)}${p.notes?' · '+esc(p.notes):''}</p></section>
   <section class="nvf-rule"><h3>Pagos registrados</h3>${pays||'<p class="nvf-muted">Todavía no hay pagos registrados.</p>'}${unpaid>0?'<div class="nvf-fields" style="margin-top:14px">'+input('Importe recibido','nvf-paid-amount',''+(unpaid/100),'number',true,false,'min="0.01" step="0.01"')+input('Fecha','nvf-paid-date',today(),'date',true)+input('Método de pago','nvf-paid-method','Transferencia','text',true)+input('Referencia (opcional)','nvf-paid-ref')+'</div><div style="margin-top:12px">'+actionButton('Registrar pago','payment','btn-primary')+'</div>':''}</section>
   <section class="nvf-rule"><h3>Envíos por correo</h3>${sends||'<p class="nvf-muted">Todavía no se ha enviado desde este módulo.</p>'}
   ${d.email_ready&&!r.void_at&&emails?'<div class="nvf-info-row" style="margin-top:14px"><div class="field" style="flex:1;margin:0"><label for="nvf-to">Enviar PDF a</label><select id="nvf-to">'+emails+'</select></div>'+actionButton('Enviar factura','send','btn-primary')+'</div>':(!d.email_ready?'<p class="nvf-muted">Remitente del dominio no configurado.</p>':!emails?'<p class="nvf-muted">La factura no tiene correo de destinatario.</p>':'')}</section>`,
   (!r.void_at&&Number(r.paid_cents)===0?actionButton('Anular registro','void','btn-danger'):'')+actionButton('Cerrar','close')+actionButton('Descargar PDF','pdf','btn-primary'),'detail');
 }catch(e){error(e);}
}
async function pdf(){busy(true);try{const n=state.current.number;await blobDownload(await api({action:'pdf',number:n},{pdf:true}),'Factura_'+n+'_Navas_Visual.pdf');}catch(e){error(e);}finally{busy(false);}}
async function payment(){
 const r=state.current;if(!confirm('¿Registrar este pago como recibido?'))return;
 const b={action:'payment',number:r.number,amount_cents:toCents(fieldVal('nvf-paid-amount')),paid_on:fieldVal('nvf-paid-date'),method:fieldVal('nvf-paid-method'),reference:fieldVal('nvf-paid-ref')};
 const key=JSON.stringify(b);if(state.paymentRequest?.key!==key)state.paymentRequest={key,id:crypto.randomUUID()};b.request_id=state.paymentRequest.id;
 busy(true);try{await api(b);showToast('Pago registrado');busy(false);await openInvoice(r.number);load();}catch(e){error(e);}finally{busy(false);}
}
async function send(){
 const r=state.current,to=fieldVal('nvf-to');if(!confirm('Se enviará la factura n.º '+r.number+' como PDF adjunto a '+to+'. ¿Continuar?'))return;
 const key=r.number+':'+to;if(state.sendRequest?.key!==key)state.sendRequest={key,id:crypto.randomUUID()};
 busy(true);try{const d=await api({action:'send',number:r.number,to,request_id:state.sendRequest.id});showToast(d.recorded===false?'Correo aceptado; no se pudo actualizar el historial.':'Correo aceptado por el proveedor');busy(false);await openInvoice(r.number);}catch(e){error(e);}finally{busy(false);}
}
async function voidInvoice(){
 const r=state.current,reason=prompt('Motivo de anulación en el control interno (no se reutiliza el número):');if(!reason||reason.trim().length<3)return;
 if(!confirm('¿Anular el registro n.º '+r.number+'? Esto no sustituye una nota de crédito fiscal.'))return;
 busy(true);try{await api({action:'void',number:r.number,reason:reason.trim()});showToast('Registro anulado');busy(false);await openInvoice(r.number);load();}catch(e){error(e);}finally{busy(false);}
}
const actions={'settings':settings,'save-settings':saveSettings,'new':()=>newInvoice(false),'import':()=>newInvoice(true),'close':close,'refresh':load,'prev':()=>{state.offset=Math.max(0,state.offset-25);load();},'next':()=>{if(state.offset+25<state.count){state.offset+=25;load();}},'add-item':()=>addItem(),'remove-item':el=>{if($('nvf-items').children.length>1){el.closest('.nvf-item').remove();calc();}},'preview':preview,'issue':issue,'open':el=>openInvoice(Number(el.dataset.number)),'pdf':pdf,'payment':payment,'send':send,'void':voidInvoice};
root.addEventListener('click',e=>{
 const el=e.target.closest('button');if(!el||el.disabled||state.busy)return;
 if(el.dataset.filter){state.filter=el.dataset.filter;state.offset=0;root.querySelectorAll('[data-filter]').forEach(x=>x.classList.toggle('active',x===el));load();return;}
 const a=actions[el.dataset.nvf];if(a)a(el);
});
let timer;
root.addEventListener('input',e=>{if(e.target.id==='nvf-search'){clearTimeout(timer);timer=setTimeout(()=>{state.offset=0;load();},280);}else if(state.view==='new')calc();});
root.addEventListener('change',e=>{if(e.target.id==='nvf-existing'&&e.target.value!==''){const c=state.clients[Number(e.target.value)];if(c){$('nvf-cname').value=c.name||'';$('nvf-ctax').value=c.tax_id||'';$('nvf-caddress').value=c.address||'';$('nvf-cphone').value=c.phone||'';$('nvf-cemail').value=(c.emails||[]).join(', ');}}else if(state.view==='new')calc();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&state.view&&!state.busy)close();});
window.NVFacturas={load,clear(){state.epoch++;state.loading++;clearTimeout(timer);state.busy=false;state.offset=0;state.filter='all';state.paymentRequest=null;state.sendRequest=null;$('nvf-search').value='';$('nvf-count').textContent='';root.querySelectorAll('[data-filter]').forEach(x=>x.classList.toggle('active',x.dataset.filter==='all'));state.ready=false;state.issuer={};state.clients=[];state.current=null;state.count=0;close();$('nvf-rows').innerHTML='';$('nvf-totals').innerHTML='';notice('');$('nvf-empty').style.display='block';$('nvf-empty').textContent='Cargando facturas…';}};
})();
