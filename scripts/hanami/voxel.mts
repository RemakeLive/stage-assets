import {must,type XYZ} from '../../sdk/shared/types.mjs'
import type {Seed} from './types.mjs'
// CC0 · stepped trees, original procedural pixel tiles. Each tree lives
// on a cubic lattice with y=0 at the soil and the stem rooted on x=z=0.
import * as T from 'three'
import {noise} from './voxel-tiles.mjs'
export {tiles} from './voxel-tiles.mjs'
const clamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n))
const tau=Math.PI*2
// Unit face descriptors. The first corner is at the local origin of
// u,v on that face; the cross product of u,v is always the face normal.
const faces:[XYZ,XYZ,XYZ,XYZ][]=[
  [[ 1,0,0],[1,0,1],[0,0,-1],[0,1,0]],
  [[-1,0,0],[0,0,0],[0,0, 1],[0,1,0]],
  [[0, 1,0],[0,1,1],[1,0,0],[0,0,-1]],
  [[0,-1,0],[0,0,0],[1,0,0],[0,0, 1]],
  [[0,0, 1],[0,0,1],[ 1,0,0],[0,1,0]],
  [[0,0,-1],[1,0,0],[-1,0,0],[0,1,0]],
]
const key=(x:number,y:number,z:number)=>x+128*y+16384*z
const corners=[[0,0],[1,0],[1,1],[0,1]]
const polar=([x,,z]:number[],radius:number,angle:number,y:number)=>[x+radius*Math.cos(angle),y,z+radius*Math.sin(angle)]

