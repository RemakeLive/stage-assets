import type {Group} from 'three'
import type {Detail} from '../shared/types.mjs'
import type {Palette,Roof} from './types.mjs'
interface RoofContext {box:ReturnType<typeof forms>['solid'];p:Palette;x:number;z:number;a:number;b:number;h:number;t:number;lite:Detail}
// Trazo · original CC0-1.0 assets. The underside stays level in both variants.
// The folded roof rises across X, draining into an open valley on the Z axis.
import {forms} from './slab-forms.mjs'

const signs=[-1,1]
const pair=(side:number,a:number,b:number)=>side>0?[a,b]:[-b,-a]
const rim=(x:number,z:number,r:number)=>[
  [-x,x,-z,-z+r],[-x,x,z-r,z],[-x,-x+r,-z+r,z-r],[x-r,x,-z+r,z-r],
]

function soffit({box,p,x,z,a,b,h,lite}:RoofContext){
  const far=lite==='distant'
  box(p.plaster,[-x,x,-z,z],0,h)
  for(const side of signs)for(const alongX of [true,false]){
    const span=alongX?a:z
    const start=alongX?z:x,end=alongX?b:a
    const band=(u:number,v:number,l:number,r:number)=>alongX?[u,v,...pair(side,l,r)]:[...pair(side,l,r),u,v]
    box(p.shade,band(-span,span,start,end),far?0:.024,h)
    if(far)continue
    const courses=lite?1:Math.ceil((end-start)/.138)
    const pitch=(end-start)/courses
    for(let i=0;i<courses;i++){
      const e=start+i*pitch
      box(p.timber,band(-span+.018,span-.018,e+.002,Math.min(e+pitch-.002,end-.017)),.013,.024)
    }
    const n=Math.max(1,Math.round(2*span/1.68))
    const step=2*span/n
    const offset=start+.47*(end-start)
    for(let i=0;i<n;i++){
      const u=-span+(i+.5)*step
      if(!lite){
        for(const m of [-1,1]){
          const k=u+m*step*.22
          box(p.shade,band(k-.031,k+.031,start+.009,end-.018),.002,.013)
          box(p.trim,band(k-.012,k+.012,end-.048,end-.024),.001,.002)
        }
        box(p.metal,band(u-.175,u+.175,offset-.025,offset+.025),.004,.013)
      }
      box(p.glow,band(u-.151,u+.151,offset-.013,offset+.013),.002,lite?.013:.004)
    }
  }
  if(far)return
  for(const r of rim(a,b,.017))box(p.metal,r,.005,.024)
}

// A flush drain with a dark sump and transverse bronze grille.
function grate({box,p,lite}:RoofContext,x:number,z:number,y:number){
  box(p.metal,[x-.066,x+.066,z-.081,z+.081],y,y+.005)
  if(lite)return
  for(const s of signs){
    const edge=x+.058*s
    box(p.trim,[edge-.006,edge+.006,z-.082,z+.082],y+.005,y+.015)
  }
  for(let i=-4;i<=4;i++){
    const k=z+i*.018
    box(p.trim,[x-.052,x+.052,k-.004,k+.004],y+.005,y+.011)
  }
}

function flat(ctx:RoofContext){
  const {box,p,a,b,t,h,lite}=ctx
  const far=lite==='distant'
  const spring=t*.56
  const peak=t-.038
  const fall=(x:number)=>peak-Math.abs(x)*Math.min(.012,.028/a)
  const channel=a-.268
  // Pale concrete fascia, recessed metal drip and a folded coping.
  if(!far)box(p.accent,[-a,a,-b,b],h,h+.012)
  box(p.stone,[-a,a,-b,b],far?h:h+.012,spring)
  for(const r of rim(a-.012,b-.012,.069))box(p.plaster,r,spring,far?t-.014:t-.028)
  if(!far){
    for(const r of rim(a-.005,b-.005,.076))box(p.trim,r,t-.028,t-.022)
    for(const r of rim(a-.016,b-.016,.065))box(p.shade,r,t-.022,t-.014)
  }
  for(const r of rim(a,b,.094))box(p.metal,r,t-.014,t,far?0:.004)
  // Two shallow falls feed side channels, independently graded to both ends.
  for(const s of signs){
    box(p.stone,[...pair(s,0,channel),-b+.081,b-.081],spring,fall)
    for(const k of signs){
      const low=spring+.006
      const bed=(_x:number,z:number)=>low+.005*(1-Math.abs(z)/b)
      box(p.metal,[...pair(s,channel,a-.081),...pair(k,0,b-.081)],spring,bed)
      if(!far)grate(ctx,s*(channel+.093),k*(b-.221),low)
    }
  }
  if(lite)return
  // Standing joints on the membrane leave a clear perimeter for drainage.
  const n=Math.round(2*b/1.32)
  for(let i=1;i<n;i++){
    const z=-b+2*b*i/n
    for(const s of signs)box(p.plaster,[...pair(s,0,channel-.032),z-.008,z+.008],
      fall,x=>fall(x)+.005,.0015)
  }
  for(const s of signs){
    const nx=Math.round(2*a/1.56),nz=Math.round(2*b/1.56)
    for(let i=1;i<nx;i++){
      const x=-a+2*a*i/nx
      box(p.stone,[x-.009,x+.009,...pair(s,b-.012,b-.005)],spring,t-.028,.002)
    }
    for(let i=1;i<nz;i++){
      const z=-b+2*b*i/nz
      box(p.stone,[...pair(s,a-.012,a-.005),z-.009,z+.009],spring,t-.028,.002)
    }
  }
}

