import type {Seed} from './types.mjs'
type V=T.Vector3
// Hanami • CC0. Articulated cherry in its absolute rest pose. The root is
// fixed. Each child pivots on the actual parent branch centreline.
import * as T from 'three'
import {stream,tiles} from './woodland-tiles.mjs'
export {tiles}

const {cos,sin,round,min,max,PI}=Math,TAU=2*PI
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const up=vec(0,1),polar=(a:number,r:number,y=0)=>vec(cos(a)*r,y,sin(a)*r)
const move=(p:V,a:number,r:number,y=0)=>p.clone().add(polar(a,r,y))
const along=(p:V,v:V,k=1)=>p.clone().addScaledVector(v,k)
const mix=(p:V,q:V,t:number)=>p.clone().lerp(q,t)
const normalizeColor=(color:T.ColorRepresentation,f:number)=>new T.Color(color).multiplyScalar(f)
const clamp=(x:number)=>max(0,min(x,1))

class Surface{
  material:T.MeshStandardMaterial
  p:number[];n:number[];c:number[];uv:number[];index:number[]
  tangents:number[]
  constructor(material:T.MeshStandardMaterial){
    this.material=material
    this.p=[];this.n=[];this.c=[];this.uv=[];this.index=[];this.tangents=[]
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
    if(this.tangents.length)geo.setAttribute('tangent',new T.Float32BufferAttribute(this.tangents,4))
    geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    geo.setAttribute('color',new T.Uint8BufferAttribute(this.c,3,true))
    geo.setIndex(this.index)
    const mesh=new T.Mesh(geo,this.material)
    mesh.name=this.material.name
    root.add(mesh)
  }
}

