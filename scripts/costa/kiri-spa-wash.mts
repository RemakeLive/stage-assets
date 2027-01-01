import type {Detail as CostaDetail} from '../../sdk/shared/types.mjs'
import type {Object3D as CostaObject3D,Group as CostaGroup} from 'three'
import {group,box,cyl,beam,lathe,pi,sin,cos,finish,sweep,leaf,
  cedar,straw,amber,dark,iron,bronze,brass,stone,opal,ink,white,salt,celadon,
  foliage,newLeaf} from './kiri-spa-kit.mjs'

const weave=finish('Indigo towelling',0x41656c,.86,0,'linen')
const strawSilk=finish('Sand muslin',0xd3b790,.79,0,'linen')
const stem=finish('Bamboo culm',0x8b8850,.66,0,'oak')

// One asymmetric cluster behind the spout. Each culm is a taper, with
// small transverse collars at the branching nodes and leaf blades above.
function bamboo(g:CostaObject3D,lite:CostaDetail) {
  if(lite==='distant'){
    cyl(g,ink,0,.188,0,.141,.376,.176,8)
    cyl(g,foliage,0,.956,0,.066,1.173,.158,8)
    return
  }
  const n=lite?9:22
  lathe(g,ink,0,0,0,lite?[[0,0],[.119,0],[.161,.417],[0,.417]]:
    [[0,0],[.098,0],[.117,.024],[.17,.307],[.168,.406],[.157,.426],
      [.141,.431],[.132,.41],[.138,.361],[0,.361]],n)
  cyl(g,stone,0,.398,0,.139,.014,.139,n)
  if(!lite){
    cyl(g,bronze,0,.112,0,.135,.014,.138,n)
    for(let k=0;k<2;k++)cyl(g,brass,0,.104+k*.015,0,.136+k*.003,.003,.136+k*.003,n)
    for(let j=0;j<15;j++){
      const a=2.4*j,r=.056+.045*cos(a)
      cyl(g,j%2?stone:dark,cos(a)*r,.413,sin(a)*r,.027,.031,.018,6)
    }
  }
  for(let j=0;j<(lite?3:5);j++){
    const height=[1.788,1.537,1.956,1.369,1.251][j]
    const angle=j*2.4
    const dir=[.107*cos(angle),.119*sin(angle)]
    const position=(t:number)=>[dir[0]*(.38+t),.398+(height-.398)*t,dir[1]*(.38+t)]
    beam(g,stem,position(0),position(1),.014,.007,lite?5:7)
    for(let k=0;k<7;k++){
      const t=.137*(k+1),[x,y,z]=position(t)
      const a=angle+k*2.551
      if(!lite)cyl(g,foliage,x,y,z,.016-t*.005,.014,.018-t*.005,7)
      if(k<2||lite&&k%2===1)continue
      const reach=.112+.053*sin(a)
      const tip=[x+reach*cos(a),y+.17+.023*cos(a),z-reach*sin(a)]
      beam(g,foliage,[x,y,z],tip,.005,.002,4)
      for(let h=0;h<(lite?2:5);h++){
        const s=1-.149*h
        const base=tip.map((q,i)=>q*s+[x,y,z][i]*(1-s))
        leaf(g,h%3?foliage:newLeaf,base[0],base[1],base[2],a+(h%2?-.741:.658),.447+.6*cos(h+a),
          .177+.058*sin(h+j),.018+.009*cos(a),.431)
      }
    }
  }
}

function stool(g:CostaObject3D,lite:CostaDetail) {
  // Rounded end grain and exposed tenons on the two splayed trestles.
  if(lite==='distant'){
    box(g,cedar,0,.158,0,.388,.316,.271)
    return
  }
  for(const s of [-1,1]){
    const leg=group(g,'Trestle',.144*s,.137,0)
    leg.rotation.z=.108*s
    box(leg,amber,0,.012,0,.043,.257,.21,lite?0:.011)
    box(leg,cedar,0,-.104,0,.045,.037,.244,lite?0:.01)
    for(const t of [-1,1]){
      box(g,iron,s*.156,.008,t*.093,.046,.016,.043)
      if(!lite)box(g,dark,s*.131,.318,t*.069,.02,.01,.042,.003)
    }
    if(!lite)cyl(g,bronze,s*.168,.119,0,.012,.014,.012,10).rotation.z=pi/2
  }
  box(g,cedar,0,.119,0,.327,.053,.061,lite?0:.008)
  // Hollow saddle. Side rails curve up at the edges. Each segment
  // shares the same tangency at the front and rear of the seat pan.
  const bars=lite?3:7
  for(let i=0;i<bars;i++){
    const s=2*(i+.5)/bars-1
    box(g,i%2?straw:cedar,0,.289+.023*s*s,.142*s,.419,.045,.284/bars-.003,lite?0:.009)
      .rotation.x=-.283*s
  }
}

