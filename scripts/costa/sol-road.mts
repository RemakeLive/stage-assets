// Avenida del Sol and Calle Mar. Four exact 3 m walks border two 7 m
// carriageways. The unbuilt quadrants beyond both ±6.5 m stay empty.
import type {SolDefinition} from "./sol-plan.mjs"
import {
  T, m, group, mesh, box, cyl, halfPi, radial, paint, joint, gutter, grip, pebble,
  face, horizontal
} from './sol-road-kit.mjs'
import {signals} from './sol-road-signals.mjs'

const center=4.46
const rampY=(x:number)=>.1+(x-3.5)/12

function corner(g:T.Group,low:boolean) {
  // The road fills the .96 m corner return. Separate swept courses retain
  // the vertical kerb, chamfer and drainage strip throughout the curve.
  const count=low?5:12
  const pt=(r:number,y:number,a:number)=>[center-r*Math.cos(a),y,center-r*Math.sin(a)]
  const c=3.5+(center-3.5)/2
  box(g,m.road,c,.025,c,.96,.05,.96)
  for(let i=0;i<count;i++) {
    const a=i*halfPi/count,b=(i+1)*halfPi/count
    const n=[-Math.cos((a+b)/2),0,-Math.sin((a+b)/2)]
    const strip=(mat:T.Material,r:number,y:number,R:number,Y:number,normal?:number[])=>face(g,mat,
      [pt(r,y,a),pt(r,y,b),pt(R,Y,b),pt(R,Y,a)],normal)
    strip(gutter,1.16,.1,.96,.1)
    strip(m.edge,.96,.1,.96,.232,n)
    strip(m.edge,.96,.232,.942,.25,n)
    if(!low) {
      strip(m.edge,.942,.25,.753,.25)
      strip(joint,.753,.25,.742,.25)
      if(i%3===0&&i>0) {
        face(g,joint,[pt(.94,.251,a),pt(.94,.251,a+.011),
          pt(.753,.251,a+.011),pt(.753,.251,a)])
      }
    }
    const r=low?.942:.742
    face(g,pebble,[pt(r,.25,a),pt(r,.25,b),[center,.25,center]])
  }
}

