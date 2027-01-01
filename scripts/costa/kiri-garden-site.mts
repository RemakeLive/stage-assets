import type {Detail as CostaDetail} from '../../sdk/shared/types.mjs'
import type {Object3D as CostaObject3D,Group as CostaGroup} from 'three'
// The exterior datum is -260 mm. Leave the four rain-chain splash bowls
// at (±8.14, ±5.71) exposed, including under the clear eaves.
import * as T from 'three'
import {group,box,cyl,finish,m,seed} from './street-kit.mjs'
import {basalt,rock,moss,opal,slab,cushion,grasses,stoneLight} from './kiri-garden-stone.mjs'
import {stem,botany,blade} from './kiri-garden-maple.mjs'
const {sin,cos,PI}=Math
const tau=2*PI,grade=-.26
const basaltLight=finish('Honed andesite',0x8d8981,.74,0,'stone')
const earth=finish('Crushed shell',0xbfb5a4,.94,0,'asphalt')
const char=finish('Charred cedar',0x362e28,.8,0,'walnut')
const slat=finish('Oiled cedar edge',0x795239,.62,0,'oak')

const foliage=[0x3b582a,0x446631,0x638238].map((c,i)=>finish('Pine needle '+i,c,.86,0,'canopy'))

function path(root:CostaGroup,lite:CostaDetail){
  const far=lite==='distant'
  const g=group(root,'Stone bridge and landing')
  box(g,basalt,0,-.13,5.698,2.21,.26,.396)
  const z=5.896,d=10.5-z,angle=Math.atan(-grade/d),span=d/Math.cos(angle)
  const ramp=group(g,'Rising path',0,grade/2,z+d/2)
  ramp.rotation.x=angle
  box(ramp,far?basalt:char,0,far?-.122:-.102,0,2.21,far?.156:.196,span)
  if(far){
    box(ramp,basalt,0,-.022,0,2.21,.044,span)
    return
  }
  const pitch=span/7
  for(let i=0;i<7;i++){
    const u=-span/2+i*pitch
    const start=i?u+.005:u,end=i===6?u+pitch:u+pitch-.005
    for(const s of [-1,1]){
      box(ramp,(i+(s+1)/2)%3?basaltLight:rock[2],s*.524,-.022,(start+end)/2,1.04,.044,end-start)
      if(!lite)box(ramp,m.brass,s*1.067,-.011,(start+end)/2,.008,.02,end-start)
    }
  }
  for(const side of [-1,1]){
    box(ramp,basalt,side*1.088,-.022,0,.034,.044,span)
    box(ramp,opal,side*1.107,-.055,0,.006,.016,span-.156)
    if(!lite)for(let i=0;i<92;i++)box(ramp,m.dark,side*1.057,-.023,(i-45.5)*.05,.026,.019,.014)
  }
  const lights=group(root,'Cedar path lanterns')
  for(const [s,z] of [[-1,7.71],[1,7.37],[-1,9.681],[1,9.166]] as const){
    const b=group(lights,'Sill lantern',s*1.38,grade,z)
    box(b,basalt,0,.036,0,.201,.072,.201)
    box(b,char,0,.164,0,.155,.244,.155)
    box(b,opal,0,.331,0,.124,.121,.124)
    box(b,m.dark,0,.413,0,.179,.046,.179)
    if(!lite)for(const x of [-.069,.069])for(const z of [-.069,.069])box(b,char,x,.331,z,.017,.124,.017)
  }
  if(!lite){
    const {sheet,flush}=botany(g)
    const rng=seed(77371)
    for(let i=0;i<12;i++){
      const x=(i%2?1:-1)*(.746+.179*rng()),z=6.21+rng()*3.968
      const a=i*1.731,y=(z-5.896)*grade/d
      blade(sheet,new T.Vector3(x,y+.005,z),a,.083+.049*rng(),-.056*sin(a),-.037*cos(a),i%5)
    }
    flush()
  }
}

