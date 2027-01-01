import type {Detail as CostaDetail} from '../../sdk/shared/types.mjs'
import type {Object3D as CostaObject3D,Group as CostaGroup} from 'three'
import * as T from 'three'
import {group,mesh,box,cyl,beam,finish,seed} from './street-kit.mjs'
import {lathe} from './villa-kit.mjs'
import {botany,blade} from './kiri-garden-maple.mjs'
import {rock,moss,basalt,bamboo,surface,slab,cushion,grasses,stoneLight,rake} from './kiri-garden-stone.mjs'

const {sin,cos,PI}=Math
const tau=2*PI
const level=-.131
const patina=finish('Green patina',0x456559,.43,.44)
const pond=finish('Still water',0x4e7c74,.14,.16,'water')
const ripple=finish('Reflected light',0xaed3be,.118,.17,'water')
const cord=finish('Palm fibre cord',0x443427,.89)
const rim=finish('Worn stone lip',0x827f78,.66,0,'gneiss')
const lining=finish('Wet stone',0x484745,.44,0,'gneiss')

// The comb follows ellipses around the moss island and turns into a
// rectangular border. Each corner lands on a sample at 45 degrees.
// Peaks stand 13 mm above the grooves.
function sand(g:CostaObject3D,lite:CostaDetail){
  const far=lite==='distant'
  box(g,rake,0,-.205,0,4,.11,4)
  for(const s of [-1,1]){
    box(g,basalt,s*1.954,-.098,0,.092,.104,4)
    box(g,basalt,0,-.098,s*1.954,3.816,.104,.092)
    if(!far){
      box(g,patina,s*1.905,-.097,0,.009,.094,3.813)
      box(g,patina,0,-.097,s*1.905,3.802,.094,.009)
    }
  }
  if(far)return
  const n=lite?32:64,m=lite?14:36
  const p=[-.239,level,-.188],f=[]
  for(let j=0;j<=m;j++)for(let i=0;i<n;i++){
    const a=tau*i/n,t=j/m,u=cos(a),v=sin(a)
    const edge=1.904/Math.max(Math.abs(u),Math.abs(v))
    const w=t**2.29
    const x=(1-w)*(-.239+u*(.628+.815*t)) +w*edge*u
    const z=(1-w)*(-.188+v*(.499+.798*t)) +w*edge*v
    p.push(x,level+(j%2?.006:-.007),z)
    const k=1+j*n+i,l=1+j*n+(i+1)%n
    if(j)f.push(k-n,l-n,l,k-n,l,k)
    else f.push(0,l,k)
  }
  surface(g,rake,p,f,false)
}

export function court(root:CostaGroup,lite:CostaDetail=false){
  const far=lite==='distant'
  sand(group(root,'Raked stone and perimeter drip channel'),lite)
  const g=group(root,'Moss islands and slate')
  cushion(g,lite,moss[1],-.209,-.191,-.111,.852,.282,.637,-.35)
  cushion(g,lite,moss[0],-.743,-.189,-.469,.733,.421,.524,-.036)
  cushion(g,lite,moss[2],.638,-.173,-.917,.819,.239,.614,.12)
  cushion(g,lite,moss[2],-1.252,-.173,.947,.462,.131,.448)
  slab(g,lite,rock[1],.858,-.158,-1.052,.417,.862,.336,.51)
  slab(g,lite,rock[0],.574,-.161,-.88,.271,.513,.407,-.22)
  slab(g,lite,rock[2],1.176,-.163,-.828,.323,.343,.275,.549)
  slab(g,lite,rock[0],-.915,-.17,-.62,.426,.638,.31,-.381)
  slab(g,lite,rock[3],-1.341,-.169,-.297,.312,.307,.218,.23)
  slab(g,lite,rock[2],-.423,-.202,.363,.278,.413,.201,-.249)
  if(far)return
  cushion(g,lite,moss[2],-1.256,-.171,-.756,.389,.334,.361)
  cushion(g,lite,moss[0],.314,-.168,-.551,.339,.214,.27)
  cushion(g,lite,moss[0],-.812,-.156,.268,.331,.224,.22)
  slab(g,lite,rock[3],-1.216,-.18,.989,.337,.22,.318,-.52)
  stoneLight(g,lite,-1.216,-.008,.989,.86)
  grasses(g,lite,[
    [-.821,.102,-.208,.45],[-1.125,-.019,.247,.437],[-1.506,-.094,.883,.269],
    [.984,.041,-.523,.512],[.346,-.026,-.72,.324],[1.306,-.055,-1.12,.436],
    [-1.368,.026,-.941,.515],[-.6,.092,-.859,.342],[.225,-.022,.202,.332],
  ])
  if(lite)return
  const rng=seed(87336)
  const {sheet,flush}=botany(g)
  for(let i=0;i<33;i++){
    const a=tau*rng(),r=1.021+.643*rng()
    const x=cos(a)*r,z=sin(a)*r
    if(x>.43&&z>.18||x<-.68&&z>.55)continue
    blade(sheet,new T.Vector3(x,level+.012,z),a+2.78*rng(),.082+.036*rng(),.025,.017,1+Math.floor(rng()*5))
  }
  flush()
}

