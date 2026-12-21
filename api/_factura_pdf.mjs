// Lightweight deterministic PDF writer. Standard PDF fonts, Latin/Spanish text, vector artwork.
const CP = {'€':128,'‚':130,'ƒ':131,'„':132,'…':133,'†':134,'‡':135,'ˆ':136,'‰':137,'Š':138,'‹':139,'Œ':140,'Ž':142,'‘':145,'’':146,'“':147,'”':148,'•':149,'–':150,'—':151,'˜':152,'™':153,'š':154,'›':155,'œ':156,'ž':158,'Ÿ':159};
function bytes(s) {
  return Array.from(String(s).normalize('NFC'), ch => {
    if (ch in CP) return CP[ch];
    const n=ch.codePointAt(0);
    if(n>=32&&n<=126||n>=160&&n<=255)return n;
    const plain=ch.normalize('NFKD').replace(/[\u0300-\u036f]/g,'');
    if(plain.length===1&&plain.charCodeAt(0)>=32&&plain.charCodeAt(0)<=126)return plain.charCodeAt(0);
    return 63;
  });
}
export function pdfTextSupported(s) {
 return Array.from(String(s).normalize('NFC')).every(ch => ch === '\n' || ch === '\r' || ch === '\t' || Object.hasOwn(CP,ch) || (ch.codePointAt(0)>=32&&ch.codePointAt(0)<=126)||(ch.codePointAt(0)>=160&&ch.codePointAt(0)<=255));
}
const hex=s=>Buffer.from(bytes(s)).toString('hex');
const N=595.28,H=841.89,M=43,R=N-M,W=R-M;
const C={black:[.067,.067,.067],white:[1,1,1],mid:[.38,.38,.38],line:[.84,.84,.83],gray:[.95,.95,.94]};
// Helvetica is a standard PDF Type1 face; the widths below are its standard WinAnsi metrics.
const REG=[761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,761,556,556,222,556,333,1000,556,556,333,1000,667,333,1000,556,611,556,556,222,222,333,333,350,556,1000,333,1000,500,333,944,556,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500];
const BOLD=[761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,761,556,556,278,556,500,1000,556,556,333,1000,667,333,1000,556,611,556,556,278,278,500,500,350,556,1000,333,1000,556,333,944,556,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556];
const width=(s,pt,bold=false)=>bytes(s).reduce((sum,n)=>sum+(bold?BOLD:REG)[n],0)*pt/1000;
const fmt=(n,c)=> {
 const f=(Number(n)/100).toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2});
 return f + (c==='EUR'?' €':c==='USD'?' USD':' Bs.');
};
const date=s=>String(s||'').split('-').reverse().join('/');
function wrap(s,pt,max,bold=false) {
 let result=[];
 for(const paragraph of String(s||'').split('\n')) {
  let line='';
  for(const word of paragraph.split(/\s+/).filter(Boolean)){
   if(width(word,pt,bold)>max){
    if(line)result.push(line);line='';
    for(const ch of Array.from(word)){
      if(line&&width(line+ch,pt,bold)>max){result.push(line);line='';}
      line+=ch;
    }
   }else if(line && width(line+' '+word,pt,bold)>max){result.push(line);line=word;}
   else line+=(line?' ':'')+word;
  }
  result.push(line);
 }
 return result;
}
function writePdf(streams) {
 const objects=[null,'<< /Type /Catalog /Pages 2 0 R >>','', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
 const kids=[];
 for(const stream of streams){
  const pid=objects.length,sid=pid+1;kids.push(pid+' 0 R');
  objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+N+' '+H+'] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+sid+' 0 R >>');
  objects.push('<< /Length '+Buffer.byteLength(stream,'ascii')+' >>\nstream\n'+stream+'\nendstream');
 }
 objects[2]='<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+kids.length+' >>';
 let doc='%PDF-1.4\n'; const offsets=[0];
 for(let i=1;i<objects.length;i++){offsets[i]=Buffer.byteLength(doc,'ascii');doc+=i+' 0 obj\n'+objects[i]+'\nendobj\n';}
 const xref=Buffer.byteLength(doc,'ascii');
 doc+='xref\n0 '+objects.length+'\n0000000000 65535 f \n';
 for(let i=1;i<objects.length;i++)doc+=String(offsets[i]).padStart(10,'0')+' 00000 n \n';
 doc+='trailer\n<< /Size '+objects.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
 return Buffer.from(doc,'ascii');
}
export function facturaPdf(row,{preview=false}={}) {
 const p=row.payload||row, issuer=p.issuer,client=p.client,cur=p.currency;
 const pages=[];let cmds=[],y=0;const f=n=>Number(n.toFixed(3));
 const rect=(x,t,w,h,color)=>cmds.push(color.join(' ')+' rg '+[x,H-t-h,w,h].map(f).join(' ')+' re f');
 const rounded=(x,t,w,h,r,color)=>{
  const b=H-t-h,T=H-t,k=.55228475*r;
  cmds.push(color.join(' ')+' rg '+[x+r,b].map(f).join(' ')+' m '+[x+w-r,b].map(f).join(' ')+' l '+[x+w-r+k,b,x+w,b+r-k,x+w,b+r].map(f).join(' ')+' c '+[x+w,T-r].map(f).join(' ')+' l '+[x+w,T-r+k,x+w-r+k,T,x+w-r,T].map(f).join(' ')+' c '+[x+r,T].map(f).join(' ')+' l '+[x+r-k,T,x,T-r+k,x,T-r].map(f).join(' ')+' c '+[x,b+r].map(f).join(' ')+' l '+[x,b+r-k,x+r-k,b,x+r,b].map(f).join(' ')+' c h f');
 };
 const line=(x,t,x2)=>cmds.push(C.line.join(' ')+' RG .65 w '+[x,H-t].map(f).join(' ')+' m '+[x2,H-t].map(f).join(' ')+' l S');
 const text=(x,t,s,size=11,bold=false,color=C.black,align='left')=>{
   const str=String(s??'').replace(/[\r\n]/g,' ');
   if(align==='right')x-=width(str,size,bold);
   cmds.push('BT /'+(bold?'F2':'F1')+' '+size+' Tf '+color.join(' ')+' rg 1 0 0 1 '+f(x)+' '+f(H-t)+' Tm <'+hex(str)+'> Tj ET');
 };
 function mark(x,t,s,color){
   cmds.push('q '+[s/87,0,0,-s/87,x,H-t].map(f).join(' ')+' cm '+color.join(' ')+' rg',
   '44.23 0 m 24.17 0 l 0 41.98 l 20.06 41.98 l h f',
   '58.9708 0 m 57.0508 0 l 17.6108 68.81 l 13.1708 76.56 18.7608 86.21 27.6908 86.21 c 68.0908 15.74 l 72.1108 8.73 67.0508 0 58.9708 0 c h f',
   '86.1206 44.23 m 66.0606 44.23 l 41.8906 86.21 l 54.3006 86.21 65.7706 79.58 71.9606 68.82 c 86.1206 44.22 l h f Q');
 }
 const label=(x,t,s)=>text(x,t,s.toUpperCase(),8,true,C.mid);
 const number=preview?'Vista previa':'N.º '+row.number;
 function next(first=false){
   if(cmds.length){footer();pages.push(cmds.join('\n'));cmds=[];}
   rounded(M,35,W,first?142:79,16,C.black);
   mark(M+20,first?54:51,28,C.white);text(M+59,first?65:64,'Navas Visual',16,true,C.white);
   text(M+59,first?79:77,'DISEÑO VISUAL DIGITAL',7,false,[.79,.79,.79]);
   text(R-20,first?65:61,date(p.issued_on)+'  ·  '+cur,9,false,[.84,.84,.84],'right');
   if(first){text(M+20,151,preview?'Factura · borrador':'Factura',preview?32:42,false,C.white);text(R-20,148,number,preview?18:32,false,C.white,'right');y=205;}
   else {text(R-20,91,number,20,false,C.white,'right');y=142;}
 }
 function footer(){line(M,785,R);mark(M,801,19,C.black);text(M+27,814,'navasvisual.com',10,true);text(R,814,'Página '+(pages.length+1),9,false,C.mid,'right');}
 function ensure(h){if(y+h>765)next();}
 function block(x,t,strings,max){
   for(const [s,bold,size] of strings.filter(item=>item[0])){
    for(const l of wrap(s,size,max,bold)){text(x,t,l,size,bold,bold?C.black:C.mid);t+=size+4;}
   }
   return t;
 }
 next(true);
 label(M,y,'EMISOR');label(M+W/2+9,y,'FACTURAR A');y+=24;
 const left=block(M,y,[[issuer.brand||'Navas Visual',true,16],[issuer.name,false,10.5],['RIF: '+issuer.tax_id,true,10.5],[issuer.address,false,10],[issuer.phone?'Tel.: '+issuer.phone:'',false,10],[issuer.email,false,10]],W/2-12);
 const right=block(M+W/2+9,y,[[client.name,true,16],[client.tax_id?'N.º fiscal: '+client.tax_id:'',true,10.5],[client.address,false,10],[client.phone?'Tel.: '+client.phone:'',false,10],...(client.emails||[]).map(s=>[s,false,10])],W/2-9);
 y=Math.max(left,right)+14;
 function tableHeader(){
  ensure(35);line(M,y,R);y+=19;label(M,y,'CONCEPTO');text(R-155,y,'CANT.',8,true,C.mid,'right');text(R-80,y,'PRECIO',8,true,C.mid,'right');text(R,y,'IMPORTE',8,true,C.mid,'right');y+=11;line(M,y,R);y+=17;
 }
 tableHeader();
 for(const item of p.items){
   const titleLines=wrap(item.name,12,W-192,true);
   ensure(30+titleLines.length*16);
   text(R-155,y,String(item.quantity).replace('.',','),10,false,C.black,'right');
   text(R-80,y,fmt(item.unit_cents,cur),9,false,C.black,'right');
   text(R,y,fmt(item.amount_cents,cur),10,true,C.black,'right');
   for(const l of titleLines){text(M,y,l,12,true);y+=16;}
   if(item.description){
      for(const l of wrap(item.description,10,W,false)){ensure(15);text(M,y,l,10,false,C.mid);y+=14;}
   }
   y+=10;ensure(8);line(M,y,R);y+=19;
 }
 // Keep total and payment terms together where feasible; split lengthy terms across pages.
 ensure(p.tax_cents>0?158:118);
 if(p.tax_cents>0){
  text(R-215,y,'Subtotal',10,false,C.mid);text(R,y,fmt(p.subtotal_cents,cur),11,true,C.black,'right');y+=18;
  text(R-215,y,'Impuestos',10,false,C.mid);text(R,y,fmt(p.tax_cents,cur),11,true,C.black,'right');y+=22;
 }
 const totalY=y;
 rounded(R-225,y,225,87,13,C.black);text(R-207,y+22,'TOTAL A PAGAR',8,true,[.84,.84,.84]);
 const amt=fmt(p.subtotal_cents+p.tax_cents,cur);let sz=35;while(width(amt,sz)>188)sz--;
 text(R-18,y+61,amt,sz,false,C.white,'right');
 const tx=wrap(p.terms||'Pago según lo acordado.',10,W-251);
 text(M,y+13,'Condiciones de pago',10,true);
 let ty=y+30;for(const l of tx.slice(0,5)){text(M,ty,l,10,false,C.mid);ty+=14;}
 y=Math.max(totalY+101,ty+13);
 for(const l of tx.slice(5)){ensure(16);text(M,y,l,10,false,C.mid);y+=14;}
 if(p.notes){y+=8;ensure(32);label(M,y,'OBSERVACIONES');y+=18;for(const l of wrap(p.notes,10,W)){ensure(16);text(M,y,l,10,false,C.mid);y+=14;}}
 footer();pages.push(cmds.join('\n'));
 return writePdf(pages);
}
