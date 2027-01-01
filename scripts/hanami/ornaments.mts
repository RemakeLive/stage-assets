type Row=[number,number,T.ColorRepresentation]
// Hanami · CC0 twig ornaments. Metres, Y up. Reuse each geometry/material
// pair in one InstancedMesh, rotating the sprays around their local +Y axis.
import * as T from 'three'
import {sprayTexture,detailTexture} from './ornaments-tiles.mjs'

const {sin,cos,PI,max}=Math
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const polar=(angle:number,r:number,y:number)=>v(cos(angle)*r,y,sin(angle)*r)
const tint=(value:T.ColorRepresentation,shade:number)=>new T.Color(value).multiplyScalar(shade)

class Surface{
  p:number[]=[];c:number[]=[];uv:number[]=[];index:number[]=[]
  vertex(p:T.Vector3,color:T.Color,u=.5,w=.5){
    this.p.push(...p.toArray())
    this.c.push(color.r,color.g,color.b)
    this.uv.push(u,w)
    return this.p.length/3-1
  }
  quad(a:number,b:number,c:number,d:number){this.index.push(a,b,c,a,c,d)}
  geometry(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setIndex(this.index)
    g.computeVertexNormals()
    return g
  }
}

// A fan of doubly bent, twisted shoots. The central column starts at the
// attachment point. No camera alignment, billboard update or sorting pass.
function spray(surface:Surface,lite:boolean){
  const count=lite?5:7,steps=lite?1:2
  for(let j=0;j<count;j++){
    const a=j*2.399963+.27*sin(j*5.7)
    const theta=([1.03,.89,1.08,.86,.65,.47,.19])[j+(lite&&j===4?2:0)]
    const direction=polar(a,sin(theta),cos(theta))
    const across=polar(a+PI/2,1,0).applyAxisAngle(direction,.76*sin(j*1.41+.41))
    const normal=across.clone().cross(direction)
    const length=.5+.22*(1-sin(theta))+.047*cos(j*3.1)
    const width=(lite?.69:.55)*length
    const twist=.21*sin(j*2.53)
    for(let k=0;k<=2;k++){
      const x=k-1
      for(let i=0;i<=steps;i++){
        const t=i/steps
        const p=direction.clone().multiplyScalar(length*(t-.019+x*.033))
          .addScaledVector(across,width*x*(.77+.23*t))
          .addScaledVector(normal,length*(t*(1-t)*.46-x*x*(.11+.085*t)+twist*x*t))
        const shade=(.67+.37*t)*(.88+.12*cos(j*1.94))
        const at=surface.vertex(p,tint(0xffffff,shade),(j%4+k*.5)/4,(Math.floor(j/4)+1-t)/2)
        if(i&&k)surface.quad(at-steps-2,at-1,at,at-steps-1)
      }
    }
  }
  // Keep the footprint consistent between detail levels without moving
  // the base of the central shoot.
  const bounds=new T.Box3().setFromArray(surface.p).getSize(v())
  const radial=.87/max(bounds.x,bounds.z)
  for(let i=0;i<surface.p.length;i++)surface.p[i]*=i%3===1?.68/bounds.y:radial
}

// Revolved pericarp or bud. Each row specifies axial distance, radius and
// its real surface tint. Different rows can turn to suggest overlapping scales.
function body(surface:Surface,axis:T.Vector3,base:T.Vector3,rows:Row[],sides:number,twist=0){
  const up=axis.clone().normalize()
  const a=up.clone().cross(v(0,0,1)).normalize(),b=up.clone().cross(a)
  let previous
  for(let i=0;i<rows.length;i++){
    const [y,r,color]=rows[i]
    const current=[]
    for(let j=0;j<(r===0?1:sides+1);j++){
      const angle=2*PI*j/sides+twist*i
      const p=base.clone().addScaledVector(up,y).addScaledVector(a,cos(angle)*r)
        .addScaledVector(b,sin(angle)*r)
      const shade=(1+.08*cos(angle*3+i*.2))*(i===0?.76:1)
      current.push(surface.vertex(p,tint(color,shade),j/sides,i/(rows.length-1)))
    }
    if(previous)for(let j=0;j<sides;j++){
      const k=j+1
      if(previous.length===1)surface.index.push(previous[0],current[k],current[j])
      else if(current.length===1)surface.index.push(previous[j],previous[k],current[0])
      else surface.quad(previous[j],previous[k],current[k],current[j])
    }
    previous=current
  }
}

function buds(surface:Surface,species:string,lite:boolean){
  const pine=species==='pine',oak=species==='oak'
  const rows:Row[]=pine?[[0,0,0x7a533a],[.006,.0047,0x6b422a],[.018,.0041,0xb96936],[.031,0,0xe9ac76]]:
    oak?[[0,0,0x694121],[.002,.003,0x935b30],[.006,.0025,0xc18948],[.009,0,0x713c27]]:
      [[0,0,0x6e3023],[.004,.004,0x8a384a],[.009,.0046,0xe87696],[.014,0,0xffc8cf]]
  for(let i=0;i<(lite?1:3);i++){
    const axis=polar(i*2.4,i===0?.083:.59,1)
    body(surface,axis,v(),rows,lite?5:4,.33)
  }
}

