// Static, relative links keep the extracted kit independent of a server.
function comparison(){
  const camera=document.getElementById('camera')
  const light=document.getElementById('light')
  const view=document.querySelector('select')
  const split=document.querySelector('input')
  const frame=document.querySelector('figure')
  if(!(camera instanceof HTMLImageElement)||!(light instanceof HTMLImageElement)||!view||!split||!frame)
    throw Error('Missing comparison controls')
  const show=()=>{
    camera.src='1080p/'+view.value+'.png'
    light.src='Light/'+view.value+'.png'
  }
  view.onchange=show
  split.oninput=()=>frame.style.setProperty('--split',split.value+'%')
  show()
}
export function index(shots:[string,number][]){
  const options=shots.map(([name,time])=>'<option '+(name==='Street'?'selected ':'')+
    'value="'+name+'">'+name+' · '+(time/1000).toFixed(3)+' s</option>').join('')
  return Buffer.from(`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Trazo · Alameda</title>
<style>
*{box-sizing:border-box}
body{max-width:1500px;margin:auto;padding:3vh 4vw;background:#f4f2ea;color:#143934;font:16px/1.45 system-ui}
header,nav,footer,label{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
nav{justify-content:flex-start;gap:8px}h1{font:46px/1.1 Georgia,serif;letter-spacing:-1px;margin:0}
a,select{background:#fffefa;color:inherit;padding:9px 13px;border:1px solid #b4c0b7;border-radius:6px;text-decoration:none;font:inherit}
nav a:first-child{background:#174d44;color:#fff}a:hover{box-shadow:0 0 0 2px #a85833}
section{max-width:min(100%,122vh);margin:24px auto}
figure{position:relative;aspect-ratio:16/9;margin:12px 0;background:#e2dece}
img{display:block;position:absolute;inset:0;width:100%;height:100%}
#camera{clip-path:inset(0 calc(100% - var(--split)) 0 0)}
i{position:absolute;left:var(--split);width:2px;top:0;bottom:0;background:white}
label{flex-wrap:nowrap}input{flex:1;min-width:90px;accent-color:#9c4223}
footer,p{font-size:14px}p{margin:6px 0}footer{border-top:1px solid #bac4bb;padding:14px 0}
small{font:14px monospace;color:#934120}
@media(max-width:780px){body{padding:18px}h1{font-size:37px}nav a{font-size:14px;padding:9px}label{font-size:14px}}
</style>
<header><h1>Senda · Alameda</h1><nav>
<a href="Alameda-Editor.html">Edit plan</a>
<a href="Alameda-Light.stage.json" download>Light project ↓</a>
<a href="Alameda-Camera.stage.json" download>Camera project ↓</a></nav></header>
<p>Open a project in Stage 3D. For the filmed layout, choose <b>Open recipe</b> in the editor and load <b>Alameda-design.json</b>.</p>
<section><header><small>MATCHED VIEWS / STAGE 3D</small><select aria-label="View">${options}</select></header>
<figure style="--split:50%"><img id="light" alt="Light"><img id="camera" alt="Camera"><i></i></figure>
<label>Camera<input type="range" aria-label="Split view" value="50">Light</label>
<p>Drag to compare detail at the same time. Both files keep every room, the Savia and the full camera path.</p></section>
<footer><span>1920 × 1080 · 26 s · Concept study</span><nav>
<a href="Alameda-Guide.md">Guide</a><a href="Alameda-Contact.png">Contact sheet</a><a href="Alameda-design.json" download>Recipe ↓</a>
</nav></footer>
<script>;(${comparison.toString()})()</script></html>`)
}
