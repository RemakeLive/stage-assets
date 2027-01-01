import type {Detail as CostaDetail} from '../../sdk/shared/types.mjs'
import type {Object3D as CostaObject3D,Group as CostaGroup} from 'three'
import {T,group,mesh,box,cyl,beam,lathe,pi,sin,cos,finish,sweep,leaf,cedar,amber,
  dark,iron,bronze,brass,opal,white,ink,salt,foliage,newLeaf} from './kiri-spa-kit.mjs'

// A freestanding 2.4 m wide alcove with a plaster back, a waxed stage
// and a narrow kumiko lantern. The front of the sill is 498 mm from the wall.
const clay=finish('Oyster plaster',0xe6d3b5,.83,0,'concrete')
const patina=finish('Cloud silk',0x69766a,.74,0,'linen')
const oxblood=finish('Iron oxide ink',0xb64d32,.67)
const ash=finish('Sumi wash',0x384846,.76)
const mist=finish('Dawn mist',0xa0ac9d,.79)
const rain=finish('Wet slope',0x6b847b,.71)
const smoke=finish('Dry brush',0x53655f,.67)
const bud=finish('Vermilion bloom',0xd35333,.54,0,null,{side:T.DoubleSide})
const blush=finish('Light petal',0xf0b292,.56,0,null,{side:T.DoubleSide})

function structure(g:CostaObject3D,lite:CostaDetail){
  box(g,dark,0,.046,.229,2.318,.092,.444)
  box(g,amber,0,.146,.248,2.4,.108,.496,lite?0:.014)
  box(g,dark,0,.217,.248,2.389,.034,.496,lite?0:.006)
  box(g,clay,0,1.419,.037,2.4,2.372,.074)
  box(g,dark,0,2.661,.243,2.4,.134,.486)
  box(g,opal,0,2.584,.29,2.148,.023,.041)
  for(const s of [-1,1]){
    box(g,cedar,s*1.158,1.414,.243,.084,2.36,.486)
    if(!lite){
      box(g,bronze,s*1.158,1.414,.487,.014,2.351,.009)
      box(g,amber,s*1.102,1.419,.103,.028,2.37,.059)
    }
  }
  if(lite==='distant')return
  // The tokobashira follows a naturally bent trunk with a gently lobed,
  // non-circular profile and a dark shoe at each end.
  sweep(g,amber,lite?8:20,lite?4:28,(u,j)=>{
    const t=j/(lite?3:27),a=u*pi*2
    const r=.068-.019*t+.005*sin(6*a+.7*t)+.004*cos(9*t)
    return [-1.033+r*cos(a)+.013*sin(t*12),.234+2.36*t,.391+r*sin(a)+.016*cos(t*9)]
  })
  if(!lite)for(const y of [.272,2.559]){
    cyl(g,iron,-1.033,y,.39,.087,.072,.087,18)
    cyl(g,bronze,-1.033,y,.39,.089,.009,.089,18)
  }
  box(g,amber,-.249,2.489,.404,1.568,.211,.094,lite?0:.008)
  box(g,bronze,-.249,2.384,.411,1.557,.018,.081)
  box(g,opal,-.249,2.382,.368,1.535,.011,.011)
  box(g,brass,0,.124,.496,2.298,.012,.004)
  box(g,opal,0,.077,.458,2.271,.019,.015)
}

function kumiko(g:CostaObject3D,lite:CostaDetail) {
  box(g,opal,0,1.414,.344,.551,2.329,.023)
  for(const s of [-1,1])box(g,amber,s*.264,1.414,.387,.061,2.36,.159)
  if(lite==='distant')return
  const rows=8,h=.292
  for(let i=0;i<=rows;i++)box(g,dark,0,.245+h*i,.39,.493,.021,.071)
  box(g,cedar,0,1.411,.389,.017,2.32,.064)
  // Five slender slats form a fan in each half-cell. Alternate cells
  // mirror the grain along the central stile.
  for(let i=0;i<rows;i++)for(const s of [-1,1]){
    const x=.118*s,y=.245+h*(i+.5),v=.131*(i%2?-1:1)
    const line=(ax:number,ay:number,bx:number,by:number,depth=.392)=>{
      const L=Math.hypot(bx-ax,by-ay)
      box(g,cedar,x+(ax+bx)/2,y+(ay+by)/2,depth,L,.011,.037)
        .rotation.z=Math.atan2(by-ay,bx-ax)
    }
    line(-.115*s,-v,.115*s,v)
    line(.115*s,-v,-.115*s,v)
    if(!lite) {
      line(-.115*s,0,0,v,.404)
      line(0,v,.115*s,0,.404)
      line(.115*s,0,0,-v,.404)
      line(0,-v,-.115*s,0,.404)
      for(const t of [-1,1])line(0,0,.111*s,.068*t,.404)
    }
  }
}