// A hollowed basalt tsukubai. Rim wear and the falling stream share
// the same water datum. Local +Z is the approach to the lip.
export function basin(root:CostaGroup,lite:CostaDetail=false){
  const far=lite==='distant'
  const g=group(root,'Stone basin')
  const n=far?9:lite?14:32
  lathe(g,rock[0],0,0,0,far?[[0,0],[.348,0],[.344,.393],[.259,.393]]:
    [[0,0],[.296,0],[.362,.079],[.413,.282],[.397,.364],[.372,.394],[.278,.41]],n)
  if(!far){
    lathe(g,rim,0,0,0,[[.373,.393],[.351,.408],[.286,.416],[.247,.394],[.245,.361]],n)
    lathe(g,lining,0,0,0,[[.245,.365],[.238,.298],[.212,.187],[0,.141]],n)
  }
  lathe(g,pond,0,0,0,[[.264,.356],[0,.356]],n)
  const line=group(root,'Bamboo conduit and spill')
  cyl(line,bamboo,0,.418,-.526,.049,.836,.041,far?5:lite?7:12)
  const mouth=[0,.718,-.027]
  beam(line,bamboo,[0,.799,-.638],mouth,.043,.041,far?5:lite?7:12)
  cyl(line,ripple,0,.535,-.027,.006,.371,.009,lite?4:7)
  if(far)return
  beam(line,cord,mouth,[0,.717,-.025],.034,.034,lite?6:12)
  for(const y of [.291,.547,.738,.812])cyl(line,y>.7?cord:bamboo,0,y,-.526,.054,.023,.053,lite?7:14)
  const rng=seed(5521)
  for(let i=0;i<(lite?10:28);i++){
    const a=i*2.4,r=.443+.201*rng()
    const w=.054+rng()*.09
    slab(g,'distant',rock[i%4],r*cos(a),.005,r*sin(a),w,w*.85,w*.814,a)
  }
  for(const r of [.034,.067,.12,.176]){
    lathe(g,ripple,0,.356,-.027,[[r+.003,.001],[r,.004],[r-.004,.001]],lite?9:24)
  }
  if(lite)return
  for(let k=0;k<5;k++){
    const y=.741+k*.009
    cyl(line,cord,0,y,-.526,.056,.006,.056,16)
    beam(line,cord,[-.049,y-.008,-.538],[.026,.815,-.472],.004,.004,6)
  }
  for(const z of [-.209,-.431]){
    const y=.718-.1325*(z+.027)
    beam(line,bamboo,[0,y,z],[0,y+.002,z-.014],.045,.045,12)
  }
  for(let k=0;k<11;k++){
    const a=k*2.39
    mesh(g,ripple,new T.IcosahedronGeometry(.0045,0),.023*cos(a),.368+.014*sin(a),-.027+.019*sin(a))
  }
}
