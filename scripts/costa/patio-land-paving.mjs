import * as T from 'three'
import {box,cyl,group,mesh,finish,m,seed} from './street-kit.mjs'
import {face,grip,gutter,joint,paint,teal,white} from './sol-road-kit.mjs'

const {PI,cos,sin}=Math
const honey=[0xdec79f,0xd1b993,0xdcc8a8,0xd8bf9c,0xe4cda7].map((c,i)=>
  finish('Honey limestone '+i,c,.77,0,'stone'))
const cotto=finish('Red earth inlay',0xb56242,.62,0,'fired')
const sea=finish('Bottle green inlay',0x377275,.59,0,'fired')
const cream=finish('Pearl inlay',0xffedc8,.68,0,'stone')
const asphalt=finish('Pressed asphalt',0x484747,.95,0,'asphalt')
const iron=finish('Ironwork',0x423e38,.66,.39)

// Assemble coplanar top courses in one geometry per finish. Gaps between
// individual pavers reveal the continuous mortar bed a few mm below.
function courses(parent){
  const layers=new Map()
  function tile(mat,y,...points){
    if(!layers.has(mat))layers.set(mat,[])
    const p=layers.get(mat)
    for(let i=2;i<points.length;i++){
      const [a,b]=points[0],[c,d]=points[i-1],[e,f]=points[i]
      if((c-a)*(f-b)>(d-b)*(e-a))p.push(a,y,b,e,y,f,c,y,d)
      else p.push(a,y,b,c,y,d,e,y,f)
    }
  }
  function strip(mat,y,x1,x2,z1,z2){
    tile(mat,y,[x1,z1],[x1,z2],[x2,z2],[x2,z1])
  }
  function flush(){
    for(const [mat,p] of layers){
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
      geo.computeVertexNormals()
      mesh(parent,mat,geo)
    }
  }
  return {tile,strip,flush}
}

function compass(g,lite){
  const {tile,strip,flush}=courses(g),far=lite==='distant'
  const point=(r,a)=>[r*cos(a),6.24+r*sin(a)]
  const n=far?16:lite?32:64
  // A double ring surrounds a compass of split bicolour wind roses.
  function circle(r1,r2,material,y,n){
    for(let k=0;k<n;k++){
      const a=2*PI*k/n,b=2*PI*(k+1)/n
      if(!r1)tile(material,y,point(0,0),point(r2,a),point(r2,b))
      else tile(material,y,point(r1,a),point(r2,a),point(r2,b),point(r1,b))
    }
  }
  circle(0,2.23,cream,.003,n)
  circle(2.23,2.41,sea,.003,n)
  if(!far){
    circle(2.09,2.14,cotto,.004,n)
    if(!lite)circle(.3,.36,cotto,.007,n)
  }
  for(let k=0;k<16;k++){
    const a=k*PI/8,r=k%2?1.36:1.93
    const tip=point(r,a),hub=point(.57,a)
    const before=point(.68,a-PI/16),after=point(.68,a+PI/16)
    tile(k%2?cotto:sea,.005,hub,before,tip)
    tile(k%2?honey[1]:teal,.005,hub,after,tip)
    if(!far)tile(honey[4],.005,point(.31,a),before,hub,after)
  }
  if(!far){
    circle(0,.275,sea,.006,24)
    for(const side of [-1,1]){
      // Flush route ribbons turn toward each storefront. The shorter
      // return on the west wall leads to the office entrance.
      const x=2.72*side
      strip(sea,.003,x-.079,x+.079,-1.94,11.9)
      strip(cotto,.003,x+side*.127,x+side*.174,-1.94,11.9)
      if(side===1)for(const z of [3.48,8.99]){
        strip(sea,.003,-2.641,2.641,z-.068,z+.068)
      }
      tile(sea,.003,[x+side*.174,3.55],[x+side*.174,3.41],[side*4.29,2.01],[side*4.35,2.15])
      strip(sea,.003,side*4.35,side*14.94,2.01,2.15)
      if(!lite){
        for(let j=0;j<14;j++){
          const z=-1.55+j*.998
          strip(cream,.005,x-.081,x+.081,z,z+.079)
        }
        if(side===1)for(let j=0;j<12;j++){
          const a=PI*j/6
          tile(cotto,.005,point(1.735,a+.116),point(1.89,a+.151),point(1.77,a+.211))
        }
      }
    }
    strip(cotto,.003,-8.066,-7.934,-1.94,2.01)
  }
  flush()
}

export function court(root,lite=false){
  const far=lite==='distant'
  const g=group(root,'Plaza paving and subgrade')
  const {strip,flush}=courses(g)
  const rng=seed(1221)
  function lot(x1,x2,z1,z2){
    const w=x2-x1,d=z2-z1
    box(g,far?honey[2]:joint,(x1+x2)/2,-.151,(z1+z2)/2,w,far?.302:.296,d)
    if(far)return
    const nx=lite?Math.ceil(w/3):Math.round(w/1.42),nz=lite?Math.ceil(d/2.4):Math.round(d/.83)
    for(let j=0;j<nz;j++){
      const z=z1+j*d/nz
      let start=x1
      for(let i=0;i<nx+(j%2);i++){
        const end=Math.min(x2,x1+(i+1-.5*(j%2))*w/nx)
        strip(honey[Math.floor(rng()*5)],0,start+.006,end-.006,z+.006,z+d/nz-.006)
        start=end
      }
    }
  }
  // 24 × 12 m central hall and two 10 × 16 m wings are true openings.
  lot(-28,28,-18,-14)
  for(const s of [-1,1]){
    const edge=(a,b,z1,z2)=>lot(s<0?-b:a,s<0?-a:b,z1,z2)
    edge(12,28,-14,-8)
    edge(12,15,-8,-2)
    edge(25,28,-8,8)
  }
  lot(-15,15,-2,8)
  lot(-28,28,8,11.9)
  flush()
  compass(group(root,'Wayfinding and wind rose'),lite)
}