function hanging(g:CostaObject3D,lite:CostaDetail){
  // The mountain study is built from layered cut-paper silhouettes,
  // with small horizontal gaps of negative space between mist bands.
  box(g,patina,0,0,0,.714,1.421,.012)
  box(g,white,0,.051,.011,.592,1.103,.011)
  cyl(g,oxblood,.088,.324,.019,.116,.003,.116,lite?14:34).rotation.x=pi/2
  if(lite==='distant')return
  for(const s of [-1,1]){
    cyl(g,dark,0,s*.706,0,.023,.808,.023,lite?8:18).rotation.z=pi/2
    if(!lite){
      box(g,bronze,s*.311,0,.007,.008,1.328,.009)
      box(g,brass,0,.051+s*.559,.007,.59,.011,.006)
      for(const t of [-1,1]){
        cyl(g,bronze,t*.387,s*.706,0,.026,.023,.026,12).rotation.z=pi/2
        cyl(g,salt,t*.411,s*.706,0,.018,.028,.016,12).rotation.z=pi/2
      }
    }
    beam(g,iron,[0,.839,-.016],[s*.337,.715,0],.003,.003,5)
  }
  cyl(g,bronze,0,.847,-.034,.016,.094,.016,10).rotation.x=pi/2
  const shades=[mist,rain,smoke,ash]
  for(let j=0;j<4;j++){
    const path=new T.Shape(),segments=lite?8:35
    path.moveTo(-.286,-.483)
    for(let i=0;i<=segments;i++){
      const u=i/segments,x=.572*u-.286
      const peak=[.32,.803,.181,.674][j]
      const y=.389-j*.173-Math.abs(peak-u)*.416+.026*sin(21*u+j*2.1)
        +.012*sin(39*u+j)+.009*sin(177*u)
      path.lineTo(x,Math.max(-.467,y))
    }
    path.lineTo(.286,-.483)
    path.closePath()
    mesh(g,shades[j],new T.ShapeGeometry(path),0,0,.024+j*.003)
  }
  if(lite)return
  for(let i=0;i<9;i++) {
    const side=i%2===0?-1:1,w=.17+.062*cos(i*8)
    box(g,white,side*(.286-w/2),.115-i*.056,.035,w,.005,.001)
  }
  for(let j=0;j<7;j++){
    const x=-.203+j*.053,y=.448+.055*sin(.8*j)
    for(const s of [-1,1])
      box(g,ash,x+s*.008,y,.026,.02,.002,.001).rotation.z=s*.41
  }
  box(g,oxblood,.21,-.409,.038,.055,.071,.005)
  for(const x of [.195,.218])box(g,white,x,-.409,.042,.005,.052,.004)
  box(g,white,.208,-.394,.042,.033,.005,.003)
}

