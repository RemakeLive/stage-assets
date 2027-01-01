import type {ModelEntry} from "../../sdk/shared/types.mjs"
// Local, scriptless contact index for the extracted kit. Relative links work
// under file:// with no network, viewer runtime or third-party font.
const escape=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export function nidoIndex(assets:Pick<ModelEntry,"model"|"name"|"preview"|"size"|"bytes">[],scenes:{prefab:string}[],project:{file:string,duration:number},alto=false,patio=false,kiri=false){
  const title=kiri?'Kiri':patio?'Patio-Sur':alto?'Alto':'Nido'
  const links=kiri?['Casa amueblada']:patio?['Barrio original']:alto?['Villa amueblada','Montaje por capas']:['Cocina','Baño','Apartamento']
  const link=(path:string,name:string)=>'<a download href="'+path+'">'+escape(name)+'</a>'
  const cards=assets.map(a=>`<article>
    <a download href="assets/${a.model}"><img src="assets/${a.preview}" alt="${escape(a.name)}"></a>
    <div><h2>${escape(a.name)}</h2><p>${a.size.join(' × ')} m</p>
    ${link('assets/'+a.model,'GLB · '+Math.ceil(a.bytes/1024)+' KiB')}</div></article>`).join('\n')
  return Buffer.from(`<!doctype html><html lang="es"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · Catálogo de ${kiri||alto||patio?'arquitectura':'interiores'}</title>
<style>
*{box-sizing:border-box}body{max-width:1320px;margin:auto;padding:4vw;background:#f3efe6;color:#133b39;font:16px/1.5 system-ui}
header{display:flex;align-items:center;gap:4vw;margin-bottom:28px}
header img{width:48%;border-radius:9px}h1{font:64px/1 Georgia;margin:14px 0}
nav{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:36px}
a{color:#145352;text-underline-offset:4px}nav a{background:#164947;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none}
main{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(min(230px,100%),1fr))}
article{overflow:hidden;border-radius:9px;background:#fff}article img{width:100%;display:block}article div{padding:16px}
h2{font-size:17px;margin:0}article p{font-size:14px;color:#655341;margin:5px 0 10px}
@media(max-width:720px){header{display:block}header img{width:100%;margin-bottom:18px}}
</style><header><img src="${title}.webp" alt="${kiri?'Arce en la ventana circular':patio?'Plaza y balcones':alto?'Villa con piscina':'Sala y terraza'}"><div>COSTA / ${kiri?'CASA PATIO':patio?'BARRIO':alto?'VILLAS':'INTERIORES'}
<h1>${patio?'Patio Sur':title}</h1><p>${assets.length} modelos · CC0 · Escala en metros</p>
<p>Abre el proyecto en Stage 3D o importa una estructura editable. Cada tarjeta muestra ancho, alto y fondo.</p>
<a href="${title}.png">Ver los ${kiri?'diez':patio?'doce':alto?'nueve':'ocho'} planos</a>${kiri?' · <a href="Planta.png">Planta</a> · <a href="Comparacion.png">Niveles</a>':patio?' · <a href="Planta.png">Planta</a>':alto?' · <a href="Montaje.png">Despiece</a>':''} · <a href="LEEME.md">Guía de montaje</a></div></header>
<nav>${link(project.file,'Proyecto de '+project.duration/1000+' s')}
${scenes.map((s,i)=>link('assets/'+s.prefab,links[i])).join('\n')}${kiri?link('costa-kiri-lite.stage.json','Ensayo ligero')+link('assets/costa-kiri-cutaway.stage-prefab.json','Sin cubierta')+link('assets/costa-kiri-empty.stage-prefab.json','Sin muebles')+link('assets/costa-kiri-closed.stage-prefab.json','Acceso cerrado'):patio?link('costa-patio-lite.stage.json','Ensayo ligero')+link('assets/costa-patio-loggias.stage-prefab.json','Balcones')+link('assets/costa-patio-terracotta.stage-prefab.json','Terracota'):''}</nav>
<main>${cards}</main></html>`)
}
