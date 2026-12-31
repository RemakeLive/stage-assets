// Trained Acer palmatum. The bifurcations and the scaffold of the
// descending branch are shared across levels. Lengths are metres.
import * as T from 'three'
import {group,mesh,finish,seed} from './street-kit.mjs'

const {cos,sin,PI}=Math
const tau=PI*2
const bark=finish('Maple bark',0x584034,.87,0,'walnut')
const shoot=finish('First year shoots',0x773a29,.73)
const maple=[0x731a27,0x95202a,0xb02928,0xce3423,0xe34222,0xef6331,0xf78b3e].map((color,i)=>
  finish('Acer palmatum '+i,color,.72,0,null,{side:T.DoubleSide}))
const v=(x,y,z)=>new T.Vector3(x,y,z)
const polar=(a,r,h=0)=>v(r*cos(a),h,r*sin(a))

// Compact arrays for the thousands of individual serrated leaves.
// A shared keel keeps each blade curved, distinct and double sided.
export function botany(g){
  const batches=new Map()
  function sheet(material,points,indices){
    if(!batches.has(material))batches.set(material,{p:[],f:[]})
    const {p,f}=batches.get(material),n=p.length/3
    for(const q of points)p.push(q.x,q.y,q.z)
    for(const i of indices)f.push(i+n)
  }
  function flush(){
    for(const [mat,{p,f}] of batches){
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
      geo.setIndex(f)
      geo.computeVertexNormals()
      mesh(g,mat,geo)
    }
  }
  return {sheet,flush}
}

// Carry the ring frame along the spine and swell the exposed root flare.
export function stem(sheet,path,n,mat=bark,grooves=0,smooth=false){
  const p=[],f=[]
  let up=v(0,0,1)
  let points=path.map(([x,y,z])=>v(x,y,z))
  if(smooth)points=new T.CatmullRomCurve3(points).getPoints(2*(points.length-1))
  for(const [i,at] of points.entries()){
    const axis=points[Math.min(points.length-1,i+1)].clone().sub(points[Math.max(0,i-1)]).normalize()
    if(Math.abs(axis.dot(up))>.981)up=v(1,0,0)
    const u=axis.clone().cross(up).normalize()
    up=u.clone().cross(axis).normalize()
    const t=smooth?i/2:i
    const radius=.5*(path[Math.floor(t)][3]+path[Math.ceil(t)][3])
    for(let j=0;j<n;j++){
      const a=j*tau/n,r=radius*(1+grooves*cos(5*a+.48*t)/(1+.28*t))
      p.push(at.clone().addScaledVector(up,cos(a)*r).addScaledVector(u,sin(a)*r))
      if(!i)continue
      const x=i*n+j,y=i*n+(j+1)%n
      f.push(x-n,y-n,y,x-n,y,x)
    }
  }
  sheet(mat,p,f)
}

export function blade(sheet,base,a,length,pitch,roll,shade,lite=false){
  const offset=polar(a+PI/2,length*.68,length*roll)
  const leaf=(u,w=0,fold=0)=>base.clone().add(polar(a,u*length,length*(pitch*u+.084*sin(PI*u)-fold))).addScaledVector(offset,w)
  const color=maple[shade]
  if(lite){
    sheet(color,[base,leaf(.48,-.91),leaf(1),leaf(.48,.91)],[0,2,1,0,3,2])
    return
  }
  // Five palmate lobes. Each tip folds slightly below its adjoining vein.
  const points=[base,leaf(.338),leaf(1,0,.022)]
  for(const s of [-1,1])points.push(leaf(.198,.84*s,.041),leaf(.342,.419*s),
    leaf(.747,.774*s,.056),leaf(.501,.223*s))
  sheet(color,points,[1,3,0,1,4,3,1,5,4,1,6,5,1,2,6,1,10,2,1,9,10,1,8,9,1,7,8,1,0,7])
}

