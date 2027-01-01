// CC0 • removable urban context for Casa Senda. All coordinates are in the
// site frame. Savia is the existing full-detail catalog GLB, parked separately.
import type {XYZ} from '../../sdk/shared/types.mjs'
import * as T from 'three'
import {bakeRooms} from './bake-rooms.mjs'
import {m,seed,finish,group,box,mesh,cyl,beam} from './street-kit.mjs'

export const vehicle:{id:string;position:XYZ;rotation:XYZ}={id:'costa-savia',position:[4.9,-.413,13.5],rotation:[0,-90,0]}

const {sin,cos,PI}=Math
const walk=-.26, road=-.413, width=68, farCurb=23.4
const joint=finish('Cut joint',0x706d65,.88)
const paver=finish('Warm grey granite',0xbdb7ab,.836,0,'stone')
const sill=finish('Dark basalt',0x827e70,.79,0,'stone')
const gutter=finish('Gutter',0x95928b,.81,0,'concrete')
const pale=finish('Pale stripe',0xe9e6d5,.6,0,'concrete')
const black=finish('Iron recess',0x292b28,.69,.47)
const hedge=finish('Garden margin',0x7d854b,.91,0,'grass')
const crown=[0x446244,0x536c39,0x74874a,0x375540,0x627f55,0x839357]
  .map(c=>finish('Evergreen',c,.89,0,'canopy'))
const plaster=[0xf4e6ce,0xc9bbb2,0xd0c7ac,0xe5d3be,0xc29b81,0xb4bdaf]
  .map(c=>finish('Mineral render',c,.8))
const pane=finish('Blue grey windows',0x5a747b,.29,.21)
const shade=finish('Loggia shade',0x485961,.36,.29)
const bark=finish('Bark',0x654e33,.817)
const roof=finish('Roof coping',0x989085,.64)

function plane(g: T.Group,mat: T.Material,y: number,x1: number,z1: number,x2: number,z2: number) {
  const surface=new T.PlaneGeometry(x2-x1,z2-z1)
  mesh(g,mat,surface,(x1+x2)/2,y,(z1+z2)/2).rotation.x=-PI/2
}

// Coplanar painted inlays. Cutting the actual asphalt silhouette lets the
// film move between aerial and street views without overlapping decals.
function carriageway(g: T.Group) {
  const holes:number[][][]=[]
  function marking(mat: T.Material,x: number,z: number,w: number,d: number) {
    plane(g,mat,road,x,z,x+w,z+d)
    holes.push([[x,z],[x+w,z],[x+w,z+d],[x,z+d]])
  }
  // Parallel parking pockets are 5.8 m long. Leave the garden entrance free.
  for(const s of [-1,1]){
    for(let i=0;i<6;i++) {
      const x=s*(2+i*5.8)
      marking(pale,x-.045,12.592,.09,.569)
      marking(pale,x-.045,14.121,.09,.562)
      marking(pale,x-.446,14.694,.892,.089)
      if(i<5) {
        const mid=x+s*2.9
        marking(pale,mid-.596,14.694,1.192,.089)
      }
    }
  }
  for(let i=-12;i<=12;i++)marking(m.yellow,i*5.24-1.31,17.747,2.62,.106)
  for(let i=-10;i<=10;i++)marking(pale,i*5.8-1.69,20.866,3.38,.077)
  const outer=[[-width,12.406],[width,12.406],[width,farCurb-.206],[-width,farCurb-.206]]
  const vectors=(pts:number[][])=>pts.map(v=>new T.Vector2(...v))
  const triangles=T.ShapeUtils.triangulateShape(vectors(outer),holes.map(vectors))
  const surface=new T.BufferGeometry()
  surface.setAttribute('position',new T.Float32BufferAttribute(
    [...outer,...holes.flat()].flatMap(([x,z])=>[x,road,z]),3))
  surface.setIndex(triangles.flat().reverse())
  surface.computeVertexNormals()
  mesh(g,m.road,surface)
  plane(g,gutter,road,-width,12.2,width,12.406)
  plane(g,gutter,road,-width,farCurb-.206,width,farCurb)
}