// The dropped kerbs span exactly the 5 m pedestrian axis. The landing
// falls 140 mm over 2.1 m, with flares continuing into the flat walks.
function approach(g,lite){
  const far=lite==='distant'
  const high=11.9,toe=14
  face(g,grip,[[-2.5,0,high],[2.5,0,high],[2.5,-.14,toe],[-2.5,-.14,toe]])
  for(const s of [-1,1]){
    const x=s*3.96,edge=s*2.5
    face(g,grip,[[edge,0,high],[x,0,high],[x,0,toe],[edge,-.14,toe]])
    face(g,gutter,[[edge,-.14,toe],[x,0,toe],[x,-.14,toe]],[0,0,1])
    const a=x+s*12.02
    box(g,honey[0],a,-.151,12.84,24.04,.302,1.88)
    box(g,m.edge,a,-.151,13.89,24.04,.302,.22)
    if(!lite){
      const {strip,flush}=courses(g)
      strip(joint,.002,a-12.02,a+12.02,13.762,13.78)
      strip(gutter,.002,a-12.02,a+12.02,12.83,12.844)
      for(let j=1;j<20;j++){
        const x=a-12.02+j*1.202
        strip(gutter,.002,x-.007,x+.007,high,13.762)
        strip(joint,.002,x-.01,x+.01,13.78,toe)
      }
      flush()
    }
  }
  box(g,gutter,0,-.221,12.95,7.92,.162,2.1)
  face(g,gutter,[[-3.96,0,high],[3.96,0,high],[3.96,-.14,high],[-3.96,-.14,high]],[0,0,-1])
  if(far)return
  const tactile=group(g,'Warning strip',0,-.14+.59/15,13.41)
  tactile.rotation.x=Math.atan(1/15)
  for(let i=0;i<10;i++)box(tactile,paint,(i-4.5)*.5,.002,0,.495,.006,.455)
  if(lite)return
  const geo=new T.BufferGeometry(),p=[],f=[]
  for(let i=0;i<50;i++)for(let j=0;j<4;j++){
    const x=(i-24.5)*.1,z=(j-1.5)*.104,h=p.length/3
    for(let k=0;k<5;k++){
      const a=2*PI*k/5
      p.push(x+.021*cos(a),.005,z+.021*sin(a))
      f.push(h+k,h+5,h+(k+1)%5)
    }
    p.push(x,.011,z)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setIndex(f)
  geo.computeVertexNormals()
  mesh(tactile,m.yellow,geo)
}

function drain(g,x,z){
  box(g,gutter,x,-.137,z,.81,.006,.336)
  box(g,iron,x,-.133,z,.739,.007,.287)
  for(let i=0;i<15;i++)box(g,m.iron,x+(i-7)*.048,-.129,z,.024,.006,.268)
  box(g,m.iron,x,-.126,z,.726,.005,.022)
}

function avenue(g,lite){
  const far=lite==='distant'
  box(g,asphalt,0,-.221,18,56,.162,8)
  const {tile,strip,flush}=courses(g)
  for(let j=0;j<9;j++){
    const z=18+(j-4)*.86
    strip(m.stripe,-.137,-2.45,2.45,z-.239,z+.239)
  }
  for(const s of [-1,1]){
    const edge=18+s*3.82
    strip(gutter,-.139,-28,-2.49,edge-.18,edge+.18)
    strip(gutter,-.139,2.49,28,edge-.18,edge+.18)
    strip(m.stripe,-.137,-28,-3.98,18+s*3.37,18+s*3.48)
    strip(m.stripe,-.137,3.98,28,18+s*3.37,18+s*3.48)
    strip(white,-.137,-s*3.65,-s*3.98,18+s*.14,18+s*3.47)
    for(const end of [-1,1])strip(paint,-.137,end*2.87,end*28,18+s*.046,18+s*.134)
    if(!far){
      // Through arrow, pointing east in the southern lane.
      const loc=(u,v)=>[-s*(8.3-u),18+s*(1.77+v)]
      strip(m.stripe,-.137,-s*9.89,-s*8.17,18+s*1.648,18+s*1.892)
      tile(m.stripe,-.137,loc(.13,-.428),loc(.13,.428),loc(1.56,0))
      if(!lite)for(const x of [-22.6,-5.2,5.2,22.6])drain(g,x,edge)
    }
  }
  flush()
  if(!lite)for(const [x,z] of [[-14.45,16.62],[16.8,19.9]]){
    cyl(g,m.iron,x,-.139,z,.357,.009,.357,24)
    cyl(g,iron,x,-.133,z,.313,.006,.313,24)
    cyl(g,m.iron,x,-.129,z,.134,.004,.134,16)
    for(let k=0;k<18;k++){
      const a=k*PI/9
      box(g,m.iron,x+.222*cos(a),-.129,z+.222*sin(a),.106,.004,.023).rotation.y=-a
    }
  }
}

export function crossing(root,lite=false){
  avenue(group(root,'Two lane avenue'),lite)
  approach(group(root,'Plaza ramp'),lite)
  approach(group(root,'Opposite ramp',0,0,36,PI),lite)
  box(root,honey[2],0,-.151,24.55,56,.302,.9)
}
