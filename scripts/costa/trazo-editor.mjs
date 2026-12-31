// A single file so the editor runs directly from an extracted ZIP, too.
import {readFileSync} from 'node:fs'
import {createValidator} from '../../sdk/architecture/recipe-core.mjs'
import {library} from '../../sdk/architecture/library.mjs'

export function editor(rows){
  const json=path=>JSON.parse(readFileSync(new URL(path,import.meta.url)))
  const models=Object.fromEntries(library.map(([id])=>{
    const row=rows.find(a=>a.id===id)
    return [id,{size:row.size,pivot:row.placement??[0,0,0]}]
  }))
  const data=JSON.stringify({schema:json('../../sdk/architecture/recipe.schema.json'),models,
    recipes:[json('../../public/recipes/trazo.json'),json('../../public/recipes/starter.json')]})
  return `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Trazo · Plan editor</title>
<style>
*{box-sizing:border-box}body{margin:auto;max-width:1450px;background:#f2f2ea;color:#173831;font:16px/1.48 system-ui;padding:clamp(14px,4vw,60px)}
header,nav,.pair,.triple,footer{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
h1,h2,figure,p{margin:0}h1{font:54px/1 Georgia,serif;letter-spacing:-2px}h2{font-size:19px}
strong,small,output{font:14px/1.5 monospace;letter-spacing:.03em}
button,select,input{font:inherit;background:#fffef8;padding:8px;color:inherit;border:1px solid #a9b7a8;border-radius:6px;min-width:0}
button,select{cursor:pointer}button{padding:9px 18px}
button[aria-pressed=true],#save{background:#174d44;color:white;border-color:#174d44}
button:disabled{opacity:.6;cursor:default}
main{display:grid;grid-template-columns:minmax(0,1fr) minmax(300px,32%);gap:28px;margin-block:28px}
section,aside{background:#fffef9;padding:24px;border-radius:12px;min-width:0}
section{align-self:start;position:sticky;top:8px}
figure{margin-block:20px;background:#f6f5ef;overflow:hidden}svg{display:block;width:100%}
aside{display:flex;flex-direction:column;gap:18px}
fieldset{border:0;padding:0;margin:0;display:grid;gap:8px;min-width:0}
legend{font-weight:600;font-size:17px;margin-bottom:10px}
label{display:flex;flex-direction:column;color:#3a534f;gap:4px;font-size:14px;min-width:0}
.pair label,.triple label{flex:1;min-width:0}
input[type=color]{height:38px;width:100%;padding:3px}
#swatches{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
hr{height:1px;border:0;background:#ccd3cc;margin:0}
#state{display:block;min-height:47px;padding:12px;background:#e3eee4;border-radius:6px;overflow-wrap:anywhere}
#state.bad{color:#9d352a;background:#fbe8d9}
#caption{font-size:14px;color:#53635a}
footer{padding:20px 0;border-top:1px solid #b9c7ba;font-size:14px}code{overflow-wrap:anywhere}
@media(max-width:830px){main{grid-template-columns:1fr;gap:15px}section{position:static}section,aside{padding:14px}h1{font-size:42px}nav{gap:6px}button{padding:9px 11px}}
</style>
<header><h1>Trazo</h1><strong>01 / PLAN EDITOR</strong><nav>
<select id="example" aria-label="Design"><option>Casa Senda</option><option>Reading bay</option></select>
<input hidden type="file" accept="application/json,.json" id="load"><button id="open">Open recipe</button><button id="reset">Reset</button><button id="save">Save recipe ↓</button></nav></header>
<main><section>
<nav><h2 id="title"></h2><div><button id="ground" aria-pressed="true">Ground</button>
<button id="upper" aria-pressed="false">Upper</button></div></nav>
<figure><svg id="drawing" role="img" aria-label="Plan in metres"></svg></figure>
<p id="caption">Plan symbols show the open floor, wall cuts and furniture footprints. Select a room or a part to edit. The exterior site and door swings are omitted.</p>
<br><output id="state" role="status"></output>
</section>
<aside>
<label>Starting layout<select id="variant"></select></label>
<fieldset><legend>Structural finishes</legend><div id="swatches"></div></fieldset>
<hr><fieldset><legend>Construction</legend>
<label>Part<select id="part"></select></label><div id="partFields"></div></fieldset>
<hr><fieldset><legend>Room and furniture</legend>
<label>Room<select id="room"></select></label><div id="roomFields"></div>
<label>Placement<select id="item"></select></label><div id="itemFields"></div></fieldset>
<hr><fieldset><legend>Assembly</legend><div id="timing"></div>
<label>Move step<select id="step"></select></label><nav><button id="earlier">Earlier ↑</button><button id="later">Later ↓</button></nav></fieldset>
</aside></main>
<footer><span>Concept geometry only. Check clearance, support, lighting and camera paths after changes.</span>
<code>node sdk/architecture/cli.mjs design.json output</code></footer>
<script>
${createValidator.toString()}
(${workshop.toString()})(${data.replaceAll('<','\\u003c')})
</script></html>\n`
}