function butterfly(ctx:RoofContext){
  const {box,p,a,b,h,t,lite}=ctx
  const far=lite==='distant'
  const rise=(x:number)=>t+.078*Math.abs(x)
  const top=(offset:number)=>(x:number)=>rise(x)-offset
  const valley=.124
  for(const s of signs){
    const wing=pair(s,valley,a)
    // Ventilated edge in shadow behind projecting folded-metal weather sheets.
    box(p.shade,[...pair(s,valley,a-.047),-b+.046,b-.046],h,top(.059))
    box(p.accent,[...wing,-b,b],top(.059),top(.022))
    box(p.metal,[...pair(s,a-.041,a),-b,b],top(.022),rise(a),far?0:.004)
    for(const k of signs){
      box(p.metal,[...pair(s,valley,a-.041),...pair(k,b-.034,b)],top(.022),rise,far?0:.004)
      if(!lite){
        box(p.trim,[...wing,...pair(k,b-.013,b)],top(.066),top(.059))
        box(p.metal,[...pair(s,a-.047,a-.011),...pair(k,b-.046,b-.014)],h,top(.059),.003)
        // Thin cedar blades follow the rake above a continuous bottom rail.
        const n=Math.ceil((a-valley-.048)/.149)
        const step=(a-valley-.048)/n
        for(let i=0;i<n;i++){
          const u=valley+(i+.5)*step
          const r=i%5===0?.039:.02
          box(p.timber,[...pair(s,u-r,u+r),...pair(k,b-.046,b-.014)],h,top(.059))
        }
      }
    }
    if(!far){
      const n=Math.round(b*2/(lite?1.44:.515))
      for(let i=1;i<n;i++){
        const z=-b+i*2*b/n
        box(p.accent,[...pair(s,valley+.024,a-.041),z-.01,z+.01],
          top(.022),top(.006),lite?0:.004)
      }
      // Side screens remain set back from the dark drip line.
      const count=Math.ceil(2*(b-.048)/(lite?1.5:.163))
      const pitch=2*(b-.048)/count
      for(let i=0;i<count;i++){
        const z=-b+.048+(i+.5)*pitch
        const r=lite?pitch*.455:i%3===0?.043:.025
        box(p.timber,[...pair(s,a-.047,a-.013),z-r,z+r],h,top(.059))
      }
    }
    // The gutter falls toward end grates, between the two wing edges.
    const low=h+.017
    const bed=(_x:number,z:number)=>low+.024*(1-Math.abs(z)/b)
    box(p.metal,[-valley,valley,...pair(s,0,b)],h,bed)
    if(far)continue
    box(p.metal,[-valley,valley,...pair(s,b-.013,b)],low,t-.039)
    grate(ctx,0,s*(b-.16),bed(0,b-.16))
    box(p.trim,[...pair(s,valley-.007,valley),-b+.013,b-.013],h+.001,t-.015)
  }
}

export function roof(root:Group,spec:Omit<Roof,'type'>,palette:Palette,lite:Detail=false){
  const {width,depth,thickness:t,overhang,style}=spec
  const x=width/2,z=depth/2
  const {solid:box,finish}=forms(root,'Roof · '+style)
  const ctx={box,p:palette,x,z,a:x+overhang,b:z+overhang,h:t*.31,t,lite}
  soffit(ctx)
  if(style==='butterfly')butterfly(ctx)
  else if(style==='flat')flat(ctx)
  else throw new RangeError('Unknown roof style: '+style)
  return finish()
}