export function woodland({seed=8,height=6.5,color=0xffc5d9,lite=false,fullness=1,sites}:Seed={}){
  if(!Number.isFinite(height)||height<=0)throw Error('Invalid cherry height')
  const topColor=new T.Color(color??0xffc5d9)
  const wood=0x8f6253
  const trunkRadius=.243
  const density=max(.6,min(1.35,fullness))
  const rng=stream(seed),rotation=rng()*TAU
  const radii=(r:number,factors:number[])=>factors.map(x=>x*r)
  const bark=new T.MeshStandardMaterial({
    name:'Sakura · lenticels',vertexColors:true,roughness:.97,
  })
  bark.userData={tile:'woodlandBark',normalTile:'woodlandGrain',roughTile:'woodlandRough'}
  const bloom=new T.MeshStandardMaterial({
    name:'Sakura · blossom sprays',vertexColors:true,roughness:.76,
    emissive:normalizeColor(topColor,.061),side:T.DoubleSide,alphaTest:.27,
  })
  bloom.userData={tile:'woodlandBlossom'}
  const petal=new T.MeshStandardMaterial({
    name:'Sakura · silk petals',vertexColors:true,roughness:.69,
    emissive:normalizeColor(topColor,.045),side:T.DoubleSide,
  })
  const groups:{root:T.Group;parent:number;anchor:V;radius:number;length:number;tips:V[];surfaces:Surface[]}[]=[],sockets:[number,V,number,number,number][]=[]
  let timber:Surface,leaves:Surface,petals:Surface,tips:V[]
  function joint(parent:number,points:V[],radius:number){
    const root=new T.Group()
    const id=groups.length
    root.name=parent<0?'Rootstock':(parent===0?'Scaffold ':'Lateral ')+id
    const length=new T.CatmullRomCurve3(points).getLength()
    timber=new Surface(bark)
    leaves=new Surface(bloom)
    petals=new Surface(petal)
    tips=[]
    groups.push({parent,anchor:points[0],radius,length,root,tips,surfaces:[timber,leaves,petals]})
    return id
  }

  // Parallel transport the ring normal along a crooked branch. Duplicate
  // the UV seam but smooth its normals. Flares taper into the lateral roots.
  function tube(points:V[],widths:number[],sides:number,lobes=0){
    // Extra curved growth between load-bearing knots. Keep each joint
    // so that light and detailed limbs meet in the same place.
    if(!lite&&sides>=6){
      const curve=new T.CatmullRomCurve3(points)
      const steps=sides>=10?3:2
      points=curve.getPoints((points.length-1)*steps)
      widths=points.map((_,i)=>i%steps===0?widths[i/steps]:
        T.MathUtils.lerp(widths[Math.floor(i/steps)],widths[Math.ceil(i/steps)],(i%steps)/steps))
    }
    let axis=vec(1),distance=0,previous=0
    const repeats=max(1,round(widths[0]*TAU/.66))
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
        const at=timber.vertex(pos,normal,j/sides*repeats,1-distance/.67,tint)
        // +U turns around the ring. +V points back toward the trunk,
        // giving a left-handed tangent basis across the duplicated seam.
        const du=side.clone().multiplyScalar(cos(a)).addScaledVector(axis,-sin(a))
        timber.tangents.push(du.x,du.y,du.z,-1)
        if(j>0&&k>0)timber.quad(previous+j-1,previous+j,at,at-1)
      }
      previous=first
      if(last){
        const center=timber.vertex(p,tangent,.5,.5,new T.Color(wood))
        timber.tangents.push(axis.x,axis.y,axis.z,-1)
        for(let j=0;j<sides;j++)timber.index.push(center,first+j,first+j+1)
      }
    }
    return (t:number)=>{
      const i=t*(points.length-1)
      return mix(points[Math.floor(i)],points[Math.ceil(i)],i%1)
    }
  }

  function roots(){
    const count=7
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

  // A curved botanical spray, each with a distinct bend, twist, azimuth
  // and mirrored atlas patch. The returned point lies on a real flower.
  function spray(p:V,direction:V,length:number,turn:number,tile:number,tint:T.Color,spread:number,r:()=>number){
    const side=direction.clone().cross(up).normalize().applyAxisAngle(direction,turn)
    const normal=side.clone().cross(direction).normalize()
    const ox=tile%3,oy=Math.floor(tile/3)
    const flip=r()<.5,curve=.13+.17*r(),twist=(r()-.5)*.41
    const width=spread*length
    const count=lite?1:2,points=[]
    for(let j=0;j<=count;j++){
      const x=2*j/count-1
      for(let i=0;i<=count;i++){
        const t=i/count
        const n=normal.clone().addScaledVector(side,x*.84-twist*t)
          .addScaledVector(direction,t-.48).normalize()
        const v=along(p,direction,length*(t-.035+.03*x))
        v.addScaledVector(side,x*width*(.43+.11*t))
        v.addScaledVector(normal,length*(t*(1-t)*.39-curve*x*x*(lite?0:1)+twist*t*x))
        points.push(v)
        const shade=tint.clone().multiplyScalar(.77+.34*t)
        const at=leaves.vertex(v,n,(ox+(flip?1-j/count:j/count))/3,(oy+1-t)/3,shade)
        if(j&&i)leaves.quad(at-count-2,at-1,at,at-count-1)
      }
    }
    // U=1/2, V=1/6 in the patch. Interpolate on the same triangles as
    // the drawn spray so emitters and relief blossoms move with their stem.
    return lite?mix(mix(points[0],points[3],.75),points[1],1/3):mix(points[4],points[5],2/3)
  }

  // Five cupped petals with a notched rim, garnet throat and pollen crown.
  function rosette(p:V,direction:V,r:()=>number){
    const axis=direction.clone().add(polar(r()*TAU,.48,.33-r())).normalize()
    const side=axis.clone().cross(up).normalize(),other=axis.clone().cross(side)
    const radius=.025+.013*r()
    const base=normalizeColor(topColor,.9+r()*.09)
    const throat=base.clone().multiply(new T.Color(0xcf4471))
    const edge=base.clone().lerp(new T.Color(0xfff7f3),.47)
    const start=r()*TAU
    const ring=(a:number,d:number,h:number,c:T.Color)=>{
      const u=d*cos(a),v=d*sin(a)
      const pt=along(p,side,radius*u).addScaledVector(other,radius*v).addScaledVector(axis,h*radius)
      const n=axis.clone().addScaledVector(side,-.59*u).addScaledVector(other,-.59*v).normalize()
      return petals.vertex(pt,n,.5+.45*u,.5+.45*v,c)
    }
    const center=ring(0,0,0,throat)
    for(let i=0;i<5;i++){
      const a=start+i*TAU/5
      const h=.31+.18*r()
      const j=ring(a-.6,.62,h*.6,base)
      ring(a-.28,.982,h,edge)
      ring(a,.885,h*.83,edge)
      ring(a+.26,1,h+.043,edge)
      ring(a+.59,.72,h*.65,base)
      for(let k=0;k<4;k++)petals.index.push(center,j+k,j+k+1)
    }
    const golden=new T.Color(0xffdf79)
    const k=ring(0,0,.29,golden)
    for(let i=0;i<5;i++)ring(i*TAU/5,.19,.05,golden)
    for(let i=0;i<5;i++)petals.index.push(k,k+i+1,k+1+(i+1)%5)
  }

  // Keep the random streams for limb placement, flowers and relief separate.
  // Increasing blossom density never moves a joint.
  function tuft(p:V,a:number,size:number,count:number,raise=0,relief=false){
    if(sites)sockets.push([groups.length-1,p,a,size,raise])
    const key=Math.floor(rng()*0xffffffff)
    const r=stream(key)
    const hue=topColor.clone().lerp(new T.Color(0xfff1ef),.53*r())
    const sun=.67+.44*clamp(p.y/6.1)+.11*sin(a+.4)
    const total=round(count*density*(lite?.52:1))
    for(let i=0;i<total;i++){
      const delta=(r()-.5)*4.93
      const direction=polar(a+delta,1,raise+(r()-.36)*2.1).normalize()
      const tint=hue.clone().multiplyScalar((.73+.46*r())*sun)
      const length=size*(.69+.56*r())*(lite?1.31:1)
      const point=spray(p,direction,length,(r()-.5)*TAU,Math.floor(9*r()),tint,.83+.27*r(),r)
      if(i===0){
        tips.push(point)
        if(!lite&&relief)rosette(point,direction,stream(key^0xdc35))
      }
    }
  }

  // Bud-bearing stems with short alternately oriented shoots and a few
  // nodding spurs on the underside of the scaffold.
  function fruitingWood(branch:(t:number)=>V,a:number,secondary:boolean){
    for(let j=0;j<3;j++){
      const hand=j%2===0?1:-1
      const p=branch([.38,.69,1][j])
      const angle=a+hand*(.58+.86*rng())
      const reach=.46+.47*rng()
      const lift=(.38+rng()*.7)*(secondary?.76:.88)
      const q=move(p,angle-.31*hand,reach*.41,lift*.42)
      const tip=move(p,angle,reach,lift)
      const mid=move(mix(q,tip,.48),a,.12,.106)
      tube([p,q,mid,tip],[.034-.007*j,.018,.012,.005],lite?4:6)
      for(let k=0;k<5;k++){
        const heading=angle+(k%2===0?1:-1)*(.48+rng()*.96)
        const at=k<2?q:k===2?mid:tip
        const length=.17+rng()*.33
        const v=move(at,heading,length,(rng()-.19)*.56)
        const elbow=move(mix(at,v,.57),heading+1,.065,.069)
        if(lite)tube([at,v],[.011,.003],3)
        else tube([at,elbow,v],[.014,.008,.002],4)
        const size=.575*(.84+.37*rng())
        tuft(v,heading,size,6,.14,true)
        tuft(at,heading,size*.79,3,.21)
      }
      const turn=a-hand*(.41+rng()*.9)
      const x=move(p,turn,.135+rng()*.14,.09-rng()*.13)
      const y=move(x,turn+.31,.12+rng()*.15,-.075-rng()*.13)
      tube([p,x,y],[.021,.012,.003],lite?3:5)
      tuft(p,turn+.8,.46,4,.32)
      tuft(x,turn,.4,4,-.2)
      tuft(y,turn,.41,5,-.38,true)
    }
  }

  const bend=rotation+(rng()-.5)*.58,lean=.24+.22*rng()
  const trunk=[vec(),polar(bend,lean*.09,.26),polar(bend,lean*.36,.79),
    polar(bend,lean,1.44),polar(bend+.33,lean*1.36,1.68),
    polar(bend+.41,lean*1.44,1.92),polar(bend+.3,lean*1.66,2.27),
    polar(bend+.08,lean*1.81,2.69),polar(bend-.33,lean*1.72,3.04)]
  joint(-1,trunk,trunkRadius)
  roots()
  tube(trunk,radii(trunkRadius,[1.54,1.17,.99,.89,.81,.71,.61,.48,.32]),lite?12:24,7)
  for(let i=0;i<6;i++){
    const t=i/5
    const a=rotation+2.39996*i+(rng()-.5)*.43
    const origin=trunk[3+i]
    const reach=(3.12+.72*rng())*(1-.49*t**2)
    const rise=1.15+.65*rng()+.41*t
    const s=(rng()-.5)*.62
    const path=[origin,move(origin,a+s,.21*reach,rise*.44),
      move(origin,a+.36*s,.41*reach,rise*.61),
      move(origin,a-.21*s,.64*reach,rise*(.52+.21*rng())),
      move(origin,a+.15*s,.83*reach,rise*.78),move(origin,a,reach,rise)]
    const radius=trunkRadius*(.54-.245*t)
    const parent=joint(0,path,radius)
    const branch=tube(path,radii(radius,[1,.81,.69,.51,.31,.095]),lite?7:11)
    fruitingWood(branch,a,false)
    for(let k=0;k<2;k++){
      const p=path[k===0?1:3],hand=k===0?1:-1
      const angle=a+hand*(.8+.43*rng())
      const d=(1.61+.54*rng())*(1-.33*k-.19*t)
      const lift=(k===0?1.72:.95)+.56*rng()-.33*t
      const fork=[p,move(p,angle-.32*hand,d*.23,lift*.31),
        move(p,angle-.12*hand,d*.5,lift*.66),
        move(p,angle+.09*hand,d*.76,lift*.72),move(p,angle,d,lift)]
      const r=radius*(k===0?.56:.39)
      joint(parent,fork,r)
      const lateral=tube(fork,radii(r,[1,.74,.47,.3,.105]),lite?5:8)
      fruitingWood(lateral,angle,true)
    }
  }

  let bottom=Infinity,top=-Infinity
  for(const {surfaces} of groups)for(const {p} of surfaces)for(let i=1;i<p.length;i+=3){
    bottom=min(bottom,p[i])
    top=max(top,p[i])
  }
  const scale=height/(top-bottom)
  const meters=(p:V)=>[p.x*scale,(p.y-bottom)*scale,p.z*scale]
  const parts=groups.map(({root,parent,anchor,radius,length,tips,surfaces})=>{
    for(const surface of surfaces)surface.emit(root,scale,bottom)
    return {parent,root,anchor:parent<0?[0,0,0]:meters(anchor),radius:radius*scale,
      length:length*scale,tips:tips.map(meters)}
  })
  if(sites)for(const [joint,p,a,r,h] of sockets)sites.push([joint,...meters(p),a,r*scale,h])
  return {parts,tiles}
}