function grate(g: T.Group,x: number) {
  // Recessed cast frame with herringbone ribs and end bolts.
  const p=group(g,'Storm inlet',x,road,12.343)
  box(p,m.iron,0,.002,0,.734,.009,.258)
  box(p,black,0,.007,0,.668,.005,.211)
  for(let j=0;j<12;j++) {
    for(const s of [-1,1])box(p,m.iron,(j-5.5)*.054,.011,s*.053,.02,.009,.117).rotation.y=.309*s
  }
  box(p,m.iron,0,.013,0,.666,.006,.018)
  for(const s of [-1,1])cyl(p,m.steel,s*.351,.009,0,.011,.008,.011,6)
}

function manhole(root: T.Group,x: number,z: number) {
  const g=group(root,'Utility lid',x,road,z,.272)
  for(const [mat,y,r] of [[m.iron,.001,.358],[black,.004,.324],[m.iron,.007,.299]] as const){
    cyl(g,mat,0,y,0,r,.005,r,32)
  }
  for(let j=-5;j<=5;j++) {
    const w=2*Math.sqrt(.278**2-(j*.05)**2)
    box(g,black,j*.05,.01,0,.009,.003,w)
    box(g,black,0,.01,j*.05,w,.003,.009)
  }
  for(const s of [-1,1]) box(g,black,s*.224,.012,0,.09,.008,.046)
  cyl(g,black,0,.014,0,.106,.005,.106,20)
  cyl(g,m.iron,0,.017,0,.079,.006,.079,20)
}

function sidewalk(g: T.Group) {
  // 1700 mm from the ramp landing to the curb face, matching the Kiri site.
  // The path continues straight across the pavement as two courses of stone.
  const curb=12.2,edge=curb-.185
  const run=20.44
  box(g,m.edge,0,(road+walk)/2,curb-.0925,2*width,walk-road,.185)
  box(g,m.edge,0,(road+walk)/2,farCurb+.0925,2*width,walk-road,.185)
  plane(g,paver,walk,-width,farCurb+.185,width,farCurb+1.7)
  plane(g,paver,walk,-width,10.5,-run,edge)
  plane(g,paver,walk,run,10.5,width,edge)
  const seam=.006
  for(const s of [-1,1]){
    const cuts=[0,1.105,...Array.from({length:16},(_,i)=>1.105+(i+1)*(run-1.105)/16)]
    for(let i=1;i<cuts.length;i++) {
      const a=cuts[i-1],b=cuts[i]
      const x1=s>0?a:-b,x2=s>0?b:-a
      for(let j=0;j<2;j++) {
        const z=10.5+j*(edge-10.5)/2
        const mat=i===1?sill:(i*5+j)%7===0?m.edge:paver
        plane(g,mat,walk,x1+seam,z+seam,x2-seam,z+(edge-10.5)/2-seam)
      }
      box(g,joint,(x1+x2)/2,walk-.032,(10.5+edge)/2,x2-x1,.052,edge-10.5)
      box(g,joint,x2-.006,walk,12.107,.012,.003,.185)
      box(g,joint,x2-.006,(walk+road)/2,12.2,.012,.151,.004)
    }
    for(const x of [1.063,1.087])box(g,m.brass,s*x,walk,11.25,.008,.004,1.5)
  }
  for(const x of [-17.4,-8.43,-1.826,8.43,17.4])grate(g,x)
  manhole(g,-5.689,15.093)
  manhole(g,12.438,18.519)
}

// Clustered canopies and tapered trunks kept simple outside the garden.
// Perturb every lobe before calculating smooth normals so adjacent trees
// differ even when the species is shared.
function clump(g: T.Group,rng: () => number,x: number,y: number,z: number,w: number,h: number,d: number,mat: T.Material) {
  const geo=new T.IcosahedronGeometry(1,0)
  const p=geo.attributes.position
  for(let i=0;i<p.count;i++) {
    const a=p.getX(i),b=p.getY(i),c=p.getZ(i)
    const k=1+.118*sin(5*a+14*b-8*c)
    p.setXYZ(i,a*k,b*k,c*k)
    geo.attributes.normal.setXYZ(i,a,b,c)
  }
  const o=mesh(g,mat,geo,x,y,z)
  o.rotation.y=rng()*PI
  o.scale.set(w,h,d)
}

