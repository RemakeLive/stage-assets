import type {Definition,Builder} from "../../sdk/shared/types.mjs"
import type {Detail as CostaDetail} from '../../sdk/shared/types.mjs'
import type {Object3D as CostaObject3D,Group as CostaGroup} from 'three'
import * as T from 'three'
import {box,group,m,mesh,cyl} from './villa-kit.mjs'
import {finish} from './street-kit.mjs'
import {cedar,ash,black,moon,leaf,track,lantern,partition} from './kiri-joinery.mjs'
const straw=[ash,...[0xd0a475,0xce9d70,0xdbaf7e].map((c,i)=>finish('Larch '+i,c,.58,0,'oak'))]
const shale=[0x695f57,0x75695d,0x675e51,0x82786c].map((c,i)=>finish('Split basalt '+i,c,.82,0,'gneiss'))
const plaster=finish('Rice lime',0xf4e7d3,.85,0,'concrete')
const stone=finish('Wet basalt',0x827a6f,.43,0,'gneiss')
const pi=Math.PI
function foundation(root:CostaGroup,lite:CostaDetail=false){
  // Leave the entire courtyard open to the soil.
  const g=group(root,'Slab with open centre')
  const floor=group(root,'Larch boards, stone thresholds and spa pavers')
  function panel(l:number,r:number,a:number,b:number,tile=false){
    const w=r-l,d=b-a
    box(g,m.basalt,(l+r)/2,-.1425,(a+b)/2,w,.235,d)
    const nz=lite?1:Math.ceil(d/(tile?.62:.184))
    for(let j=0;j<nz;j++){
      const depth=d/nz,z=a+(j+.5)*depth
      const count=lite?1:Math.ceil(w/(tile?.63:2.96))
      for(let i=0;i<count;i++){
        const width=w/count,x=l+(i+.5)*width
        box(floor,tile?stone:straw[(i+j*3+Math.floor(j/4))%4],x,-.0125,z,width-.003,.025,depth-.003)
      }
    }
  }
  panel(-7.5,-2,-5.5,5.5)
  panel(2,3.15,-5.5,5.5)
  panel(3.15,7.5,-5.5,0,true)
  panel(3.15,7.5,0,5.5)
  panel(-2,2,-5.5,-2)
  panel(-2,2,2,4.1)
  panel(-2,2,4.1,5.5,true)
  box(g,m.brass,0,-.008,4.1,4,.016,.009)
  for(const s of [-1,1]){
    box(g,black,0,-.081,s*5.504,15,.122,.012)
    box(g,black,s*7.504,-.081,0,.012,.122,11)
  }
}
function solid(g:CostaObject3D,a:number,b:number,mat=plaster,lo=0,hi=2.8){
  box(g,mat,(a+b)/2,(hi+lo)/2,0,b-a,hi-lo,.16)
}
function facing(g:CostaObject3D,lite:CostaDetail,a:number,b:number,kind?:"timber"){
  const w=b-a
  solid(g,a,b)
  const n=lite?3:Math.ceil(w/.103)
  if(kind==='timber'){
    box(g,black,(a+b)/2,1.4,.092,w,2.8,.024)
    for(let i=0;i<n;i++)box(g,i%4===1?m.oak:cedar,a+(i+.5)*w/n,1.412,.119,w/n-.031,2.776,.048)
  }else{
    const rows=lite?3:16
    for(let j=0;j<rows;j++){
      const h=2.8/rows
      for(let x=a,i=0;x<b;i++){
        const seed=i*37+j*17
        const end=lite?b:Math.min(b,x+.69+.36*Math.sin(seed))
        const stop=b-end<.193?b:end
        box(g,shale[(i+3*j)%4],(x+stop)/2,(j+.5)*h,.103+.007*Math.sin(seed),stop-x-.006,h-.006,.044)
        x=stop
      }
    }
  }
}
function sash(g:CostaObject3D,lite:CostaDetail,a:number,b:number,lo=0,hi=2.62,n=3,screens:boolean|"partial"=false){
  const width=b-a,h=hi-lo
  if(lo>0)solid(g,a,b,plaster,0,lo)
  if(hi<2.8)solid(g,a,b,black,hi)
  const y=lo+h/2,x=(a+b)/2
  const distant=lite==='distant'
  box(g,distant?m.mirror:m.glass,x,y,0,width-.04,h-.066,.012)
  for(let i=0;i<=n;i++){
    const style=i===0||i===n
    box(g,style?cedar:black,a+.036+i*(width-.072)/n,y,0,style?.072:.038,h,style?.154:.078)
  }
  for(const s of [-1,1])box(g,black,x,y+s*(h-.06)/2,0,width-.144,.06,.131)
  if(screens){
    const count=lite?9:Math.ceil(width/.089)
    for(let i=0;i<count;i++){
      if(screens==='partial'&&i>count*.37)break
      box(g,i%4===0?m.oak:cedar,a+(i+.5)*width/count,y,.11,lite?.055:.028,h,.074).rotation.y=.23
    }
    for(const s of [-1,1])box(g,black,x,y+s*(h-.024)/2,.097,width,.02,.081)
  }
}
function elevations(root:CostaGroup,lite:CostaDetail=false){
  const front=group(root,'Engawa • entry elevation',0,0,5.42)
  facing(front,lite,-7.5,-6.63,'timber')
  sash(front,lite,-6.63,-2.94,.16,2.61,3,'partial')
  facing(front,lite,-2.94,-2.03)
  facing(front,lite,2.03,3.96)
  sash(front,lite,3.96,6.95,.33,2.61,3,true)
  facing(front,lite,6.95,7.5,'timber')
  for(const x of [-2.366,2.366]){
    box(front,black,x,1.356,.161,.145,1.09,.085)
    box(front,m.lamp,x,1.356,.209,.06,.935,.047)
    for(const s of [-1,1])box(front,m.frame,x,1.356+s*.49,.213,.085,.062,.06)
  }
  const west=group(root,'Garden room',-7.42,0,0,-pi/2)
  facing(west,lite,-5.34,-3.17)
  sash(west,lite,-3.17,.446,.11,2.62,3,'partial')
  facing(west,lite,.446,3.28,'timber')
  sash(west,lite,3.28,5.34,.11,2.62,2)
  const east=group(root,'Bath privacy battens',7.42,0,0,pi/2)
  facing(east,lite,-5.34,.18,'timber')
  facing(east,lite,.18,1.5)
  sash(east,lite,1.5,4.94,1.12,2.48,3,true)
  facing(east,lite,4.94,5.34)
  const back=group(root,'North light',0,0,-5.42,pi)
  facing(back,lite,-7.5,-3.17)
  sash(back,lite,-3.17,2.21,.17,2.6,4,'partial')
  facing(back,lite,2.21,7.5,'timber')
}
function court(root:CostaGroup,lite:CostaDetail=false){
  for(const turn of [-1,1,2]){
    const g=group(root,'Recessed garden channel',Math.abs(turn)===1?turn*2.032:0,0,turn===2?-2.032:0,turn*pi/2)
    const length=turn===2?4:4.109
    box(g,lite==='distant'?m.mirror:m.glass,0,1.341,0,length,2.616,.014)
    for(const s of [-1,1]){
      box(g,cedar,s*(length-.052)/2,1.4,0,.052,2.8,.063)
      box(g,black,0,s>0?2.753:.035,0,length,.068,.063)
      box(g,m.brass,0,.081,s*.026,length,.024,.009)
    }
    box(g,black,0,2.671,0,length,.098,.064)
    box(g,m.lamp,0,2.619,0,length-.16,.006,.021)
  }
}
const def=(id:string,name:string,fn:Builder,category="Architecture"):Definition=>['costa-kiri-'+id,'Kiri · '+name,category,fn,{height:0}]
export const house=[
  def('floor','courtyard floor cassette',foundation),
  def('walls','screened elevations',elevations),
  def('glass','garden corner glazing',court),
  def('rooms','private sliding partitions',partition),
  def('moon','circular garden window',moon),
  def('rail','twin shoji track',track),
  def('shoji','sliding kozo leaf',leaf),
  def('cocoon','split bamboo lantern',lantern,'Furniture'),
]

