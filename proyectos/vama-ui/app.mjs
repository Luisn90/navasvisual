import {makeBoard,loadImage,encodeJPEG,tiles,refs,assoc,sheetURL} from './lamina.mjs?v=8'
import {rasgos,ejes,estilos,paletas,colores,fuentes,logos,simbolos,materiales,fotos,libertad,campos,razones,presencia} from './datos.mjs?v=8'
const $=id=>document.getElementById(id),page=$('page'), next=$('next')
const key='nv.vama.1',titles=['','La esencia','Personalidad y emociones','Público y percepción','Equilibrio','Dirección artística','Universo espiritual','Paleta de color','Tipografía y logo','Recursos visuales','Límites y referencias','Enviado']
const total=titles.length-2, sent=total+1
const steps=Array.from({length:total},(_,i)=>i+1)
const headings=['','¿Qué significa VAMA para ti?','¿Qué quieres que se sienta?','¿A quién quieres llegar?','Encuentra tu equilibrio','¿Qué estilo te representa?','¿Qué universo te inspira?','Elige tus colores','¿Qué tipografías te gustan?','¿Qué detalles te atraen?','Tu toque personal','¡Gracias!']
const tips=['','Cuéntanos en una o dos frases de dónde viene el nombre o qué te gustaría transmitir.','Elige hasta cinco palabras para describir a VAMA y hasta cuatro emociones que quieras despertar.','Elige hasta tres públicos y dos formas de percibir al centro. Las fotos son orientativas.','Mueve cada punto hacia el estilo que prefieras. Puedes dejar sin tocar los que quieras decidir más adelante.','Elige hasta tres estilos. Si tienes otra idea, puedes describirla con tus palabras.','Elige hasta tres universos y decide qué tan visible debería ser la espiritualidad.','Toca los colores que te gusten o el nombre de una paleta para elegirla completa. Puedes combinar tantas opciones como quieras.','Elige hasta cuatro tipografías y tres estilos de logotipo.','Elige los recursos que te gustaría ver. Puedes saltar directamente a cada sección.','Indica qué debemos evitar y comparte las referencias que te inspiren. Todo es opcional.','Navas Visual recibió tu selección. Ya puedes cerrar esta página.']
let s=Object.fromEntries(Object.entries(campos).map(([k,[,,opt]])=>[k,Array.isArray(opt)?[]:'']))
s.ejes=Array(8).fill(null)
let uploadErrors=[],notes={}
let step=0,last=0,files=[],saved=true,busy=false,timer
try{const draft=JSON.parse(localStorage.getItem(key));if(draft){
 // Mantener la correspondencia de los borradores del formulario de ocho pasos.
 for(const k of Object.keys(s))if(Object.hasOwn(draft.s,k))s[k]=draft.s[k]
 last=draft.version===4?Math.min(draft.step,total):[0,1,2,4,5,7,8,9,10][Math.min(draft.step,8)]
 if(draft.version===4)notes=draft.notes||{}
 else if(s.ejes[1]!==null){
  s.presencia=[Math.round(s.ejes[1]/25)]
  s.ejes[1]=null
 }
 files=draft.files||[]
 $('start').innerHTML='Continuar <span>⟶</span>';$('reset').hidden=false}
localStorage.setItem(key+'.test','1');localStorage.removeItem(key+'.test')}catch{saved=false;$('memory').textContent='Solo esta sesión'}
function toast(t){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,4300)}
function save(){
 if(step>0&&step<sent)last=step
 if(!last||step===sent)return
 try{localStorage.setItem(key,JSON.stringify({version:4,s,notes,files,step:last}));saved=true}catch{if(saved)toast('El navegador no permite guardar el borrador. Mantén esta pestaña abierta.');saved=false}
 $('save').textContent=saved?'Guardado en este dispositivo':'Solo en esta sesión'
}
function esc(x){return String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')}
const pic=i=>'<span aria-hidden="true" class="pic" data-sheet="'+sheetURL(i)+'" style="background-image:url('+sheetURL(i)+');--x:'+i%3*50+'%;--y:'+Math.floor(i%9/3)*50+'%"></span>'
const swatch=i=>'<span class="swatches" aria-hidden="true">'+colores[i].map(c=>'<b style="background:'+c+'" title="'+c+'"></b>').join('')+'</span>'
const featured=[18,15,16,17,19,20,1,3,0,2,4,5],moreStyles=[9,14,6,10,11,12,13,8,7]
const paletteOrder=[23,20,21,22,24,25,26,0,1,11,3,5,2,4,6,7,8,10,16,18,19,12,13,14,15,17]
const typeOrder=[17,16,7,18,19,0,6,13,1,2,8,12,9,14,3,4,5,10,11,15]
const visual={
 estilos:i=>'<span class="collage">'+refs[i].map(pic).join('')+'</span>'+swatch(assoc[i]),
 ...Object.fromEntries(Object.entries(tiles).map(([k,tile])=>[k,i=>pic(tile(i))]))
}
const expand='<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M8 3H3v5m9-5h5v5M3 12v5h5m4 0h5v-5"/></svg>'
function why(k,i){
 const key=k+':'+i
 return '<button class="why" data-why="'+key+'" aria-label="Qué te gusta de '+(k==='upload'?'la imagen '+(i+1):campos[k][2][i])+'">¿Qué te gusta?</button>'
}
function explain(key){
 const [k,i]=key.split(':'),upload=k==='upload'
 $('art').innerHTML=upload?'<img alt="" src="'+files[i].data+'">':k==='fuentes'?'<span class="specimen" style="font-family:&quot;'+fuentes[i]+'&quot;"><b>Esencia</b>Aa &amp; Bb · 012</span>':visual[k](+i)
 $('caption').textContent=upload?'Referencia '+(+i+1):campos[k][2][i]
 $('reasons').innerHTML='<h3>¿Qué te gusta de esta referencia?</h3><p>Opcional · Selecciona lo que te atrae.</p><div class="chips">'+razones.map((v,n)=>'<button class="choice chip" data-reason="'+n+'">'+v+'</button>').join('')+'</div>'
 $('reasons').dataset.key=key
 $('closeZoom').textContent='Listo'
 refresh()
 $('zoom').showModal()
 $('zoom').scrollTop=0
}
function inspect(k,i){
 $('reasons').innerHTML=''
 $('closeZoom').textContent='Cerrar ×'
 $('art').innerHTML=visual[k](i)
 $('caption').textContent=campos[k][2][i]
 $('zoom').showModal()
}
$('closeZoom').onclick=()=>$('zoom').close()
$('zoom').onclick=e=>{if(e.target===$('zoom'))$('zoom').close()}
function paletteGrid(){
 const ordered=paletteOrder.map(i=>[paletas[i],i])
 return '<div class="paletteGrid">'+ordered.map(([name,i])=>
  '<div class="set" role="group" aria-label="'+name+'"><div class="tones">'+colores[i].map((hex,k)=>
   '<button class="tone" data-k="tonos" data-i="'+(5*i+k)+'" title="'+hex+'" aria-label="Tono '+hex+'" style="background:'+hex+'"></button>').join('')+
  '</div><button class="choice paletteName" data-k="paletas" data-i="'+i+'" aria-label="Paleta '+name+'">'+label(name)+'</button></div>').join('')+'</div>'
}
function chosenColors(){
 return s.tonos.map(i=>'<button class="picked" data-remove-tone="'+i+'" aria-label="Quitar tono '+campos.tonos[2][i]+'"><span style="background:'+campos.tonos[2][i]+'"></span>'+campos.tonos[2][i]+' ×</button>').join('')
}
function refresh(){
 document.querySelectorAll('[data-why]').forEach(b=>{
  const id=b.dataset.why,[k,i]=id.split(':'),count=notes[id]?.length||0
  b.hidden=k!=='upload'&&!s[k].includes(+i)
  b.textContent=count?'Detalles · '+count+'  ✎':'¿Qué te gusta?'
 })
 document.querySelectorAll('[data-reason]').forEach(b=>{
  const on=(notes[$('reasons').dataset.key]||[]).includes(+b.dataset.reason)
  b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)
 })
 if($('intensity')){
  const val=s.presencia[0]
  $('intensity').value=val??2
  $('intensity').setAttribute('aria-valuetext',presencia[val]||'Sin definir')
  $('intensityLabel').textContent=presencia[val]||'Sin definir'
  $('clearLevel').hidden=val===undefined
  $('levelReason').innerHTML=val===undefined?'':why('presencia',val)
  const reason=$('levelReason').firstElementChild
  if(reason&&notes['presencia:'+val])reason.textContent='Detalles · '+notes['presencia:'+val].length+'  ✎'
 }
 if($('picked'))$('picked').innerHTML=chosenColors()
 if($('totals'))$('totals').textContent=s.paletas.length+' '+(s.paletas.length===1?'paleta':'paletas')+' · '+s.tonos.length+' '+(s.tonos.length===1?'tono individual':'tonos individuales')

 document.querySelectorAll('[data-k]').forEach(el=>{let yes=s[el.dataset.k].includes(+el.dataset.i);el.classList.toggle('on',yes);el.setAttribute('aria-pressed',yes)})
 document.querySelectorAll('[data-count]').forEach(el=>{let k=el.dataset.count;el.textContent=s[k].length+' / '+campos[k][3]})
}
function group(k,content=null,n=3,ids=null){
 const [title,,opts]=campos[k]
 const choices=(ids||opts.map((_,i)=>i)).map(i=>{
  const v=opts[i],view=visual[k]
  const tile='<button class="choice '+(content||view?'':'chip')+'" data-k="'+k+'" data-i="'+i+'">'+(view?view(i)+label(v):content?content(i,v):v)+'</button>'
  if(!view&&k!=='fuentes')return tile
  const zoom=view?'<button class="expand" data-view="'+k+'" data-ref="'+i+'" aria-label="Ampliar '+v+'">'+expand+'</button>':''
  return '<div class="sample">'+tile+zoom+why(k,i)+'</div>'
 })
 return '<div role="group" aria-label="'+title+'" class="'+(content||visual[k]?'grid':'chips')+'" style="--n:'+n+'">'+choices.join('')+'</div>'
}
const shortcuts=names=>'<nav class="jumps" aria-label="Secciones de este paso">'+names.map(([k,t])=>'<button data-jump="'+k+'">'+t+' ↓</button>').join('')+'</nav>'
const label=v=>'<span class="label">'+v+'</span>'
const subtitle=(t,k)=>'<h3'+(k?' id="section-'+k+'" tabindex="-1"':'')+'>'+t+(k?'  <small data-count="'+k+'"></small>':'')+'</h3>'
function field(k,h,multi=false){return '<label>'+subtitle(campos[k][0])+(multi?'<textarea':'<input type="text"')+' placeholder="'+h+'" maxlength="'+campos[k][2]+'" data-field="'+k+'" id="'+k+'" '+(multi?'>'+esc(s[k])+'</textarea>':'value="'+esc(s[k])+'">')+'</label>'}
function body(){
switch(step){
case 1:return field('esencia','Para mí, VAMA representa…',true)+'<small class="muted">Opcional · Puedes volver más tarde. El borrador se guarda en este navegador.</small>'
case 2:return subtitle('Personalidad de VAMA','rasgos')+group('rasgos')+
 subtitle('¿Qué emociones debería despertar?','emociones')+group('emociones',null,4)
case 3:return shortcuts([['publico','Público'],['percepcion','Percepción']])+
 subtitle('¿A quién te gustaría atraer?','publico')+group('publico')+
 subtitle('¿Cómo quieres que se perciba Centro VAMA?','percepcion')+group('percepcion')+
 field('otroPublico','Si te falta alguna opción, cuéntanos cuál…')
case 4:return ejes.map((pair,i)=>{if(i===1)return '';let [a,b]=pair.split(' / ');return '<label class="scale"><div>'+a+'<output id="out'+i+'">'+level(s.ejes[i])+'</output>'+b+'</div><input aria-label="'+pair+'" data-axis="'+i+'" type="range" min="0" max="100" step="5" value="'+(s.ejes[i]??50)+'"></label>'}).join('')
case 5:return subtitle('Estilos','estilos')+group('estilos',null,3,featured)+
 '<details class="moreStyles" '+(s.estilos.some(i=>moreStyles.includes(i))?'open':'')+'><summary>Explorar otros nueve estilos</summary>'+group('estilos',null,3,moreStyles)+'</details>'+
 '<div class="otherStyle">'+field('estiloLibre','Describe lo que imaginas, aunque no aparezca entre las opciones…',true)+'</div>'+
 '<details class="discards"><summary>¿Qué estilos descartarías? <span class="hint">Opcional</span></summary>'+group('descartar')+'</details>'
case 6:return subtitle('Universos visuales','mundos')+group('mundos',null,4)+
 subtitle('¿Qué tan evidente debería ser la espiritualidad?')+
 '<p class="levelHint">Toca una imagen o mueve el control para comparar los cinco niveles.</p>'+
 '<div class="levelStrip">'+presencia.map((v,i)=>'<button class="choice" data-k="presencia" data-i="'+i+'" aria-label="'+v+'">'+visual.presencia(i)+'<span>'+(i+1)+'</span></button>').join('')+'</div>'+
 '<input type="range" min="0" max="4" step="1" id="intensity" aria-label="Presencia de la espiritualidad">'+
 '<div class="levelEnds"><span>Imperceptible</span><span>Muy mística</span></div>'+
 '<div class="levelStatus"><strong id="intensityLabel" aria-live="polite"></strong><span id="levelReason"></span><button id="clearLevel" class="plain">Quitar</button></div>'
case 7:return '<div class="selection"><strong>Tu selección</strong><span id="totals" aria-live="polite"></span></div><div id="picked"></div>'+paletteGrid()+
 '<div class="custom"><label for="color">Añadir un color propio</label><input id="color" type="color" value="'+(s.favorito||'#975976')+'"><button id="removeColor" class="plain">'+(s.favorito?s.favorito+' ×':'')+'</button></div>'+field('evitar','Tonos que prefieres evitar')
case 8:return shortcuts([['fuentes','Tipografías'],['logos','Logotipos']])+subtitle('Tipografías','fuentes')+group('fuentes',(i,v)=>'<span class="specimen" style="font-family:&quot;'+v+'&quot;"><b>Esencia</b>Aa &amp; Bb · 012</span>'+label(v),4,typeOrder)+
 '<div class="logoBlock">'+subtitle('Estilo del logotipo','logos')+'<p>Elige hasta tres ejemplos por su forma o composición. Los nombres son ficticios.</p>'+group('logos')+'</div>'
case 9:return shortcuts([['simbolos','Símbolos'],['ilustracion','Ilustración'],['materiales','Texturas'],['fotos','Fotos']])+
 subtitle('Símbolos','simbolos')+'<div class="chips noSymbol"><button class="choice chip" data-k="simbolos" data-i="11">Sin símbolos</button></div>'+
 group('simbolos',null,3,[7,12,14,6,15,1,13,5,9,3,4,0,2,10,8,16,17,18])+
 field('otros','¿Hay algún elemento con un significado especial?')+
 subtitle('Estilo de ilustración','ilustracion')+'<div class="chips noSymbol"><button class="choice chip" data-k="ilustracion" data-i="11">Sin ilustraciones</button></div>'+
 group('ilustracion',null,3,[0,1,2,3,4,5,6,7,8,9,10])+
 subtitle('Materiales y texturas','materiales')+group('materiales')+subtitle('Fotografía','fotos')+group('fotos')
case 10:return '<details class="limits" '+(s.rechazos.length||s.vetos.length||s.limites?'open':'')+'><summary>¿Qué deberíamos evitar?</summary>'+
 subtitle('No quiero que la marca se vea…')+group('rechazos')+
 subtitle('¿Hay símbolos que prefieres excluir?')+group('vetos')+
 field('limites','Otras restricciones o el motivo de tus elecciones…',true)+'</details>'+
 subtitle('Imágenes de inspiración')+'<label class="upload">＋ Añadir imágenes<span class="hint">Hasta 4 imágenes JPG, PNG o WebP · 12 MB por imagen</span><input id="files" type="file" multiple accept="image/jpeg,image/png,image/webp"></label><div id="uploads" aria-live="polite">'+fileList()+'</div>'+field('enlaces','Nombre o enlace y el detalle que te inspira…',true)+field('distintas','Nombre o enlace y qué te gustaría hacer diferente…',true)+field('notas','Qué te gusta, qué evitarías o qué nos queda por saber…',true)+subtitle('¿Cuánta libertad creativa nos das?')+group('libertad')+
 '<p class="sendNote">Al enviar, compartirás tu selección y las imágenes adjuntas con Navas Visual por correo. Añade solo imágenes que tengas permiso de compartir.</p><div role="alert" id="error"></div>'
default:return ''
}}
function level(v){return v===null?'Sin definir':v===50?'Equilibrio':v+' / 100'}
// Paginar sin dejar la pantalla en blanco. La navegación sigue siendo inmediata
// cuando el navegador no admite transiciones o se ha solicitado menos movimiento.
const reduceMotion=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
let transition
function render(n){
 if(n===step)return
 if(!document.startViewTransition||reduceMotion()||document.hidden)return showStep(n,true)
 transition?.skipTransition()
 const change=document.startViewTransition(()=>showStep(n,false))
 transition=change
 change.finished.finally(()=>{if(transition===change)transition=undefined})
}
const loadedSheets=new Set()
function revealPictures(){
 if(typeof Image==='undefined'||!window.matchMedia)return
 const groups=new Map()
 for(const picture of page.querySelectorAll('.pic[data-sheet]')){
  const src=picture.dataset.sheet
  if(loadedSheets.has(src))continue
  if(!groups.has(src))groups.set(src,[])
  groups.get(src).push(picture)
  picture.classList.add('pending')
 }
 for(const [src,pictures] of groups){
  const image=new Image()
  const reveal=()=>pictures.forEach(p=>p.classList.remove('pending'))
  image.onload=()=>{loadedSheets.add(src);reveal()}
  image.onerror=reveal
  image.src=src
 }
}
function prepareFonts(){
 if(!document.fonts?.load||navigator.connection?.saveData)return
 for(const family of fuentes)document.fonts.load('36px "'+family+'"','Esencia').catch(()=>{})
}
function showStep(n,fallback){

 step=n;document.body.classList.toggle('intro',!step);$('welcome').hidden=!!step;$('wizard').hidden=!step;$('toast').hidden=true
 window.scrollTo(0,0);if(!step){$('start').innerHTML='Continuar <span>⟶</span>';$('reset').hidden=false;return}
 $('phase').innerHTML='<span>'+titles[n]+'</span><span>'+(n<=total?String(n).padStart(2,'0')+' / '+String(total).padStart(2,'0'):'✓')+'</span>'
 $('track').innerHTML=steps.map((_,i)=>'<button aria-label="Ir a '+titles[i+1]+'" data-go="'+(i+1)+'" class="'+(i+1<n?'done':i+1===n?'now':'')+'" '+(n===sent?'disabled':'')+'></button>').join('')
 page.innerHTML='<h2 tabindex="-1">'+headings[n]+'</h2><p>'+tips[n]+'</p>'+body()
 page.classList.remove('enter')
 if(fallback&&!reduceMotion()){void page.offsetWidth;page.classList.add('enter')}
 revealPictures()
 if(n===7||n===8)prepareFonts()
 if(n===8&&document.fonts?.load){
  for(const tile of page.querySelectorAll('[data-k="fuentes"]')){
   const sample=tile.querySelector('.specimen'),font='36px "'+fuentes[+tile.dataset.i]+'"'
   if(document.fonts.check(font,'Esencia'))continue
   sample.classList.add('pending')
   const show=()=>sample.classList.remove('pending')
   document.fonts.load(font,'Esencia').then(show,show)
   setTimeout(show,1200)
  }
 }
 page.querySelector('h2').focus({preventScroll:true})
 $('actions').hidden=n===sent
 next.innerHTML=(n===total?'Enviar a Navas Visual':'Continuar')+' <span>⟶</span>'
 refresh();save()
}
$('start').onclick=()=>render(last||1)
$('back').onclick=()=>render(step-1)
$('reset').onclick=()=>{if(confirm('¿Borrar el borrador de este dispositivo?')){try{localStorage.removeItem(key)}catch{}location.reload()}}
next.onclick=()=>{if(!busy&&step<sent)return step===total?send():render(step+1)}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||busy)return
 const {k,i,go,remove}=b.dataset
 if(b.dataset.why)return explain(b.dataset.why)
 if(b.dataset.reason!==undefined){
  const key=$('reasons').dataset.key,n=+b.dataset.reason,values=notes[key]||[],all=razones.length-1
  if(values.includes(n))values.splice(values.indexOf(n),1)
  else{if(n===all||values.includes(all))values.length=0;values.push(n)}
  if(values.length)notes[key]=values
  else delete notes[key]
  refresh();save();return
 }
 if(b.id==='clearLevel'){s.presencia=[];prune();refresh();save();return}
 if(b.dataset.view)return inspect(b.dataset.view,+b.dataset.ref)
 if(b.dataset.jump){
  const target=$('section-'+b.dataset.jump)
  target.focus({preventScroll:true});target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
  return
 }
 if(go)return render(+go)
 if(b.dataset.removeTone!==undefined){s.tonos=s.tonos.filter(i=>i!==Number(b.dataset.removeTone))}
 else if(b.id==='removeColor'){s.favorito='';b.textContent='';$('color').value='#975976'}
 else if(b.id==='skipErrors'){uploadErrors=[];$('uploads').innerHTML=fileList()}
 else if(remove!==undefined){
  for(let n=+remove;n<files.length;n++){
   const after=notes['upload:'+(n+1)]
   if(after)notes['upload:'+n]=after;else delete notes['upload:'+n]
  }
  files.splice(+remove,1);$('uploads').innerHTML=fileList()
 }
 else if(k){
 let list=s[k],idx=+i,max=campos[k][3]
 if(list.includes(idx))list.splice(list.indexOf(idx),1)
 else{
 const none=k==='vetos'?9:k==='simbolos'||k==='ilustracion'?11:-1
 if(max===1||idx===none||list.includes(none))list.length=0
 if(list.length===max)return toast('Puedes elegir hasta '+max+'. Desmarca una opción para cambiarla.')
 list.push(idx)
 if(k==='vetos'&&idx!==9){
  const conflict={2:12,3:17,7:16}
  if(s.simbolos.includes(conflict[idx]))toast('Quitamos «'+simbolos[conflict[idx]]+'» de los símbolos elegidos.')
  s.simbolos=s.simbolos.filter(i=>i!==conflict[idx])
 }
 if(k==='simbolos'){
  const conflict={12:2,17:3,16:7}
  if(s.vetos.includes(conflict[idx]))toast('Quitamos «'+campos.vetos[2][conflict[idx]]+'» de las restricciones.')
  s.vetos=s.vetos.filter(i=>i!==conflict[idx])
 }
 if(k==='estilos'||k==='descartar'){const other=k==='estilos'?'descartar':'estilos';s[other]=s[other].filter(a=>a!==idx)}
 }
 }else return
 prune();refresh();save()
})
function prune(){
 for(const key of Object.keys(notes)){
  const [k,i]=key.split(':')
  if(k==='upload'?!files[i]:!s[k]?.includes(+i))delete notes[key]
 }
}
page.oninput=e=>{
 const el=e.target,{axis,field}=el.dataset
 if(el.id==='intensity'){s.presencia=[+el.value];prune();refresh()}
 else if(field)s[field]=el.value
 else if(axis!==undefined){s.ejes[axis]=+el.value;$('out'+axis).textContent=level(+el.value)}
 else if(el.id==='color'){s.favorito=el.value;$('removeColor').textContent=s.favorito+' ×';refresh()}
 else return
 save()
}
function fileList(){
 const rows=files.map((f,i)=>'<div class="row file"><img alt="" src="'+f.data+'"><span>'+esc(f.name)+'</span>'+why('upload',i)+'<button class="plain" data-remove="'+i+'">Quitar</button></div>').join('')
 const failed=uploadErrors.length?'<div role="alert"><p>No se añadieron '+uploadErrors.map(esc).join(', ')+'. Vuelve a elegir los archivos o continúa sin ellos.</p><button class="plain" id="skipErrors">Continuar sin estos archivos</button></div>':''
 return (files.length?'<p>Imágenes listas para enviar · '+files.length+' / 4</p>':'')+rows+failed
}
function lock(state){busy=state;document.querySelectorAll('#wizard button,#wizard input,#wizard textarea').forEach(el=>el.disabled=state)}
async function prepare(f){
 if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>12*1024*1024)throw Error('formato o tamaño')
 let image
 if(typeof createImageBitmap==='function'){
  try{image=await createImageBitmap(f)}catch{}
 }
 if(!image){
  const url=URL.createObjectURL(f)
  try{image=await loadImage(url)}finally{URL.revokeObjectURL(url)}
 }
 const can=document.createElement('canvas')
 try{
  const r=Math.min(1,1440/Math.max(image.width,image.height))
  can.width=Math.max(1,Math.round(image.width*r));can.height=Math.max(1,Math.round(image.height*r))
  const ctx=can.getContext('2d')
  ctx.fillStyle='white';ctx.fillRect(0,0,can.width,can.height)
  ctx.drawImage(image,0,0,can.width,can.height)
  return encodeJPEG(can,500000)
 }finally{image.close?.();can.width=1}
}
page.onchange=async e=>{
 if(e.target.id!=='files'||busy)return
 const selected=Array.from(e.target.files)
 if(!selected.length)return
 lock(true);next.textContent='Preparando imágenes…'
 try{
  for(const f of selected){
   const name=f.name.slice(-100)
   uploadErrors=uploadErrors.filter(v=>v!==name)
   if(files.length>=4){uploadErrors.push(name);continue}
   try{files.push({name,data:await prepare(f)});save()}
   catch{uploadErrors.push(name)}
  }
 }finally{
  lock(false);e.target.value='';$('uploads').innerHTML=fileList();refresh()
  next.innerHTML='Enviar a Navas Visual <span>⟶</span>'
 }
}
async function send(){
 if(busy)return
 if(uploadErrors.length){$('uploads').scrollIntoView({block:'center'});return toast('Revisa las imágenes que no se pudieron añadir.')}
 if(!Object.values(s).some(v=>Array.isArray(v)?v.some(n=>n!==null):v.trim())&&!files.length)return toast('Elige al menos una opción antes de enviar.')
 lock(true);next.textContent='Preparando envío…';$('error').textContent=''
 try{
  prune()
  const board=await makeBoard(s,files,notes)
  next.textContent='Enviando…'
  const r=await fetch('/api/vama',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({answers:s,notes,images:files.map(f=>f.data),board}),signal:AbortSignal.timeout(30000)})
  if(!r.ok)throw Error(String(r.status))
  const ack=await r.json()
  if(!ack.accepted||ack.uploads!==files.length||ack.board!==!!board?.full)throw Error('confirmación')
  try{localStorage.removeItem(key)}catch{}
  lock(false);render(sent)
 }catch(e){
  lock(false);next.textContent='Reintentar envío'
  $('error').textContent=e.message==='429'?'Espera unos minutos antes de intentarlo de nuevo.':e.message==='imagen'?'No se pudo preparar una imagen. Revisa tu conexión y vuelve a intentarlo.':'No se pudo confirmar el envío. Tu selección sigue aquí. Vuelve a intentarlo.'
  toast($('error').textContent)
 }
}
