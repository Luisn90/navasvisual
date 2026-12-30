export const rasgos = 'Elegante Espiritual Sofisticada Exclusiva Cercana Misteriosa Minimalista Poderosa Serena Innovadora Científica Mística Femenina Atemporal Natural Profesional Inspiradora Disruptiva'.split(' ')
export const ejes = ['Minimalista / Ornamentada','Terrenal / Espiritual','Clásica / Contemporánea','Cercana / Exclusiva','Científica / Mística','Sutil / Impactante','Orgánica / Geométrica','Institucional / Personal']
export const estilos = ['Lujo silencioso','Espiritualidad contemporánea','Minimalismo orgánico','Misticismo sofisticado','Elegancia editorial','Ciencia y consciencia','Romántico floral','Bauhaus y color','Arquitectura brutalista','Botánica clásica','Futurismo iridiscente','Mediterráneo','Expresión artística','Moda y contraste','Artesanal y natural','Aura luminosa','Ritual y sombras','Alquimia del desierto','Botánica espiritual','Ciclos lunares','Energía mineral']
export const paletas = ['Champagne','Nocturna','Etérea','Terrenal','Celestial','Botánica','Atemporal','Ciruela','Rosa empolvado','Bauhaus','Piedra','Oliva','Aurora','Mediterránea','Coral','Fuego','Arcilla','Laguna','Joya','Granate','Lino y arena','Oro y cacao','Terracota','Bosque','Violeta lunar','Salvia y bruma','Cobre y musgo']
export const colores = [
'FAF6EF ECDCC4 CCA568 907450 473527','F7EBD5 C9A264 645952 29262B 121113','FCF8FA E4D9E9 CBB0CC 967897 49344F','FAEEDA ECCCA5 CB8669 985943 502E25','F2F3F8 C2CBD8 8A9EBA 455984 192746','F5F4E8 DADAC0 AAB190 68765C 2B4235','FFFFFF E3E1DC B0AEAA 61615E 171717','FCF5EE E8CFBD CA9CA8 845873 412537',
'FFF6F5 EFCBCB D993A3 A3506F 632E48',
'F6EBD7 F5C119 DF351C 1447A5 1C1E24',
'F2F1EC D2CFC6 A29E96 716E69 393735',
'FAF7E0 DCD3A2 ADA35F 75743D 353D22',
'FFF5FA E4CCFF C095E7 7982DF 4B389A',
'FFFBEE FED34F 77BCCB 1C70BA 13366B',
'FFF3E7 F8CFAD FD9469 ED5847 A33436',
'FFECCD FFB440 FA6115 DD2418 721628',
'FCF3E6 E1C9B2 B38F71 805640 463730',
'E9FAF8 9BE2D8 43BBB6 137880 06424A',
'F7D79D BF8A41 006960 163D46 261F35',
'F8E9E1 D9ACA4 AD5865 7E243F 400D26',
'FFFCF6 EBE2D6 D2C0A9 A28A72 655548',
'F3E6D1 C99E65 926746 543729 241B17',
'F4DFBD DAA16C B96337 8B4024 512113',
'F5EBD0 BDB894 7E8052 39472F 10251C',
'F3E1D4 C6AEC2 9184A6 484676 222136',
'EDE6DA BECBC3 83999B 50666A 273B40',
'E0C59C B37746 745137 4E5036 21261D'
].map(set=>set.split(' ').map(x=>'#'+x))
export const tonos=colores.flat()
export const fuentes = ['Cormorant Garamond','Bodoni Moda','Playfair Display','Elms Sans','Manrope','DM Sans','Cinzel','Italiana','Fraunces','Great Vibes','Space Grotesk','Quicksand','Libre Baskerville','Marcellus','Parisienne','Oswald','Cormorant Unicase','Viaoda Libre','Poiret One','Forum']
export const logos = ['Tipográfico','Monograma','Abstracto','Orgánico','Geométrico','Emblema','Caligráfico','Símbolo y nombre','Ilustrativo']
export const simbolos = ['Mariposas','Geometría sagrada','Estrellas','Eclipses','Flor de loto','Ondas','Portales','Rayos de sol','Alas','Espirales','Órbitas','Sin símbolos','Ojo interior','Manos','Ramas y hojas','Fases lunares','Meditación','Serpiente','Alquimia']
export const materiales = ['Seda','Metal dorado','Cristal','Papel en relieve','Piedra','Luz difusa','Arcilla','Cuarzo','Lino']
export const fotos = ['Cercana y natural','Poética y conceptual','Editorial en blanco y negro','Paisajes sin personas','Gestos y luz','Naturaleza en detalle','Escenas de meditación','Reflejos en el agua','Retrato con símbolos']
export const marcas = ['Identidad unificada','Familia de marcas','Identidades independientes']
export const partes = ['Logo de Centro VAMA','Logo de Ángela Vazi','Colores','Tipografías','Simbología','Fotografía']
export const cambios = ['Conservar','Evolucionar','Rediseñar','A tu criterio']
export const libertad = ['Seguir mis preferencias','Explorar a partir de mis ideas','Sorprenderme con libertad total']
export const campos = {
 esencia:['Significado de VAMA',1,800], rasgos:['Personalidad',2,rasgos,5], ejes:['Equilibrio',3,ejes,8],
 estilos:['Dirección artística',4,estilos,3], estiloLibre:['Otro estilo',4,800], descartar:['Estilos descartados',4,estilos,estilos.length],
 paletas:['Paletas',5,paletas,paletas.length], tonos:['Tonos individuales',5,tonos,tonos.length], favorito:['Color personalizado',5,7], evitar:['Colores que evitar',5,180],
 fuentes:['Tipografía',6,fuentes,4], logos:['Tipo de logo',6,logos,3],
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