function tree(g: T.Group,rng: () => number,x: number,z: number,h: number,lite=false) {
  const p=group(g,'Street tree',x,walk,z,rng()*PI)
  p.scale.setScalar(h)
  beam(p,bark,[0,0,0],[.018,.685,-.017],.024,.012,6)
  const hue=Math.floor(rng()*3)
  for(let i=0;i<(lite?3:5);i++) {
    const a=i*2.4,r=.196*(.86+.32*rng()),b=.543+.147*rng()
    const dx=sin(a)*r,dz=cos(a)*r
    if(!lite)beam(p,bark,[.011,.353,-.01],[dx,b,dz],.013,.007,4)
    clump(p,rng,dx,b+.032,dz,.222,.214,.211,crown[(hue+i)%5])
  }
  clump(p,rng,.032,.841,-.014,.278,.201,.243,crown[2+hue])
}

function lantern(g: T.Group,x: number) {
  const p=group(g,'Bronze path light',x,walk,11.787)
  cyl(p,m.iron,0,.109,0,.171,.218,.114,10)
  cyl(p,m.dark,0,2.661,0,.093,5.161,.053,10)
  cyl(p,m.brass,0,.34,0,.107,.074,.107,10)
  beam(p,m.dark,[0,4.816,0],[0,5.289,.484],.031,.027)
  beam(p,m.dark,[0,5.198,-.04],[0,5.377,.968],.064,.042)
  box(p,m.dark,0,5.337,1.112,.334,.116,.776)
  box(p,m.diffuser,0,5.274,1.118,.269,.015,.652)
}

// Deliberately set back the first tree line to keep the end elevations open
// when filming from either side of the front garden.
function verges(g: T.Group) {
  const rng=seed(724495)
  plane(g,hedge,walk,-width,-width,width,-10.5)
  plane(g,hedge,walk,-width,farCurb+1.7,width,width)
  for(const s of [-1,1]) {
    plane(g,hedge,walk,s<0?-width:12,-10.5,s<0?-12:width,10.5)
    // Extend the garden's short screens in low ashlar and a cedar coping.
    const p=group(g,'Senda side boundary')
    box(p,m.stone,s*12.142,.104,1.919,.284,.728,16.97)
    box(p,bark,s*12.142,.498,1.919,.321,.066,17.014)
    for(let i=0;i<5;i++) {
      const z=10.256-i*1.202
      box(p,sill,s*12.134,.136,z,.371,.792,.192)
      if(i<4)for(let j=0;j<4;j++) {
        box(p,m.wood,s*12.101,.6+j*.111,z-.603,.058,.066,1.182)
      }
      box(p,bark,s*12.134,.733,z,.146,.519,.12)
    }
    for(let j=0;j<18;j++) {
      const h=.48+.42*rng(),z=9.89-j*1.147
      clump(g,rng,s*(12.739+.352*rng()),walk+.316,z,.892,h,.941,crown[j%5])
    }
    for(const [x,z,h] of [[16.2,8.38,4.92],[18.8,-1.78,6.94],[14.85,-8.45,5.174],
      [26.67,8.24,5.427],[31.4,7.46,4.161],[19.16,27.6,5.79]]) {
      tree(g,rng,s*x,z+1.3*(rng()-.5),h+.578*rng())
    }
    for(const x of [18.46,34.46])lantern(g,s*x)
    // Low park wall and hedge on the opposite pavement.
    box(g,m.stone,29.8*s,.12,25.487,37.12,.76,.313)
    box(g,m.edge,29.8*s,.544,25.487,37.23,.088,.391)
    for(const x of [12,16,20,24,28,32]){
      clump(g,rng,x*s,.541,26.64,2.893,.832,1.093,crown[x%5])
    }
  }
  for(let j=0;j<26;j++){
    const x=(j-12.5)*1.287
    clump(g,rng,x,walk+.52,-11.871-rng(),1.675,.973+rng()*.614,1.861,crown[j%5])
    if(j%3===1)tree(g,rng,x,-15.412-rng()*4.69,4.9+2.42*rng(),true)
  }
}