// The side path is offset from the facade so the eaves remain visible.
// Each flag has its own clipped plan, while all walking faces stay level.
function stones(g:CostaObject3D,lite:CostaDetail){
  if(lite==='distant')return
  const rng=seed(4661)
  function step(x:number,z:number,r:number,theta:number){
    const o=cyl(g,rng()<.38?rock[2]:basaltLight,x,grade+.002,z,r,.054,r,lite?6:8)
    const p=o.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      const X=p.getX(i),Z=p.getZ(i)
      const k=1+.107*sin(X*8+Z*11+theta)
      p.setXYZ(i,X*k,p.getY(i),Z*k)
    }
    o.geometry.computeVertexNormals()
    o.rotation.y=theta
    o.scale.x=1.58
  }
  for(const s of [-1,1]){
    for(let i=0;i<10;i++)step(s*(1.684+i*.748),6.691+.144*cos(i*.77+s),.302+.032*rng(),1.416+.351*rng())
    for(let i=0;i<18;i++)step(s*(8.977+sin(i*.49)*.173),5.983-.746*i,.291+.026*rng(),.34*rng()-.17)
  }
  for(let i=0;i<23;i++)step((i-11)*.772,-7.416+.134*cos(i*.66),.315,1.29+.47*rng())
}

function border(g:CostaObject3D,lite:CostaDetail){
  const far=lite==='distant',rng=seed(2954),clumps=[]
  // Asymmetric groups of three anchor the sight lines through the shoji.
  const beds=[
    [-4.28,8.673,1.32,.41,.862],[-7.779,8.58,1.553,.558,.847],[4.49,8.39,1.663,.362,.71],[8.02,8.739,1.595,.446,.923],
    [-10.506,3.835,.792,.709,1.376],[10.534,3.164,.789,.567,1.604],
    [-10.63,-1.87,.712,.614,1.625],[10.546,-3.053,.748,.574,1.663],
    [-10.501,-7.627,.716,.627,1.586],[10.72,-7.083,.577,.863,1.388],
    [-6.615,-8.961,1.391,.464,.625],[-2.817,-8.976,1.44,.607,.692],
    [2.98,-8.977,1.329,.462,.631],[6.833,-8.905,1.653,.568,.711],
  ]
  for(const [i,[x,z,w,h,d]] of beds.entries()){
    const key=i%3,phase=rng()*tau
    cushion(g,lite,moss[key],x,grade-.075,z,w,h,d,.028)
    slab(g,lite,rock[key],x-.156,grade-.021,z-.068,.39,h*1.374,.338,phase)
    if(far)continue
    const vertical=d>w
    for(const k of [-1,1]){
      const u=x+(vertical?.043:.88*w)*k,v=z+(vertical?.84*d:.216)*k
      const r=.42+.224*rng()
      cushion(g,lite,moss[1+key],u,grade-.059,v,r,.25+.194*rng(),r,.3)
      if(!lite)slab(g,lite,rock[1+key],u+.154,grade-.056,v+.212,.219,.31+.139*rng(),.241,phase)
      clumps.push([u-.067,grade+.101,v+.242,.287+.276*rng()])
    }
  }
  if(!lite){
    const stones=group(g,'Scree')
    for(let i=0;i<39;i++){
      const s=i%2===0?-1:1
      const x=s*(1.9+8.12*rng()),z=9.46+.636*rng()
      const r=.052+.117*rng()
      slab(stones,'distant',rock[i%4],x,grade-.013,z,r,r*.846,r*.768,i*.6)
    }
    stoneLight(g,false,2.529,grade,8.539,1.07)
  }
  grasses(g,lite,clumps,12)
}

export function site(root:CostaGroup,lite:CostaDetail=false){
  const g=group(root,'Outer garden')
  box(g,earth,0,-.434,0,24,.348,21)
  path(root,lite)
  stones(g,lite)
  border(g,lite)
}

// A continuous basalt sill takes the end grain clear of the soil. The
// shorter side runs end before the foreground to keep the entry open.
function screen(g:CostaObject3D,lite:CostaDetail,length:number,n:number,height:number){
  const far=lite==='distant'
  box(g,basalt,0,.164,0,length,.328,.236)
  box(g,char,0,.364+height/2,-.014,length,height,.069)
  box(g,far?char:slat,0,.4+height,0,length+.067,.087,.162)
  if(far)return
  for(let j=0;j<=n;j++){
    const x=length*(j/n-.5)
    box(g,char,x,.228+height/2,0,.117,height+.346,.13)
    box(g,m.dark,x,.361,.006,.14,.147,.152)
  }
  if(lite)return
  box(g,m.dark,0,.465+height,0,length+.123,.052,.21)
  for(let i=0;i<n;i++){
    const w=length/n,x=-length/2+(i+.5)*w
    if(i%4===1||i%4===2){
      for(let j=0;j<9;j++)box(g,slat,x+w*((j+.5)/9-.5),.361+height/2,.045,.036,height,.062)
    }else{
      for(let j=1;j<7;j++)box(g,m.dark,x,.361+height*j/7,.025,w-.12,.017,.019)
    }
    for(const y of [.445,.261+height])box(g,char,x,y,.046,w-.13,.081,.053)
  }
}

