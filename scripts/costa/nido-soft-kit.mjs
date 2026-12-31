// Nido • profiles, textiles and stitch details, drawn in metres.
import * as T from 'three'
const {PI,cos,sin}=Math
import {group,box,beam,mesh,cyl,finish} from './street-kit.mjs'

function fabric(name,color,side=T.FrontSide) {
  return finish(name,color,.92,0,'linen',{side})
}
const cloth={
  oat:fabric('Oatmeal bouclé',0xf2dfbf),
  cream:fabric('Cloud linen',0xfff9ec,T.DoubleSide),
  toast:fabric('Café au lait',0xd8b897,T.DoubleSide),
  teal:fabric('Petrol velvet',0x245456,T.DoubleSide),
  sage:fabric('Seagrass',0x82a498,T.DoubleSide),
  clay:fabric('Persimmon wool',0xc56337,T.DoubleSide),
  ink:fabric('Indigo herringbone',0x3b4756,T.DoubleSide)
}
const oak=finish('Waxed oak',0xbb8453,.51,0,'oak')
const elm=finish('Blond joinery',0xe0b485,.56,0,'oak')
const dark=finish('Roast oak',0x6b4028,.56,0,'oak')
const brass=finish('Polished brass',0xc89856,.28,.66)
const black=finish('Patinated bronze',0x352d28,.31,.62)
const hide=finish('Cognac leather',0xa45831,.52,0,'leather')
const glow=finish('Light through silk',0xfff4d9,.53,0,null,{emissive:0xffbd70,emissiveIntensity:.59})
const sp=(v,k)=>Math.abs(v)<1e-9?0:Math.sign(v)*Math.abs(v)**k

function shape(g,m,points,indices) {
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return mesh(g,m,geo)
}

// Parameterised fabric. The front normal follows dv × du.
function grid(g,m,n,k,at,flip=false) {
  const points=[],indices=[]
  for(let j=0;j<=k;j++) for(let i=0;i<=n;i++) {
    const c=points.length,b=c-1,d=c-n-1,a=d-1
    points.push(at(i/n,j/k))
    if(i&&j) indices.push(a,b,c,a,c,d)
  }
  return shape(g,m,points,flip?indices.reverse():indices)
}

function tube(g,m,points,r,n=points.length,sides=5,loop=false) {
  const line=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),loop)
  return mesh(g,m,new T.TubeGeometry(line,n,r,sides,loop))
}

// Loft corresponding closed rings. Ring 0 is the foot and angles run from
// +Z toward +X. Separate cap fans permit soft, crowned upholstered surfaces.
function loft(g,m,rings,ends=true,flip=false) {
  const points=rings.flat(),idx=[],n=rings[0].length
  for(let j=1;j<rings.length;j++) for(let i=0;i<n;i++){
    const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n
    idx.push(a,b,b+n,a,b+n,a+n)
  }
  if(ends) for(const j of [0,rings.length-1]) {
    const k=points.length
    points.push([0,1,2].map(axis=>rings[j].reduce((sum,p)=>sum+p[axis]/n,0)))
    for(let i=0;i<n;i++) {
      const a=j*n+i,b=j*n+(i+1)%n
      if(j) idx.push(k,a,b)
      else idx.push(k,b,a)
    }
  }
  return shape(g,m,points,flip?idx.reverse():idx)
}

const circle=(n,f)=>Array.from({length:n},(_,i)=>f(2*PI*i/n))
function oval(g,m,x,z,w,d,y,h,low,detail=24,exponent=.47,seam=null) {
  const section=low?[[.9,0],[1,.26],[1,.74],[.9,1]]:
    [[.828,0],[.947,.041],[.99,.172],[1,.402],[1,.602],[.976,.84],[.901,.97],[.707,1]]
  const rings=section.map(([r,v])=>circle(low?20:detail,a=>
    [x+r*w*.5*sp(sin(a),exponent),y+h*v,z+r*d*.5*sp(cos(a),exponent)]))
  loft(g,m,rings)
  if(seam&&!low)tube(g,seam,rings[5],.004,detail*2,4,true)
}

function pillow(g,m,xyz,angles,w,h,d,low,welt=m,trim=false) {
  const p=group(g,'Knife edge pillow',...xyz)
  p.rotation.set(...angles,'YXZ')
  const form=(u,v,s)=>{
    const x=2*u-1,y=2*v-1
    const q=((1-x*x)*(1-y*y))**.46
    const pinch=.018*(sin(19*x+4*y)*y**6+cos(16*y+3*x)*x**6)
    return [w*x*(.5-.039*y**6),h*y*(.5-.044*x**6),q*s*(d*.5+pinch)]
  }
  for(const s of [1,-1])grid(p,m,low?9:14,low?7:10,(u,v)=>form(u,v,s),s===1)
  if(trim) {
    // Narrow jacquard stripes follow the tension in the pillow face.
    for(const s of [-1,1]) for(const r of (low?[.382]:[.352,.379,.402])){
      grid(p,welt,1,low?5:10,(u,v)=>{
        const [x,y,z]=form(.5+s*r+(u-.5)*.009,v,1)
        return [x,y,z+(low?.007:.004)]
      },true)
    }
  }
  if(low)return
  const edge=[]
  for(let i=0;i<4;i++)for(const along of [0,.07,.22,.5,.78,.93]) {
    const [u,v]=[[along,0],[1,along],[1-along,1],[0,1-along]][i]
    edge.push(form(u,v,1))
  }
  tube(p,welt,edge,.005,32,4,true)
}

export {
  T,PI,cos,sin,group,box,beam,mesh,cyl,finish,cloth,oak,elm,dark,brass,black,
  hide,glow,sp,shape,grid,tube,loft,circle,oval,pillow
}
