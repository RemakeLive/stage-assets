import type {Detail as CostaDetail} from '../../sdk/shared/types.mjs'
import type {Object3D as CostaObject3D,Group as CostaGroup,Material as CostaMaterial} from 'three'
// Extensive planting only. Keep the court, drip perimeter and inspection
// zones bare. Substrate height and growth bands use world coordinates.
import * as T from 'three'
import {group,mesh,finish,seed} from './street-kit.mjs'
import {waterLine} from './kiri-roof-frame.mjs'

const {cos,sin,abs,PI}=Math
const court=2.445
const greens=[0x334936,0x526a43,0x6c8149,0x898b4d,0x816341]
const grass=greens.map((color,i)=>finish('Moss drift '+i,color,.89,0,'grass'))
const mat=finish('Living moss',0xffffff,.91,0,'grass',{vertexColors:true})
const border=finish('Bronze edging',0x635741,.41,.57)
const shoots=[0x496633,0x769146,0x9eac4f,0xb66848,0xd6b05b]
  .map((c,i)=>finish('Stonecrop '+i,c,.79,0,null,{side:T.DoubleSide}))
const shingle=[0x796e5e,0xc0b59d,0x584f45].map((c,i)=>finish('River gravel '+i,c,.85,0,'stone'))

function field(x:number,z:number){
  return .495+.222*sin(.67*x+.83*z+.91*sin(1.23*z))+
    .174*sin(2.84*z+.96*x)+.087*cos(3.56*x-1.44*z)
}
const height=(x:number,z:number)=>waterLine(x,z)+.109+.039*field(x,z)+.009*cos(4.12*x+3.21*z)
function geometry(g:CostaObject3D,m:CostaMaterial,points:number[],faces:number[],colors?:number[]|null){
  if(!faces.length)return
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  if(colors)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  mesh(g,m,geo)
}

function substrate(g:CostaObject3D,lite:CostaDetail){
  const far=lite==='distant'
  const mid=far?4:lite?6:14
  function axis(max:number,n:number){
    const a=Array.from({length:n},(_,i)=>-max+(max-court)*i/n)
    const b=Array.from({length:mid+1},(_,i)=>-court+2*court*i/mid)
    return [...a,...b,...a.reverse().map(v=>-v)]
  }
  const xs=axis(7.727,far?3:lite?6:16), zs=axis(5.725,far?2:lite?4:10)
  const surface:number[]=[],colors:number[]=[],indices:number[][]=grass.map(()=>[])
  const palette=greens.map(color=>new T.Color(color))
  const skirt:number[]=[],sides:number[]=[]
  for(const z of zs)for(const x of xs){
    surface.push(x,height(x,z),z)
    const f=4*field(x,z),i=Math.floor(f)
    colors.push(...palette[i].clone().lerp(palette[i+1],f-i).toArray())
  }
  function retain(a:number,b:number){
    const k=skirt.length/3
    for(const v of [a,b]){
      const [x,y,z]=surface.slice(v*3,v*3+3)
      skirt.push(x,y,z,x,waterLine(x,z)-.008,z)
    }
    sides.push(k,k+1,k+3,k,k+3,k+2)
  }
  const n=xs.length
  for(let j=1;j<zs.length;j++)for(let i=1;i<n;i++){
    const x=(xs[i-1]+xs[i])/2,z=(zs[j-1]+zs[j])/2
    if(abs(x)<court&&abs(z)<court)continue
    const k=i+j*n
    const cells=indices[lite?Math.floor(field(x,z)*5):0]
    cells.push(k-n-1,k-1,k,k,k-n,k-n-1)
    if(i===1||xs[i-1]===court&&abs(z)<court)retain(k-n-1,k-1)
    if(i===n-1||xs[i]===-court&&abs(z)<court)retain(k,k-n)
    if(j===1||zs[j-1]===court&&abs(x)<court)retain(k-n,k-n-1)
    if(j===zs.length-1||zs[j]===-court&&abs(x)<court)retain(k-1,k)
  }
  indices.forEach((faces,i)=>geometry(g,lite?grass[i]:mat,surface,faces,lite?null:colors))
  geometry(g,border,skirt,sides)
}

function plants(g:CostaObject3D,lite:CostaDetail){
  const rng=seed(711129)
  const batches:{p:number[],f:number[]}[]=shoots.map(()=>({p:[],f:[]}))
  const far=lite==='distant'
  const count=far?20:lite?78:434
  for(let j=0;j<count;){
    const x=(rng()-.5)*15.053,z=(rng()-.5)*11.037
    if(abs(x)<2.67&&abs(z)<2.67)continue
    const shade=field(x,z)
    const y=height(x,z)-.017
    const tuft=shade>.28&&rng()>.29
    const blades=far?4:lite?6:tuft?8:7
    const h=(tuft?.133:.073)*(.59+1.19*rng())*(lite?1.19:1)
    for(let i=0;i<blades;i++){
      const a=i*2.3999+2.45*j
      const r=(tuft?.078:.046)+.129*rng()
      const u=cos(a),v=sin(a)
      const w=(lite?.044:.019)+.022*rng()
      const bloom=!tuft&&i%3!==0
      const {p,f}=batches[bloom?3+i%2:Math.min(2,Math.floor(shade*2+rng()))]
      const k=p.length/3
      const peak=h*(.68+.48*rng())
      const mx=x+.48*r*u,mz=z+.48*r*v
      // A central crease and drooping tip catch light at oblique angles.
      p.push(x,y,z,mx-v*w,y+.62*peak,mz+u*w,mx,y+.81*peak,mz,
        mx+v*w,y+.62*peak,mz-u*w,x+u*r+.052*cos(.2*x+z),y+peak*(.881+.119*u),z+v*r+.029*sin(.71*x+z))
      f.push(k,k+1,k+2,k,k+2,k+3,k+1,k+4,k+2,k+2,k+4,k+3)
    }
    j++
  }
  batches.forEach(({p,f},i)=>geometry(g,shoots[i],p,f))
}

function pebbles(g:CostaObject3D){
  const rng=seed(82993)
  for(let i=0;i<147;i++){
    const side=i%2?-1:1, inner=i%4>=2, along=rng()>.467
    const a=inner?2.255+.085*rng():(along?7.79:5.791)+rng()*.235
    const b=(rng()-.5)*(inner?4.46:along?11.61:15.691)
    const x=along?a*side:b,z=along?b:a*side
    const r=.029+.049*rng()
    const stone=r>.061?new T.IcosahedronGeometry(r):new T.OctahedronGeometry(r)
    const o=mesh(g,shingle[i%3],stone,x,waterLine(x,z)+.011,z)
    o.scale.set(.884+rng()*.533,.488,.779)
    o.rotation.y=rng()*PI
  }
}

export function meadow(root:CostaGroup,lite:CostaDetail=false){
  const g=group(root,'Sedum, moss and gravel border')
  substrate(g,lite)
  plants(g,lite)
  if(!lite)pebbles(g)
}
