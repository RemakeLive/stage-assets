// SPDX-License-Identifier: MIT
import {createPet,normalize,options,coats,shapes,presets} from './index.mjs'
import {viewer} from './viewer.mjs'

const el=id=>document.getElementById(id)
const canvas=document.querySelector('canvas')
const view=viewer(canvas)
const resize=()=>view.resize(canvas.clientWidth,canvas.clientHeight,Math.min(2,devicePixelRatio))
new ResizeObserver(resize).observe(canvas)
resize()
const title=s=>s[0].toUpperCase()+s.slice(1)
const label=s=>s==='spots'?'Dalmatian':title(s)
const status=el('status')
const downloads=[el('save'),el('json'),el('png')]
const query=new URLSearchParams(location.search)
const first=species=>presets.find(p=>p.species===species)
let current=normalize({...first(query.get('species')==='dog'?'dog':'cat'),style:query.get('style')==='voxel'?'voxel':'lowpoly'})
let output,geometry,key,timer,busy=false,revision=0

function requestRender() {
  revision++
  downloads.forEach(b=>b.disabled=true)
  status.className=''
  status.textContent='Preparing model…'
  clearTimeout(timer)
  timer=setTimeout(render,55)
}
async function render() {
  if (busy) return
  busy=true
  const ticket=revision
  try {
    const {pattern,seed,palette,...body}=current
    const next=JSON.stringify(body)
    if(key!==next) {geometry=createPet(current);key=next}
    const data=geometry.render({pattern,seed,palette})
    await view.show(data.glb)
    if(ticket!==revision) return
    output=data
    el('info').textContent=data.entry.triangles.toLocaleString()+' triangles · '+data.entry.size.map(n=>n.toFixed(2)).join(' × ')+' m'
    status.textContent=(data.glb.length/1024).toFixed(1)+' KiB GLB · Embedded PNG · '+data.entry.draws+' parts'
    downloads.forEach(b=>b.disabled=false)
  } catch(e) {
    status.className='error'
    status.textContent=e.message
  } finally {
    busy=false
    if(ticket!==revision) {clearTimeout(timer);timer=setTimeout(render,10)}
  }
}
const fill=(select,choices)=>select.replaceChildren(...choices.map(v=>new Option(label(v),v)))
const fields=el('morph')
for(const key of ['shape',...Object.keys(options)]) {
  const field=document.createElement('label'),select=document.createElement('select')
  select.id=key
  field.append(title(key),select)
  fields.append(field)
  if(key!=='shape') fill(select,options[key])
  select.onchange=()=>{
    const next={...current,[key]:select.value}
    if (key==='shape') for(const k of Object.keys(options)) delete next[k]
    update(next)
  }
}
fields.insertAdjacentHTML('beforeend','<label style="grid-column:1/-1"><span>Scale <output id="scale"></output></span><input type="range" id="size" min=".5" max="1.6" step="any"></label>')
el('size').oninput=e=>{current.size=Number(Number(e.target.value).toFixed(3));e.target.value=current.size;el('scale').textContent=String(current.size)+'×';requestRender()}
for(const [i,name] of ['Base','Marking','Accent','Bib'].entries()) {
  const field=document.createElement('label'),input=document.createElement('input')
  input.type='color'
  field.append(name,input)
  el('colors').append(field)
  input.oninput=()=>{current.palette[i]=input.value;requestRender()}
}
function update(recipe) {
  current=normalize(recipe)
  const {species,style,pattern}=current
  fill(el('pattern'),Object.keys(coats[species]))
  fill(el('shape'),Object.keys(shapes[species]))
  for(const id of ['pattern','shape','seed','size','resolution',...Object.keys(options)]) el(id).value=current[id]
  el('scale').textContent=String(current.size)+'×'
  for(const key of ['species','style']) for(const b of el(key).children) b.setAttribute('aria-pressed',String(b.dataset.value===current[key]))
  const fixed=['white','black','grey','solid'].includes(pattern)
  el('seed').disabled=el('shuffle').disabled=fixed || ['siamese','tuxedo'].includes(pattern)
  el('colors').querySelectorAll('input').forEach((input,i)=>{
    input.value=current.palette[i]
    input.disabled=(fixed && i!==0) || (i===2 && ['tuxedo','spots','bicolor'].includes(pattern))
  })
  el('name').textContent=label(pattern)+' · '+title(species)
  el('tiles').replaceChildren()
  for(const [i,p] of presets.entries()) if(p.species===species) {
    const button=document.createElement('button')
    const img=document.createElement('span')
    img.className='mini'
    const index=i+(style==='voxel'?14:0)
    img.style.backgroundPosition=(index%7)*100/6+'% '+Math.floor(index/7)*100/3+'%'
    button.append(img,label(p.pattern))
    button.setAttribute('aria-pressed',String(pattern===p.pattern))
    button.onclick=()=>update({...p,style,resolution:current.resolution})
    el('tiles').append(button)
  }
  requestRender()
}
for(const b of el('species').children) b.onclick=()=>update({...first(b.dataset.value),style:current.style,resolution:current.resolution})
for(const b of el('style').children) b.onclick=()=>update({...current,style:b.dataset.value})
el('pattern').onchange=e=>update({...current,pattern:e.target.value,palette:undefined})
el('resolution').onchange=e=>update({...current,resolution:+e.target.value})
el('seed').onchange=e=>update({...current,seed:e.target.value && e.target.validity.valid?+e.target.value:current.seed})
el('shuffle').onclick=()=>update({...current,seed:crypto.getRandomValues(new Uint32Array(1))[0]})
el('defaults').onclick=()=>update({...current,palette:undefined})
el('reset').onclick=()=>{view.reset();update({...first(current.species),style:current.style})}
el('viewReset').onclick=view.reset
function save(data,suffix,type) {
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([data],{type}))
  a.download=output.entry.id+'.'+suffix
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
el('save').onclick=()=>save(output.glb,'glb','model/gltf-binary')
el('png').onclick=()=>save(output.texture,'png','image/png')
el('json').onclick=()=>save(JSON.stringify(output.recipe,null,2)+'\n','json','application/json')
el('open').onclick=()=>el('file').click()
el('file').onchange=async e=>{
  const file=e.target.files[0]
  if(!file) return
  try {
    if(file.size>16384) throw Error('Recipe is too large')
    const r=JSON.parse(await file.text())
    if(!r?.species || !r?.pattern) throw Error('A pet recipe needs a species and pattern')
    update(r)
  } catch(e) {
    status.className='error'
    status.textContent='Unable to open recipe. '+e.message
  } finally {el('file').value=''}
}
update(current)
