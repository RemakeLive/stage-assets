import type {Bounds,Issue,Resolved,Part,Stair,Wall} from './types.mjs'

interface Point {x:number;z:number}
interface Axis extends Point {c:number;s:number}
interface Rect extends Axis {w:number;d:number}
interface Volume extends Rect {id:string;y:number;bottom:number;top:number}
interface Slab extends Volume {hole?:Rect;panels:Rect[]}
interface Ceiling extends Volume {hole?:undefined;panels?:undefined}
interface Element<T extends Part> extends Volume {part:T;ref?:undefined}
interface Furnishing extends Volume {ref:string;origin:Axis;part?:undefined}
// Trazo · concept-level spatial checks, metres. The standalone HTML editor
// embeds this function verbatim. Keep all helpers and constants inside it.
export function checkPlacement(plan:Resolved,models:Record<string,Bounds>){
  // A blocking result is about the specified datum or measured bounds.
  // The kit cannot determine the support feet or exact silhouette of a GLB.
  const problems:Issue[]=[]
  const tolerance=.015
  const near=(a:number,b:number)=>Math.abs(a-b)<=tolerance
  const error=(p:{id:string},message:string)=>problems.push({id:p.id,message,level:'error'})
  const warn=(p:{id:string},message:string)=>problems.push({id:p.id,message:'Approx. '+message,level:'warning'})

  // Local axes are (cos,-sin) and (sin,cos) in the XZ plan. Keep rotated
  // footprints instead of expanding to world-aligned boxes at every turn.
  function point(r:Axis,x:number,z:number){
    return {x:r.x+r.c*x+r.s*z,z:r.z-r.s*x+r.c*z}
  }
  function rect(r:Axis,w:number,d:number,x=0,z=0){
    return {...point(r,x,z),c:r.c,s:r.s,w,d}
  }
  function contains(r:Rect,q:Point,pad=tolerance){
    const x=q.x-r.x,z=q.z-r.z
    return Math.abs(r.c*x-r.s*z)<=r.w/2+pad&&Math.abs(r.s*x+r.c*z)<=r.d/2+pad
  }
  function overlaps(a:Rect,b:Rect,margin=tolerance){
    // Separating axes of both rectangles. Tangency is allowed.
    const c=Math.abs(a.c*b.c+a.s*b.s),s=Math.abs(a.s*b.c-a.c*b.s)
    const dx=2*(a.x-b.x),dz=2*(a.z-b.z),m=2*margin
    return Math.abs(dx*a.c-dz*a.s)<a.w+b.w*c+b.d*s-m&&
      Math.abs(dx*a.s+dz*a.c)<a.d+b.w*s+b.d*c-m&&
      Math.abs(dx*b.c-dz*b.s)<b.w+a.w*c+a.d*s-m&&
      Math.abs(dx*b.s+dz*b.c)<b.d+a.w*s+a.d*c-m
  }
  const vertical=(a:Volume,b:Volume)=>Math.min(a.top,b.top)-Math.max(a.bottom,b.bottom)>tolerance
  const floors:Slab[]=[],walls:Element<Wall>[]=[],roofs:Ceiling[]=[],stairs:Element<Stair>[]=[],rails:Element<Part>[]=[],contents:Furnishing[]=[]

  for(const {id,ref,at,yaw=0,exterior} of plan.items){
    const a=yaw*Math.PI/180
    const origin={x:at[0],z:at[2],c:Math.cos(a),s:Math.sin(a)}
    const y=at[1],part=plan.recipe.parts[ref]
    if(!part){
      // Exterior site and canopy bounds intentionally surround the house.
      if(exterior)continue
      const model=models[ref]
      if(!model){warn({id},'check skipped. Model dimensions unavailable.');continue}
      // The GLB origin is centred on its ground plane. Its contact datum
      // can be elsewhere, e.g. the back edge, wall mount or pendant drop.
      const {size:[w,h,d],pivot:[x,dy,z]}=model
      contents.push({...rect(origin,w,d,x,z),id,ref,y,origin,bottom:y+dy,top:y+dy+h})
      continue
    }
    const {type,width}=part
    const depth='depth' in part?part.depth:type==='stair'?part.run:.08
    const height='height' in part?part.height:type==='stair'?part.rise:part.thickness
    const volume={...rect(origin,width,depth),id,y,bottom:y,top:y+height}
    if(type==='floor'){
      const p:Slab={...volume,panels:[],bottom:y-part.thickness}
      p.top=y
      const v=part.void
      p.panels=[rect(p,p.w,p.d)]
      if(v){
        p.hole=rect(p,v.width,v.depth,v.x,v.z)
        // Modelling four solid strips catches narrow overlaps that a
        // centre test misses, including stairs that miss the cut by 2 cm.
        const left=v.x-v.width/2,right=v.x+v.width/2
        const back=v.z-v.depth/2,front=v.z+v.depth/2
        p.panels=[
          rect(p,width/2+left,depth,(left-width/2)/2),
          rect(p,width/2-right,depth,(right+width/2)/2),
          rect(p,v.width,depth/2+back,v.x,(back-depth/2)/2),
          rect(p,v.width,depth/2-front,v.x,(front+depth/2)/2)
        ]
      }
      floors.push(p)
    }else if(type==='wall')walls.push({...volume,part})
    else if(type==='roof')roofs.push(volume)
    else if(type==='stair')stairs.push({...volume,part})
    else if(type==='rail')rails.push({...volume,part})
  }

  const supports=(f:Slab|Ceiling,q:Point)=>contains(f,q)&&(!f.hole||!contains(f.hole,q,-tolerance))
  const slabHits=(f:Slab,r:Rect)=>f.panels.some(panel=>overlaps(panel,r))
  const ceilings=[...floors,...roofs]
  function floorCheck(p:Volume){
    const level=floors.filter(f=>near(f.y,p.y))
    if(!level.length){
      error(p,'No floor at the placement height.')
      return
    }
    const supported=(q:Point)=>level.some(f=>supports(f,q))
    const cut=level.find(f=>f.hole&&overlaps(f.hole,p))
    if(!supported(p)){
      error(p,cut?.hole&&contains(cut.hole,p)?'Centre lies over the floor opening.':'Centre lies outside the floor.')
      return
    }
    // Support may come from adjacent slabs. Test the perimeter too, but
    // overhangs and intentionally recessed furniture are advisory.
    for(const u of [-.5,0,.5])for(const v of [-.5,0,.5]){
      if(!supported(point(p,p.w*u,p.d*v))){
        warn(p,'footprint extends '+(cut?'over the floor opening.':'past the floor edge.'))
        return
      }
    }
    if(cut&&!level.some(f=>f!==cut&&overlaps(f,p)))warn(p,'footprint spans a floor opening.')
  }

  for(const p of [...walls,...rails,...stairs])floorCheck(p)
  const fittings=new Set<string|undefined>(['costa-nido-slider','costa-nido-veranda','costa-nido-sash'])
  for(const p of contents){
    // A ceiling-hung pendant and a wall-hung washlet do not touch the
    // slab. Check the mounting surface rather than the GLB minimum Y.
    if(p.ref==='costa-kiri-cocoon'){
      if(!ceilings.some(f=>near(f.bottom,p.top)&&supports(f,p)))error(p,'Pendant top misses the ceiling.')
      continue
    }
    if(fittings.has(p.ref)&&!walls.some(w=>vertical(w,p)&&contains(w,p.origin,.045)))
      warn(p,'opening insert is away from the wall.')
    if(p.ref==='costa-nido-sash')continue
    floorCheck(p)
    if(['costa-nido-toilet','costa-nido-towel'].includes(p.ref)&&
      !walls.some(w=>vertical(w,p)&&contains(w,p.origin,.045)))warn(p,'mounting point is away from the wall.')
    const above=ceilings.find(f=>f.bottom>p.y+tolerance&&p.top>f.bottom+tolerance&&
      (f.panels?slabHits(f,p):overlaps(f,p)))
    if(above)error(p,'Model bounds exceed the underside of '+above.id+'.')
  }
  for(const roof of roofs){
    if(!walls.some(w=>near(w.top,roof.y)&&overlaps(w,roof)))
      error(roof,'No wall head meets the roof base.')
  }
  for(const f of floors){
    if(floors.some(b=>b.y<f.bottom&&overlaps(b,f))&&
      !walls.some(w=>near(w.top,f.bottom)&&slabHits(f,w)))
      warn(f,'upper slab has no wall head at its underside.')
  }

  // Use the actual open configuration of the Trazo wall builder. Windows
  // and the parked portions of sliders remain barriers in the plan.
  const obstacles=[...contents,...rails,...stairs,...walls]
  for(const wall of walls){
    const above=ceilings.find(f=>f.bottom>wall.y+tolerance&&wall.top>f.bottom+tolerance&&
      (f.panels?slabHits(f,wall):overlaps(f,wall)))
    if(above)error(wall,'Wall head crosses the underside of '+above.id+'.')
    const paths=[]
    for(const {x,width:w,height,kind} of wall.part.openings){
      if(kind==='window')continue
      const single=kind==='door'&&w<=1.35
      const span=kind==='slider'?(w-.072)/2:kind==='passage'?w:single?w-.12:Math.min(w,2.48)-.168
      const centre=x-(single?.024:0)
      const route=rect(wall,span,wall.d,centre)
      const approach=rect(wall,Math.min(.8,span-.06),wall.d+.76,centre)
      const leaves=[]
      if(kind==='door'){
        const opening=Math.min(w,2.48)-.072
        const length=opening/(single?1:2)-.01
        for(const s of single?[1]:[-1,1]){
          leaves.push(rect(wall,.048,length,x+s*(opening-.048)/2,-wall.d/2+.037+length/2))
        }
      }
      paths.push({kind,route,approach,leaves,top:wall.y+height-(kind==='passage'?0:.048)})
    }
    for(const p of obstacles){
      if(p===wall||!vertical(wall,p)||fittings.has(p.ref))continue
      const inWall=overlaps(wall,p)
      const door=paths.find(b=>p.bottom<b.top-tolerance&&overlaps(b.route,p))
      if(door){
        error(p,'Footprint blocks the '+door.kind+' in '+wall.id+'.')
      }else if(inWall&&!p.part){
        if(contains(wall,p)||overlaps(wall,p,.064))error(p,'Model bounds cross wall '+wall.id+'.')
        else warn(p,'footprint touches wall '+wall.id+'.')
      }else if(inWall&&p.part?.type==='stair'){
        error(p,'Stair footprint crosses wall '+wall.id+'.')
      }else if(inWall&&p.part?.type==='wall'&&p.id<wall.id&&
        Math.abs(p.c*wall.s-p.s*wall.c)<.001&&overlaps(wall,p,.07)){
        error(wall,'Wall overlaps the run of '+p.id+'.')
      }else{
        const close=paths.find(b=>p.bottom<b.top-tolerance&&
          (overlaps(b.approach,p)||b.leaves.some(r=>overlaps(r,p))))
        if(close)warn(p,'footprint may obstruct the '+close.kind+' at '+wall.id+'.')
      }
    }
  }

  for(const flight of stairs){
    const upper=floors.filter(f=>near(f.y,flight.top))
    if(!upper.length){
      error(flight,'Stair rise misses the upper floor level.')
      continue
    }
    // The last rise is at local -run/2. Check the opening, the first
    // 300 mm of the landing and the guards across the arrival route.
    const landing=rect(flight,flight.w-.1,.3,0,-flight.d/2-.15)
    const clash=upper.find(f=>slabHits(f,flight))
    if(clash)error(flight,'Stair does not fit the opening in '+clash.id+'.')
    const foot=rect(flight,flight.w-.1,.3,0,flight.d/2+.15)
    const exits=[-.5,0,.5].flatMap(i=>[.145,-.145].map(z=>point(landing,i*landing.w,z)))
    if(exits.some(q=>!upper.some(f=>supports(f,q))))error(flight,'No landing at the upper stair exit.')
    for(const p of [...rails,...walls,...contents]){
      if(p.top<=flight.y+tolerance||p.bottom>=flight.top+1.98)continue
      if(p.top>flight.top+tolerance&&overlaps(landing,p))
        error(p,'Footprint blocks the landing of '+flight.id+'.')
      else if(p.bottom<flight.y+1.98&&overlaps(foot,p))
        error(p,'Footprint blocks the foot of '+flight.id+'.')
      else if(!p.part&&overlaps(flight,p)){
        // Objects can fit under the high end. Only call it a conflict
        // when the tread at the model centre runs through its bounds.
        const {steps,rise,run}=flight.part
        const z=(p.x-flight.x)*flight.s+(p.z-flight.z)*flight.c
        const tread=flight.y+(1+Math.floor((.5-z/run)*(steps-1)))*rise/steps
        if(contains(flight,p,-.08)&&p.top>tread-tolerance&&p.bottom<tread+tolerance)
          error(p,'Model bounds cross a tread of '+flight.id+'.')
        else warn(p,'footprint may obstruct stair '+flight.id+'.')
      }
    }
  }

  // A small edge overlap can be intentional. Flag coincident centres or
  // deep overlaps only. The bathing kit wraps the tub and the table set
  // contains an oversized rug, so neither fills its own bounds.
  const loose=contents.filter(p=>!fittings.has(p.ref)&&
    p.ref!=='costa-kiri-wash'&&p.ref!=='costa-nido-tables')
  for(let i=0;i<loose.length;i++)for(let j=0;j<i;j++){
    const p=loose[i],other=loose[j]
    if(vertical(p,other)&&contains(p,other,-.02)&&contains(other,p,-.02))
      warn(p,'footprint overlaps '+other.id+'.')
  }
  return problems.sort((a,b)=>Number(a.level==='warning')-Number(b.level==='warning'))
}
