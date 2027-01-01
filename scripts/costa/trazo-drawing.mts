// This function is serialized into the offline editor. Keep it independent
// of module scope, and pass recipe text to the DOM only as text.
import type {Bounds,ColorKey,Issue,Opening,Part,Resolved} from '../../sdk/architecture/types.mjs'
type Item = Resolved['items'][number]
type Options = { upper:boolean; selected?:string|null; issues?:Issue[]; pick:(id:string)=>void; compact?:boolean }
export function drawPlan(svg:SVGSVGElement,plan:Resolved,models:Record<string,Bounds>,
  {upper,selected,issues=[],pick,compact=false}:Options){
  const {recipe,items}=plan,doc=svg.ownerDocument
  const focus=doc.activeElement
  const focusId=focus&&svg.contains(focus)?focus.getAttribute('data-id'):null
  svg.replaceChildren()
  const ink='#253f3b',line='#425851',muted='#62746b',paper='#f7f6ef'
  const ivory='#fffdf6',wood='#d9ba93',water='#b9d9d7',accent='#bb491e'
  const colors=recipe.colors??{}
  const tint=(key:ColorKey,fallback:string)=>{
    const color=colors[key]
    return color&&/^#[a-f0-9]{6}$/i.test(color)?color:fallback
  }
  const el=(g:SVGElement,tag:string,attrs:Record<string,string|number>={},text?:string|number)=>{
    const e=doc.createElementNS('http://www.w3.org/2000/svg',tag)
    for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v))
    if(text!=null)e.textContent=String(text)
    g.append(e)
    return e
  }
  const rank={floor:0,stair:1,fixture:2,wall:3,rail:4,roof:5}
  const type=(i:Item): Part['type'] | 'fixture' =>recipe.parts[i.ref]?.type??'fixture'
  const hasVoid=(i:Item)=>{const part=recipe.parts[i.ref];return part?.type==='floor'&&part.void}
  const decks=items.filter(i=>type(i)==='floor'&&!i.exterior)
  // A stair landing stays on the upper plan when its slab is moved
  // independently. Use the resolved elevations, including the room origin.
  const ground=decks.find(i=>!hasVoid(i))??decks[0]
  const base=ground?.at[1]??0
  const deck=decks.find(i=>i!==ground&&hasVoid(i))??decks.find(i=>i.at[1]>base+.01)
  const stair=items.find(i=>type(i)==='stair')
  const flight=stair&&recipe.parts[stair.ref]
  const landing=stair&&flight?.type==='stair'?stair.at[1]+flight.rise:deck?.at[1]??base+3
  const high=deck?.at[1]??landing
  const datum=upper?high:base
  const notices=new Map<string,Issue>()
  for(const issue of issues)if(!notices.has(issue.id)||issue.level==='error')notices.set(issue.id,issue)
  const records=[]
  for(const item of items){
    const {ref,id,at:[x,y,z],yaw=0}=item
    const kind=type(item),spec=recipe.parts[ref]
    const asset=kind==='fixture'&&Object.hasOwn(models,ref)?models[ref]:null
    if(item.exterior||(!spec&&!asset))continue
    const roof=kind==='roof',active=id===selected,issue=notices.get(id)
    if(roof&&!active&&!issue)continue
    const above=item===deck||item!==ground&&
      Math.min(Math.abs(y-high),Math.abs(y-landing))<Math.abs(y-base)
    if(kind!=='stair'&&(roof?Boolean(deck):above)!==Boolean(upper))continue
    const overhang=spec?.type==='roof'?2*spec.overhang:0
    const w=asset?.size[0]??spec.width+overhang
    const d=asset?.size[2]??(spec.type==='stair'?spec.run:spec.type==='rail'?.067:spec.depth+overhang)
    const u=asset?.pivot[0]??0,v=asset?.pivot[2]??0
    const angle=-yaw*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
    const world=(a:number,b:number)=>[x+c*a-s*b,z+s*a+c*b]
    const [cx,cz]=world(u,v)
    const dx=(Math.abs(c)*w+Math.abs(s)*d)/2,dz=(Math.abs(s)*w+Math.abs(c)*d)/2
    records.push({item,spec,id,kind,w,d,u,v,world,cx,cz,active,issue,
      left:cx-dx,right:cx+dx,top:cz-dz,bottom:cz+dz,
      transform:'translate('+x+' '+z+') rotate('+(-yaw)+')'})
  }
  // Rugs are below upholstery even when they follow it in assembly order.
  type Placement=typeof records[number]
  const order=(r:Placement)=>r.item.ref==='costa-nido-tables'?1.5:rank[r.kind]
  records.sort((a,b)=>order(a)-order(b))
  const left=Math.min(...records.map(r=>r.left)),right=Math.max(...records.map(r=>r.right))
  const top=Math.min(...records.map(r=>r.top)),bottom=Math.max(...records.map(r=>r.bottom))
  svg.setAttribute('role','group')
  svg.setAttribute('aria-label',(upper?'Upper':'Ground')+' plan in metres')
  svg.style.overflow='hidden'
  svg.style.borderRadius='9px'
  svg.style.backgroundColor=paper
  if(!records.length){
    svg.setAttribute('viewBox','0 0 600 300')
    el(svg,'text',{x:300,y:150,'text-anchor':'middle',fill:muted},'No placements on this floor')
    return
  }
  // The dimensions reference the actual rotated envelope. Allow separate
  // space around it for the outward swing of the entry and dimension ticks.
  const extent=Math.max(right-left,(bottom-top)*1.15,2)
  // A two-column tablet can have a narrower drawing pane than a phone.
  const pane=Math.min(svg.clientWidth||Infinity,svg.clientHeight>240?svg.clientHeight*1.2:Infinity)
  const unit=extent/Math.max(316,Math.min(compact?470:603,pane-71))
  let x0=left,x1=right,z0=top,z1=bottom
  const leaves=(o:Opening)=>{
    const clear=Math.min(o.width,2.48)-.072
    return {clear,length:clear/(o.width>1.35?2:1)-.01,sides:o.width>1.35?[-1,1]:[1]}
  }
  for(const r of records)for(const o of (r.spec?.type==='wall'?r.spec.openings:[])){
    if(o.kind!=='door')continue
    for(const s of [-1,1]){
      const [x,z]=r.world(o.x+s*o.width/2,leaves(o).length)
      x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)
    }
  }
  const margin=Math.max(0,extent-(x1-x0))/2
  const vx=x0-unit*47-margin,vz=z0-unit*45
  const width=x1-x0+2*margin+unit*71,height=z1-z0+unit*88
  svg.setAttribute('viewBox',[vx,vz,width,height].map(v=>+v.toFixed(5)).join(' '))
  const rect=(g:SVGElement,x:number,z:number,w:number,d:number,fill='none',stroke=line,r=0,weight=1)=>
    el(g,'rect',{x:x-w/2,y:z-d/2,width:w,height:d,rx:r,fill,stroke,'stroke-width':weight*unit})
  const path=(g:SVGElement,d:string,stroke=line,weight=1,fill='none')=>
    el(g,'path',{d,fill,stroke,'stroke-width':weight*unit,'stroke-linejoin':'round','stroke-linecap':'round'})
  const segment=(g:SVGElement,x:number,z:number,a:number,b:number,color:string,weight:number)=>path(g,'M'+x+' '+z+'L'+a+' '+b,color,weight)
  const dot=(g:SVGElement,x:number,y:number,r:number,fill=ivory,stroke=line,weight=.95)=>
    el(g,'circle',{cx:x,cy:y,r,fill,stroke,'stroke-width':weight*unit})
  const label=(g:SVGElement,x:number,y:number,text:string|number,size:number,color=ink,anchor='middle')=>
    el(g,'text',{x,y,'font-size':size*unit,'font-family':'system-ui, sans-serif','font-weight':560,
      'text-anchor':anchor,'dominant-baseline':'central',fill:color,'pointer-events':'none'},text)
  const group=(g:SVGElement,x:number,y:number,rotation=0)=>el(g,'g',{transform:'translate('+x+' '+y+') rotate('+rotation+')'})
  const defs=el(svg,'defs')
  const prefix='plan-'+Array.from(doc.querySelectorAll('svg')).indexOf(svg)+'-'
  function drawFloor(g:SVGElement,{w,d,spec}:Placement,i:number){
    if(spec.type!=='floor')return
    const hole=spec.void,boards=spec.finish==='boards'
    const ring=(u:number,v:number,w:number,d:number)=>'M'+(u-w/2)+' '+(v-d/2)+'h'+w+'v'+d+'h'+(-w)+'Z'
    const outline=ring(0,0,w,d)+(hole?ring(hole.x,hole.z,hole.width,hole.depth):'')
    const key=prefix+i
    const f=el(defs,'clipPath',{id:key})
    el(f,'path',{d:outline,'clip-rule':'evenodd'})
    const b=el(g,'g',{'clip-path':'url(#'+key+')'})
    rect(b,0,0,w,d,ivory,'none')
    const fill=tint(boards?'timber':spec.finish==='tile'?'floor':'stone',boards?wood:'#c9bca5')
    rect(b,0,0,w,d,fill,'none').setAttribute('opacity',String(boards?.24:.34))
    const turn=boards&&d>w,u=turn?d:w,v=turn?w:d
    const nx=Math.max(1,Math.round(u/(boards?2.68:spec.finish==='tile'?.79:1.28)))
    const nz=Math.max(1,Math.round(v/(boards?.216:spec.finish==='tile'?.79:.73)))
    const sub=group(b,0,0,turn?90:0)
    let joints=''
    for(let j=0;j<nz;j++){
      const y=-v/2+j*v/nz
      const offset=boards?(j%3)/3:spec.finish==='stone'?(j%2)/2:0
      joints+='M'+(-u/2)+' '+y+'h'+u
      for(let k=1;k<nx+(offset?1:0);k++)
        joints+='M'+(-u/2+(k-offset)*u/nx)+' '+y+'v'+v/nz
    }
    path(sub,joints,'#9f8c71',.54).setAttribute('opacity','.32')
    path(g,outline,muted,1.1)
  }
  function drawWall(g:SVGElement,{w,d,spec}:Placement){
    if(spec.type!=='wall')return
    let edge=-w/2
    const cut=(end:number)=>{
      if(end<=edge)return
      const length=end-edge,mid=(edge+end)/2
      rect(g,mid,0,length,d,ink,ink,0,.7)
      const key=spec.cladding==='fins'?'timber':spec.cladding
      rect(g,mid,d*.35,length,d*.22,tint(key,wood),'none')
      if(spec.cladding==='fins'){
        const count=Math.floor(length/.14)
        for(let i=0;i<count;i++)rect(g,edge+(i+.5)*length/count,d*.44,.06,d*.31,wood,'none')
      }
    }
    for(const o of [...spec.openings].sort((a,b)=>a.x-b.x)){
      const span=o.width
      cut(o.x-span/2)
      edge=o.x+span/2
      const a=group(g,o.x,0)
      for(const s of [-1,1])rect(a,s*(span-.036)/2,0,.036,d,line,line,0,.6)
      if(o.kind==='passage')continue
      if(o.kind==='window'){
        rect(a,0,0,span-.072,d*.8,'#d6e6e2',line,0,.84)
        segment(a,-span/2,0,span/2,0,'#6c9290',.9)
        const n=Math.ceil((span-.072)/1.426)
        for(let j=1;j<n;j++)rect(a,(span-.072)*(j/n-.5),0,.044,d,line,'none')
      }else if(o.kind==='slider'){
        for(const s of [-1,1])for(const z of [0,.051])
          rect(a,s*(span-.072)*.375,-d/2+.03+z,(span-.072)/4,.043,water,line,0,.8)
      }else if(o.kind==='door'){
        const {clear,length,sides}=leaves(o)
        const hinge=-d/2+.037
        if(span>2.48)for(const s of [-1,1])
          rect(a,s*(span+2.48)/4,0,(span-2.48)/2,d*.64,water)
        for(const s of sides){
          const x=s*(clear-.048)/2
          rect(a,x,hinge+length/2,.048,length,wood,ink,0,1)
          const arc='M'+(x-s*length)+' '+hinge+'A'+length+' '+length+' 0 0 '+(s>0?0:1)+' '+x+' '+(hinge+length)
          path(a,arc,muted,.9).setAttribute('stroke-dasharray',unit*3+' '+unit*2)
        }
      }
    }
    cut(w/2)
  }
  function fixture(g:SVGElement,{item,w,d,u,v}:Placement){
    const key=item.ref.split('-').pop(),a=group(g,u,v)
    const linen='#f8edda',cushion='#e4c29f',tile='#dde9e4'
    const body=(fill=ivory,r=.024)=>rect(a,0,0,w,d,fill,line,r,1.1)
    if(key==='sofa'){
      body(cushion,.14)
      for(let i=-1;i<=1;i++){
        const x=i*(w-.36)/3
        rect(a,x,.132,(w-.38)/3,d-.305,linen,line,.083,.82)
        rect(a,x,-.325,(w-.37)/3,.262,'#e9c9aa',line,.081,.88)
      }
      for(const s of [-1,1]){
        rect(a,s*(w-.155)/2,.06,.15,d-.15,cushion,line,.07,.8)
        rect(group(a,s*.833,-.035,s*14),0,0,.36,.36,'#afc4b3',line,.068,.84)
      }
    }else if(key==='tables'){
      rect(a,0,0,w,d-.09,'#d8dfcf','#9eab9e',.04,.7)
      rect(a,0,0,w-.18,d-.27,'none','#98a796',.03,.8)
      for(const s of [-1,1])for(let j=-11;j<=11;j++)segment(a,j*.09,s*(d/2-.04),j*.09,s*d/2,muted,.56)
      dot(a,.105,.284,.56,ivory)
      dot(a,-.173,-.558,.37,wood)
      dot(a,-.173,-.558,.11,'#b57454')
      rect(group(a,.17,.152,-36),0,0,.25,.18,'#9daea4',line,.01,.8)
      dot(a,-.096,.47,.072)
    }else if(key==='dining'){
      for(const angle of [45,135,225,315]){
        const b=group(a,0,0,angle)
        rect(b,0,.849,.46,.446,'#c3b096',line,.11)
        rect(b,0,1.046,.43,.065,wood,line,.03,.8)
      }
      dot(a,0,0,.71,'#ddbc91')
      for(const angle of [45,135,225,315])dot(group(a,0,0,angle),0,.49,.137,ivory,line,.7)
    }else if(key==='bed'){
      body(wood,.07)
      rect(a,0,.055,w-.1,d-.18,ivory,line,.08,.9)
      for(const s of [-1,1])rect(a,s*.45,-.69,.795,.43,linen,line,.075,.9)
      rect(a,0,.354,w-.09,1.415,'#dfc4a7',line,.056,.8)
      rect(a,0,-.251,w-.09,.217,'#f0dec7',line,.036,.8)
      rect(a,0,.685,w-.07,.442,'#9fb5a8',line,.02,.85)
    }else if(key==='wardrobe'||key==='display'||key==='tokonoma'){
      body('#d8b794')
      const n=key==='wardrobe'?4:3
      for(let i=0;i<n;i++){
        const b=group(a,w*((i+.5)/n-.5),0)
        rect(b,0,0,w/n-.041,d-.067,linen,line,.014,.78)
        segment(b,-w/(2*n)+.05,-d/2+.06,w/(2*n)-.05,d/2-.06,muted,.7)
      }
    }else if(key==='lamp'||key==='bedside'||key==='cocoon'){
      if(key==='lamp'){
        dot(a,0,-.178,.159,wood)
        segment(a,0,-.178,0,.17,line,1.6)
      }
      const r=Math.min(w,d)*.47
      const b=group(a,0,key==='lamp'?.155:0)
      dot(b,0,0,r,key==='bedside'?wood:'#f8e1a6')
      dot(b,0,0,r*.47,ivory,line,.76)
      if(key==='cocoon')for(const s of [-1,1])segment(b,-.15,-.15*s,.15,.15*s,muted,.66)
    }else if(key==='curtains'){
      let pleats=''
      const n=Math.round(w/.07)
      for(let j=0;j<=n;j++)pleats+=(j?'L':'M')+((j/n-.5)*w)+' '+(j%2?d/2:-d/2)
      path(a,pleats,'#827163',.95)
    }else if(key==='shower'){
      body(tile)
      for(const s of [-1,1])segment(a,-w/2,s*d/2,w/2,-s*d/2,'#7a9d96',.85)
      dot(a,0,0,.077,water)
      dot(a,0,-.364,.14,ivory)
      segment(a,0,-d/2,0,-.364,muted,1.45)
    }else if(key==='toilet'){
      body(ivory,.196)
      rect(a,0,-.218,w,.209,ivory,line,.046)
      rect(a,0,.084,w-.109,.372,tile,line,.15,.9)
    }else if(key==='ofuro'){
      rect(g,0,.656,1.44,.342,wood,line,.031)
      for(let j=-5;j<=5;j++)segment(g,j*.12,.505,j*.12,.807,line,.7)
      rect(g,0,0,1.736,.986,wood,line,.426)
      rect(g,0,0,1.566,.83,water,line,.34,.79)
    }else if(key==='wash'){
      rect(g,1.31,.147,.386,1.032,wood,line,.04)
      rect(g,-1.28,.731,.42,.267,wood,line,.04)
      dot(g,-.944,1.177,.145,wood)
      dot(g,-1.389,-.122,.228,'#91aa86')
    }else if(key==='hearth'){
      body('#c3b6a2')
      rect(a,0,.08,w*.64,d*.57,ink,line,.016)
      segment(a,-w*.25,.09,w*.25,.09,'#cb8957',2)
    }else{
      body(key==='range'||key==='sink'||key==='basin'?ivory:'#d7c9ad')
      if(key==='range'){
        rect(a,0,0,.811,.56,'#47554e',line,.03)
        for(const x of [-.204,.204])for(const y of [-.127,.127])dot(a,x,y,.094,'none',ivory,.72)
      }else if(key==='sink'||key==='basin'){
        rect(a,0,.015,.67,.4,tile,line,.075)
        dot(a,0,.016,.041,water)
        segment(a,0,-.25,0,-.064,line,1.7)
      }else{
        segment(a,-w*.42,d*.354,w*.42,d*.354,muted,1)
        if(key==='fridge')segment(a,0,-d*.5,0,d*.5,muted,.77)
      }
    }
  }
  function structure(g:SVGElement,r:Placement,i:number){
    const {kind,w,d,spec}=r
    if(kind==='fixture')fixture(g,r)
    else if(kind==='wall')drawWall(g,r)
    else if(kind==='floor')drawFloor(g,r,i)
    else if(spec.type==='roof'){
      rect(g,0,0,w,d,'none',muted,0,1.5).setAttribute('stroke-dasharray',unit*5+' '+unit*3)
      if(spec.style==='butterfly')segment(g,0,-d/2,0,d/2,muted,1)
    }else if(kind==='rail'){
      rect(g,0,0,w,d,water,ink,0,1)
      const n=Math.ceil(w/1.13)
      for(let i=0;i<=n;i++)rect(g,w*(i/n-.5),0,.071,.087,ink,'none')
    }else if(spec.type==='stair'){
      rect(g,0,0,w,d,'#e3c8a3',ink,0,1)
      const step=d/(spec.steps-1)
      for(let i=1;i<spec.steps-1;i++)segment(g,-w/2,d/2-i*step,w/2,d/2-i*step,line,.92)
      for(const s of [-1,1])segment(g,s*(w/2-.082),-d/2,s*(w/2-.082),d/2,ink,1.06)
      const b=group(g,0,0,upper?180:0)
      const arrow='M0 '+d*.35+'V'+(-d*.37)+' m-.135 .2 l.135 -.2 .135 .2'
      path(b,arrow,ivory,4)
      path(b,arrow,ink,1.6)
      dot(b,0,d*.35,.055,ink,ivory,.85)
      if(!compact&&w>unit*38){
        rect(g,0,0,unit*29,unit*17,ivory,'none',unit*2)
        label(g,0,0,upper?'DN':'UP',10)
      }
    }
  }
  const marks=[]
  const format=(x:number)=>x.toFixed(2)
  function outline(g:SVGElement,r:Placement,color:string,weight:number,space:number){
    const offset=unit*space
    return rect(g,r.u,r.v,r.w+2*offset,r.d+2*offset,'none',color,0,weight)
  }
  for(const [i,r] of records.entries()){
    const description=r.id+' · '+r.item.ref+' · '+format(r.w)+' × '+format(r.d)+' m'+(r.issue?' · '+r.issue.message:'')
    const g=el(svg,'g',{transform:r.transform,role:'button',tabindex:0,
      'data-id':r.id,'aria-label':description,'aria-pressed':String(r.active),
      style:'cursor:pointer;outline:none'})
    el(g,'title',{},description)
    if(r.kind!=='roof'&&r.kind!=='floor'&&!r.item.ref.endsWith('-wash'))
      rect(g,r.u,r.v,Math.max(r.w,unit*14),Math.max(r.d,unit*14),'transparent','none')
    structure(g,r,i)
    const halo=outline(g,r,'#086052',2.25,2)
    halo.setAttribute('pointer-events','none')
    halo.style.visibility='hidden'
    function highlight(on:boolean){
      halo.style.visibility=on&&!r.active?'visible':'hidden'
    }
    g.addEventListener('mouseenter',()=>highlight(true))
    g.addEventListener('mouseleave',()=>highlight(doc.activeElement===g))
    g.addEventListener('focus',()=>highlight(true))
    g.addEventListener('blur',()=>highlight(false))
    g.addEventListener('click',()=>pick(r.id))
    g.addEventListener('keydown',e=>{
      if(e.key==='Enter'||e.key===' '){
        e.preventDefault()
        if(!e.repeat)pick(r.id)
      }
    })
    if(focusId===r.id)g.focus({preventScroll:true})
    if(r.active||r.issue)marks.push(r)
  }
  const annotation=el(svg,'g',{'pointer-events':'none'})
  // Fit names only in free patches of the actual floor. In a tight layout
  // an omitted room label is preferable to a label printed over a symbol.
  const rooms=new Map<string,Placement[]>()
  const blocked:(Pick<Placement,'left'|'right'|'top'|'bottom'> & { kind?:Placement['kind'] })[]=[]
  const slabs=records.filter(r=>r.kind==='floor')
  for(const r of records){
    if(r.kind==='floor'||r.kind==='roof')continue
    blocked.push(r)
    if(r.kind!=='fixture')continue
    const members=rooms.get(r.item.room)??[]
    members.push(r)
    rooms.set(r.item.room,members)
  }
  for(const [name,pieces] of rooms){
    if(!name||name.length>18||!slabs.length||pieces.length<2)continue
    const text=name.replaceAll('-',' ').replace(/^./,c=>c.toUpperCase())
    const size=compact?12:12.4
    const tw=(size*.61*text.length+7)*unit,th=(size+6)*unit
    const x=pieces.reduce((s,r)=>s+r.cx,0)/pieces.length
    const z=pieces.reduce((s,r)=>s+r.cz,0)/pieces.length
    let result:{a:number;b:number;left:number;right:number;top:number;bottom:number}|undefined,cost=Infinity
    for(let j=-10;j<=10;j++)for(let k=-10;k<=10;k++){
      const a=x+k*extent/60,b=z+j*extent/60
      const score=j*j+.95*k*k+(j<0?.6:0)
      if(score>=cost)continue
      const l=a-tw/2,h=a+tw/2,t=b-th/2,f=b+th/2
      if(!slabs.some(r=>{
        const angle=r.item.yaw*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
        const u=a-r.cx,v=b-r.cz
        return Math.abs(u*c-v*s)+(Math.abs(c)*tw+Math.abs(s)*th)/2<r.w/2&&
          Math.abs(u*s+v*c)+(Math.abs(s)*tw+Math.abs(c)*th)/2<r.d/2
      }))continue
      if(blocked.some(o=>o.left<h&&o.right>l&&o.top<f&&o.bottom>t))continue
      cost=score
      result={a,b,left:l,right:h,top:t,bottom:f}
    }
    if(result){
      blocked.push(result)
      const e=label(annotation,result.a,result.b,text,size,'#38564d')
      e.setAttribute('paint-order','stroke')
      e.setAttribute('stroke',paper)
      e.setAttribute('stroke-width',String(unit*3.2))
    }
  }
  // A full-width glazed wall and a parallel edge rail define the balcony.
  // The depth uses the outer wall face and the slab edge, as in the editor.
  const slab=slabs.find(r=>r.item===deck)
  if(slab){
    const aligned=(r:Placement)=>(r.item.yaw-slab.item.yaw)%360===0
    const front=records.find(r=>r.spec?.type==='wall'&&r.spec.openings.some(o=>o.kind==='slider')&&
      aligned(r)&&Math.abs(r.w-slab.w)<.015)
    const rail=records.find(r=>r.kind==='rail'&&aligned(r)&&r.w>slab.w*.9)
    if(front&&rail){
      const a=slab.item.yaw*Math.PI/180
      const [x,z]=slab.world(0,slab.d/2),[u,v]=front.world(0,front.d/2)
      const depth=(x-u)*Math.sin(a)+(z-v)*Math.cos(a)
      const centred=Math.abs((x-u)*Math.cos(a)-(z-v)*Math.sin(a))<.015
      const clear=blocked.every(r=>r.kind!=='fixture'||r.top>(z+v)/2+unit*9||r.bottom<(z+v)/2-unit*9)
      if(centred&&clear&&slab.w>unit*121&&Math.abs(Math.sin(a))<.01&&depth<slab.d/2&&
        depth>unit*(front.active&&!compact?48:20))
        label(annotation,(x+u)/2,(z+v)/2,'Balcony · '+format(depth)+' m',12,ink)
    }
  }
  // Dimension strings and a measured scale bar adapt to the content extent.
  function measure(x:number,y:number,length:number,rotation:number,gap:number){
    const g=group(annotation,x,y,rotation)
    segment(g,-5*unit,0,length+5*unit,0,muted,.84)
    for(const a of [0,length]){
      segment(g,a,-6*unit,a,gap-4*unit,muted,.79)
      segment(g,a-3.5*unit,3.5*unit,a+3.5*unit,-3.5*unit,ink,1.42)
    }
    label(g,length/2,-11*unit,format(length)+' m',12.6)
  }
  measure(left,z0-18*unit,right-left,0,top-z0+18*unit)
  measure(x0-18*unit,bottom,bottom-top,-90,left-x0+18*unit)
  const north=group(annotation,x1+10*unit,z0-19*unit)
  label(north,0,-14*unit,'N',10.8)
  path(north,'M0 '+(-5*unit)+'l'+(-5*unit)+' '+14*unit+' '+5*unit+' '+(-3*unit)+' '+5*unit+' '+3*unit+'Z',ink,.82,ink)
  const bar=[.1,.2,.5,1,2,5,10,20,50].filter(v=>v<=extent*.21).pop()??.1
  const baseline=z1+21*unit
  const bx=x1+margin-36*unit-bar
  for(let i=0;i<4;i++)rect(annotation,bx+(i+.5)*bar/4,baseline,bar/4,4*unit,i%2?ivory:ink,ink,0,.8)
  label(annotation,bx+bar+6*unit,baseline,bar+' m',11.5,ink,'start')
  const current=records.find(r=>r.active)
  const caption=current?current.id.replaceAll('-',' '):'FFL '+(datum===0?'±':datum>0?'+':'')+format(datum)+' m'
  const info=current?'   ·   '+format(current.w)+' × '+format(current.d)+' m':''
  const start=x0-margin-20*unit
  const available=Math.floor((bx-start-12*unit)/(7.7*unit))-info.length
  const title=caption.length>available?caption.slice(0,Math.max(1,available-1))+'…':caption
  label(annotation,start,baseline,title+info,12.3,current?accent:ink,'start')
  for(const r of marks){
    const g=el(annotation,'g',{transform:r.transform})
    const stroke=r.issue?r.issue.level==='warning'?'#915c13':'#ab3524':accent
    outline(g,r,ivory,4.3,1.5)
    const border=outline(g,r,stroke,2.4,1.5)
    if(r.issue)border.setAttribute('stroke-dasharray',unit*5+' '+unit*3)
    if(r.active)for(const a of [-1,1])for(const b of [-1,1])
      dot(g,r.u+a*(r.w/2+unit*1.5),r.v+b*(r.d/2+unit*1.5),unit*3,ivory,stroke,1.5)
    if(r.active&&r.spec?.type==='floor'&&r.spec.void){
      const {x,z,width,depth}=r.spec.void
      const well=rect(g,x,z,width,depth,'none',accent,0,1.7)
      well.setAttribute('stroke-dasharray',unit*4+' '+unit*3)
    }
    // Opening widths stay readable on opposite-facing walls. Omit the
    // annotation whenever its text would extend outside the reveal.
    if(r.active&&r.spec?.type==='wall'&&!compact){
      const rotation=Math.cos(r.item.yaw*Math.PI/180)<-.01?180:0
      for(const o of r.spec.openings){
        if(o.width<36*unit)continue
        const tag=group(g,o.x,r.d/2+unit*12,rotation)
        rect(tag,0,0,unit*35,unit*15,ivory,'none',unit*2)
        label(tag,0,0,format(o.width),10.8,accent)
      }
    }
    if(r.issue){
      const x=Math.min(x1,r.right),z=r.top
      dot(annotation,x,z,unit*8.3,stroke,ivory,1.4)
      label(annotation,x,z,'!',12.5,ivory)
    }
  }
}
