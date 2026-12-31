// A street fig with a raised crown. Every blade meets one of the seeded shoots.
import * as T from 'three'
import {group,mesh,box,cyl,finish,seed} from './street-kit.mjs'
import {mat as m,series,sheet,PI,cos,sin} from './transit-kit.mjs'

const wood=finish('Fig bark',0x76624a,.82,0,'walnut')
const bark=finish('Young bark',0x89775c,.86,0,'oak')
const greens=[0x344f30,0x516935,0x758537,0x8f9d50,0xa8ae61].map((color,i)=>
  finish('Broadleaf '+i,color,.76,0,null,{side:T.DoubleSide}))
const point=(x,y,z)=>new T.Vector3(x,y,z)
const polar=(angle,radius,y=0)=>point(radius*cos(angle),y,radius*sin(angle))

function grate(root) {
  const g=group(root,'Cast radial grate')
  cyl(g,m.earth,0,.009,0,.516,.018,.516,36)
  cyl(g,m.dark,0,.018,0,.531,.011,.531,36)
  cyl(g,m.earth,0,.024,0,.243,.012,.243,28)
  for(const r of [.237,.382,.516]) {
    sheet(g,m.iron,series(36,0,2*PI),[[r+.017,.019],[r+.017,.036],[r+.012,.04],[r-.011,.04],[r-.011,.019]],
      (a,[radius,h])=>[cos(a)*radius,h,sin(a)*radius],true)
  }
  for(let i=0;i<32;i++) {
    const a=i*PI/16
    box(g,m.iron,.377*cos(a),.03,.377*sin(a),.265,.016,i%4?.018:.032).rotation.y=-a
    if(i%4===0) cyl(g,m.steel,.457*cos(a),.04,.457*sin(a),.009,.006,.009,6)
  }
}

// Parallel sections along a polyline. The trunk has lobes at ground level
// that fade into the straighter upper limbs.
function branch(g,mat,points,radii,n,flute=0) {
  let axis=point(0,0,1)
  const rows=points.map((p,i)=>{
    const tangent=points[Math.min(points.length-1,i+1)].clone().sub(points[Math.max(0,i-1)]).normalize()
    if(flute && i===0) tangent.set(0,1,0)
    const u=axis.clone().cross(tangent).normalize()
    axis=tangent.clone().cross(u).normalize()
    return {p,u,v:axis,r:radii[i],f:flute/(1+i*.6)}
  })
  sheet(g,mat,series(n,0,PI*2),rows,(a,{p,u,v,r,f})=>{
    const radius=r*(1+f*sin(5*a))
    return p.clone().addScaledVector(u,cos(a)*radius).addScaledVector(v,sin(a)*radius).toArray()
  })
}

export function fig(root) {
  grate(root)
  const rng=seed(1057), rnd=(a,b)=>a+(b-a)*rng()
  const g=group(root,'Wind-shaped trunk')
  const spine=y=>point(.112*sin(y*2.1)-.014*y,y,.071*sin(y*2.72))
  branch(g,wood,[.014,.108,.27,.58,.93,1.38,1.74,2.14,2.552,2.87,3.14,3.5,3.73].map(spine),
    [.2,.183,.135,.114,.104,.108,.12,.093,.074,.071,.058,.043,.022],16,.17)
  for(let i=0;i<6;i++){
    const a=i*PI/3
    branch(g,wood,[polar(a,.227,.029),polar(a,.137,.123),spine(.39)], [.014,.056,.037],6)
  }
  const foliage=group(root,'Evergreen canopy')
  const leaves=greens.map(()=>({vertices:[],indices:[]}))
  function leaf(base,angle,dy,shade){
    const length=rnd(.192,.342), width=length*rnd(.229,.377)
    const tangent=polar(angle,length,dy)
    const middle=base.clone().addScaledVector(tangent,.47)
    middle.y+=length*rnd(.065,.299)
    const side=polar(angle+PI/2,width,rnd(-.037,.037))
    const end=base.clone().add(tangent)
    const midrib=middle.clone().add(point(0,.026,0))
    const {vertices,indices}=leaves[shade], j=vertices.length/3
    const lower=middle.clone().addScaledVector(tangent,-.17)
    const upper=middle.clone().addScaledVector(tangent,.218)
    upper.y-=.013
    vertices.push(...base.toArray(),...lower.clone().sub(side).toArray(),...midrib.toArray(),
      ...lower.add(side).toArray(),...end.toArray(),...upper.clone().addScaledVector(side,-.72).toArray(),
      ...upper.addScaledVector(side,.72).toArray())
    indices.push(j,j+2,j+1,j,j+3,j+2,j+1,j+2,j+5,j+2,j+3,j+6,j+5,j+2,j+4,j+2,j+6,j+4)
  }
  function shoot(base,a,up){
    const tip=base.clone().add(polar(a,rnd(.264,.417),up))
    const mid=base.clone().lerp(tip,.46).add(polar(a+.914,.034,.055))
    branch(g,bark,[base,mid,tip],[.014,.008,.004],3)
    const tone=Math.floor(rnd(0,3))
    const n=up>0?8:7
    for(let j=0;j<n;j++){
      const f=(j+1)/n
      const stem=f<=.46?base.clone().lerp(mid,f/.46):mid.clone().lerp(tip,(f-.46)/.54)
      const angle=a+(j%2?1:-1)*rnd(.19,2.24)
      leaf(stem,angle,rnd(-.134,.203),tone+Math.floor(rnd(0,3)))
    }
  }
  for(let i=0;i<15;i++) {
    const t=i/14,a=i*2.39996+rnd(-.223,.223), length=rnd(.928,1.206)*(1-.73*t**2)
    const base=spine(1.765+t*1.951)
    const shoulder=base.clone().add(polar(a+.087,length*.386,.536-.34*t))
    const elbow=base.clone().add(polar(a-.082,length*.727,.723-.46*t))
    const tip=base.clone().add(polar(a,length,.919-.57*t+rnd(-.084,.134)))
    branch(g,wood,[base,shoulder,elbow,tip],[.076-.038*t,.059-.029*t,.039-.014*t,.019],7)
    for(let j=0;j<4;j++){
      const start=j===0?shoulder:j===1?elbow:tip
      const angle=a+(j%2?1:-1)*rnd(.379,j<2?1.853:.921)
      const joint=start.clone().add(polar(angle+.163,.189,rnd(.071,.237)))
      const end=joint.clone().add(polar(angle,.209,rnd(-.119,.16)))
      branch(g,bark,[start,joint,end],[.026,.018,.011],5)
      shoot(joint,angle-1.103,rnd(.116,.363))
      shoot(end,angle+.658,rnd(-.122,.261))
      shoot(end,angle-.73,rnd(-.11,.25))
    }
  }
  leaves.forEach(({vertices,indices},i)=>{
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    mesh(foliage,greens[i],geo)
  })
}
