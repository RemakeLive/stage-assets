import type {Seed} from './types.mjs'
type V=T.Vector3
// Hanami • original CC0 procedural trees. Coordinates below are in a six
// metre nursery frame. All authored UVs travel with the branch, never a box.
import * as T from 'three'
import {stream} from './natural-tiles.mjs'
export {tiles} from './natural-tiles.mjs'

const {cos,sin,round,min,max,PI}=Math,TAU=2*PI
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const up=vec(0,1),polar=(a:number,r:number,y=0)=>vec(cos(a)*r,y,sin(a)*r)
const move=(p:V,a:number,r:number,y=0)=>p.clone().add(polar(a,r,y))
const along=(p:V,v:V,k=1)=>p.clone().addScaledVector(v,k)
const mix=(p:V,q:V,t:number)=>p.clone().lerp(q,t)
const normalizeColor=(color:T.ColorRepresentation,f:number)=>new T.Color(color).multiplyScalar(f)
const clamp=(x:number)=>max(0,min(x,1))

class Part{
  material:T.MeshStandardMaterial
  p:number[];n:number[];c:number[];uv:number[];index:number[]
  readonly name:string
  constructor(name:string,tile?:string,alphaTest=0){
    this.name=name
    this.material=new T.MeshStandardMaterial({
      name,vertexColors:true,roughness:alphaTest?.79:.89,alphaTest,side:tile&&!alphaTest?T.FrontSide:T.DoubleSide,
    })
    if(tile)this.material.userData.tile=tile
    this.p=[];this.n=[];this.c=[];this.uv=[];this.index=[]
  }
  vertex(p:V,n:V,u:number,v:number,c:T.Color){
    this.p.push(p.x,p.y,p.z)
    this.n.push(n.x,n.y,n.z)
    this.uv.push(u,v)
    this.c.push(round(clamp(c.r)*255),round(clamp(c.g)*255),round(clamp(c.b)*255))
    return this.p.length/3-1
  }
  quad(a:number,b:number,c:number,d:number){this.index.push(a,b,c,a,c,d)}
  emit(root:T.Group,scale:number,base:number){
    if(!this.p.length)return
    const geo=new T.BufferGeometry()
    for(let i=0;i<this.p.length;i++)this.p[i]=(this.p[i]-(i%3===1?base:0))*scale
    geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    geo.setAttribute('normal',new T.Float32BufferAttribute(this.n,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    geo.setAttribute('color',new T.Uint8BufferAttribute(this.c,3,true))
    geo.setIndex(this.index)
    const mesh=new T.Mesh(geo,this.material)
    mesh.name=this.name
    root.add(mesh)
  }
}

export function natural(root:T.Group,{
  species='sakura',seed=8,height=6,branching=1,season='spring',
  color=null,fullness=1,lite=false,sites,
}:Seed={}){
  if(!['sakura','pine','oak'].includes(species))throw Error('Unknown species '+species)
  const pine=species==='pine',oak=species==='oak',cherry=species==='sakura'
  const bloom=cherry&&season==='spring'
  const bare=!pine&&season==='winter'
  const autumn=season==='autumn'
  const timber=new Part('Sapwood and root flare',cherry?'hanamiCherryBark':'hanamiFurrows')
  const leaves=new Part(bloom?'Yoshino sprays':pine?'Needle sprays':'Sunlit leaves',
    pine?'hanamiPine':oak?'hanamiOak':bloom?'hanamiBloom':'hanamiLeaf',pine?.31:bloom?.37:.4)
  const petals=new Part('Five-petal blossom')
  const wood=cherry?0x74504c:pine?0x935d3b:0x836850
  const topColor=color??(bloom?0xffcbdd:pine?season==='winter'?0x628b88:0x6aa77a:
    autumn?(oak?0xed912d:0xe76839):season==='spring'?0x96bc52:0x75a74b)
  // Small indirect-light term for the thin, translucent blooms.
  if(bloom)leaves.material.emissive.copy(normalizeColor(topColor,.072))
  const trunkRadius=oak?.315:pine?.136:.224
  const ratio=max(.25,min(2.5,branching))
  const density=max(0,min(2.5,fullness))
  const rng=stream(seed)
  const rotation=rng()*TAU
  const radii=(r:number,factors:number[])=>factors.map(x=>x*r)

  // Parallel transport the ring normal along a crooked branch. Duplicate
  // the UV seam but smooth its normals. Flares taper into the lateral roots.
  function tube(points:V[],widths:number[],sides:number,lobes=0){
    // Extra curved growth between load-bearing knots. Keep each joint
    // so that light and detailed limbs meet in the same place.
    if(!lite&&(sides>=10||sides===6&&points.length===4&&!pine)){
      const curve=new T.CatmullRomCurve3(points)
      const steps=sides>=10?3:2
      points=curve.getPoints((points.length-1)*steps)
      widths=points.map((_,i)=>i%steps===0?widths[i/steps]:
        T.MathUtils.lerp(widths[Math.floor(i/steps)],widths[Math.ceil(i/steps)],(i%steps)/steps))
    }
    let axis=vec(1),distance=0,previous=0
    const repeats=max(1,round(widths[0]*TAU/.48))
    for(let k=0;k<points.length;k++){
      const p=points[k],r=widths[k],last=k===points.length-1
      const start=points[max(k-1,0)],end=points[min(k+1,points.length-1)]
      const tangent=end.clone().sub(start).normalize()
      if(k===0&&Math.abs(tangent.x)>.94)axis=vec(0,0,1)
      if(k>0)distance+=p.distanceTo(points[k-1])
      axis.addScaledVector(tangent,-axis.dot(tangent)).normalize()
      const side=tangent.clone().cross(axis)
      const slope=(widths[max(0,k-1)]-widths[min(k+1,widths.length-1)])/max(.02,start.distanceTo(end))
      const first=timber.p.length/3
      for(let j=0;j<=sides;j++){
        const a=TAU*j/sides
        const warp=.045*sin(a*3+distance*3)+.036*sin(a*5+distance)
        const flare=lobes?max(0,1-p.y/.92):0
        const flute=cos((a+rotation)*lobes)
        const radial=axis.clone().multiplyScalar(cos(a)).addScaledVector(side,sin(a))
        const pos=along(p,radial,r*(1+warp+flare*.21*flute))
        if(lobes&&k===0)pos.y=-.055
        const normal=radial.addScaledVector(tangent,slope).normalize()
        const tint=normalizeColor(wood,.9+warp+flare*(.26*flute-.17)+.14*normal.y)
        if(flare>0)tint.lerp(new T.Color(0x747541),flare*.55*max(0,.3+normal.z))
        const at=timber.vertex(pos,normal,j/sides*repeats,1-distance/.68,tint)
        if(j>0&&k>0)timber.quad(previous+j-1,previous+j,at,at-1)
      }
      previous=first
      if(last){
        const center=timber.vertex(p,tangent,.5,.5,new T.Color(wood))
        for(let j=0;j<sides;j++)timber.index.push(center,first+j,first+j+1)
      }
    }
    return (t:number)=>{
      const i=t*(points.length-1)
      return mix(points[Math.floor(i)],points[Math.ceil(i)],i%1)
    }
  }

  function roots(){
    const count=pine?5:7
    for(let i=0;i<count;i++){
      const a=rotation+TAU*i/count,b=a+(rng()-.5)*.69
      const length=trunkRadius*(1.84+1.41*rng()),r=trunkRadius*(.37+.16*rng())
      const points=[polar(a,trunkRadius*.62,r*2.6),polar(a,length*.42,r*.67),
        polar(b,length*.69,r*.18),polar(b+.085,length,-.035)]
      tube(points,radii(r,[1,.88,.42,.07]),lite?5:8)
      if(!lite)tube([points[1],move(points[1],b+.67,length*.21,.008-points[1].y),
        move(points[1],b+.84,length*.45,-.026-points[1].y)],radii(r,[.43,.22,.042]),5)
    }
  }

  // Tilt singles around a twig rather than placing camera-facing crosses.
  // The three columns define a convex midrib with two independently lit wings.
  function spray(p:V,direction:V,length:number,turn:number,tile:number,tint:T.Color,spread:number){
    const side=direction.clone().cross(up).normalize().applyAxisAngle(direction,turn)
    const normal=side.clone().cross(direction).normalize()
    const ox=(tile%2)*.5,oy=tile<2?0:.5
    const width=spread*length
    const count=lite?1:2
    for(let j=0;j<=count;j++){
      const x=2*j/count-1
      for(let i=0;i<=count;i++){
        const t=i/count
        const n=normal.clone().addScaledVector(side,x*.87).addScaledVector(direction,t-.48).normalize()
        const v=along(p,direction,length*(t-.035+.03*x))
        v.addScaledVector(side,x*width*(.44+.1*t))
        if(!lite)v.addScaledVector(normal,length*(t*(1-t)*.46-.235*x*x))
        const shade=tint.clone().multiplyScalar(.78+.34*t)
        const at=leaves.vertex(v,n,ox+.004+.492*j/count,oy+.496-.492*t,shade)
        if(j&&i)leaves.quad(at-count-2,at-1,at,at-count-1)
      }
    }
  }

  // Separate cupped flowers punctuate the tips of the foreground sprays.
  // Their centres sit on real branch nodes and read from below the canopy.
  function rosette(p:V,a:number,r:()=>number){
    const axis=polar(a,1,r()*1.8-1.1).normalize()
    const side=polar(a+PI/2,1),other=axis.clone().cross(side)
    const radius=.028+.016*r()
    const base=normalizeColor(topColor,.84+r()*.15)
    const throat=base.clone().multiply(new T.Color(0xd06379))
    const edge=base.clone().lerp(new T.Color(0xfff5f0),.41)
    const start=r()*TAU
    const ring=(angle:number,d:number,h:number)=>{
      const u=radius*d*cos(angle),v=radius*d*sin(angle)
      const pt=along(p,side,u).addScaledVector(other,v).addScaledVector(axis,h*radius)
      return petals.vertex(pt,axis,.5+u,.5+v,h===0?throat:edge)
    }
    const center=ring(0,0,0)
    for(let i=0;i<5;i++){
      const b=start+i*TAU/5
      const j=ring(b-.57,.68,.33)
      ring(b-.21,1,.45)
      ring(b+.19,.99,.38)
      ring(b+.57,.72,.29)
      petals.index.push(center,j,j+1,center,j+1,j+2,center,j+2,j+3)
    }
    const stamen=new T.Color(0xffda76)
    const k=petals.vertex(along(p,axis,radius*.27),axis,.5,.5,stamen)
    for(let i=0;i<5;i++){
      const pt=along(p,side,radius*.21*cos(i*TAU/5)).addScaledVector(other,radius*.21*sin(i*TAU/5))
      petals.vertex(pt,axis,.5,.6,stamen)
    }
    for(let i=0;i<5;i++)petals.index.push(k,k+i+1,k+1+(i+1)%5)
  }

  // Seeds for the airier sprays never consume the structural random stream.
  // Matching hero and light trees share every fork and the same woody frame.
  const sockets:[V,number,number,number][]=[]
  function tuft(p:V,a:number,size:number,count:number,raise=0,source=rng){
    if(sites)sockets.push([p,a,size,raise])
    const r=stream(Math.floor(source()*0xffffffff))
    if(bare||density===0)return
    const hue=new T.Color(topColor)
    const variation=r()
    if(bloom)hue.lerp(new T.Color(0xfff1ef),.52*variation)
    else if(!color&&autumn&&!pine)hue.lerp(new T.Color(0xbf381a),.78*variation)
    else hue.r*=.81+.4*variation
    const sun=.63+.47*clamp(p.y/5.9)+.11*sin(a+.4)
    const total=round(count*density*(lite?.52:.83))
    for(let i=0;i<total;i++){
      const delta=(r()-.5)*(pine?2.5:4.9)
      const direction=polar(a+delta,1,raise+(r()-.36)*(pine?.92:2.07)).normalize()
      const tint=hue.clone().multiplyScalar((.73+.49*r())*sun)
      const length=size*(.69+.56*r())*(lite?1.35:1)
      const orient=(r()-.5)*(pine?1.94:TAU)
      spray(p,direction,length,orient,Math.floor(4*r()),tint,.84+.23*r())
      if(bloom&&!lite&&i===0&&r()<.48)rosette(along(p,direction,length*.92),a+delta,r)
    }
    if(!lite&&bloom&&r()<.84)rosette(p,a,r)
  }

  function conifer(){
    const levels=9,points=[vec(),vec(0,.22),vec(0,.91)]
    const tip=polar(rotation,.09)
    for(let k=0;k<levels;k++){
      const p=polar(rotation+k*1.74,.038,1.31+k*.54)
      points.push(p.addScaledVector(tip,k/levels))
    }
    points.push(tip.clone().setY(6.28))
    tube(points,radii(trunkRadius,[1.58,1.17,1,
      ...Array.from({length:levels},(_,i)=>.91-i*.085),.044]),lite?7:13,5)
    const width=(1.46+.59*rng())*min(1,ratio)
    for(let k=0;k<levels;k++){
      const radius=width*(1-.082*k)
      const branches=max(3,round((6-k*.19)*ratio))
      for(let j=0;j<branches;j++){
        const a=rotation+k*2.41+(j+.35*rng())*TAU/branches
        const p=points[k+3].clone()
        p.y+=.21*(rng()-.5)
        const len=radius*(.8+rng()*.3),drop=len*(.24*rng()+.17-.054*k)
        const q=move(p,a,.33*len,-.53*drop)
        const v=move(p,a+(rng()-.5)*.28,.72*len,-drop)
        const end=move(p,a+.02,len,-drop+.185)
        tube([p,q,v,end],radii(.025*len,[1,.69,.38,.065]),lite?4:6)
        for(let i=0;i<7;i++){
          const branch=i<4?mix(q,v,i*.25):mix(v,end,(i-4)/2)
          const b=a+(i===6?0:(i%2?-1:1)*(.64+rng()*.52))
          const length=(.16+.11*rng())*len+.054
          const terminal=move(branch,b,length,(rng()-.5)*.25+.052)
          tube([branch,terminal],[.013,.0025],lite?3:4)
          tuft(branch,b,.29+.11*len,4,.06)
          tuft(terminal,b,.22+.085*len,4,.04)
        }
      }
    }
    for(let j=0;j<7;j++)tuft(mix(points[points.length-2],points[points.length-1],j/6),rotation+2.4*j,.36,7,1.07)
  }

  function broadleaf(){
    const lean=.13+rng()*(oak?.24:.39),bend=rotation+(rng()-.5)*.7
    const points=[vec(),polar(bend,lean*.08,.26),polar(bend,lean*.39,.81),
      polar(bend,lean,1.45),polar(bend+.37,lean*1.27,1.92),
      polar(bend+.08,lean*1.63,2.66),polar(bend-.51,lean*1.51,3.09),
      polar(bend-.46,lean*1.9,3.88),polar(bend-.08,lean*2.08,4.36)]
    tube(points,radii(trunkRadius,[1.53,1.19,1,.92,.74,.54,.36,.18,.055]),lite?11:21,7)
    const width=oak?2.76+.52*rng():2.8+.84*rng()
    const number=max(6,round((oak?14:12)*ratio))
    // Horizontal reach tapers towards the leader. Staggered points let the
    // underside catch the light instead of drawing an even ring at each tier.
    for(let i=0;i<number;i++){
      const t=i/(number-1)
      const a=rotation+2.39996*i+(rng()-.5)*.62
      const origin=points[3+round(t*5)]
      const len=width*(.81+.34*rng())*(1-.7*t**2)
      const rise=(oak?1.23:1.05)+.68*rng()-.53*t
      const s=(rng()-.5)*.75
      const b=move(origin,a+s,.24*len,rise*(.38+rng()*.15))
      const c=move(origin,a-.12*s,.49*len,rise*.62)
      const d=move(origin,a+s*.24,.72*len,rise*(.57+rng()*.2))
      const end=move(origin,a+.08*s,len,rise)
      const r=trunkRadius*(.57-.39*t)
      const limb=tube([origin,b,c,d,end],radii(r,[1,.72,.59,.39,.089]),lite?6:10)

      // Short fruiting spurs hang below the long, open scaffold branches.
      const spur=stream(93251+seed*91+i)
      if(t<.68)for(const point of [b,c,d,end]){
        const turn=a+(spur()<.5?-1:1)*(.42+spur())
        const x=move(point,turn,.13+spur()*.13,.1-spur()*.12)
        const y=move(x,turn+.31,.1+spur()*.12,-.07-spur()*.125)
        tube([point,x,y],[.024,.013,.004],lite?3:5)
        tuft(point,turn+.8,.44,4,.37,spur)
        tuft(x,turn,.375,4,-.21,spur)
        tuft(y,turn,.39,5,-.42,spur)
      }
      const forks=max(4,round(6*Math.sqrt(ratio)))
      for(let j=0;j<forks;j++){
        const f=j/(forks-1)
        const p=limb(f<.5?.25+f*.5:f)
        const hand=j%2===0?1:-1
        const angle=a+hand*(.77+rng()*.69)
        const reach=(.56+rng()*.61)*(1-f*.33)
        const lift=(.38+rng()*.77)*(oak?1.12:.96)
        const q=move(p,angle-.26*hand,reach*.44,lift*.36)
        const tip=move(p,angle,reach,lift)
        const rr=max(.016,r*(.43-f*.31))
        tube([p,q,mix(q,tip,.48).add(polar(a,.13,.115)),tip],
          [rr,.69*rr,.39*rr,.005],lite?4:6)
        const count=4
        for(let k=0;k<count;k++){
          const heading=angle+(k%2===0?1:-1)*(.55+rng()*.89)
          const at=k===0?q:k===1?move(mix(q,tip,.48),a,.13,.115):tip
          const length=.19+rng()*.35
          const v=move(at,heading,length,(rng()-.22)*.56)
          const mid=move(mix(at,v,.58),heading+1,.062,.055)
          if(lite)tube([at,v],[.013,.003],3)
          else tube([at,mid,v],[.016,.009,.002],5)
          const size=(oak?.68:.585)*(.82+.39*rng())
          tuft(v,heading,size,6,.17)
          tuft(at,heading,size*.84,3,.14)
          if(bare&&!lite)tube([mid,move(mid,heading+1.7,.19,.113)],[.006,.001],3)
        }
      }
    }
  }

  roots()
  if(pine)conifer()
  else broadleaf()
  let bottom=Infinity,top=-Infinity
  const parts=[timber,leaves,petals]
  for(const {p} of parts)for(let i=1;i<p.length;i+=3){
    bottom=min(bottom,p[i])
    top=max(top,p[i])
  }
  for(const part of parts)part.emit(root,height/(top-bottom),bottom)
  if(sites){
    const k=height/(top-bottom)
    for(const [p,a,r,h] of sockets)sites.push([0,p.x*k,(p.y-bottom)*k,p.z*k,a,r*k,h])
  }
  return root
}