export function voxel(root:T.Group,{species='sakura',seed=8,height=6,branching=1,season='spring',
  color=null,fullness=1,lite=false,sites,outward}:Seed={}){
  const pine=species==='pine',oak=species==='oak'
  if(!pine&&!oak&&species!=='sakura')throw Error('Unknown voxel species: '+species)
  if(!Number.isFinite(height)||height<=0)throw Error('Tree height must be positive')
  const flower=!oak&&!pine&&season==='spring'
  const snow=season==='winter'
  const size=pine?32:oak?26:24
  const rows=Math.round(size*(lite?.72:1)*clamp(height/5,.68,1))
  const unit=height/rows
  const level=rows-1
  const cells=new Map<number,{x:number;y:number;z:number;wood:boolean}>()
  let cursor=0
  const sample=()=>noise(cursor++,739,21,seed)
  const range=(a:number,b:number)=>a+sample()*(b-a)
  const turn=sample()*tau
  const crown=clamp(fullness,.55,1.42)**.67
  const forks=clamp(branching,.5,1.45)
  const pivot=[0,0,0]
  const round=([x,y,z]:number[]):XYZ=>[Math.round(x),Math.round(y),Math.round(z)]
  function set(x:number,y:number,z:number,wood=false){
    if(y<0||y>level)return
    const id=key(x,y,z)
    if(!cells.has(id)||wood)cells.set(id,{x,y,z,wood})
  }

  // Walk one coordinate at a time in the order that the beam crosses
  // lattice boundaries. This leaves no corner-only joints between blocks.
  function beam(a:number[],b:number[],thick=0,end=0){
    const p=round(a),q=round(b)
    const diff=p.map((n,i)=>q[i]-n),events=[]
    for(let axis=0;axis<3;axis++){
      const d=Math.abs(diff[axis])
      for(let j=0;j<d;j++)events.push([(j+.5)/d,axis])
    }
    events.sort((a,b)=>a[0]-b[0])
    const grow=(t:number)=>{
      set(...p,true)
      const radius=thick*(1-t)+end*t
      if(radius<(rows<18?1.25:.94))return
      for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++){
        if(Math.hypot(x,z)<radius+.07)set(p[0]+x,p[1],p[2]+z,true)
      }
    }
    grow(0)
    for(const [t,i] of events){
      p[i]+=Math.sign(diff[i])
      grow(t)
    }
  }

  function tuft(p:number[],rx:number,ry:number,rz:number,tilt=0){
    const [x,y,z]=p
    const c=Math.cos(tilt),s=Math.sin(tilt)
    const r=Math.max(rx,rz)+1
    for(let i=Math.floor(x-r);i<=x+r;i++)for(let j=Math.floor(z-r);j<=z+r;j++){
      const a=i-x,b=j-z
      const d=((c*a+s*b)/rx)**2+((c*b-s*a)/rz)**2
      if(d>1.32)continue
      for(let k=Math.max(1,Math.floor(y-ry-1));k<=Math.min(level,y+ry+1);k++){
        const w=noise(i>>1,k>>1,j>>1,seed)*.32+noise(i,k,j,seed)*.25
        if(d+((k-y)/ry)**2<.725+w)set(i,k,j)
      }
    }
    set(...round(p))
  }
  const rootCount=pine?5:7
  for(let i=0;i<rootCount;i++){
    const angle=turn+tau*i/rootCount+range(-.25,.25)
    const length=range(.09,.175)*rows
    const start=polar(pivot,length*.4,angle,rows*.048)
    beam([0,rows*.126,0],start,1.25,.72)
    beam(start,polar(pivot,length,angle+range(-.38,.38),0))
  }

  if(pine){
    const tip=polar(pivot,rows*range(.01,.054),turn,level-1)
    const leader=(y:number)=>[tip[0]*y/level,y,tip[2]*y/level]
    beam(pivot,tip,1.19,.48)
    for(let y=Math.floor(level*.29);y<level;y+=2)tuft(leader(y),1.42,1.9,1.42)
    const layers=lite?4:6
    for(let i=0;i<layers;i++){
      const t=i/layers
      const y=level*(.264+t*.706)
      const base=leader(y)
      const radius=rows*(.238-.187*t)*crown
      const count=Math.round((7-3*t)*forks)
      const azimuth=turn+i*2.4
      for(let j=0;j<count;j++){
        const angle=azimuth+tau*j/count+range(-.15,.15)
        const length=radius*range(.77,1.18)
        const start=polar(base,.49*length,angle,y-.06*length)
        const end=polar(base,length,angle+range(-.17,.17),y-.32*length)
        beam(base,start)
        beam(start,polar(base,length*.68,angle,y-.17*length))
        tuft([start[0],start[1]+.61,start[2]],length*.58+.78,1.07+.071*radius,.77+.21*length,angle)
        tuft(end,length*.29+.94,1.13,.89+.1*length,angle)
        if(!lite&&i<4&&j%2===0){
          const spray=polar(start,length*.49,angle+(j%2?.76:-.76),end[1]+.4)
          tuft(spray,length*.4+.88,1.04,1.13,angle)
        }
      }
    }
    tuft(tip,1.35,1.4,1.35)
    set(Math.round(tip[0]),level,Math.round(tip[2]))
  }else{
    const elbow=polar(pivot,range(.032,.074)*rows,turn,.193*level)
    const fork=polar(elbow,range(.03,.076)*rows,turn+range(.4,1.73),level*(oak?.405:.337))
    const tip=polar(fork,range(.036,.126)*rows,turn+2.7,level*(oak?.84:.865))
    beam(pivot,elbow,1.62,rows<18?1.02:1.34)
    beam(elbow,fork,rows<18?1.15:1.34,1.06)
    beam(fork,tip,1.1,.45)
    const count=Math.max(4,Math.round((oak?9:8)*forks))
    const span=level*(oak?.385:.454)
    for(let i=0;i<count;i++){
      const a=turn+2.4*i+range(-.29,.29)
      const t=i/count
      const from=fork.map((v,j)=>v+(tip[j]-v)*t*.66)
      const reach=span*range(.8,1.22)*(1-.39*t)
      const y=level*((oak?.506:.471)+t*.35+range(-.042,.044))
      const joint=polar(from,reach*.45,a+range(-.29,.29),y-level*range(.04,.082))
      const end=polar(from,reach,a,y)
      beam(from,joint,oak&&i<4?1.04:.85,.62)
      beam(joint,end)
      const size=level*range(.12,.159)*crown
      const tuftHeight=size*(oak?.925:.49)
      tuft([end[0],y+tuftHeight*.43,end[2]],size*1.1,tuftHeight,size,a)
      const hand=i%2?-1:1
      for(const side of [hand,-hand]){
        const branch=polar(joint,reach*range(.37,.69),a+side*range(.67,1.25),
          y+range(.02,.11)*level)
        beam(joint,branch)
        tuft(branch,size*(oak?1.13:1.06),tuftHeight,size*.85,a+side*.82)
      }
      if(!oak){
        // Draped blossom tips under the outer sprays.
        for(let j=0;j<3;j++){
          const curtain=polar(end,size*range(.28,.88),a+range(-1.35,1.35),y-.55*tuftHeight)
          tuft(curtain,1.1,range(1.1,2.38)*crown,1.16,a)
        }
      }
    }
    const apex=[Math.round(tip[0]),level-1,Math.round(tip[2])]
    beam(tip,[apex[0],level-2,apex[2]])
    tuft(tip,level*.178*crown,level*.125,level*.17*crown,turn)
    tuft(apex,level*.113*crown,1.29,level*.106*crown,turn)
    set(apex[0],level,apex[2])
  }

  // Keep only the component attached to the stem, including snowy tips.
  const queue=[0],connected=new Set(queue)
  for(let i=0;i<queue.length;i++)for(const d of [-1,1,-128,128,-16384,16384]){
    const next=queue[i]+d
    if(cells.has(next)&&!connected.has(next)){
      connected.add(next)
      queue.push(next)
    }
  }
  // Expose every occupied crown cell and close the wood underneath it.
  if(sites)for(const id of queue){
    const {x,y,z,wood}=must(cells.get(id),'tree cell')
    if(!wood){
      if(outward){
        // Test all occupied cells, including permanent wood and earlier sites.
        // Point small seasonal organs out of an exposed face.
        const free=faces.map(([normal])=>normal).filter(n=>!cells.has(id+key(...n)))
        const score=([a,b,c]:XYZ)=>a*x+c*z-.75*b
        outward.push(free.sort((a,b)=>score(b)-score(a))[0]??null)
      }
      sites.push([0,x*unit,(y+.5)*unit,z*unit,0,unit,0])
      connected.delete(id)
    }
  }
  const batches=new Map<string,Record<'position'|'normal'|'uv'|'color'|'indices',number[]>>()
  const tint=new T.Color(color??(flower?0xffffff:pine?0x83b698:
    season==='autumn'?0xf48e41:snow?0x82bcb5:oak?0x9fc46f:0x9ed770))
  const bark=new T.Color(pine?0xa36a50:oak?0xa17354:0x965d64)
  const cut=new T.Color(pine?0xffd9a2:0xe5ac82)
  const ice=new T.Color(0xf5ffff)
  const shadow=new T.Color(flower?0xff7ab6:season==='autumn'&&!pine?0xc6371d:0x327467)
  const paint=new T.Color()
  for(const id of queue){
    const {x,y,z,wood:branch}=must(cells.get(id),'tree cell')
    if(sites&&!branch)continue
    const wood=branch&&(!pine||y<level*.65||!!sites)
    const p=[x,y,z]
    const variation=noise(x>>1,y>>1,z>>1,seed)
    const height=y/level
    for(const [normal,origin,u,v] of faces){
      const next=id+key(...normal)
      if(connected.has(next))continue
      const cap=wood&&normal[1]<0
      const frost=snow&&!wood&&normal[1]>=0&&!connected.has(id+128)
      const kind=wood?(cap?'rings':'bark'):frost?'snow':flower?'blossom':pine?'pine':'leaf'
      if(!batches.has(kind))batches.set(kind,{position:[],normal:[],uv:[],color:[],indices:[]})
      const mesh=must(batches.get(kind),kind)
      const index=mesh.position.length/3
      if(wood)paint.copy(cap?cut:bark).multiplyScalar(.8+.2*variation)
      else if(frost)paint.copy(ice)
      else paint.copy(tint).lerp(shadow,(1-height)*.62+variation*.22)
      const shade=wood?(height<.25?1:.78):clamp(.61+.43*height+.13*noise(x,y,z,seed),.54,1)
      const su=key(...u),sv=key(...v)
      const brightness=[]
      for(const [a,b] of corners){
        const du=a?su:-su,dv=b?sv:-sv
        const A=+connected.has(next+du),B=+connected.has(next+dv)
        const occlusion=A&&B?3:A+B+(+connected.has(next+du+dv))
        const ao=shade*(1-.145*occlusion)
        brightness.push(ao)
        mesh.color.push(Math.round(paint.r*255*ao),Math.round(paint.g*255*ao),Math.round(paint.b*255*ao))
        mesh.normal.push(...normal)
        for(let k=0;k<3;k++){
          const coord=p[k]+origin[k]+a*u[k]+b*v[k]
          mesh.position.push((coord-(k===1?0:.5))*unit)
        }
        const dot=(axis:XYZ)=>axis[0]*x+axis[1]*y+axis[2]*z
        const repeat=wood?2:4
        mesh.uv.push((dot(u)+a)/repeat,(dot(v)+b)/repeat)
      }
      // Interpolate across the dimmer diagonal for crisper corner AO.
      const split=brightness[0]+brightness[2]>brightness[1]+brightness[3]
      for(const i of split?[0,1,3,1,2,3]:[0,1,2,0,2,3])mesh.indices.push(index+i)
    }
  }
  for(const [name,data] of batches){
    const material=new T.MeshStandardMaterial({vertexColors:true,roughness:name==='bark'?.92:.78})
    material.name='Pixel '+species+' '+name
    material.userData.tile='hanami-pixel-'+name
    const geo=new T.BufferGeometry()
    for(const key of ['position','normal','uv'] as const)
      geo.setAttribute(key,new T.Float32BufferAttribute(data[key],key==='uv'?2:3))
    geo.setAttribute('color',new T.Uint8BufferAttribute(data.color,3,true))
    geo.setIndex(data.indices)
    const mesh=new T.Mesh(geo,material)
    mesh.name=material.name
    root.add(mesh)
  }
}