function vessel(g:CostaObject3D,lite:CostaDetail) {
  // Cracks follow the exact vase profile in polar coordinates. The seams
  // catch light against the matte ceramic without floating over the glaze.
  const profile=[[0,0],[.069,0],[.075,.025],[.115,.081],[.124,.157],
    [.114,.209],[.058,.281],[.04,.307],[.043,.345],[.05,.35],
    [.048,.36],[.034,.36],[.027,.329],[.029,.29],[0,.244]]
  lathe(g,salt,0,0,0,lite?profile.filter((_,j)=>[0,1,3,4,6,9,11,14].includes(j)):profile,lite?9:24)
  if(lite)return
  const paths=[[.741,.549,.319,.477,.084,.216,.11,-.086,.058],[-.914,-.528,-.314,-.356,.084]]
  for(const path of paths)for(let j=1;j<path.length;j++){
    const p=(i:number,t:number)=>{
      const a=path[i]+(path[i+1]-path[i])*t
      const y=profile[i+1][1]+(profile[i+2][1]-profile[i+1][1])*t
      const r=profile[i+1][0]+(profile[i+2][0]-profile[i+1][0])*t+.001
      return [r*sin(a),y,r*cos(a)]
    }
    beam(g,brass,p(j-1,0),p(j-1,.5),.0027,.0026,5)
    beam(g,brass,p(j-1,.5),p(j-1,1),.0026,.0027,5)
  }
}

function arrangement(g:CostaObject3D,lite:CostaDetail){
  const n=lite?12:28
  lathe(g,ink,0,0,0,lite?[[0,0],[.104,0],[.199,.107],[0,.087]]:
    [[0,0],[.079,0],[.092,.011],[.097,.036],[.144,.048],[.179,.071],
      [.207,.112],[.212,.129],[.199,.13],[.17,.083],[.136,.069],[0,.063]],n)
  cyl(g,brass,0,.132,0,.211,.007,.211,n)
  cyl(g,ink,0,.139,0,.199,.009,.199,n)
  cyl(g,iron,0,.149,0,.062,.016,.062,n)
  if(lite==='distant')return
  const stems=[
    [[0,.145,0],[-.011,.577,.027],[.053,.843,.046],[.13,1.102,.061],[.207,1.277,.047]],
    [[-.012,.144,0],[-.172,.364,.014],[-.304,.466,-.019],[-.515,.54,-.031]],
    [[.023,.146,-.011],[.13,.367,-.044],[.227,.538,-.062],[.288,.711,-.073]],
  ]
  for(const [j,stem] of stems.entries()){
    for(let k=1;k<stem.length;k++){
      const a=stem[k-1],b=stem[k]
      beam(g,dark,a,b,.008-k*.0011,.0068-k*.0011,lite?4:6)
      const base=a.map((v,i)=>.51*v+.49*b[i])
      if(!lite)leaf(g,newLeaf,base[0],base[1],base[2],k%2?pi+.339:.474,.518,.118,.023,.038)
      if(k<2)continue
      const side=(j*3+k)%2===0?-1:1
      const tips=[b]
      if(!lite){
        const tip=[base[0]+side*.116,base[1]+.111,base[2]-.042]
        beam(g,dark,base,tip,.004,.002,5)
        tips.push(tip)
      }
      for(const [i,tip] of tips.entries()){
        const bloom=group(g,'Camellia',...tip,(k%2?1:-1)*.43)
        bloom.rotation.order='YXZ'
        bloom.rotation.x=.64-.71*i
        if(lite){mesh(bloom,bud,new T.IcosahedronGeometry(.044,0),0,0,0);continue}
        for(let p=0;p<10;p++){
          const a=p*2.4
          const petal=mesh(bloom,p%3===0?blush:bud,new T.SphereGeometry(1,7,4),
            .025*sin(a),p*.003,.025*cos(a))
          petal.scale.set(.021,.009,.029)
          petal.rotation.set(-.382-p*.047,a,.087,'YXZ')
        }
        cyl(bloom,brass,0,.031,0,.014,.016,.009,8)
      }
    }
  }
  for(let j=0;j<(lite?4:9);j++){
    leaf(g,j%2?newLeaf:foliage,0,.157,0,j%2?.22:pi+.13,.236+j*.134,
      .352+.077*sin(j*8),.035,.452)
  }
}

export function tokonoma(root:CostaGroup,lite:CostaDetail=false){
  structure(group(root,'Plaster and natural post'),lite)
  kumiko(group(root,'Backlit kumiko',.819,0,0),lite)
  hanging(group(root,'Mountain scroll',-.378,1.465,.133),lite)
  const objects=group(root,'Stoneware')
  vessel(group(objects,'Mended porcelain',-.774,.234,.277),lite)
  arrangement(group(objects,'Camellia arrangement',.173,.234,.257),lite)
}
