// Patio Sur • seats and shade. Heights at the paver datum.
// Jacaranda crowns use paired leaflets and lavender racemes on a forked
// scaffold. The compact levels preserve the spread and the first forks.
import * as T from 'three'
import {group,box,cyl,mesh,finish,m,seed} from './street-kit.mjs'
import {lathe} from './villa-kit.mjs'

const {sin,cos,PI}=Math
const tau=2*PI
const bark=finish('Gnarled wood',0x735341,.83,0,'walnut')
const iron=finish('Enamelled cast frame',0x285051,.41,.42)
const clay=finish('Sunset oxide concrete',0xb36243,.72,0,'concrete')
const teak=finish('Quartered teak',0xb97644,.52,0,'oak')
const limestone=finish('Honey coping',0xdbc7a5,.83,0,'stone')
const green=[0x274e38,0x366a41,0x4a7c44,0x739452,0x96a948,0x9eaf5c].map((c,i)=>
  finish('Fern leaf '+i,c,.76,0,null,{side:T.DoubleSide}))
const blooms=[0x8058ab,0x9969ca,0xd7aaf3].map((c,i)=>
  finish('Jacaranda trumpets '+i,c,.71,0,null,{side:T.DoubleSide}))
const soil=finish('Black mulch',0x45372c,.97)
const point=(x,y,z)=>new T.Vector3(x,y,z)
const polar=(a,r,h=0)=>point(r*cos(a),h,r*sin(a))

// Local indexed grids keep adjacent leaf lobes and branch rings smooth.
function flora(parent){
  const sheets=new Map()
  function sheet(mat,verts,faces){
    if(!sheets.has(mat))sheets.set(mat,{p:[],f:[]})
    const {p,f}=sheets.get(mat),start=p.length/3
    for(const v of verts)p.push(v.x,v.y,v.z)
    for(const i of faces)f.push(i+start)
  }
  function branch(points,radii,n){
    const p=[],f=[]
    let side=point(0,0,1)
    points.forEach((v,k)=>{
      const delta=points[Math.min(k+1,points.length-1)].clone().sub(points[Math.max(0,k-1)]).normalize()
      const a=side.clone().cross(delta).normalize()
      side=delta.clone().cross(a).normalize()
      for(let i=0;i<n;i++){
        const u=i*tau/n,r=radii[k]
        p.push(v.clone().addScaledVector(a,r*cos(u)).addScaledVector(side,r*sin(u)))
        if(k){
          const x=n*k+i,y=n*k+(i+1)%n
          f.push(x-n,y-n,y,x-n,y,x)
        }
      }
    })
    sheet(bark,p,f)
  }
  function flush(){
    for(const [mat,{p,f}] of sheets){
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
      geo.setIndex(f)
      geo.computeVertexNormals()
      mesh(parent,mat,geo)
    }
  }
  return {sheet,branch,flush}
}

function flower(sheet,tip,angle,h){
  const verts=[tip],faces=[]
  for(let j=0;j<5;j++){
    const a=angle+j*2.4
    const at=tip.clone().add(polar(a,(.085+.052*sin(j+angle))*h,(.083+.052*j)*h))
    const l=at.clone().add(polar(a-.48,.095*h,.075*h))
    const r=at.clone().add(polar(a+.48,.095*h,.075*h))
    const top=at.clone().add(polar(a,.047*h,.146*h))
    const i=verts.length
    verts.push(l,r,top)
    faces.push(0,i,i+2,0,i+2,i+1,i,i+1,i+2)
  }
  sheet(blooms[Math.floor(angle*9)%3],verts,faces)
}

