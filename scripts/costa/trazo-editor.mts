// A single file so the editor runs directly from an extracted ZIP, too.
import {readFileSync} from 'node:fs'
import {createValidator} from '../../sdk/architecture/recipe-core.mjs'
import {checkPlacement} from '../../sdk/architecture/placement.mjs'
import {terrace} from '../../sdk/architecture/terrace.mjs'
import {drawPlan} from './trazo-drawing.mjs'
import {library} from './architecture-library.mjs'

import type {Bounds,Colors,Recipe} from '../../sdk/architecture/types.mjs'
import type {ModelEntry,XYZ} from '../../sdk/shared/types.mjs'

type Controls = Record<string,{ enum?:string[] }>
type PartRule = {properties:Controls & {
  type:{const:string}
  void?:{properties:Controls}
  openings?:{items:{properties:Controls}}
}}
type FormSchema = Parameters<typeof createValidator>[0] & {
  properties:{ parts:{additionalProperties:{ oneOf:PartRule[] }} }
}
interface Catalog {schema:FormSchema;recipes:Recipe[];models:Record<string,Bounds>}
type Entry = [name:string,model:object,key:string|number,values?:string[]|'color']
export function editor(rows: ModelEntry[]){
  const json=(path:string):unknown=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'))
  const models=Object.fromEntries(library.map(([id])=>{
    const row=rows.find(a=>a.id===id)
    if(!row)throw Error('Missing architecture asset '+id)
    return [id,{size:row.size,pivot:row.placement??[0,0,0]}]
  }))
  const data=JSON.stringify({schema:json('../../sdk/architecture/recipe.schema.json'),models,
    recipes:[json('../../public/recipes/trazo.json'),json('../../public/recipes/starter.json'),json('../../public/recipes/alameda.json')]})
  return `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Trazo · Plan editor</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;max-width:1620px;background:#f2f2ea;color:#193935;font:15px/1.42 system-ui;padding:18px clamp(16px,3.3vw,60px)}
header,nav,.pair,.triple,footer,.bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
h1,h2,figure,p{margin:0}h1{font:45px/1 Georgia,serif;letter-spacing:-2px}h2{font:30px/1.1 Georgia,serif;letter-spacing:-.7px}
strong,small,output{font:13px/1.5 monospace;letter-spacing:.018em}
button,select,input{font:inherit;background:#fffef9;max-width:100%;padding:8px;color:inherit;border:1px solid #b6bfb2;border-radius:7px;min-width:0}
button,select{cursor:pointer}button{font-weight:550;padding:9px 13px}
button:hover:not(:disabled){background:#dee6dc;color:#163632}
button[aria-pressed=true],#save,#build{background:#174d44;color:white;border-color:#174d44}
#build{background:#994329;border-color:#994329}
button:disabled{opacity:.52;cursor:default}
main{display:grid;grid-template-columns:minmax(0,1fr) minmax(350px,33%);gap:22px;margin-block:20px}
section,aside{background:#fffef9;padding:20px;border-radius:13px;min-width:0;box-shadow:0 2px 10px #143d2810}
section{align-self:start;position:sticky;top:8px}
figure{margin:14px 0;background:#f7f6ef;border-radius:6px;overflow:hidden}svg{display:block;width:100%;height:clamp(340px,calc(100dvh - 262px),880px)}
svg g[role=button]{cursor:pointer}svg g[role=button]:hover{filter:brightness(.9)}
aside{display:flex;flex-direction:column;gap:16px}
#panels{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;border-radius:8px;padding:4px;background:#eaece4}
#panels button{padding:8px 3px;font-size:14px;border:none;background:transparent}
#panels button[aria-pressed=true]{color:#fff;background:#174d44}
fieldset{border:0;padding:0;margin:0;display:grid;gap:10px;min-width:0}
legend{font-weight:600;font-size:17px;margin-bottom:10px}
label{display:flex;flex-direction:column;color:#3a534f;gap:4px;font-size:14px;min-width:0}
.pair label,.triple label{flex:1;min-width:0}
input[type=color]{height:50px;width:100%;padding:3px}
input[type=range]{padding:3px 0;accent-color:#994329;width:100%;cursor:pointer}
#swatches{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
hr{height:1px;border:0;background:#ccd3cc;margin:0}
#state,#feedback{display:block;padding:10px 12px;background:#e3eee4;border-radius:6px;overflow-wrap:anywhere}
#state.bad,#feedback.bad{color:#9d352a;background:#fbe8d9}
#state.warn{color:#80571f;background:#f6ebc8}
#issues{display:grid;gap:5px;margin-top:8px;max-height:135px;overflow:auto}#issues:empty{display:none}#issues button{text-align:left;font-size:13px}
#feedback:empty,[hidden]{display:none!important}
#terraceBox{background:#f4f2e9;padding:12px;border-radius:7px}
#depth{color:#9a462c;font-weight:700;font-size:16px}
#itemFields,#roomFields,#timing,#partFields{display:grid;gap:9px}
#partFields label{text-transform:capitalize}
#caption,footer{font-size:13px;color:#53635a}
footer{padding:15px 0;border-top:1px solid #b9c7ba}code{overflow-wrap:anywhere}
@media(min-width:861px){aside{max-height:calc(100dvh - 120px);min-height:490px;overflow:auto;scrollbar-gutter:stable}#panels{position:sticky;top:-20px;z-index:1}#panels button{white-space:nowrap}}
@media(max-width:860px){
  body{padding:12px}header{gap:8px}header nav{gap:5px}header strong{font-size:11px}h1{font-size:36px}
  main{grid-template-columns:1fr;gap:12px;margin-block:12px}section,aside{padding:12px}
  section{position:static}h2{font-size:24px}button,select{padding:8px 9px;font-size:14px}
  svg{height:auto;aspect-ratio:1.22}figure{margin:8px 0}#state{font-size:12px}
  header nav{display:grid;width:100%;grid-template-columns:minmax(0,1fr) auto auto}header nav>button,header nav>select{width:100%}header nav>button{padding-inline:6px}#save,#build{white-space:nowrap}
  .bar>*{flex:1}#panels button{padding:11px 0}#caption{display:none}
}
</style>
<header><div><h1>Trazo</h1></div><strong>01 / PLAN EDITOR</strong><nav>
<select id="example" aria-label="Design"><option>Casa Senda</option><option>Reading bay</option><option>Alameda</option></select>
<input hidden type="file" accept="application/json,.json" id="load"><button id="open">Open recipe</button><button id="reset">Reset</button><button id="save">Save recipe ↓</button><select hidden id="mode" aria-label="Project quality"><option value="study">Light</option><option value="camera">Camera</option></select><button hidden id="build">Build Stage ↓</button></nav></header>
<main><section>
<nav><h2 id="title"></h2><div><button id="ground" aria-pressed="true">Ground</button>
<button id="upper" aria-pressed="false">Upper</button></div></nav>
<figure><svg id="drawing" role="group" aria-label="Plan in metres"></svg></figure>
<output id="state" role="status"></output><div id="issues"></div>
</section>
<aside>
<div class="bar">
<label>Layout<select id="variant"></select></label>
<label id="settingRow">Setting<select id="setting"><option value="garden">Garden</option><option value="street">Street + Savia</option></select></label>
</div>
<div id="panels"><button data-panel="form">Structure</button><button data-panel="rooms">Room</button><button data-panel="colors">Finish</button><button data-panel="steps">Steps</button></div>
<output id="feedback" role="status"></output>
<fieldset id="form"><div id="terraceBox">
<label><span class="bar">Balcony depth <output id="depth"></output></span>
<input type="range" id="terrace" min="1.25" max="2.4" step=".05" aria-label="Balcony depth"></label>
<small>Moves the glazing, walls, rails, curtains and roof.</small></div>
<label>Part<select id="part"></select></label><div id="partFields"></div></fieldset>
<fieldset id="rooms" hidden>
<label>Room<select id="room"></select></label><div id="roomFields"></div>
<label>Placement<select id="item"></select></label><div id="itemFields"></div></fieldset>
<fieldset id="colors" hidden><legend>Structural finishes</legend>
<label>Palette<select id="palette"><option>Recipe</option><option>Cedar</option><option>Slate</option><option>Sand</option></select></label><div id="swatches"></div></fieldset>
<fieldset id="steps" hidden><legend>Assembly</legend><div id="timing"></div>
<label>Move step<select id="step"></select></label><nav><button id="earlier">Earlier ↑</button><button id="later">Later ↓</button></nav></fieldset>
<p id="caption">Select a piece in the plan to inspect it. Dimensions in metres. Furniture footprints are approximate.</p>
</aside></main>
<footer><span>Concept study. Check clearances and cameras after edits.</span>
<code id="hint">node sdk/architecture/cli.mjs design.json output</code></footer>
<script type="application/json" id="catalog">${data.replaceAll('<','\\u003c')}</script>
<script>
${createValidator.toString()}
${checkPlacement.toString()}
${terrace.toString()}
${drawPlan.toString()}
;(${workshop.toString()})()
</script></html>\n`
}