function tactile(g:T.Group,low:boolean) {
  const strip=group(g,'Tactile warnings',3.957,rampY(3.957),5.73)
  strip.rotation.z=Math.atan(1/12)
  if(low) {
    box(strip,m.yellow,0,.003,0,.47,.006,1.913)
    return
  }
  for(let i=0;i<4;i++) box(strip,m.yellow,0,.003,(i-1.5)*.479,.47,.008,.473)
  // Truncated warning domes, open underneath. One draw for all studs.
  const vertices=[],indices=[]
  for(let i=0;i<6;i++) for(let j=0;j<24;j++) {
    const k=vertices.length/3
    for(let s=0;s<5;s++) {
      const angle=s*2*Math.PI/5,dx=Math.sin(angle),dz=Math.cos(angle)
      const x=(i-2.5)*.077,z=(j-11.5)*.08
      vertices.push(x+.019*dx,.006,z+.019*dz,x+.013*dx,.013,z+.013*dz)
      const a=k+s*2,b=k+((s+1)%5)*2
      indices.push(a,b,b+1,a,b+1,a+1)
    }
    indices.push(k+1,k+3,k+5,k+1,k+5,k+7,k+1,k+7,k+9)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  mesh(strip,m.yellow,geo)
}

function ramp(g:T.Group,low:boolean) {
  // Clip the two adjacent slopes to their diagonal bisector. At the toe
  // the walking surface meets the asphalt, then rises 150 mm over 1.8 m.
  const a=[3.5,.25,4.46], b=[3.5,.1,4.73], c=[3.5,.1,6.73], d=[3.5,.25,7]
  const A=[4.46,.25,4.46], B=[4.73,rampY(4.73),4.73], C=[5.3,.25,6.73], D=[5.3,.25,7]
  face(g,pebble,[a,b,A])
  face(g,pebble,[A,b,B])
  face(g,grip,[b,c,C,[5.3,.25,5.3],B])
  face(g,pebble,[c,d,C])
  face(g,pebble,[d,D,C])
  face(g,m.edge,[a,b,[3.5,.1,4.46]],[-1,0,0])
  face(g,m.edge,[c,d,[3.5,.1,7]],[-1,0,0])
  // Provide the underside of the dropped apron and the flat upper landing.
  horizontal(g,gutter,.0,[[3.5,4.46],[4.46,4.46],[6.5,6.5],[6.5,7],[3.5,7]],false)
  face(g,gutter,[[3.5,0,4.46],[3.5,.1,4.46],[3.5,.1,7],[3.5,0,7]],[-1,0,0])
  face(g,m.stone,[[6.5,0,6.5],[6.5,.25,6.5],[6.5,.25,7],[6.5,0,7]],[1,0,0])
  horizontal(g,m.stone,.25,[[5.3,5.3],[6.5,6.5],[6.5,7],[5.3,7]])
  if(!low) {
    const seam=group(g,'Saw cuts',4.928,rampY(4.928),5.73)
    seam.rotation.z=Math.atan(1/12)
    box(seam,joint,0,0,0,.749,.004,.009)
    for(const x of [.369,-.369]) box(seam,joint,x,0,.304,.009,.004,1.386)
    for(let i=0;i<7;i++) box(seam,gutter,-.652+i*.031,0,0,.012,.004,1.981)
    box(g,joint,5.895,.25,6.404,.01,.003,.802)
  }
  tactile(g,low)
}

function paving(g:T.Group,end:number,low:boolean) {
  ramp(g,low)
  const len=end-7
  if(low) {
    box(g,m.edge,3.601,.125,7+len/2,.202,.25,len)
    box(g,m.stone,5.101,.125,7+len/2,2.798,.25,len)
    for(let i=8;i<end;i++) box(g,joint,5,.25,i,3,.002,.013)
    return
  }
  box(g,joint,3.602,.097,7+len/2,.204,.194,len)
  box(g,joint,5.102,.104,7+len/2,2.796,.208,len)
  // The grout and pavers share a top plane. Separate geometry underneath
  // the joints would introduce depth flicker in an aerial view.
  const top=(mat:T.Material,x1:number,x2:number,z1:number,z2:number)=>horizontal(g,mat,.25,[[x1,z1],[x2,z1],[x2,z2],[x1,z2]])
  for(let j=0;j<=3;j++) {
    const x=3.705+j*2.795/3
    top(joint,Math.max(3.705,x-.004),Math.min(x+.004,6.5),7,end)
  }
  face(g,m.stone,[[6.5,.208,7],[6.5,.25,7],[6.5,.25,end],[6.5,.208,end]],[1,0,0])
  for(const z of [7,end]) face(g,m.stone,[[3.705,.208,z],[3.705,.25,z],
    [6.5,.25,z],[6.5,.208,z]],[0,0,z===end?1:-1])
  for(let i=0;i<len;i++){
    const z=i+7.5
    const section=[[3.5,.193],[3.5,.232],[3.518,.25],[3.705,.25],[3.705,.193]]
    const profile=(s:number)=>section.map(([x,y])=>[x,y,z+s*.495])
    const a=profile(-1),b=profile(1)
    face(g,m.edge,a,[0,0,-1])
    face(g,m.edge,b,[0,0,1])
    for(let k=1;k<5;k++) {
      const n=[[-1,0,0],[-1,1,0],[0,1,0],[1,0,0]][k-1]
      face(g,m.edge,[a[k-1],a[k],b[k],b[k-1]],n)
    }
    for(let j=0;j<3;j++) {
      const mat=(j*7+i*3)%11===0?pebble:m.stone
      const x=3.705+j*2.795/3
      top(mat,x+.004,x+2.795/3-.004,z-.5,z+.492)
      top(joint,x+.004,x+2.795/3-.004,z+.492,z+.5)
    }
  }
}

function drain(g:T.Group,z:number) {
  box(g,m.iron,3.363,.105,z,.251,.012,.646)
  box(g,m.dark,3.363,.112,z,.202,.006,.594)
  for(let j=0;j<12;j++) box(g,gutter,3.363,.116,z+(j-5.5)*.049,.204,.005,.018)
  box(g,m.iron,3.363,.118,z,.019,.005,.581)
  for(const side of [-1,1]) cyl(g,m.steel,3.364,.112,z+side*.309,.009,.005,.009,6)
}

function cover(g:T.Group,x:number,z:number,low:boolean) {
  const p=group(g,'Inspection cover',x,.1,z,.339)
  cyl(p,m.iron,0,.002,0,.392,.006,.392,low?12:32)
  cyl(p,m.dark,0,.005,0,.355,.005,.355,low?12:32)
  if(low)return
  cyl(p,m.iron,0,.008,0,.339,.004,.339,32)
  for(let i=-5;i<=5;i++) {
    const span=2*Math.sqrt(.317**2-(i*.054)**2)
    box(p,m.dark,i*.054,.011,0,.011,.004,span)
    box(p,m.dark,0,.011,i*.054,span,.004,.011)
  }
  cyl(p,m.dark,0,.013,0,.124,.004,.124,24)
  cyl(p,m.iron,0,.015,0,.111,.004,.111,24)
  for(const side of [-1,1]) box(p,m.dark,.259*side,.015,0,.071,.006,.045)
  for(let i=0;i<10;i++) {
    const a=i*Math.PI/5
    cyl(p,m.steel,.37*Math.sin(a),.006,.37*Math.cos(a),.009,.005,.009,6)
  }
}

// Cut the paint contours into one continuous carriageway. Thin overlapping
// decals shimmer at typical aerial camera distances, even with a depth bias.
function patch(g:T.Group,mat:T.Material,outer:number[][],holes:number[][][]=[]) {
  const xy=(pts:number[][])=>pts.map(([x,z])=>new T.Vector2(x,z))
  const points=[...outer,...holes.flat()]
  const geometry=new T.BufferGeometry()
  const triangles=T.ShapeUtils.triangulateShape(xy(outer),holes.map(xy))
  geometry.setAttribute('position',new T.Float32BufferAttribute(points.flatMap(([x,z])=>[x,.1,z]),3))
  geometry.setIndex(triangles.flat().reverse())
  geometry.computeVertexNormals()
  mesh(g,mat,geometry)
}

function surface(g:T.Group,low:boolean) {
  const boundary:number[][]=[],holes:number[][][]=[]
  const count=low?5:12
  for(const [arm,[,end]] of radial.entries()) {
    const world=([x,z]:number[])=>[[x,z],[z,-x],[-x,-z],[-z,x]][arm]
    boundary.push(world([-3.3,end]),world([3.3,end]))
    for(let i=0;i<=count;i++){
      const a=halfPi*i/count
      boundary.push(world([center-1.16*Math.cos(a),center-1.16*Math.sin(a)]))
    }
    const paintLine=(m:T.Material,shape:number[][])=>{
      const points=shape.map(world)
      holes.push(points)
      patch(g,m,points)
    }
    const rect=(m:T.Material,x:number,w:number,a:number,b:number)=>paintLine(m,[[x-w/2,a],[x+w/2,a],[x+w/2,b],[x-w/2,b]])
    for(let j=-4;j<=4;j++) rect(m.stripe,j*.723,.391,4.73,6.73)
    rect(m.stripe,1.711,3.06,7.49,7.81)
    for(const s of [-1,1]) {
      rect(paint,.097*s,.093,7.157,15.035)
      rect(m.stripe,3.168*s,.082,7.941,end-.031)
    }
    for(let z=16.3;z<end;z+=3.3) rect(paint,0,.115,z,Math.min(z+1.81,end-.034))
    paintLine(m.stripe,[[1.79,8.82],[1.378,9.922],[1.7025,9.922],[1.7025,11.003],
      [1.259,10.461],[1.259,10.164],[.593,10.552],[1.259,10.94],[1.259,10.666],
      [1.7025,11.33],[1.7025,12.178],[1.8775,12.178],[1.8775,9.922],[2.202,9.922]])
  }
  patch(g,m.road,boundary,holes)
}

function reflectors(g:T.Group) {
  for(const z of [8.382,10.7,13.8,16.019,19.411]) {
    box(g,m.dark,0,.106,z,.093,.013,.107)
    for(const s of [-1,1]) box(g,paint,0,.113,z+s*.029,.073,.012,.032)
  }
}

export function road(g:T.Group,low=false) {
  const asphalt=group(g,'Sol • road and paint')
  const sidewalk=group(g,'Mar • crossings and walks')
  box(asphalt,m.road,0,.025,0,7,.05,7)
  surface(asphalt,low)
  for(const [label,end,yaw,eastWest] of radial) {
    const lane=group(asphalt,label,0,0,0,yaw)
    const pavingArm=group(sidewalk,label,0,0,0,yaw)
    box(lane,m.road,0,.025,(3.5+end)/2,7,.05,end-3.5)
    face(lane,m.road,[[-3.5,.05,end],[3.5,.05,end],[3.5,.1,end],[-3.5,.1,end]],[0,0,1])
    corner(pavingArm,low)
    if(!low) reflectors(lane)
    cover(lane,-.964,eastWest?18.905:13.506,low)
    for(const s of [-1,1]) {
      const walk=group(pavingArm,'Kerb')
      walk.scale.x=s
      box(walk,gutter,3.4,.075,(center+end)/2,.2,.05,end-center)
      paving(walk,end,low)
      if(!low) for(const z of [7.963,15.539]) drain(walk,z)
    }
  }
}

// The compact block preserves all four clear curb openings and mast positions.
export function lightRoad(root:T.Group) {
  road(root,true)
  signals(root,true)
}

export const solRoad:SolDefinition[]=[
  ['costa-cruce','Sol · four-way crossing','Streets',road],
  ['costa-cruce-signals','Sol · signals and avenue lights','Streets',signals]
]
