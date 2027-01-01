import type {Detail as CostaDetail} from '../../sdk/shared/types.mjs'
import type {Object3D as CostaObject3D,Group as CostaGroup} from 'three'
import {T,group,mesh,box,cyl,beam,lathe,pi,sin,cos,finish,sweep,leaf,
  cedar,straw,amber,dark,iron,bronze,brass,stone,foliage} from './kiri-spa-kit.mjs'

const green=finish('Underwater cedar',0x7fa59a,.38,0,'water')
const surface=finish('Mineral bath',0x85cbbe,.118,.086,'water',
  {transparent:true,opacity:.54,depthWrite:false,side:T.DoubleSide})
const cascade=finish('Spring water',0xa0d9d8,.094,.073,'water',
  {transparent:true,opacity:.72,depthWrite:false,side:T.DoubleSide})
const yuzu=finish('Citron peel',0xeaaa29,.52,0,'fired')
const zest=finish('Early yuzu',0xc4c04a,.58,0,'fired')

// An oval of slightly squared shoulders. The sides taper at the foot, and
// the rim rises at both ends. The centre of each long side stays low enough
// to step over from the cedar duckboard.
function point(u:number,y:number,inset=0) {
  const a=2*pi*u,c=cos(a),s=sin(a)
  const r=(Math.abs(c)**2.72+Math.abs(s)**2.72)**(-1/2.72)
  const flare=Math.min(1,Math.max(0,(y-.085)/.602))
  return [c*r*(.787+.081*flare-inset),y,s*r*(.416+.077*flare-inset)]
}
const lip=(u:number)=>.699+.131*cos(2*pi*u)**2

function cooper(g:CostaObject3D,lite:CostaDetail) {
  const n=lite?24:48,sky=lite==='distant'
  if(sky){
    const p=[[.061,0],[.734,0],[.734,.067],[.604,.068]]
    sweep(g,cedar,16,p.length,(u,i)=>point(u,p[i][0],p[i][1]))
    cyl(g,green,0,.587,0,.414,.039,.414,16).scale.x=1.95
    box(g,dark,0,.039,0,1.314,.078,.536)
    return
  }
  // A return under the lip and seven chamfer stations support the polished
  // edge highlight. Narrow dark fillets separate the individually cut staves.
  const rim=lite?[[0,0],[0,.051],[-.122,.052]]:
    [[-.028,.001],[-.011,-.006],[-.001,-.003],[.005,.004],[.006,.041],
      [.001,.052],[-.011,.058],[-.026,.057],[-.073,.055]]
  sweep(g,straw,lite?n:n*2,rim.length,(u,i)=>point(u,lip(u)+rim[i][0],rim[i][1]))
  const woods=[amber,cedar,straw,cedar,cedar,straw,amber,cedar]
  for(let j=0;j<n;j++){
    const slat=woods[(j*5+Math.floor(j/7))%woods.length]
    if(lite) {
      sweep(g,slat,1,2,(t,i)=>point((j+t)/n,i?lip((j+t)/n):.083),false)
      continue
    }
    sweep(g,slat,4,3,(t,i)=>{
      const edge=t===0||t===1
      const u=(j+[0,.029,.5,.971,1][t*4])/n
      return point(u,[.087,.673,lip(u)-.023][i],edge?.003:0)
    },false)
  }
  if(!lite)sweep(g,dark,n*2,2,(u,i)=>point(u,i?lip(u)-.018:.081,.004))
  // Return the staves down to the shell floor. Tint only the immersed
  // section so grain is visible above the waterline.
  sweep(g,amber,lite?n:n*2,2,(u,j)=>point(u,j?.618:lip(u)-(lite?.116:.067),.055))
  sweep(g,green,n,3,(u,j)=>point(u,[.623,.217,.172][j],[.055,.058,.095][j]))
  sweep(g,green,n,2,(u,j)=>{
    const [x,y,z]=point(u,.172,.095)
    return [x*(j?.47:1),y,z*(j?.47:1)]
  })
  cyl(g,green,0,.155,0,.216,.032,.216,n).scale.x=1.936
  cyl(g,dark,0,.084,0,.419,.018,.419,n).scale.x=1.865
  // Two bronze hoops, with hand-peened scarf plates at the front.
  for(const y of [.177,.567]){
    const section=lite?[[0,-.005],[.027,-.005]]:
      [[-.005,.004],[0,-.007],[.004,-.009],[.027,-.009],[.031,-.007],[.035,.003]]
    sweep(g,iron,n,section.length,(u,i)=>point(u,y+section[i][0],section[i][1]))
    if(lite)continue
    sweep(g,brass,n,2,(u,i)=>point(u,y+.019+i*.004,-.01))
    const z=point(.25,y+.015,-.011)[2]
    box(g,bronze,0,y+.015,z,.12,.048,.009,.003)
    for(const s of [-1,1])cyl(g,brass,s*.041,y+.015,z+.007,.008,.008,.008,10).rotation.x=pi/2
  }
}