function canopy(root,lite){
  const far=lite==='distant'
  const {sheet,branch,flush}=flora(root)
  const spine=[point(0,.243,0),point(-.013,.61,.041),point(.026,1.49,.073),
    point(-.052,2.29,.131),point(.136,2.88,.079),point(.078,3.54,-.083),point(.012,4.21,-.017)]
  branch(spine,[.21,.149,.118,.101,.09,.061,.026],far?3:lite?5:9)
  const rng=seed(90588)
  function leaflet(tip,a,size,tone,lift){
    const right=polar(a+PI/2,size*.297,.024)
    const local=(r,h,s=0)=>tip.clone().add(polar(a,r*size,h*size+r*lift)).addScaledVector(right,s)
    const end=local(1,-.11)
    if(lite){
      sheet(green[tone],[tip,local(.57,.164,-1.13),end,local(.57,.164,1.13)],[0,1,2,0,2,3])
      return
    }
    // Fronds fold over their midrib. Each side has three distinct lobes.
    const p=[tip,local(.53,.181),end]
    for(const s of [-1,1]){
      p.push(local(.31,.084,s*.94),local(.39,.128,s*.34),local(.57,.114,s*1.08),
        local(.64,.137,s*.37),local(.82,.025,s*.89))
    }
    sheet(green[tone],p,[0,3,1,3,4,1,4,5,1,5,6,1,6,7,1,7,2,1,
      0,1,8,8,1,9,9,1,10,10,1,11,11,1,12,12,1,2])
  }
  for(let i=0;i<11;i++){
    const a=2.39996*i+.49,t=i/10,r=(1.31+.24*rng())*(1-.74*t*t)
    const base=spine[2+Math.floor(3.61*t)]
    const shoulder=polar(a+.18,.39*r,base.y+.538)
    const fork=polar(a,r*.76,2.51+1.76*t+.12*rng())
    const tip=polar(a-.09,r,2.81+1.84*t+.28*rng())
    if(!far)branch([base,shoulder,fork,tip],[.076,.058,.037,.014],lite?3:5)
    else branch([base,fork,tip],[.069,.039,.018],3)
    for(let j=-1;j<=1;j++){
      const pivot=j===0?tip:fork.clone().add(polar(a+1.29*j,.602,.416+.21*rng()))
      const phase=a+.77*j+.13
      const scale=.77+rng()*.23
      if(j!==0&&!far)branch([fork,pivot],[.031,.01],lite?3:4)
      if(far&&j!==0)continue
      const total=far?7:lite?6:7
      for(let k=0;k<total;k++){
        const len=(.744+.176*sin(k*1.81+i))*scale
        const tone=Math.min(5,Math.floor(1.85*t)+(i+2*j+7+k)%5)
        const angle=phase+k*tau/total
        const rise=.046+.28*cos(k*1.79+i)
        leaflet(pivot,angle,len,tone,rise)
        // Racemes emerge from the outermost leaf axils, extending just
        // beyond the spread of the green crown.
        if(k===0&&!far){
          const axis=pivot.clone().add(polar(angle,len,rise-.11*len))
          if(!lite)flower(sheet,axis,angle+tau,scale*.884)
          else sheet(blooms[(i+j+3)%3],[axis,axis.clone().add(polar(angle+.7,.24,.195)),
            axis.clone().add(polar(angle-.71,.24,.206)),axis.clone().add(polar(angle+.2,.076,.32))],[0,1,2,0,2,3])
        }
      }
      if(!lite&&(i+j)%3!==0)flower(sheet,pivot,phase+tau,scale*1.77)
      if(lite&&j===0){
        sheet(blooms[i%3],[pivot,pivot.clone().add(polar(a,.35,.31)),pivot.clone().add(polar(a+1.82,.306,.22)),
          pivot.clone().add(polar(a+3.84,.34,.34))],[0,1,2,0,2,3,0,3,1])
      }
    }
  }
  flush()
}