// Only the elevations facing the lot need windows. Horizontal strips of
// recessed glazing alternate with projecting slab edges and vertical fins.
function city(g: T.Group) {
  const rng=seed(2273)
  function block(x: number,z: number,w: number,d: number,levels: number,yaw: number,near=false) {
    const p=group(g,'Distant apartments',x,walk,z,yaw)
    const mat=plaster[Math.floor(rng()*plaster.length)]
    const h=levels*3.06
    box(p,mat,0,h/2,0,w,h,d)
    if(near) box(p,roof,0,h+.11,0,w+.23,.22,d+.208)
    const plantH=1.228+1.71*rng()
    if(near||levels>4)box(p,mat,(rng()-.5)*w*.43,h+(near?.22:0)+plantH/2,-.21,w*.402,plantH,d*.42)
    if(!near&&levels>5&&z<0) {
      cyl(p,shade,-w*.26,h+1.305,d*.28,.072,2.187,.043,5)
      box(p,roof,-w*.26,h+2.039,d*.28,1.245,.032,.081)
    }
    // Keep a solid jamb and a varying balcony return on the sunlit side.
    const split=rng()>.59,side=yaw===0?-Math.sign(x):Math.sign(x)
    const front=d/2+.048,margin=.481+rng()*1.187
    function vertical(material: T.Material,x: number,y: number,z: number,w: number,h: number,turn=0) {
      const o=mesh(p,material,new T.PlaneGeometry(w,h),x,y,z)
      o.rotation.y=turn
    }
    for(let i=0;i<levels;i++){
      const y=1.694+3.06*i
      if(split){
        for(const s of [-1,1])vertical(i%3?pane:shade,s*w*.226,y,front,w*.365,1.75)
      }else vertical(i%3?pane:shade,0,y,front,w-margin*2,1.769)
      vertical(pane,(w/2+.046)*side,y,.254,d*.627,1.713,side*PI/2)
      if(near){
        // Deep slab edges, modelled as a nosing with a horizontal return.
        const left=-w/2+.335,right=split?w*.103:w/2-.335
        plane(p,mat,y-.902,left,d/2,right,d/2+.671)
        vertical(mat,(left+right)/2,y-1.015,d/2+.671,right-left,.226)
      }
    }
    if(near) {
      for(const i of [-2,-1,1,2])box(p,i%2?mat:roof,w*.161*i,h/2,d/2+.137,.188,h,.282)
      box(p,mat,w*.315,h*.494,d/2+.495,.326,h*.988,1.032)
      vertical(shade,-w*.214,1.344,d/2+.092,w*.279,2.688)
    }
  }
  for(const s of [-1,1]) {
    for(const [x,z,w,d,n] of [[28.8,1.167,11.2,7.8,2],[31.55,-12.61,10.721,9.2,4],
      [44.49,3.625,12.243,8.73,4],[38.881,32.258,12.5,8.73,5]]) {
      block(x*s,z,w,d,n+(s<0?1:0),-s*PI/2,true)
    }
    for(const z of [-40,-20,3,29]) {
      block((53+rng()*5)*s,z,11+rng()*4,9.2,3+Math.floor(4*rng()),-s*PI/2)
    }
    for(const z of [-37.4,40.5]) {
      const angle=z<0?0:PI
      for(const [x,w] of [[6.456,11.918],[18.05,9.621],[30.168,10.121]]) {
        block(s*x,z+(rng()-.5)*5,w,8.248,(x<10?2:3)+Math.floor(rng()*2),angle,z<0)
      }
    }
    for(const z of [-53.74]){
      for(const x of [8.71,24.82,39.65]) {
        block(s*x,z+rng()*3.221,11.542,9.61,3+Math.floor(5*rng()),z<0?0:PI)
      }
    }
  }
}

export function street(root: T.Group) {
  const recipes=new Map([['road',carriageway],['sidewalk',sidewalk],['garden',verges],['skyline',city]])
  bakeRooms(root,recipes,[...recipes.keys()].map(k=>[k,0,0,0]),()=> 'Senda streetscape')
}