function fill(g:CostaObject3D,lite:CostaDetail){
  const rings=lite?6:17
  // Last ring closes behind the immersed staves. A small centre cap avoids
  // singular polar triangles and keeps the surface translucent.
  const n=lite?28:88
  sweep(g,surface,n,rings+1,(u,i)=>{
    const r=.019+.981*i/rings
    const edge=point(u,.621,.05)
    const x=edge[0]*r,z=edge[2]*r,d=Math.hypot(x+.587,z)
    const ripples=.009*cos(d*46)*Math.exp(-d*3)+.004*sin(11*x+3*z)*cos(9*z-5*x)
    const fade=Math.sin((i/rings)*pi)
    return [x,.621+fade*ripples,z]
  },true,true)
  mesh(g,surface,new T.CircleGeometry(.0085,16),0,.621,0).rotation.x=-pi/2
  g.children[g.children.length-1].scale.x=1.94
  if(lite)return
  // Concentric specular rings around the stream. Two small citrons and
  // one still green sit a little below their equators in the water.
  for(let i=0;i<3;i++){
    const radius=.049+i*.056
    sweep(g,cascade,32,3,(u,j)=>{
      const a=u*pi*2,r=radius+j*.007+.007*sin(3*a+i)
      return [-.587+r*cos(a),.626+(j===1?.009:0)-i*.001,r*sin(a)*.761]
    },true,true)
  }
  for(const [x,z,r,tilt,mat] of [[.246,.172,.054,-.35,yuzu],[.337,.08,.061,.54,yuzu],[.152,.259,.047,-.147,zest]] as const){
    const fruit=group(g,'Floating yuzu',x,.633,z)
    fruit.rotation.z=tilt
    lathe(fruit,mat,0,0,0,[[0,-r*.78],[r*.68,-r*.644],[r,-r*.086],[r*.89,r*.494],
      [r*.61,r*.697],[r*.25,r*.789],[0,r*.738]],13)
    beam(fruit,dark,[0,r*.719,0],[0,r*.937,0],.003,.002,5)
    leaf(fruit,foliage,0,r*.86,0,1.6+x*8,.341,.052,.011,.295)
  }
}

function waterPost(root:CostaGroup,lite:CostaDetail) {
  const g=group(root,'Bronze water channel',-1.079,0,0)
  if(lite==='distant'){
    box(g,bronze,0,.491,0,.103,.982,.128)
    box(g,bronze,.234,.946,0,.5,.04,.128)
    return
  }
  box(g,stone,0,.056,0,.256,.112,.303,lite?0:.015)
  box(g,iron,0,.12,0,.15,.019,.206)
  box(g,bronze,0,.539,0,.114,.825,.164,lite?0:.012)
  box(g,iron,-.013,.546,.082,.047,.811,.008)
  box(g,iron,0,.888,0,.126,.035,.194)
  box(g,bronze,.214,.931,0,.569,.038,.168,lite?0:.006)
  for(const s of [-1,1]){
    box(g,brass,.211,.977,s*.079,.566,.056,.014,lite?0:.005)
    if(!lite)box(g,iron,.206,.938,.083*s,.526,.012,.007)
  }
  box(g,brass,-.057,.975,0,.032,.057,.155)
  box(g,green,.226,.953,0,.532,.007,.139)
  const curve=[[.454,.956,.068],[.49,.956,.069],[.507,.948,.064],
    [.513,.929,.058],[.514,.89,.049],[.509,.814,.044],[.492,.621,.035]]
  sweep(g,cascade,lite?2:8,curve.length,(u,j)=>{
    const [x,y,w]=curve[j]
    return [x+.004*sin(u*5+j*.271),y+.003*sin(u*8),w*(u*2-1)]
  },false)
  cyl(g,iron,-.011,.779,.118,.059,.103,.059,lite?8:24).rotation.x=pi/2
  cyl(g,brass,-.011,.779,.179,.053,.034,.053,lite?8:24).rotation.x=pi/2
  beam(g,bronze,[-.011,.794,.176],[-.077,.919,.176],.011,.009,lite?6:12)
  if(!lite){
    box(g,iron,-.026,.8,.197,.004,.035,.003).rotation.z=.455
    for(let j=0;j<14;j++){
      const a=j*2*pi/14
      const x=.502+.048*cos(a)
      const m=mesh(g,cascade,new T.SphereGeometry(.008,6,4),x,.639+.029*sin(4*a)**2,.051*sin(a))
      m.scale.y=1.22+.44*cos(a)
    }
  }
}

function step(g:CostaObject3D,lite:CostaDetail){
  if(lite==='distant') {
    box(g,amber,0,.103,.651,1.286,.206,.379)
    return
  }
  for(const x of [-.484,0,.484]){
    box(g,dark,x,.038,0,.147,.076,.538)
    if(x===0)continue
    box(g,dark,x,.085,.664,.095,.17,.326)
    if(!lite)box(g,bronze,x,.031,.664,.099,.021,.336)
  }
  const count=lite?3:7
  for(let j=0;j<count;j++){
    box(g,j%3?cedar:straw,0,.192,.474+(j+.5)*.392/count,1.267,.044,.392/count-.006,lite?0:.007)
    if(!lite)for(const s of [-1,1])cyl(g,dark,.484*s,.214,.474+(j+.5)*.392/count,.005,.002,.005,6)
  }
  // Tapered headrest slats rock over two saddles on the high end.
  for(const s of [-1,1])
    box(g,iron,.782,.806,.164*s,.143,.069,.027)
  if(lite)box(g,amber,.785,.856,0,.225,.04,.446)
  else for(let i=-3;i<=3;i++)
    box(g,cedar,.781+i*.037,.856+.0029*i*i,0,.034,.032,.472,.006).rotation.z=.142*i
}

export function ofuro(root:CostaGroup,lite:CostaDetail=false){
  cooper(group(root,'Hinoki staves and hoops'),lite)
  if(lite!=='distant')fill(group(root,'Mineral water'),lite)
  waterPost(root,lite)
  step(group(root,'Headrest and duckboard'),lite)
}