function bucket(g:CostaObject3D,lite:CostaDetail){
  const n=lite?10:24
  lathe(g,cedar,0,0,0,lite?[[0,0],[.138,0],[.154,.172],[.132,.173],[0,.09]]:
    [[0,0],[.126,0],[.135,.006],[.153,.182],[.151,.187],[.141,.192],[.135,.187],
      [.118,.026],[0,.026]],n)
  for(const y of [.038,.14]){
    const r=.137+(y-.006)*.108
    sweep(g,bronze,n,2,(u,j)=>{
      const a=u*2*pi
      return [(r+j*.001)*cos(a),y-.006+j*.012,(r+j*.001)*sin(a)]
    })
  }
  if(lite)return
  // The brass rings are open internally. A ladle rests across the lip.
  for(let i=0;i<15;i++){
    const a=i*2*pi/15
    beam(g,amber,[.135*cos(a),.012,.135*sin(a)],[.153*cos(a),.181,.153*sin(a)],.0017,.0014,4)
  }
  const dipper=group(g,'Wooden dipper',-.044,.192,.015,.133)
  lathe(dipper,straw,0,0,0,[[0,0],[.053,0],[.058,.053],[.048,.054],[.047,.011],[0,.011]],16)
  box(dipper,amber,.191,.027,0,.284,.026,.033,.01).rotation.z=-.112
  for(const s of [-1,1])box(g,amber,-.043,.195,.022*s,.279,.009,.017)
}

function linen(g:CostaObject3D,lite:CostaDetail) {
  if(lite){
    for(let j=0;j<3;j++)box(g,[white,weave,white][j],0,.041+j*.084,0,.419,.081,.428)
    return
  }
  // Each folded towel is a pair of compressed, curved-edged layers.
  // Stitch lines turn under the hem and leave the fold side uninterrupted.
  for(let j=0;j<3;j++){
    const t=group(g,'Cotton',.009*sin(2*j),.083*j,-.007*j,.044*j-.08)
    const color=[white,weave,white][j],hem=j===1?white:strawSilk
    box(t,color,0,.022,0,.413,.044,.398,.021)
    box(t,color,-.004,.061,.002,.406,.044,.412,.021)
    box(t,color,-.189,.04,0,.045,.078,.383,.019)
    for(const z of [-.181,-.158]){
      box(t,hem,-.003,.083,z,.383,.003,.011)
      box(t,hem,.198,.064,z,.004,.024,.011)
    }
    box(t,hem,.205,.018,0,.005,.007,.358)
  }
}

function lantern(g:CostaObject3D,lite:CostaDetail) {
  const sky=lite==='distant',n=sky?8:lite?12:24
  cyl(g,iron,0,.031,0,.142,.062,.135,n)
  if(sky){
    cyl(g,opal,0,.261,0,.19,.407,.152,n)
    return
  }
  cyl(g,brass,0,.069,0,.097,.048,.092,n)
  // Wire-bound paper. Ribs run around each latitude. The softly varying
  // radii avoid the regular taper of a stock cylinder.
  const latitudes=lite?5:17
  const radius=(t:number)=>.104+.113*(sin(pi*t)**.688)-t*.021+.015*sin(2*pi*t)
  sweep(g,opal,n,latitudes+1,(u,j)=>{
    const t=j/latitudes,r=radius(t)
    return [r*cos(u*2*pi),.092+.416*t,r*sin(u*2*pi)]
  })
  if(!lite)for(let i=1;i<latitudes;i++){
    const t=i/latitudes
    sweep(g,i%3?strawSilk:amber,n,2,(u,j)=>{
      const r=radius(t)+.0015
      return [r*cos(u*2*pi),.092+.416*t+j*.0035,r*sin(u*2*pi)]
    })
  }
  cyl(g,dark,0,.511,0,.092,.023,.074,n)
  cyl(g,bronze,0,.533,0,.031,.033,.024,n)
}

function bench(g:CostaObject3D,lite:CostaDetail){
  if(lite==='distant'){
    box(g,cedar,0,.159,0,.539,.318,1.352)
    lantern(group(g,'Lamp',0,.318,-.371),lite)
    return
  }
  for(const s of [-1,1]){
    box(g,dark,0,.043,.516*s,.447,.086,.103)
    box(g,amber,0,.177,.516*s,.467,.243,.076,lite?0:.015)
    box(g,iron,.211*s,.249,0,.045,.056,1.214)
  }
  const n=lite?4:11
  for(let j=0;j<n;j++)
    box(g,j%3===2?amber:cedar,.542*((j+.5)/n-.5),.313,0,.542/n-.004,.053,1.354,lite?0:.007)
  lantern(group(g,'Washi lamp',-.009,.34,-.367),lite)
  linen(group(g,'Linen',0,.34,.354),lite)
  if(lite)return
  const tray=group(g,'Incense and salt',0,.34,.001)
  box(tray,stone,0,.012,0,.391,.024,.244,.011)
  lathe(tray,celadon,-.103,.026,0,[[0,0],[.054,0],[.073,.046],[.079,.101],[.062,.121],[0,.121]],16)
  cyl(tray,straw,-.103,.161,0,.071,.031,.076,16)
  lathe(tray,salt,.101,.026,0,[[0,0],[.053,0],[.061,.098],[.057,.142],[.027,.174],[.023,.199],[0,.199]],16)
  cyl(tray,bronze,.101,.234,0,.026,.028,.024,16)
  cyl(tray,ink,.101,.257,0,.008,.031,.008,12)
  box(tray,bronze,.079,.276,0,.078,.011,.019,.005)
  cyl(tray,strawSilk,.101,.111,0,.062,.055,.062,18)
}

export function wash(root:CostaGroup,lite:CostaDetail=false){
  bench(group(root,'Cypress bench',1.31,0,.147),lite)
  bamboo(group(root,'Bamboo and glazed jar',-1.389,0,-.122),lite)
  stool(group(root,'Bathing stool',-1.28,0,.731,-.168),lite)
  if(lite!=='distant')bucket(group(root,'Wash pail',-.944,0,1.177,.064),lite)
}
