import type {Group} from 'three'
import type {Detail} from '../shared/types.mjs'
import type {Palette,Floor} from './types.mjs'
// Trazo · original CC0-1.0 assets. Metres, +Y up. Neither builder recentres its
// input. Floor datum is the finished surface, roof datum is the wall head.
import {forms,cut} from './slab-forms.mjs'
export {roof} from './slab-roof.mjs'

const layout={
  boards:{finish:'timber',width:2.68,depth:.216,gap:.0014,bevel:.0008,stagger:3,variation:.16},
  stone:{finish:'stone',width:1.28,depth:.73,gap:.004,bevel:.002,stagger:2,variation:.105},
  tile:{finish:'floor',width:.79,depth:.79,gap:.003,bevel:.0015,stagger:1,variation:.06},
} as const

export function floor(root:Group,spec:Omit<Floor,'type'>,palette:Palette,lite:Detail=false){
  const {width,depth,thickness,finish,void:well}=spec
  const x=width/2,z=depth/2
  const bounds=[-x,x,-z,z]
  const hole=well?[well.x-well.width/2,well.x+well.width/2,
    well.z-well.depth/2,well.z+well.depth/2]:null
  const {solid,surface,finish:build}=forms(root,'Floor · '+finish)
  const config=layout[finish]
  if(!config)throw new RangeError('Unknown floor finish: '+finish)
  const material=palette[config.finish]
  const distant=lite==='distant'
  const joint=finish==='boards'?palette.shade:palette.stone.clone()
  if(finish!=='boards'){
    joint.color.multiplyScalar(.53)
    joint.name+=' · grout'
  }
  const layer=finish==='boards'?.019:.026
  const recess=lite?.001:.0024
  cut(bounds,hole,r=>{
    solid(palette.plaster,r,-thickness,-layer)
    solid(distant?material:joint,r,-layer,distant?0:-recess)
  })
  if(distant)return build()

  // The two flush bands protect the cut edge and mark the stair in plan.
  // Both live outside the clearance envelope, even at a corner.
  let limit:number[]|null=hole
  if(limit&&!lite){
    for(const [finish,size] of [[palette.stone,.032],[palette.trim,.009]] as const){
      const a:number=limit[0],b:number=limit[1],c:number=limit[2],d:number=limit[3]
      limit=[a-size,b+size,c-size,d+size]
      cut(limit,[a,b,c,d],r=>solid(finish,r,-recess,0,.0008))
    }
  }

  // Stagger joints across the whole slab before clipping so they carry
  // through on either side of a stair. Only the wearing surface is tinted.
  const skin=material.clone()
  skin.name=material.name+' · '+finish
  skin.vertexColors=true
  // Match the oak UV projection by running boards along the longer span.
  const rotate=finish==='boards'&&depth>width
  const u=rotate?z:x,v=rotate?x:z
  const nx=Math.max(1,Math.round(2*u/config.width/(lite?1.75:1)))
  const nz=Math.max(1,Math.round(2*v/config.depth/(lite?2.5:1)))
  const dx=2*u/nx,dz=2*v/nz
  for(let j=0;j<nz;j++){
    const shift=(j%config.stagger)/config.stagger
    for(let i=0;i<nx+(shift?1:0);i++){
      const a=Math.max(-u,-u+(i-shift)*dx),b=Math.min(u,-u+(i+1-shift)*dx)
      const c=-v+j*dz,d=-v+(j+1)*dz
      const panel=rotate?[c,d,a,b]:[a,b,c,d]
      const tone=1-config.variation*(.5+.5*Math.cos(55*i+13*j+i*j))
      cut(panel,limit,([a,b,c,d])=>{
        const g=config.gap*(lite?1.2:.5)
        if(Math.min(b-a,d-c)<2*g+.006)return
        const patch=[a+g,b-g,c+g,d-g]
        surface(skin,patch,recess,config.bevel,tone)
      })
    }
  }
  return build()
}