// Trained pines. Pads follow the end of each branch and the lower
// silhouette is broken by individual sprays of needles.
function pine(g:CostaObject3D,lite:CostaDetail,x:number,z:number,scale:number,yaw:number){
  const far=lite==='distant',tree=group(g,'Niwaki',x,grade,z,yaw)
  tree.scale.setScalar(scale)
  const {sheet,flush}=botany(tree)
  const nodes=[[0,0,0,.142],[-.107,.814,-.062,.105],[.292,1.469,.045,.085],[.158,2.04,.113,.071],
    [.42,2.49,.089,.061],[.244,3.02,.043,.043],[.453,3.388,.136,.022]]
  stem(sheet,nodes,far?3:lite?5:8)
  const rng=seed(Math.round(z*491+x*88))
  function pad(x:number,y:number,z:number,w:number,h:number,d:number,index:number){
    const n=far?6:lite?7:12
    const rings=far?[0]:lite?[-.32,.601]:[-.63,-.247,.276,.822]
    const p=[],f=[],phase=index*.817
    function pt(a:number,b:number){
      const u=cos(b)*(1+.12*sin(3*a+phase)+.056*cos(5*a-.21*index))
      return new T.Vector3(x+w*u*cos(a),y+h*(sin(b)+.173*sin(4*a+phase)*u),z+d*u*sin(a))
    }
    for(const [j,b] of rings.entries())for(let i=0;i<n;i++){
      p.push(pt(i*tau/n,b))
      const k=j*n+i,l=j*n+(i+1)%n
      if(j)f.push(k-n,k,l,k-n,l,l-n)
    }
    const end=p.length
    p.push(new T.Vector3(x,y+h,z),new T.Vector3(x,y-h*.813,z))
    for(let i=0;i<n;i++){
      const j=(i+1)%n
      f.push(end,end-n+j,end-n+i,end+1,i,j)
    }
    sheet(foliage[index%3],p,f)
    if(lite)return
    for(let j=0;j<32;j++){
      const a=tau*rng(),b=.76*rng()
      const tip=pt(a,b)
      const u=new T.Vector3(.062*sin(a),.014,-.062*cos(a))
      const base=tip.clone().lerp(new T.Vector3(x,y,z),.235)
      const col=foliage[(j+1)%3]
      const crown=tip.clone().add(new T.Vector3(.071*cos(a),.066,.071*sin(a)))
      const left=tip.clone().sub(u),right=tip.clone().add(u)
      sheet(col,[base,left,crown,right],[0,2,1,0,3,2])
    }
  }
  for(let i=0;i<7;i++){
    const t=i/7,a=i*2.4+.11
    const k=1+Math.floor(5*t)
    const [X,Y,Z,r]=nodes[k],h=Y+.475
    const u=X+.78*(1-.44*t)*cos(a),v=Z+.643*sin(a)
    const elbow=[(u+X)/2,h-.324,(v+Z)/2,.039]
    stem(sheet,[[X,Y,Z,r*.61],elbow,[u,h,v,.019]],far?3:4)
    pad(u,h+.126,v,.725-.147*t,.29-.052*t,.518,i)
  }
  pad(.458,3.48,.134,.803,.389,.616,7)
  flush()
}

export function enclosure(root:CostaGroup,lite:CostaDetail=false){
  const g=group(root,'Cedar privacy screens')
  screen(group(g,'North',0,grade,-10.286),lite,23.55,10,1.93)
  for(const s of [-1,1])screen(group(g,'Return',s*11.818,grade,-2.28,-s*PI/2),lite,15.856,7,1.62)
  const trees=group(root,'Pruned evergreen border')
  pine(trees,lite,7.41,8.531,.846,.33)
  pine(trees,lite,-10.291,-1.866,1.047,.741)
  pine(trees,lite,-4.989,-8.728,.94,.45)
  pine(trees,lite,4.829,-8.612,.89,.113)
  pine(trees,lite,10.142,2.759,.863,-1.312)
}
