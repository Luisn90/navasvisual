import {rasgos,ejes,estilos,paletas,colores,fuentes,logos,simbolos,materiales,fotos,marcas,partes,cambios,libertad,campos,resumen} from './datos.mjs?v=3'
const $=id=>document.getElementById(id),page=$('page'), next=$('next')
const key='nv.vama.1', titles=['','La esencia','Personalidad','Equilibrio','Dirección artística','Paleta de color','Tipografía y logo','Universo visual','Las marcas','Identidad actual','Referencias','Tu resumen','Enviado']
const headings=['','¿Qué significa VAMA para ti?','¿Cómo se siente VAMA?','Encuentra tu equilibrio','¿Qué estilo te representa?','Elige tus colores','¿Qué tipografías te gustan?','Elige los detalles','¿Cómo se relacionan las marcas?','¿Qué te gustaría conservar?','Tu toque personal','Tus respuestas','¡Gracias!']
const tips=['','Cuéntanos en una o dos frases de dónde viene el nombre o qué te gustaría transmitir.','Elige hasta cinco palabras que quieras que recuerde quien descubra el centro.','Mueve cada punto hacia el estilo que prefieras. Puedes dejar sin tocar los que quieras decidir más adelante.','Elige hasta tres estilos. Si tienes otra idea, puedes describirla con tus palabras.','Toca los colores que te gusten o el nombre de una paleta para elegirla completa. Puedes combinar tantas opciones como quieras.','Elige hasta cuatro fuentes. Más abajo puedes comparar nueve estilos de logotipo.','Elige hasta cinco símbolos. También puedes dejar que la tipografía sea la protagonista.','¿Cuánto deberían parecerse Centro VAMA, tu marca personal y los programas?','Para cada elemento, decide qué quieres mantener y qué podemos explorar.','Puedes compartir referencias y dejarnos una última indicación antes de revisar tu selección.','Abre cada apartado para revisar o editar tus respuestas antes de enviarlas.','Tus respuestas se han enviado a Navas Visual. Puedes guardar una copia de tu selección.']
let s=Object.fromEntries(Object.entries(campos).map(([k,[,,opt]])=>[k,Array.isArray(opt)?[]:'']))
s.ejes=Array(8).fill(null);s.cambios=Array(6).fill(null)
let step=0,last=0,files=[],saved=true,busy=false,timer
try{const draft=JSON.parse(localStorage.getItem(key));if(draft){s={...s,...draft.s};last=draft.step;files=draft.files;$('start').innerHTML='Continuar <span>⟶</span>';$('reset').hidden=false}
localStorage.setItem(key+'.test','1');localStorage.removeItem(key+'.test')}catch{saved=false;$('memory').textContent='Solo esta sesión'}
function toast(t){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,4300)}
function save(){
 if(step>0&&step<12)last=step
 if(!last||step===12)return
 try{localStorage.setItem(key,JSON.stringify({s,files,step:last}));saved=true}catch{if(saved)toast('El navegador no permite guardar el borrador. Mantén esta pestaña abierta.');saved=false}
 $('save').textContent=saved?'Guardado en este dispositivo':'Solo en esta sesión'
}
function esc(x){return String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')}
const pic=i=>'<span aria-hidden="true" class="pic'+(i>=9?' more':'')+'" style="--x:'+i%3*50+'%;--y:'+Math.floor(i%9/3)*50+'%"></span>'
const swatch=i=>'<span class="swatches">'+colores[i].map(c=>'<b style="background:'+c+'" title="'+c+'"></b>').join('')+'</span>'
function icon(i){
const rotate=(n,shape)=>Array.from({length:n},(_,j)=>'<g transform="rotate('+360*j/n+' 50 50)">'+shape+'</g>').join('')
const paths=[
'<path d="M50 48C20 0 1 8 16 42Q20 51 35 53C2 70 28 99 50 58C72 99 98 70 65 53Q80 51 84 42C99 8 80 0 50 48ZM50 66V42M40 30Q50 35 50 46Q50 35 60 30"/>',
rotate(6,'<circle cx="50" cy="31" r="22"/>'),
'<path d="M50 5Q52 48 90 50Q52 52 50 95Q48 52 10 50Q48 48 50 5Z"/><path d="M21 21l58 58M21 79l58-58"/>',
'<circle cx="50" cy="50" r="36"/><path d="M50 14a37 37 0 0 1 0 72A48 48 0 0 0 50 14" fill="currentColor"/>',
rotate(8,'<ellipse cx="50" cy="31" rx="10" ry="23"/>'),
rotate(1,Array.from({length:6},(_,j)=>'<path transform="translate(0 '+j*6+')" d="M5 40Q26 13 50 35T95 30"/>').join('')),
[0,7,14,21].map(t=>'<path d="M'+(15+t)+' 89V47a'+(35-t)+' '+(35-t)+' 0 0 1 '+(70-t*2)+' 0V89"/>').join(''),
rotate(24,'<path d="M50 7v27"/>'),
'<path d="M50 83C53 35 27 29 8 15Q12 79 50 83Q88 79 92 15C73 29 47 35 50 83ZM19 40L50 83L81 40M50 83V19"/>',
rotate(12,'<ellipse cx="50" cy="50" rx="22" ry="42"/>'),
'<circle cx="50" cy="50" r="41"/>'+[10,23,34].map(n=>'<ellipse cx="50" cy="50" rx="'+n+'" ry="41"/><ellipse cx="50" cy="50" ry="'+n+'" rx="41"/>').join(''),
'<path d="M16 84L84 16"/><circle cx="50" cy="50" r="41"/>'
]
return '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">'+paths[i]+'</svg>'
}
const mats=[0,3,5,4,2,1], photos=[6,7,8,1]
const assoc=[0,2,5,1,7,4,8,9,10,11,12,13,14,15,16]
const refs=[[0,6,4],[1,7,5],[2,0,6],[3,1,0],[4,8,2],[5,4,1],[9,0,7],[10,16,11],[11,8,4],[12,17,2],[13,5,1],[14,2,17],[15,9,16],[16,8,15],[17,2,12]]
function paletteGrid(){
 return '<div class="paletteGrid">'+paletas.map((name,i)=>
  '<div class="set" role="group" aria-label="'+name+'"><div class="tones">'+colores[i].map((hex,k)=>
   '<button class="tone" data-k="tonos" data-i="'+(5*i+k)+'" title="'+hex+'" aria-label="Tono '+hex+'" style="background:'+hex+'"></button>').join('')+
  '</div><button class="choice paletteName" data-k="paletas" data-i="'+i+'" aria-label="Paleta '+name+'">'+label(name)+'</button></div>').join('')+'</div>'
}
function chosenColors(){
 return s.tonos.map(i=>'<button class="picked" data-remove-tone="'+i+'" aria-label="Quitar tono '+campos.tonos[2][i]+'"><span style="background:'+campos.tonos[2][i]+'"></span>'+campos.tonos[2][i]+' ×</button>').join('')
}
function refresh(){
 if($('picked'))$('picked').innerHTML=chosenColors()
 if($('totals'))$('totals').textContent=s.paletas.length+' '+(s.paletas.length===1?'paleta':'paletas')+' · '+s.tonos.length+' '+(s.tonos.length===1?'tono individual':'tonos individuales')

 document.querySelectorAll('[data-k]').forEach(el=>{let yes=s[el.dataset.k].includes(+el.dataset.i);el.classList.toggle('on',yes);el.setAttribute('aria-pressed',yes)})
 document.querySelectorAll('[data-count]').forEach(el=>{let k=el.dataset.count;el.textContent=s[k].length+' / '+campos[k][3]})
}
function group(k,content=null,n=3,wide=false){
 const [title,,opts]=campos[k]
 return '<div role="group" aria-label="'+title+'" class="'+(content?'grid'+(wide?' wide':''):'chips')+'" style="--n:'+n+'">'+opts.map((v,i)=>'<button class="choice '+(content?'':'chip')+'" data-k="'+k+'" data-i="'+i+'">'+(content?content(i,v):v)+'</button>').join('')+'</div>'
}
const label=v=>'<span class="label">'+v+'</span>'
const subtitle=(t,k)=>'<h3>'+t+(k?'  <small data-count="'+k+'"></small>':'')+'</h3>'
function field(k,h,multi=false){return '<label>'+subtitle(campos[k][0])+(multi?'<textarea':'<input type="text"')+' placeholder="'+h+'" maxlength="'+campos[k][2]+'" data-field="'+k+'" id="'+k+'" '+(multi?'>'+esc(s[k])+'</textarea>':'value="'+esc(s[k])+'">')+'</label>'}
function body(){
switch(step){
case 1:return field('esencia','Para mí, VAMA representa…',true)+'<small class="muted">Opcional · Puedes volver más tarde. El borrador se guarda en este navegador.</small>'
case 2:return subtitle('Mis palabras','rasgos')+group('rasgos')
case 3:return ejes.map((pair,i)=>{let [a,b]=pair.split(' / ');return '<label class="scale"><div>'+a+'<output id="out'+i+'">'+level(s.ejes[i])+'</output>'+b+'</div><input aria-label="'+pair+'" data-axis="'+i+'" type="range" min="0" max="100" step="5" value="'+(s.ejes[i]??50)+'"></label>'}).join('')
case 4:return group('estilos',(i,v)=>'<span class="collage">'+refs[i].map(pic).join('')+'</span>'+swatch(assoc[i])+label(v),3)+
 '<div class="otherStyle">'+field('estiloLibre','Describe lo que imaginas, aunque no aparezca entre las opciones…',true)+'</div>'+
 '<details class="discards"><summary>¿Qué estilos descartarías? <span class="hint">Opcional</span></summary>'+group('descartar')+'</details>'
case 5:return '<div class="selection"><strong>Tu selección</strong><span id="totals" aria-live="polite"></span></div><div id="picked"></div>'+paletteGrid()+
 '<div class="custom"><label for="color">Añadir un color propio</label><input id="color" type="color" value="'+(s.favorito||'#975976')+'"><button id="removeColor" class="plain">'+(s.favorito?s.favorito+' ×':'')+'</button></div>'+field('evitar','Tonos que prefieres evitar')
case 6:return group('fuentes',(i,v)=>'<span class="specimen" style="font-family:&quot;'+v+'&quot;"><b>Aa Bb</b>El arte de crear.</span>'+label(v),4)+
 '<div class="logoBlock">'+subtitle('Estilo del logotipo','logos')+'<p>Elige hasta tres ejemplos por su forma o composición. Los nombres son ficticios.</p>'+
 group('logos',(i,v)=>'<span class="logoSample"><span aria-hidden="true" style="--x:'+i%3*50+'%;--y:'+Math.floor(i/3)*50+'%"></span></span>'+label(v))+'</div>'
case 7:return group('simbolos',(i,v)=>'<span class="symbol">'+icon(i)+'</span>'+label(v),4)+field('otros','¿Hay algún elemento con un significado especial?')+subtitle('Materiales y texturas','materiales')+group('materiales',(i,v)=>pic(mats[i])+label(v))+subtitle('Fotografía','fotos')+group('fotos',(i,v)=>pic(photos[i])+label(v),2)
case 8:return group('marcas',(i,v)=>label(v)+'<span class="desc">'+['Una misma paleta y tipografía para todas.','Una base común, con un color o símbolo propio para cada una.','Cada marca tiene su propio lenguaje visual.'][i]+'</span>',1)
case 9:return partes.map((v,i)=>'<label class="row"><span>'+v+'</span><select data-part="'+i+'"><option value="">Sin definir</option>'+cambios.map((op,j)=>'<option value="'+j+'" '+(s.cambios[i]===j?'selected':'')+'>'+op+'</option>').join('')+'</select></label>').join('')+'<p class="hint">Estas preferencias orientan la propuesta. Cualquier cambio de alcance se acordará por separado.</p>'
case 10:return subtitle('Imágenes de inspiración')+'<label class="upload">＋ Añadir imágenes<span class="hint">Hasta 4 imágenes JPG, PNG o WebP · 12 MB por imagen</span><input id="files" type="file" multiple accept="image/jpeg,image/png,image/webp"></label><div id="uploads">'+fileList()+'</div>'+field('enlaces','Enlaces de Pinterest, Instagram o webs',true)+field('notas','Qué te gusta, qué evitarías o qué nos queda por saber…',true)+subtitle('¿Cuánta libertad creativa nos das?')+group('libertad')
default:return [1,2,3,4,5,6,7,8,9,10].map(i=>'<details><summary>'+String(i).padStart(2,'0')+'　'+titles[i]+'</summary><dl>'+resumen(s).filter(item=>item.step===i).map(({label,v})=>'<dt>'+label+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl>'+(i===10?fileList(false):'')+(step===11?'<button class="edit" data-go="'+i+'">Editar</button>':'')+'</details>').join('')+'<button id="print" class="plain edit">Guardar como PDF</button>'+(step===11?'<p class="hint">Al enviar, compartirás tu selección'+(files.length?' y '+files.length+(files.length===1?' imagen':' imágenes'):'')+' con Navas Visual por correo. Adjunta solo material que tengas permiso de compartir.</p><div role="alert" id="error"></div>':'')
}}
function level(v){return v===null?'Sin definir':v===50?'Equilibrio':v+' / 100'}
function render(n){
 step=n;document.body.classList.toggle('intro',!step);$('welcome').hidden=!!step;$('wizard').hidden=!step;$('toast').hidden=true
 window.scrollTo(0,0);if(!step){$('start').innerHTML='Continuar <span>⟶</span>';$('reset').hidden=false;return}
 $('phase').innerHTML='<span>'+titles[n]+'</span><span>'+(n<=10?String(n).padStart(2,'0')+' / 10':n===11?'Revisión':'✓')+'</span>'
 $('track').innerHTML=Array.from({length:10},(_,i)=>'<button aria-label="Ir a '+titles[i+1]+'" data-go="'+(i+1)+'" class="'+(i+1<n?'done':i+1===n?'now':'')+'" '+(n===12?'disabled':'')+'></button>').join('')
 page.innerHTML='<h2 tabindex="-1">'+headings[n]+'</h2><p>'+tips[n]+'</p>'+body()
 page.classList.remove('enter');void page.offsetWidth;page.classList.add('enter')
 page.querySelector('h2').focus({preventScroll:true})
 $('back').hidden=n===12;$('save').hidden=n===12
 next.innerHTML=(n===12?'Guardar copia':n===11?'Enviar a Navas Visual':n===10?'Revisar':'Continuar')+' <span>⟶</span>'
 refresh();save()
}
$('start').onclick=()=>render(last||1)
$('back').onclick=()=>render(step-1)
$('reset').onclick=()=>{if(confirm('¿Borrar el borrador de este dispositivo?')){try{localStorage.removeItem(key)}catch{}location.reload()}}
function printAnswers(){document.querySelectorAll('details').forEach(el=>el.open=true);window.print()}
next.onclick=()=>step===12?printAnswers():step===11?send():render(step+1)
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||busy)return
 const {k,i,go,remove}=b.dataset
 if(go)return render(+go)
 if(b.id==='print')return printAnswers()
 if(b.dataset.removeTone!==undefined){s.tonos=s.tonos.filter(i=>i!==Number(b.dataset.removeTone))}
 else if(b.id==='removeColor'){s.favorito='';b.textContent='';$('color').value='#975976'}
 else if(remove!==undefined){files.splice(+remove,1);$('uploads').innerHTML=fileList()}
 else if(k){
 let list=s[k],idx=+i,max=campos[k][3]
 if(list.includes(idx))list.splice(list.indexOf(idx),1)
 else{
 if(max===1||k==='simbolos'&&(idx===11||list.includes(11)))list.length=0
 if(list.length===max)return toast('Puedes elegir hasta '+max+'. Desmarca una opción para cambiarla.')
 list.push(idx)
 if(k==='estilos'||k==='descartar'){const other=k==='estilos'?'descartar':'estilos';s[other]=s[other].filter(a=>a!==idx)}
 }
 }else return
 refresh();save()
})
page.oninput=e=>{
 const el=e.target,{axis,field,part}=el.dataset
 if(field)s[field]=el.value
 else if(axis!==undefined){s.ejes[axis]=+el.value;$('out'+axis).textContent=level(+el.value)}
 else if(part!==undefined)s.cambios[part]=el.value===''?null:+el.value
 else if(el.id==='color'){s.favorito=el.value;$('removeColor').textContent=s.favorito+' ×';refresh()}
 else return
 save()
}
function fileList(edit=true){return files.map((f,i)=>'<div class="row file"><img alt="" src="'+f.data+'"><span>'+esc(f.name)+'</span>'+(edit?'<button class="plain" data-remove="'+i+'">Quitar</button>':'')+'</div>').join('')}
function lock(state){busy=state;document.querySelectorAll('#wizard button,#wizard input,#wizard textarea,#wizard select').forEach(el=>el.disabled=state)}
page.onchange=async e=>{
 if(e.target.id!=='files')return
 lock(true)
 try{for(const f of e.target.files){
 if(files.length>=4){toast('El máximo es de cuatro imágenes.');break}
 if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>12*1024*1024){toast('Elige una imagen JPG, PNG o WebP de hasta 12 MB.');continue}
 const img=await createImageBitmap(f),can=document.createElement('canvas'),r=Math.min(1,1440/Math.max(img.width,img.height))
 can.width=Math.max(1,img.width*r);can.height=Math.max(1,img.height*r)
 const ctx=can.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,can.width,can.height);ctx.drawImage(img,0,0,can.width,can.height);img.close()
 let q=.88,data
 do{data=can.toDataURL('image/jpeg',q);q-=.11}while(data.length>500000&&q>.2)
 if(data.length>500000){toast('Esta imagen es demasiado grande. Prueba otra.');continue}
 files.push({name:f.name.slice(-100),data});save();$('uploads').innerHTML=fileList()
 }}catch{toast('No pudimos abrir una imagen. Prueba otra.')}finally{lock(false);e.target.value=''}
}
async function send(){
 if(busy)return
 if(!Object.values(s).some(v=>Array.isArray(v)?v.some(n=>n!==null):v.trim())&&!files.length)return toast('Elige al menos una opción antes de enviar.')
 lock(true);next.textContent='Enviando…';$('error').textContent=''
 try{
 const r=await fetch('/api/vama',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({answers:s,images:files.map(f=>f.data)}),signal:AbortSignal.timeout(30000)})
 if(!r.ok||!(await r.json()).accepted)throw Error(String(r.status))
 try{localStorage.removeItem(key)}catch{}
 lock(false);render(12)
 }catch(e){lock(false);next.textContent='Reintentar envío';$('error').textContent=e.message==='429'?'Espera unos minutos antes de intentarlo de nuevo.':'No se pudo confirmar el envío. Conservamos tus respuestas para que vuelvas a intentarlo. También puedes guardar una copia en PDF.';toast($('error').textContent)}
}


