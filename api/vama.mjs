import './_seguro.mjs'
import {createHash} from 'node:crypto'
import {campos,resumen,paletas,colores,tonos,razones,withoutImage} from '../proyectos/vama-ui/datos.mjs'

const attempts=new Map()
const result=(status,body={accepted:false})=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex'}})
const escapeText=str=>str.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const maxSize=4000000

function jpeg(data,limit){
 if(typeof data!=='string'||data.length>limit||!/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(data))return null
 const content=data.split(',')[1],b=Buffer.from(content,'base64')
 if(b.length<100||b[0]!==255||b[1]!==216||b[2]!==255||b.at(-2)!==255||b.at(-1)!==217)return null
 return content
}

function valid(k,v){
 const [,,opt,max]=campos[k]
 if(typeof opt==='number')return typeof v==='string'&&v.length<=opt&&(k!=='favorito'||!v||/^#[a-f\d]{6}$/i.test(v))
 if(!Array.isArray(v)||v.length>max)return false
 if(k==='ejes')return v.length===8&&v.every(x=>x===null||(Number.isInteger(x)&&x>=0&&x<=100))
 const index=x=>Number.isInteger(x)&&x>=0&&x<opt.length
 return new Set(v).size===v.length&&v.every(index)
}
async function parse(req){
 const chunks=[]
 let len=0
 for await(const chunk of req.body){
  len+=chunk.length
  if(len>maxSize)throw Error()
  chunks.push(chunk)
 }
 return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}
export async function handleVama(req,env=process.env,deliver=fetch){
 const ready=['RESEND_API_KEY','BRIEF_EMAIL_FROM','VAMA_EMAIL_TO'].every(k=>env[k]?.trim())
 if(req.method==='GET')return result(ready?200:503,{ready})
 if(req.method!=='POST')return result(405)
 if(!ready)return result(503)
 if(req.headers.get('origin')!==new URL(req.url).origin)return result(403)
 if(!req.headers.get('content-type')?.startsWith('application/json'))return result(415)
 if(Number(req.headers.get('content-length'))>maxSize)return result(413)
 const ip=(req.headers.get('x-vercel-forwarded-for')||req.headers.get('x-real-ip')||'local').split(',')[0]
 const now=Date.now()
 for(const [key,v] of attempts)if(v.exp<=now)attempts.delete(key)
 if(attempts.size>10000)return result(429)
 const limit=attempts.get(ip)||{exp:now+600000,n:0}
 attempts.set(ip,limit)
 if(++limit.n>6)return result(429)
 let answers,images,board,notes
 try{({answers,images,board,notes={}}=await parse(req))}catch{return result(400)}
 if(answers && typeof answers==='object' && !Array.isArray(answers))answers={estiloLibre:'',tonos:[],emociones:[],publico:[],percepcion:[],otroPublico:'',ilustracion:[],rechazos:[],vetos:[],limites:'',distintas:'',...answers}
 if(!answers||!Object.keys(campos).every(k=>valid(k,answers[k]))||!Array.isArray(images)||images.length>4)return result(400)
 if(!images.length&&!Object.keys(campos).some(k=>Array.isArray(answers[k])?answers[k].some(x=>x!==null):answers[k].trim()))return result(400)
 if(!notes||typeof notes!=='object'||Array.isArray(notes)||Object.keys(notes).length>42)return result(400)
 for(const [key,values] of Object.entries(notes)){
  // Las pestañas abiertas con la versión anterior aún pueden incluir estas notas.
  if(/^(mundos|presencia):[0-9]+$/.test(key))continue
  if(!/^(emociones|publico|percepcion|estilos|fuentes|logos|simbolos|ilustracion|materiales|fotos|upload):([0-9]|[1-9][0-9])$/.test(key))return result(400)
  const [k,j]=key.split(':'),i=Number(j)
  if(k==='upload'?i>=images.length:!answers[k].includes(i)||withoutImage(k,i))return result(400)
  if(!Array.isArray(values)||values.length>razones.length||!values.every(n=>Number.isInteger(n)&&n>=0&&n<razones.length)||new Set(values).size!==values.length)return result(400)
 }
 const attachments=[]
 for(const img of images){
  const content=jpeg(img,500000)
  if(!content)return result(400)
  attachments.push({filename:'vama-referencia-'+(attachments.length+1)+'.jpg',content,content_type:'image/jpeg'})
 }
 let gallery=''
 if(board!=null){
  const small=jpeg(board.small,380000)
  const full=board.full===null?null:jpeg(board.full,1350000)
  if(!small||(!full&&(board.full!==null||!images.length)))return result(400)
  if(full)attachments.push({filename:'Centro-VAMA-seleccion.jpg',content:full,content_type:'image/jpeg'})
  attachments.push({filename:'VAMA-vista.jpg',content:small,content_type:'image/jpeg',content_id:'vama-vista'})
  gallery='<img src="cid:vama-vista" alt="Referencias visuales de Centro VAMA" width="572" style="display:block;width:100%;max-width:572px;height:auto;border:0">'
 }
 const counts='Fotos subidas · '+images.length+(board?.full?' · Selección visual adjunta en JPG':'')
 const rows=[{label:'Criterio de diseño de Navas Visual',v:'Centro VAMA define la identidad visual base. Ángela Vazi, los programas, los talleres y los demás servicios comparten esa identidad y se distinguen por sus variantes de color.'},...resumen(answers,notes,images.length)]
 const text=rows.map(r=>r.label+'\n'+r.v).join('\n\n')+'\n\n'+counts
 const id=createHash('sha256').update(text).update(JSON.stringify(attachments)).digest('hex')
 const bars=answers.paletas.map(i=>'<p>'+paletas[i]+'</p><table width="100%" cellspacing="0" cellpadding="0"><tr>'+colores[i].map(c=>'<td height="42" width="20%" bgcolor="'+c+'"></td>').join('')+'</tr></table>').join('')
 const selected=answers.tonos.map(i=>tonos[i])
 if(answers.favorito)selected.push(answers.favorito)
 const chips=selected.map(c=>'<span style="display:inline-block;margin:4px 8px 4px 0"><span style="display:inline-block;border:1px solid #ddd;width:24px;height:24px;vertical-align:middle;background-color:'+c+'"></span> '+c+'</span>').join('')
 const html='<div style="max-width:620px;margin:auto;padding:24px;background:#faf7f3;color:#392833;font:16px/1.5 Arial,sans-serif"><small>NAVAS VISUAL　/　DIRECCIÓN DE MARCA</small><h1 style="font-family:Georgia">Centro VAMA</h1><p>'+counts+'</p>'+gallery+bars+(chips?'<p>Tonos elegidos</p>'+chips:'')+rows.map(r=>'<div style="padding:14px 0;border-bottom:1px solid #ddd5d6"><strong>'+r.label+'</strong><br>'+escapeText(r.v).replaceAll('\n','<br>')+'</div>').join('')+'</div>'
 try{
  const r=await deliver('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'vama-'+id},body:JSON.stringify({from:env.BRIEF_EMAIL_FROM,to:[env.VAMA_EMAIL_TO],subject:'Centro VAMA · Respuestas de dirección visual',text,html,...(attachments.length?{attachments}:{})}),signal:AbortSignal.timeout(18000)})
  if(r.ok&&(await r.json()).id)return result(200,{accepted:true,uploads:images.length,board:!!board?.full})
 }catch{}
 return result(502)
}
export default {fetch:req=>handleVama(req)}