// Flush joinery finishes, confined to the interior face of the shell.
function lining(root:CostaGroup,lite:CostaDetail=false){
  const suite=group(root,'Fluted headwall',7.34,0,2.77,-pi/2)
  box(suite,black,0,.731,.002,4.33,1.462,.004)
  const count=lite?19:89
  for(let i=0;i<count;i++){
    const w=4.33/count
    box(suite,i%6===0?cedar:m.oak,(i+.5)*w-2.165,.743,.008,w-.006,1.435,.008)
  }
  box(suite,cedar,0,1.484,.04,4.33,.048,.08)
  box(suite,m.lamp,0,1.509,.029,4.24,.004,.026)
  // A three-part ink wash, with layered ridgelines cut from folded paper.
  const mist=finish('Reed paper',0xdbcaaa,.8,0,'washi')
  for(let i=-1;i<=1;i++){
    const g=group(suite,'Ink hanging',i*.712,2.041,.017)
    box(g,black,0,0,0,.67,.849,.026)
    box(g,mist,0,0,.014,.616,.792,.005)
    if(!i)cyl(g,m.clay,.1,.145,.018,.127,.002,.127,32).rotation.x=pi/2
    for(let j=0;j<3;j++){
      const shape=new T.Shape()
      shape.moveTo(-.308,-.395)
      for(let k=0;k<=21;k++){
        const x=(k/21-.5)*.616,u=x+.712*i
        shape.lineTo(x,-.116*j+.075*Math.sin(5*u+3*j)+.042*Math.cos(11*u+j)+.017*Math.sin(32*u))
      }
      shape.lineTo(.308,-.395)
      mesh(g,[m.travertine,m.sage,black][j],new T.ShapeGeometry(shape),0,0,.021+j*.002)
    }
  }
  const spa=group(root,'Glazed tea green tiles',6.005,0,-5.34)
  const tile=[0x536967,0x647877,0x73827d,0x5a7269].map((c,i)=>finish('Celadon '+i,c,.28,0,'fired'))
  const nx=lite?6:23,ny=lite?3:10
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
    const w=2.67/nx,h=2.8/ny
    box(spa,tile[(i*3+j+Math.floor(Math.sin(17*j+i)*11)+12)%4],(i+.5)*w-1.36,(j+.5)*h,.009,w-.003,h-.003,.018)
  }
  box(spa,m.brass,-1.335,1.4,.009,.009,2.8,.022)
  const kitchen=group(root,'Cedar cornice',-4.919,2.66,-5.011)
  box(kitchen,black,0,0,0,4.65,.28,.65)
  for(let i=0;i<(lite?2:8);i++){
    box(kitchen,cedar,0,-.119+i*(lite?.23:.034),.334,4.65,.019,.028)
  }
}
house.push(def('linings','cypress and celadon linings',lining))
