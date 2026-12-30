export const rasgos = 'Elegante Espiritual Sofisticada Exclusiva Cercana Misteriosa Minimalista Poderosa Serena Innovadora Científica Mística Femenina Atemporal Natural Profesional Inspiradora Disruptiva'.split(' ')
export const ejes = ['Minimalista / Ornamentada','Terrenal / Espiritual','Clásica / Contemporánea','Cercana / Exclusiva','Científica / Mística','Sutil / Impactante','Orgánica / Geométrica','Institucional / Personal']
export const estilos = ['Lujo silencioso','Espiritualidad contemporánea','Minimalismo orgánico','Misticismo sofisticado','Elegancia editorial','Ciencia y consciencia']
export const paletas = ['Champagne','Nocturna','Etérea','Terrenal','Celestial','Botánica','Atemporal','Ciruela']
export const colores = [
'FAF6EF ECDCC4 CCA568 907450 473527','F7EBD5 C9A264 645952 29262B 121113','FCF8FA E4D9E9 CBB0CC 967897 49344F','FAEEDA ECCCA5 CB8669 985943 502E25','F2F3F8 C2CBD8 8A9EBA 455984 192746','F5F4E8 DADAC0 AAB190 68765C 2B4235','FFFFFF E3E1DC B0AEAA 61615E 171717','FCF5EE E8CFBD CA9CA8 845873 412537'
].map(set=>set.split(' ').map(x=>'#'+x))
export const fuentes = ['Cormorant Garamond','Bodoni Moda','Playfair Display','Elms Sans','Manrope','DM Sans','Cinzel','Italiana']
export const logos = ['Tipográfico','Monograma','Abstracto','Orgánico','Geométrico','Emblema']
export const simbolos = ['Mariposas','Geometría sagrada','Estrellas','Eclipses','Flores','Ondas','Portales','Destellos','Alas','Formas abstractas','Esferas','Sin símbolos']
export const materiales = ['Seda','Metal dorado','Cristal','Papel en relieve','Piedra','Luz difusa']
export const fotos = ['Cercana y natural','Poética y conceptual','Editorial en blanco y negro','Paisajes sin personas']
export const marcas = ['Identidad unificada','Familia de marcas','Identidades independientes']
export const partes = ['Logo de Centro VAMA','Logo de Ángela Vazi','Colores','Tipografías','Simbología','Fotografía']
export const cambios = ['Conservar','Evolucionar','Rediseñar','A tu criterio']
export const libertad = ['Seguir mis preferencias','Explorar a partir de mis ideas','Sorprenderme con libertad total']
export const campos = {
 esencia:['Significado de VAMA',1,800], rasgos:['Personalidad',2,rasgos,5], ejes:['Equilibrio',3,ejes,8],
 estilos:['Dirección artística',4,estilos,2], descartar:['Estilos descartados',4,estilos,6],
 paletas:['Paletas',5,paletas,2], favorito:['Color personalizado',5,7], evitar:['Colores que evitar',5,180],
 fuentes:['Tipografía',6,fuentes,2], logos:['Tipo de logo',6,logos,2],
 simbolos:['Símbolos',7,simbolos,5], otros:['Otros símbolos',7,220], materiales:['Materiales',7,materiales,3], fotos:['Fotografía',7,fotos,2],
 marcas:['Relación entre marcas',8,marcas,1], cambios:['Identidad actual',9,cambios,6],
 enlaces:['Enlaces y referencias',10,900], notas:['Comentarios',10,1000], libertad:['Libertad creativa',10,libertad,1]
}
export function resumen(s){
 return Object.entries(campos).map(([k,[label,step,opts]])=>{
 let v=s[k]
 if(k==='ejes')v=ejes.map((pair,i)=>pair+' · '+(v[i]===null?'Sin definir':v[i]===50?'Equilibrio':v[i]+' / 100')).join('\n')
 else if(k==='cambios')v=partes.map((name,i)=>name+' · '+(cambios[v[i]]||'Sin definir')).join('\n')
 else if(Array.isArray(v))v=v.map(i=>opts[i]+(k==='paletas'?'  '+colores[i].join(' '):'')).join('\n')
 return {k,label,step,v:v||'Sin definir'}
 })
}