// This function is serialized as plain source, with no module imports.
function workshop({schema,recipes,models}){
  const $=id=>document.getElementById(id)
  const {resolveRecipe}=createValidator(schema)
  const available=new Set(Object.keys(models))
  let design,upper=false
  function options(id,values){
    $(id).replaceChildren(...values.map((name,i)=>new Option(name,i)))
  }
  function row(parent,entries){
    const group=document.createElement('div')
    group.className='triple'
    for(const [name,object,key,values] of entries){
      const label=document.createElement('label')
      label.textContent=name
      const control=document.createElement(Array.isArray(values)?'select':'input')
      if(Array.isArray(values)){
        for(const value of values)control.add(new Option(value,value))
      }else{
        control.type=values??'number'
        if(control.type==='number')control.step='any'
      }
      control.value=object[key]??0
      control.oninput=()=>{
        object[key]=control.type==='number'?control.valueAsNumber:control.value
        render()
      }
      label.append(control)
      group.append(label)
    }
    parent.append(group)
  }
  function placement(panel,item,key){
    const p=$(panel)
    p.replaceChildren()
    row(p,[['X',item[key],0],['Y',item[key],1],['Z',item[key],2]])
    row(p,[['Yaw °',item,'yaw']])
  }
  const currentRoom=()=>design.rooms[$('room').selectedIndex]
  function room(){
    placement('roomFields',currentRoom(),'origin')
    options('item',currentRoom().items.map(i=>i.id))
    item()
  }
  function item(){
    const it=currentRoom().items[$('item').selectedIndex]
    placement('itemFields',it,'at')
    render()
  }
  function part(){
    const spec=Object.values(design.parts)[$('part').selectedIndex],p=$('partFields')
    const rule=schema.properties.parts.additionalProperties.oneOf.find(r=>r.properties.type.const===spec.type)
    p.replaceChildren()
    function fields(parent,model,rules){
      const entries=[]
      for(const [key,value] of Object.entries(model)){
        if(key==='type'||typeof value==='object')continue
        entries.push([key,model,key,rules[key].enum])
      }
      while(entries.length)row(parent,entries.splice(0,2))
    }
    fields(p,spec,rule.properties)
    if(spec.void){
      p.append('Stair opening')
      fields(p,spec.void,rule.properties.void.properties)
    }
    for(const [i,opening] of (spec.openings??[]).entries()){
      p.append('Opening '+(i+1))
      fields(p,opening,rule.properties.openings.items.properties)
    }
    render()
  }
  function sequence(direction=0){
    const order=design.assembly.order
    const i=Math.max(0,$('step').selectedIndex)
    const target=Math.max(0,Math.min(order.length-1,i+direction))
    if(direction)order.splice(target,0,...order.splice(i,1))
    options('step',order.map((id,j)=>(j+1)+' · '+id))
    $('step').selectedIndex=target
    $('earlier').disabled=target===0
    $('later').disabled=target===order.length-1
    render()
  }
  function select(){
    const original=recipes[$('example').selectedIndex]
    const option=original.variants?.[$('variant').selectedIndex-1]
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
    $('swatches').replaceChildren()
    for(const key of Object.keys(defaults))row($('swatches'),[[key,design.colors,key,'color']])
    options('part',Object.keys(design.parts))
    options('room',design.rooms.map(r=>r.id))
    $('timing').replaceChildren()
    row($('timing'),[['Start ms',design.assembly,'start'],['Step ms',design.assembly,'step'],['Lift m',design.assembly,'lift']])
    part()
    room()
    sequence()
    $('upper').disabled=design.id==='studio'
    level(false)
  }
  function reset(){
    options('variant',['Original',...(recipes[$('example').selectedIndex].variants??[]).map(v=>v.name)])
    select()
  }
  function level(on){
    upper=on
    $('ground').setAttribute('aria-pressed',String(!on))
    $('upper').setAttribute('aria-pressed',String(on))
    render()
  }
  function render(){
    $('save').disabled=true
    let resolved
    try{resolved=resolveRecipe(design,available)}
    catch(error){
      $('state').textContent=error.message+'. Showing the last valid plan.'
      $('state').className='bad'
      return
    }
    $('state').className=''
    $('state').textContent=resolved.items.length+' placements · '+design.assembly.order.length+' steps · '+resolved.duration/1000+' s · recipe valid'
    $('save').disabled=false
    const svg=$('drawing'),c=design.colors
    svg.setAttribute('viewBox',design.id==='studio'?'-3 -2.3 6 4.6':'-8.25 -6.25 16.5 12.5')
    svg.replaceChildren()
    function element(node,tag,props){
      const child=document.createElementNS('http://www.w3.org/2000/svg',tag)
      for(const [key,value] of Object.entries(props))child.setAttribute(key,value)
      node.append(child)
      return child
    }
    const selected=currentRoom()?.items[$('item').selectedIndex]?.id
    const key=Object.keys(design.parts)[$('part').selectedIndex]
    const layer=upper?3.2:0
    const rank=item=>design.parts[item.ref]?.type==='floor'?0:1
    for(const i of resolved.items.sort((a,b)=>rank(a)-rank(b))){
      const spec=design.parts[i.ref],asset=models[i.ref]
      if(i.exterior||spec?.type==='roof')continue
      const [x,y,z]=i.at
      if(Math.abs(y-layer)>1&&!(spec?.type==='stair'&&y<layer&&y+spec.rise>=layer))continue
      const g=element(svg,'g',{transform:'translate('+x+' '+z+') rotate('+(-i.yaw)+')'})
      const mark=selected===i.id||i.ref===key
      const rect=(u,v,width,height,fill,r=0)=>element(g,'rect',{x:u-width/2,y:v-height/2,width,height,fill,
        rx:r,stroke:mark?'#d94b15':'#344941','stroke-width':mark?.048:.016})
      element(g,'title',{}).textContent=i.id+' · '+i.ref
      if(asset){
        const {pivot,size}=asset
        rect(pivot[0],pivot[2],size[0],size[2],mark?'#ffb990':'#e9e4d5',.052)
      }else if(spec.type==='wall'){
        rect(0,0,spec.width,spec.depth,c[spec.cladding==='fins'?'timber':spec.cladding])
        for(const o of spec.openings)rect(o.x,0,o.width,spec.depth,o.kind==='window'?'#9ac5cd':'#fffdf5')
      }else if(spec.type==='floor'){
        rect(0,0,spec.width,spec.depth,c[{boards:'timber',tile:'floor',stone:'stone'}[spec.finish]])
        const a=spec.void
        if(a)rect(a.x,a.z,a.width,a.depth,'#fff')
      }else if(spec.type==='stair'){
        const d=spec.run/(spec.steps-1)
        for(let j=0;j<spec.steps-1;j++)rect(0,d*(j+.5)-spec.run/2,spec.width,d,c.timber)
      }else rect(0,0,spec.width,.06,c.metal)
    }
  }
  $('open').onclick=()=>$('load').click()
  $('load').onchange=async()=>{
    const file=$('load').files[0]
    if(!file)return
    $('load').value=''
    try{
      if(file.size>512*1024)throw Error('Choose a recipe under 512 KiB')
      const input=JSON.parse(await file.text())
      resolveRecipe(input,available)
      if(!['trazo','studio'].includes(input.id))throw Error('Use a Casa Senda or Reading bay recipe')
      recipes[2]=input
      if($('example').options.length===2)$('example').add(new Option('Imported design'))
      $('example').selectedIndex=2
      reset()
    }catch(error){
      $('state').textContent='Could not open recipe · '+error.message
      $('state').className='bad'
    }
  }
  $('save').onclick=()=>{
    const url=URL.createObjectURL(new Blob([JSON.stringify(design,null,2)+'\n'],{type:'application/json'}))
    const a=document.createElement('a')
    a.href=url
    a.download='design.json'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(url),10000)
  }
  $('room').onchange=()=>{room();level(currentRoom().origin[1]>2&&!$('upper').disabled)}
  $('item').onchange=item
  $('part').onchange=part
  $('example').onchange=reset
  $('variant').onchange=select
  $('reset').onclick=reset
  $('ground').onclick=()=>level(false)
  $('upper').onclick=()=>level(true)
  $('earlier').onclick=()=>sequence(-1)
  $('later').onclick=()=>sequence(1)
  $('step').onchange=()=>sequence()
  reset()
}
