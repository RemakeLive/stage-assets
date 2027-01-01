// Offline directory of the exported kit. Only local, relative links.
import type {ModelEntry} from '../../sdk/shared/types.mjs'
export function indexPage(assets:ModelEntry[],scene:{prefab:string},projects:{file:string;bytes:number}[]){
  const links=projects.map((p,i)=>`<a download href="${p.file}">${['Full project','Light project','Clay project'][i]} · ${(p.bytes/1e6).toFixed(2)} MB</a>`)
  const cards=assets.map(a=>`<article>
    <a download href="assets/${a.model}"><img src="assets/${a.preview}" alt="${a.name}"></a>
    <div><h2>${a.name}</h2><p>${a.size.join(' × ')} m</p>
    <a download href="assets/${a.model}">GLB · ${Math.ceil(a.bytes/1024)} KiB ↓</a></div></article>`)
  return Buffer.from(`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Trazo · Casa Senda</title>
<style>
*{box-sizing:border-box}body{max-width:1320px;margin:auto;padding:4vw;background:#f4f3ec;color:#173831;font:16px/1.5 system-ui}
header{display:flex;align-items:center;gap:4vw;margin-bottom:28px}
header img{width:48%;border-radius:9px}h1{font:60px/1 Georgia,serif;letter-spacing:-.035em;margin:14px 0}
nav{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:36px}
a{color:#145352;text-underline-offset:4px}nav a{background:#164947;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none}
nav a:first-child{background:#9e4323}
main{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(min(230px,100%),1fr))}
article{overflow:hidden;border-radius:9px;background:#fff}article img{width:100%;display:block}article div{padding:16px}
h2{font-size:17px;margin:0}article p{font-size:14px;color:#655341;margin:5px 0 10px}
@media(max-width:720px){header{display:block}header img{width:100%;margin-bottom:18px}}
</style><header><img src="Trazo.webp" alt="Butterfly roof and maple"><div>COSTA / TRAZO
<h1>Casa Senda</h1><p>${assets.length} GLBs · CC0 · metres · 40.5 s</p>
<p>Start with the light project in Stage 3D. Use the plan editor to change the recipe. The source folder rebuilds the geometry.</p>
<a href="Guide.md">Video guide</a> · <a href="Plan.png">Plan</a> · <a href="Contact.png">Stills</a> ·
<a href="Comparison.png">Detail</a> · <a href="Clay.png">Clay</a></div></header>
<nav><a href="Editor.html">Edit plan →</a>${links.join('')}
<a download href="assets/${scene.prefab}">Editable prefab</a><a download href="source/public/recipes/trazo.json">Recipe</a></nav>
<main>${cards.join('')}</main></html>`)
}
