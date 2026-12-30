import {campos,colores,fuentes,withoutImage,reasonsFor} from './datos.mjs?v=8'

export const sheets=['atlas','referencias','rituales','simbolos-a','simbolos-b','firmas','materia','sentir','personas','enfoques','mundos','tecnicas','intensidad']
export const photos=[6,7,8,1,20,18,24,26,22]
export const assoc=[0,25,5,1,6,4,8,9,10,11,12,13,14,15,16,20,21,22,23,24,26]
export const refs=[[4,54,29],[24,32,26],[2,62,40],[3,30,20],[22,8,57],[5,37,1],[9,27,0],[10,16,11],[11,8,4],[12,31,17],[13,5,1],[14,2,17],[15,9,16],[16,8,15],[17,60,12],[19,29,0],[20,34,26],[21,44,60],[18,40,58],[23,41,7],[25,36,61]]
export const tiles={
 emociones:i=>63+i,
 publico:i=>75+i,
 percepcion:i=>81+i,
 mundos:i=>[90,91,92,93,94,95,88,96,97,89,98,19][i],
 presencia:i=>111+i,
 ilustracion:i=>99+i,
 logos:i=>45+i,
 simbolos:i=>i<11?27+i:26+i,
 materiales:i=>54+i,
 fotos:i=>photos[i]
}
export const sheetURL=i=>'/proyectos/vama-ui/'+sheets[Math.floor(i/9)]+'.webp'

export function loadImage(src){
 return new Promise((resolve,reject)=>{
  const image=new Image()
  const timeout=setTimeout(()=>reject(Error('imagen')),15000)
  image.onload=()=>{clearTimeout(timeout);resolve(image)}
  image.onerror=()=>{clearTimeout(timeout);reject(Error('imagen'))}
  image.src=src
 })
}
function canvas(w,h){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 return c
}
export function encodeJPEG(c,max){
 for(const quality of [.9,.82,.73,.61,.48,.35,.22]){
  const data=c.toDataURL('image/jpeg',quality)
  if(data.startsWith('data:image/jpeg;base64,')&&data.length<=max)return data
 }
 throw Error('imagen')
}

// Solo se incluyen las opciones marcadas. Las fotos subidas se envían también por separado.
export async function makeBoard(s,files,notes={}){
 const labels={emociones:'Emoción',publico:'Público',percepcion:'Percepción',estilos:'Estilo',mundos:'Universo',presencia:'Presencia',fuentes:'Tipografía',logos:'Logotipo',simbolos:'Símbolo',ilustracion:'Ilustración',materiales:'Textura',fotos:'Fotografía'}
 const items=[]
 const sources=new Map()
 for(const k of Object.keys(labels))for(const i of s[k]){
  if(withoutImage(k,i))continue
  const ids=k==='estilos'?refs[i]:k==='fuentes'?[]:[tiles[k](i)]
  items.push({k,i,name:campos[k][2][i],ids})
  for(const id of ids)sources.set(sheetURL(id),null)
 }
 const count=items.length
 files.forEach((f,i)=>items.push({k:'upload',i,name:'Referencia '+(i+1)}))
 if(!items.length)return null
 const cols=Math.min(3,items.length),size=360,step=384
 const hasNotes=Object.keys(notes).length>0
 const rowHeight=hasNotes?532:454,scale=items.length>21?.8:1
 const w=cols*step+48,h=Math.ceil(items.length/cols)*rowHeight+126
 const c=canvas(Math.ceil(w*scale),Math.ceil(h*scale))
 const ctx=c.getContext('2d')
 ctx.scale(scale,scale)
 await Promise.all([...sources.keys()].map(async src=>sources.set(src,await loadImage(src))))
 if(document.fonts)await Promise.all(s.fuentes.map(i=>document.fonts.load('64px "'+fuentes[i]+'"','Esencia').catch(()=>{})))
 function rect(color,x,y,w,h){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 function text(t,font,x,y,max,color='#27231f'){
  ctx.font=font;ctx.fillStyle=color;ctx.fillText(t,x,y,max)
 }
 function draw(id,x,y,w){
  const img=sources.get(sheetURL(id)),a=img.width/3,b=img.height/3
  ctx.drawImage(img,(id%3+.01)*a,(Math.floor(id%9/3)+.01)*b,a*.98,b*.98,x,y,w,w)
 }
 rect('#f8f6f1',0,0,w+1,h+1)
 text('NAVAS VISUAL    /    CENTRO VAMA','bold 17px sans-serif',36,39,w-72,'#796b5e')
 text('Referencias visuales','36px sans-serif',36,84,w-72)
 for(const [n,{k,i,name,ids}] of items.entries()){
  const x=36+(n%cols)*step,y=112+Math.floor(n/cols)*rowHeight
  if(k==='estilos'){
   rect('#eee9e0',x,y,size,size)
   draw(ids[0],x,y,238);draw(ids[1],x+242,y,118);draw(ids[2],x+242,y+120,118)
   colores[assoc[i]].forEach((hex,j)=>rect(hex,x+72*j,y+242,72,118))
  }else if(k==='fuentes'){
   rect('#fff',x,y,size,size)
   ctx.textAlign='center'
   const family='"'+fuentes[i]+'",serif'
   text('Esencia','76px '+family,x+180,y+181,320)
   text('Aa & Bb · 012','35px '+family,x+180,y+242,320)
   ctx.textAlign='left'
  }else if(k==='upload'){
   const img=await loadImage(files[i].data),r=size/Math.max(img.width,img.height)
   rect('#ede8df',x,y,size,size)
   ctx.drawImage(img,x+(size-img.width*r)/2,y+(size-img.height*r)/2,img.width*r,img.height*r)
  }else draw(ids[0],x,y,size)
  text((labels[k]||'Imagen adjunta').toUpperCase(),'bold 16px sans-serif',x,y+388,size,'#796b5e')
  text(name,'24px sans-serif',x,y+420,size)
  const reason=reasonsFor(notes,k,i)
  if(reason){
   const lines=['']
   for(const word of reason.split(' · ')){
    const last=lines.length-1,entry=lines[last]?lines[last]+' · '+word:word
    if(entry.length>32&&last<2)lines.push(word)
    else lines[last]=entry
   }
   lines.forEach((line,j)=>text(line,'19px sans-serif',x,y+447+23*j,size,'#625243'))
  }
 }
 const full=count?encodeJPEG(c,1350000):null
 const width=Math.min(680,Math.round(.9*c.width)),preview=canvas(width,Math.round(width*c.height/c.width))
 preview.getContext('2d').drawImage(c,0,0,preview.width,preview.height)
 const small=encodeJPEG(preview,380000)
 c.width=preview.width=1
 return {full,small}
}