const spine=[
  [0,-.052,0,.205],[.023,.119,-.009,.139],[.107,.352,-.026,.107],[.229,.528,-.089,.103],
  [.249,.664,-.097,.111],[.169,.831,-.06,.092],[.018,1.124,.047,.078],[-.056,1.274,.041,.083],
  [.032,1.534,.114,.069],[.254,1.796,.105,.056],[.344,2.019,.038,.053],
  [.267,2.324,-.083,.049],[.302,2.612,-.104,.046],[.392,2.859,-.073,.039],
  [.353,3.135,.047,.028],[.263,3.431,.019,.021],[.317,3.799,-.043,.013],
]
// Reference to a trunk station followed by the lateral, its elbow and
// finally the pivot of a fan. Leave windows onto the trunk from W and S.
const laterals=[
  [4,[.531,1.022,-.202,.076],[.96,1.284,-.142,.059],[1.319,1.534,.073,.027]],
  [4,[.531,1.022,-.202,.072],[.7,1.43,-.52,.041],[.614,1.753,-.941,.022]],
  [6,[-.292,1.441,-.041,.054],[-.661,1.566,-.223,.039],[-1.093,1.717,-.355,.022]],
  [7,[-.222,1.571,.374,.051],[-.362,1.764,.636,.039],[-.656,1.942,1.075,.018]],
  [8,[.371,1.766,.458,.053],[.809,1.856,.837,.034],[1.145,2.03,1.013,.013]],
  [9,[.473,2.119,-.503,.046],[.224,2.347,-.799,.031],[-.218,2.464,-.937,.018]],
  [10,[.682,2.206,-.09,.042],[1.154,2.375,-.292,.033],[1.377,2.598,-.521,.015]],
  [10,[.098,2.362,.465,.04],[-.227,2.489,.685,.03],[-.372,2.702,.758,.019]],
  [10,[-.034,2.294,-.068,.051],[-.618,2.487,-.178,.04],[-.99,2.641,.133,.022]],
  [11,[.681,2.523,.243,.044],[.867,2.714,.476,.029],[1.191,2.937,.549,.019]],
  [12,[.582,2.896,-.494,.036],[.589,3.127,-.898,.026],[.422,3.349,-1.038,.018]],
  [12,[-.077,2.857,-.179,.033],[-.526,3.161,-.492,.027],[-.758,3.384,-.625,.018]],
  [13,[.492,3.037,.412,.034],[.503,3.277,.855,.024],[.287,3.569,1.006,.014]],
  [14,[.856,3.37,-.042,.025],[1.133,3.665,-.137,.019],[1.237,3.884,-.303,.014]],
  [14,[-.11,3.404,.232,.028],[-.526,3.599,.349,.021],[-.734,3.798,.413,.016]],
]

function spray(sheet,lite,position,index){
  const far=lite==='distant',rng=seed(18794+index*688)
  const n=far?6:8,base=v(...position),phase=index*2.3999
  for(let j=0;j<n;j++){
    const a=phase+j*tau/n+.173*rng()
    const extension=.328+.19*rng(),rise=.106+.203*rng()
    const elbow=base.clone().add(polar(a+.16,extension*.57,rise*.84))
    const tip=base.clone().add(polar(a,extension,rise))
    const hue=Math.min(4,Math.floor(rng()*3.7)+Math.floor(position[1]/3))
    if(far){
      const l=tip.clone().add(polar(a-.94,.32,-.076))
      const r=tip.clone().add(polar(a+1.03,.334,-.072))
      sheet(maple[hue],[base,l,tip,r,tip.clone().add(polar(a,.316,-.115))],[0,2,1,0,3,2,1,2,4,2,3,4])
      continue
    }
    const petiole=lite?[base,tip]:[base,elbow,tip]
    stem(sheet,petiole.map((p,i)=>[...p.toArray(),i?.0065:.012]),lite?3:4,shoot)
    for(let k=0;k<(lite?2:3);k++){
      const b=a+(k===0?.109:k===1?-1.32:1.33),distance=.137+.083*rng(),tilt=.046-.156*rng()
      const start=k===0?tip:lite?base.clone().lerp(tip,.59):elbow
      const end=start.clone().add(polar(b,distance,tilt))
      if(!lite)stem(sheet,[[...start.toArray(),.005],[...end.toArray(),.0024]],3,shoot)
      const count=lite?5:6
      for(let q=0;q<count;q++){
        const u=q/(count-1)
        const origin=start.clone().lerp(end,lite?0:.14+.86*u)
        const angle=b+(q%2?1:-1)*(.27+1.49*(1-u))
        const len=(lite?.269:.122)+rng()*(lite?.157:.092)
        const shade=Math.min(6,hue+Math.floor(rng()*2.32))
        blade(sheet,origin,angle,len,-.68+.99*rng(),.42*(rng()-.5),shade,lite)
      }
    }
  }
}
export function acer(root,lite=false){
  const far=lite==='distant'
  const wood=group(root,'Twisted trunk and root flare'),leaves=group(root,'Scarlet crown')
  wood.scale.x=leaves.scale.x=.89
  const scaffold=botany(wood)
  stem(scaffold.sheet,spine,far?5:lite?8:11,bark,.194,!lite)
  if(!far)for(let i=0;i<(lite?5:9);i++){
    const a=tau*i/(lite?5:9),r=.291+.058*cos(i*2.31)
    stem(scaffold.sheet,[[.028,.148,-.012,.069],[...polar(a+.221,.161,.07).toArray(),.051],
      [...polar(a,r,.016).toArray(),.034],[...polar(a-.13,r+.127,-.068).toArray(),.014]],lite?4:8)
  }
  scaffold.flush()
  const crown=botany(leaves)
  for(const [i,[k,p,q,t]] of laterals.entries()){
    const start=[...spine[k].slice(0,3),Math.min(spine[k][3]*.88,p[3]*1.2)]
    // The two lower branches share their crotch.
    const line=i===1?[p,q,t]:[start,p,q,t]
    stem(crown.sheet,line,far?3:lite?4:6,bark,0,!lite)
    spray(crown.sheet,lite,t,i)
  }
  spray(crown.sheet,lite,spine.at(-1),15)
  crown.flush()
}