// Each timber slat follows the ring with a narrow drainage joint.
// The integrated seat wraps 230° around the trunk, facing +Z.
function ringSeat(g,lite){
  const far=lite==='distant'
  const n=far?10:lite?14:24
  lathe(g,clay,0,0,0,far?[[.936,0],[.936,.416],[0,.416]]:
    [[.841,0],[.841,.057],[.933,.086],[.933,.426],[.864,.416],[.864,.321]],n)
  if(!far)lathe(g,soil,0,0,0,[[.867,.335],[0,.335]],n)
  if(!lite){
    lathe(g,iron,0,0,0,[[.935,.104],[.935,.136]],n)
    lathe(g,limestone,0,0,0,[[.967,.389],[.967,.434],[.849,.434],[.849,.389]],n)
  }
  const seats=far?6:lite?9:21
  for(let i=0;i<seats;i++){
    const a=((i+.5)/seats-.5)*4.015
    const u=group(g,'Seat',0,0,0,a)
    const d=4.015/seats
    if(!far&&i%3===1){
      box(u,iron,0,.211,1.263,.063,.4,.084)
      if(!lite){
        box(u,iron,0,.409,1.124,.069,.049,.513)
        box(u,iron,0,.015,1.263,.132,.03,.162)
      }
    }
    // A pair of end sections makes a tapered solid with radial sides.
    const p=[],f=[]
    for(const s of [-1,1]){
      for(const [r,y] of [[.905,.412],[1.427,.423],[1.427,.472],[.958,.472]]){
        p.push(r*sin(s*(d-.013)/2),y,r*cos(d/2))
      }
    }
    f.push(0,1,2,0,2,3,4,6,5,4,7,6)
    for(let j=0;j<4;j++){
      const k=(j+1)%4
      f.push(j,j+4,k+4,j,k+4,k)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
    geo.setIndex(f)
    const board=geo.toNonIndexed()
    board.computeVertexNormals()
    mesh(u,teak,board)
  }
  if(far)return
  const {sheet,flush}=flora(g)
  for(let j=0;j<19;j++){
    const a=2.4*j,v=polar(a,.617,.332)
    for(let k=0;k<(lite?1:6);k++){
      const b=a+k*2.4
      const arm=(r,h,s=0)=>v.clone().add(polar(b,r,h)).add(polar(b+PI/2,s))
      sheet(green[(j+k)%4+1],[v,arm(.162,.257,-.056),arm(.32,.199+.11*cos(k*3)),arm(.162,.257,.056)],
        [0,1,2,0,2,3])
    }
  }
  flush()
}
export function jacaranda(root,lite=false){
  canopy(group(root,'Branch structure and bloom'),lite)
  ringSeat(group(root,'Arc seat and tree pit'),lite)
}

// A low garden with clipped corners, a seated front and two bolt-on
// end returns. The centre of the seat is 455 mm over the paving.
function rim(g,lite){
  const far=lite==='distant'
  const plan=[[-1.55,-.77],[-1.96,-.36],[-1.96,.36],[-1.55,.77],[1.55,.77],[1.96,.36],[1.96,-.36],[1.55,-.77]]
  function band(mat,u,y,v,h){
    const verts=[],faces=[]
    for(let i=0;i<8;i++){
      const j=(i+1)%8,k=verts.length/3
      for(const [t,f,b] of [[i,u,y],[j,u,y],[j,v,h],[i,v,h]])verts.push(plan[t][0]*f,b,plan[t][1]*f)
      faces.push(k,k+1,k+2,k,k+2,k+3)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
    geo.setIndex(faces)
    geo.computeVertexNormals()
    mesh(g,mat,geo)
  }
  if(!lite){
    band(iron,.955,0,.955,.093)
    band(iron,.955,.093,1,.093)
    band(clay,1,.093,1,.603)
    band(limestone,1,.603,1.008,.638)
    band(limestone,1.008,.638,1.008,.688)
    band(limestone,1.008,.688,.89,.688)
    band(iron,.89,.688,.89,.577)
    band(clay,1,.142,1.002,.154)
  } else {
    band(clay,1,0,1,.62)
    band(limestone,1,.62,.89,.676)
    band(limestone,.89,.676,.89,.58)
  }
  const top=new T.BufferGeometry()
  top.setAttribute('position',new T.Float32BufferAttribute(plan.flatMap(([x,z])=>[x*.899,.584,z*.899]),3))
  top.setIndex([0,1,2,0,2,3,0,3,4,0,4,5,0,5,6,0,6,7])
  top.computeVertexNormals()
  mesh(g,soil,top)
  for(const x of [-1.194,1.194]){
    box(g,iron,x,.208,1.079,.071,.416,.093)
    if(lite)continue
    box(g,iron,x,.021,1.079,.144,.042,.211)
    box(g,iron,x,.392,1.005,.081,.046,.485)
    box(g,iron,x,.558,.797,.065,.316,.053)
    box(g,iron,x,.656,1.016,.065,.054,.492)
    box(g,teak,x,.693,1.016,.073,.024,.476,.007)
    box(g,iron,x,.556,1.218,.066,.182,.052)
  }
  if(far)box(g,teak,0,.435,1.019,3,.066,.48)
  else for(let j=0;j<(lite?3:7);j++){
    const l=.47/(lite?3:7)
    box(g,teak,0,.438,.782+l*(j+.5),3.01,.055,l-.008)
  }
  if(!lite)for(let j=0;j<3;j++){
    const y=.515+j*.068
    box(g,teak,0,y,.804-.006*j,2.297,.058,.039).rotation.x=-.095
  }
}

export function bed(root,lite=false){
  const far=lite==='distant'
  rim(group(root,'Clipped masonry and iroko'),lite)
  const {sheet,flush}=flora(group(root,'Agave and torch lilies'))
  const rng=seed(190914)
  function plant(x,z,s,j){
    const n=far?5:lite?9:18
    for(let i=0;i<n;i++){
      const t=i/n,a=j+i*2.4
      const v=point(x,.575,z),m=green[1+Math.floor(4*rng())]
      const at=(r,h,d=0)=>v.clone().add(polar(a,r*s,h*s)).add(polar(a+PI/2,d*s))
      const t1=.57-.37*t,h=.27+.597*t
      const l=at(t1*.66,h*.66+.101,-.083),r=at(t1*.66,h*.66+.101,.083)
      const p=at(t1,h)
      if(lite)sheet(m,[v,l,p,r],[0,1,2,0,2,3])
      else sheet(m,[v,at(t1*.21,h*.39,-.043),l,p,r,at(t1*.21,h*.39,.043),at(t1*.6,h*.69+.112)],
        [0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6])
    }
  }
  for(let i=0;i<6;i++)for(const side of [-1,1]){
    const x=(i-2.5)*.504,z=side*.259
    plant(x,z,.74+.41*sin(1.08*i+side*2.69)**2,i+side*2)
    if(far||i%2===0&&side<0)continue
    const h=.711+.32*rng(),a=rng()*tau
    const b=point(x,.584,z),tip=b.clone().add(polar(a,.166,h))
    sheet(green[1],[b,tip,tip.clone().add(point(.016,0,0)),b.clone().add(point(.016,0,0))],[0,1,2,0,2,3])
    if(lite)sheet(clay,[tip,tip.clone().add(point(.091,.163,.019)),tip.clone().add(point(-.078,.191,.042))],[0,1,2])
    else for(let k=0;k<7;k++){
      const u=k*2.4,a=tip.clone().add(point(0,.027*k-.059,0))
      const v=a.clone().add(polar(u,.071,.064))
      const left=v.clone().add(polar(u+.63,.052,.021)),right=v.clone().add(polar(u-.63,.052,.021))
      sheet(k<5?clay:m.yellow,[a,left,right,v],[0,1,2,0,3,1,0,2,3])
    }
  }
  flush()
}