function fruit(surface:Surface,species:string,lite:boolean){
  if(species==='sakura'){
    // Yoshino cherries are small, near-black when ripe.
    const axis=v(.31,-1,.1).normalize()
    body(surface,axis,v(),[[0,.00078,0x668032],[.024,.00054,0x9dab44]],3)
    const skin=0x841336
    const rows:Row[]=lite?[[0,0,0x590e2d],[.004,.0047,skin],[.01,0,0x431027]]:
      [[0,0,0x53172b],[.001,.0037,skin],[.003,.0049,0xa0203d],
       [.006,.0051,skin],[.009,.0039,0x55142b],[.0102,0,0x391629]]
    body(surface,axis,axis.clone().multiplyScalar(.024),rows,lite?4:6)
  }else if(species==='oak'){
    const rows:Row[]=lite?[[0,0,0x72492c],[.005,.008,0x8c704b],[.016,.0069,0xaa6932],[.024,0,0x623a22]]:
      [[0,0,0x694124],[.004,.0081,0x927045],[.008,.0086,0x705432],[.0085,.0073,0xce944b],
       [.017,.0071,0x995526],[.022,.0047,0x804426],[.025,0,0x4f2918]]
    body(surface,v(.25,-1,.12),v(),rows,5,.21)
  }else{
    const rows:Row[]=lite?[[0,0,0x563520],[.017,.017,0x9c5b36],[.042,.014,0x714530],[.057,0,0x995e3e]]:
      [[0,0,0x603018],[.013,.018,0xbd7948],[.018,.012,0x59361c],[.029,.017,0xaa663b],
       [.035,.01,0x653a20],[.045,.013,0xb47446],[.059,0,0x784020]]
    body(surface,v(.49,-1,.07),v(),rows,5,.24)
  }
}

// Falling elements are centered on their tumbling pivot. Thin petioles,
// folded midribs and notched petal edges remain visible from both sides.
function airborne(surface:Surface,species:string,petal:boolean,lite:boolean){
  if(species==='pine'&&!petal){
    for(const hand of [-1,1]){
      const n=lite?2:4
      for(let i=0;i<=n;i++){
        const t=i/n
        for(const k of [-1,1]){
          const p=v(.0062*t*t*hand+.00065*k,(t-.5)*.097,.004*sin(PI*t))
          const at=surface.vertex(p,tint(0xeeffce,.64+.36*t))
          if(k===1&&i)surface.quad(at-3,at-2,at,at-1)
        }
      }
    }
    return
  }
  const oak=species==='oak',cherry=species==='sakura'
  const length=petal?(cherry?.018:oak?.004:.0065):oak?.114:.093
  const sections=petal?(lite?4:7):(lite?5:13)
  const base=petal?(cherry?0xffd5e3:oak?0xc8ae54:0xe4b062):0xf4ffd9
  for(let i=0;i<=sections;i++){
    const t=i/sections
    const w=petal?.37*(.035+sin(t*PI*.82)**.72*t**.52):
      (oak?.25:.213)*(.02+sin(t*PI)**.76)*(i%2===0?(oak?.79:.92):1)
    for(let k=-1;k<=1;k++){
      const h=petal?.17*t*t+.068*k*k:.085*sin(t*PI)-.2*w*k*k
      const notch=petal&&k===0&&i===sections?.125:0
      const p=v(k*w+.039*sin(PI*t),t-.5-notch,h-.045).multiplyScalar(length)
      const tone=petal?.61+.41*t:k===0?1:.7+.16*t
      const at=surface.vertex(p,tint(base,tone),(k+1)/2,t)
      if(i&&k>-1)surface.quad(at-4,at-3,at,at-1)
    }
  }
}

export function ornament(species:string,kind:string,lite=false){
  if(!['sakura','oak','pine'].includes(species))throw Error('Unknown ornament species')
  const surface=new Surface()
  const leafy=kind==='leaves'||kind==='flowers'
  if(leafy)spray(surface,lite)
  else if(kind==='fruit')fruit(surface,species,lite)
  else if(kind==='buds')buds(surface,species,lite)
  else if(kind==='leaf'||kind==='petal')airborne(surface,species,kind==='petal',lite)
  else throw Error('Unknown ornament kind')
  const material=new T.MeshStandardMaterial({
    vertexColors:true,side:T.DoubleSide,roughness:kind==='fruit'&&species==='sakura'?.36:.77,
    map:leafy?sprayTexture(species,kind==='flowers'):detailTexture(species,kind),alphaTest:leafy?.31:0,
  })
  const geometry=surface.geometry()
  // The same mesh tumbles in flight and settles flat on the ground.
  if(kind==='leaf'||kind==='petal')geometry.rotateX(-PI/2)
  const mesh=new T.Mesh(geometry,material)
  mesh.name=material.name=species+' · '+kind+(lite?' · light':'')
  return mesh
}