// This function is serialized as plain source, with no module imports.
function workshop(){
  function element<E extends Element>(selector:string,kind:new()=>E) {
    const node=document.querySelector(selector)
    if(!(node instanceof kind))throw Error('Missing plan control '+selector)
    return node
  }
  const $=(id:string)=>element('#'+id,HTMLElement)
  const menu=(id:string)=>element('#'+id,HTMLSelectElement)
  const input=(id:string)=>element('#'+id,HTMLInputElement)
  const button=(id:string)=>element('#'+id,HTMLButtonElement)
  const {schema,recipes,models}:Catalog=JSON.parse($('catalog').textContent??'')
  const errorText=(cause:unknown)=>cause instanceof Error?cause.message:String(cause)
  const {resolveRecipe}=createValidator(schema)
  const available=new Set(Object.keys(models))
  let design:Recipe,upper=false
  function options(id:string,values:string[]){
    $(id).replaceChildren(...values.map((name,i)=>new Option(name,String(i))))
  }
  function row(parent:HTMLElement,entries:Entry[]){
    const group=document.createElement('div')
    group.className='triple'
    for(const [name,object,key,values] of entries){
      const label=document.createElement('label')
      label.textContent=name
      const control=Array.isArray(values)?document.createElement('select'):document.createElement('input')
      if(control instanceof HTMLSelectElement&&Array.isArray(values)){
        for(const value of values)control.add(new Option(value,value))
      }else if(control instanceof HTMLInputElement){
        control.type=values==='color'?'color':'number'
        if(control.type==='number')control.step='any'
      }
      const current:unknown=Reflect.get(object,key)
      control.value=String(current??0)
      control.oninput=()=>{
        Reflect.set(object,key,control instanceof HTMLInputElement&&control.type==='number'?control.valueAsNumber:control.value)
        if(control.type==='color')menu('palette').selectedIndex=-1
        render()
      }
      label.append(control)
      group.append(label)
    }
    parent.append(group)
  }
  function placement(panel:string,item:{yaw?:number},point:XYZ){
    const p=$(panel)
    p.replaceChildren()
    row(p,[['X',point,0],['Y',point,1],['Z',point,2]])
    row(p,[['Yaw °',item,'yaw']])
  }
  const currentRoom=()=>design.rooms[menu('room').selectedIndex]
  function room(){
    placement('roomFields',currentRoom(),currentRoom().origin)
    options('item',currentRoom().items.map(i=>i.id))
    item()
  }
  function item(){
    const it=currentRoom().items[menu('item').selectedIndex]
    placement('itemFields',it,it.at)
    render()
  }
  function part(){
    const spec=Object.values(design.parts)[menu('part').selectedIndex],p=$('partFields')
    const rules:PartRule[]=schema.properties.parts.additionalProperties.oneOf
    const rule=rules.find(r=>r.properties.type.const===spec.type)
    if(!rule)throw Error('Missing part schema')
    p.replaceChildren()
    function fields(parent:HTMLElement,model:object,rules:Controls){
      const entries:Entry[]=[]
      for(const [key,value] of Object.entries(model)){
        if(key==='type'||typeof value==='object')continue
        entries.push([key,model,key,rules[key].enum])
      }
      while(entries.length)row(parent,entries.splice(0,2))
    }
    fields(p,spec,rule.properties)
    if(spec.type==='floor'&&spec.void&&rule.properties.void){
      p.append('Stair opening')
      fields(p,spec.void,rule.properties.void.properties)
    }
    if(spec.type==='wall'&&rule.properties.openings)for(const [i,opening] of spec.openings.entries()){
      p.append('Opening '+(i+1))
      fields(p,opening,rule.properties.openings.items.properties)
    }
    render()
  }
  function sequence(direction=0){
    const order=design.assembly.order
    const i=Math.max(0,menu('step').selectedIndex)
    const target=Math.max(0,Math.min(order.length-1,i+direction))
    if(direction)order.splice(target,0,...order.splice(i,1))
    options('step',order.map((id,j)=>(j+1)+' · '+id))
    menu('step').selectedIndex=target
    button('earlier').disabled=target===0
    button('later').disabled=target===order.length-1
    render()
  }
  function select(){
    const original=recipes[menu('example').selectedIndex]
    const option=original.variants?.[menu('variant').selectedIndex-1]
    design=resolveRecipe(original,available,option?.id).recipe
    for(const r of design.rooms)for(const it of r.items){
      const update=option?.move.find(m=>m.id===it.id)
      if(update)Object.assign(it,update)
    }
    delete design.variants
    $('title').textContent=design.name
    const defaults={plaster:'#eee4d3',timber:'#c08857',shade:'#684128',stone:'#bba78f',
      metal:'#383739',trim:'#cc9c5e',accent:'#a65034',floor:'#d9ccb4'}
    design.colors={...defaults,...design.colors}
    swatches={...design.colors}
    menu('palette').selectedIndex=0
    menu('setting').value=design.setting??'garden'
    $('settingRow').hidden=design.id==='studio'
    selected=null
    message('')
    panel('form')
    $('swatches').replaceChildren()
    for(const key of Object.keys(defaults))row($('swatches'),[[key,design.colors,key,'color']])
    options('part',Object.keys(design.parts))
    options('room',design.rooms.map(r=>r.id))
    $('timing').replaceChildren()
    row($('timing'),[['Start ms',design.assembly,'start'],['Step ms',design.assembly,'step'],['Lift m',design.assembly,'lift']])
    part()
    room()
    sequence()
    button('upper').disabled=design.id==='studio'
    level(false)
  }
  function reset(){
    options('variant',['Original',...(recipes[menu('example').selectedIndex].variants??[]).map(v=>v.name)])
    select()
  }
  function level(on:boolean){
    upper=on
    button('ground').setAttribute('aria-pressed',String(!on))
    button('upper').setAttribute('aria-pressed',String(on))
    render()
  }
  const local=document.getElementById('worker')
  button('build').hidden=!local
  menu('mode').hidden=!local
  if(local)$('hint').textContent='Stage export runs offline in this tab.'
  let selected:string|null=null,swatches:Colors,busy=false,snapshot:string|undefined
  function panel(id:string,scroll=true){
    for(const btn of document.querySelectorAll<HTMLButtonElement>('[data-panel]')){
      $((btn.dataset.panel??'')).hidden=(btn.dataset.panel??'')!==id
      btn.setAttribute('aria-pressed',String((btn.dataset.panel??'')===id))
    }
    if(scroll)element('aside',HTMLElement).scrollTop=0
  }
  for(const btn of document.querySelectorAll<HTMLButtonElement>('[data-panel]'))btn.onclick=()=>panel((btn.dataset.panel??''))
  function pick(id:string){
    const roomIndex=design.rooms.findIndex(r=>r.items.some(i=>i.id===id))
    if(roomIndex<0)return
    const r=design.rooms[roomIndex],idx=r.items.findIndex(i=>i.id===id),it=r.items[idx]
    menu('room').selectedIndex=roomIndex
    room()
    menu('item').selectedIndex=idx
    item()
    if(Object.hasOwn(design.parts,it.ref)){
      menu('part').selectedIndex=Object.keys(design.parts).indexOf(it.ref)
      part()
      panel('form')
    }else panel('rooms')
    selected=id
    render()
  }
  function render(){
    button('save').disabled=true
    button('build').disabled=true
    if(!busy&&snapshot&&JSON.stringify(design)!==snapshot&&$('feedback').textContent)message('Edited after export · build again to include changes.')
    $('issues').replaceChildren()
    let plan
    try{
      plan=resolveRecipe(design,available)
    }catch(error){
      $('state').textContent=errorText(error)+'. Showing the last valid plan.'
      $('state').className='bad'
      return
    }
    const issues=checkPlacement(plan,models)
    const error=issues.find(i=>i.level==='error')
    const issue=error??issues[0]
    $('state').className=error?'bad':issue?'warn':''
    $('state').textContent=issue?(error?'Fix ':'Check ')+issue.id+' · '+issue.message+(issues.length>1?' (+'+(issues.length-1)+')':''):
      plan.items.length+' placements · '+design.assembly.order.length+' steps · '+plan.duration/1000+' s · checks passed'
    for(const issue of issues){
      const link=document.createElement('button')
      link.textContent='Locate '+issue.id+' · '+issue.message
      link.onclick=()=>{
        const target=plan.items.find(i=>i.id===issue.id)
        if(target){
          upper=!button('upper').disabled&&target.at[1]>2
          pick(target.id)
          if(innerWidth<=860)element('aside',HTMLElement).scrollIntoView()
        }
      }
      $('issues').append(link)
    }
    button('save').disabled=!!error
    button('build').disabled=!!error||busy
    button('ground').setAttribute('aria-pressed',String(!upper))
    button('upper').setAttribute('aria-pressed',String(upper))
    const depth=terrace(design)
    $('terraceBox').hidden=depth===null
    if(depth!==null){
      input('terrace').min=String(Math.min(1.25,depth))
      input('terrace').max=String(Math.max(2.4,depth))
      input('terrace').value=String(depth)
      $('depth').textContent=depth.toFixed(2)+' m'
    }
    drawPlan(element('#drawing',SVGSVGElement),plan,models,{upper,selected,issues,pick,compact:innerWidth<860})
  }
  input('terrace').oninput=()=>{
    if(button('save').disabled&&$('state').textContent?.includes('last valid plan'))return
    terrace(design,+input('terrace').value)
    selected='loggia'
    menu('part').selectedIndex=Object.keys(design.parts).indexOf('loggia')
    part()
    item()
    level(true)
  }
  menu('palette').onchange=()=>{
    const colors=[swatches,
      {...swatches,timber:'#ac6338',stone:'#b79672',floor:'#d7b693',plaster:'#f0dbbe'},
      {...swatches,timber:'#8a7561',stone:'#667574',floor:'#adb5ab',plaster:'#e0e6de',metal:'#262c2d'},
      {...swatches,timber:'#ca976d',stone:'#cebb9c',floor:'#e1d4be',plaster:'#f6ebd7'}]
    Object.assign(design.colors,colors[menu('palette').selectedIndex])
    for(const [i,input] of [...$('swatches').querySelectorAll('input')].entries())
      input.value=Object.values(design.colors)[i]
    render()
  }
  menu('setting').onchange=()=>{
    const setting=menu('setting').value
    if(setting==='garden'||setting==='street')design.setting=setting
    render()
  }
  function download(blob:Blob,name:string){
    const url=URL.createObjectURL(blob),link=document.createElement('a')
    link.href=url
    link.download=name
    link.click()
    setTimeout(()=>URL.revokeObjectURL(url),30000)
  }
  const message=(text:string,error=false)=>{
    $('feedback').textContent=text
    $('feedback').className=error?'bad':''
  }
  button('build').onclick=async()=>{
    if(!local||busy||button('save').disabled)return
    busy=true
    button('build').disabled=true
    const mode=menu('mode').value
    snapshot=JSON.stringify(design)
    message('Building '+mode+' project…')
    let worker:Worker|undefined,url:string|undefined
    try{
      const {code,tiles}:{code:string;tiles:Record<string,string>}=JSON.parse(local.textContent??'')
      const bytes=Uint8Array.from(atob(code),c=>c.charCodeAt(0))
      url=URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}))
      const exporter=new Worker(url)
      worker=exporter
      const file=await new Promise<Blob>((resolve,reject)=>{
        exporter.onerror=e=>reject(Error(e.message||'Could not start exporter'))
        exporter.onmessage=({data}:MessageEvent<{file:Blob}|{error:string}>)=>'error' in data?reject(Error(data.error)):resolve(data.file)
        exporter.postMessage({recipe:design,camera:mode==='camera',tiles,models})
      })
      const original:Recipe=JSON.parse(snapshot)
      const name=original.id+'-'+mode+'.stage.json'
      download(file,name)
      message(name+' · '+(file.size/1e6).toFixed(2)+' MB'+(JSON.stringify(design)!==snapshot?' · older edit':''))
    }catch(error){message(errorText(error),true)}
    finally{
      worker?.terminate()
      if(url)URL.revokeObjectURL(url)
      busy=false
      render()
    }
  }
  addEventListener('resize',()=>render())
  $('open').onclick=()=>input('load').click()
  input('load').onchange=async()=>{
    const file=input('load').files?.[0]
    if(!file)return
    input('load').value=''
    try{
      if(file.size>512*1024)throw Error('Choose a recipe under 512 KiB')
      const imported:Recipe=JSON.parse(await file.text())
      resolveRecipe(imported,available)
      if(!['trazo','studio','alameda'].includes(imported.id))throw Error('Use a Casa Senda, Alameda or Reading bay recipe')
      recipes[3]=imported
      if(menu('example').options.length===3)menu('example').add(new Option('Imported design'))
      menu('example').selectedIndex=3
      reset()
    }catch(error){
      $('state').textContent='Could not open recipe · '+errorText(error)
      $('state').className='bad'
    }
  }
  button('save').onclick=()=>download(new Blob([JSON.stringify(design,null,2)+'\n'],{type:'application/json'}),'design.json')
  function focusItem(){
    const r=currentRoom(),it=r.items[menu('item').selectedIndex]
    selected=it.id
    level(r.origin[1]+it.at[1]>2&&!button('upper').disabled)
  }
  menu('room').onchange=()=>{room();focusItem()}
  menu('item').onchange=()=>{item();focusItem()}
  menu('part').onchange=()=>{
    part()
    const ref=Object.keys(design.parts)[menu('part').selectedIndex]
    const r=design.rooms.find(r=>r.items.some(i=>i.ref===ref))
    if(!r)return
    const it=r.items.find(i=>i.ref===ref)
    if(!it)return
    selected=it.id
    level(r.origin[1]+it.at[1]>2&&!button('upper').disabled)
  }
  menu('example').onchange=reset
  menu('variant').onchange=select
  $('reset').onclick=reset
  button('ground').onclick=()=>level(false)
  button('upper').onclick=()=>level(true)
  button('earlier').onclick=()=>sequence(-1)
  button('later').onclick=()=>sequence(1)
  menu('step').onchange=()=>sequence()
  reset()
}
