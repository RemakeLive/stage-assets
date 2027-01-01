import type {Detail as CostaDetail} from "../../sdk/shared/types.mjs"
import type {Object3D as CostaObject3D,Group as CostaGroup} from 'three'
import * as T from 'three'
import {m,pi,group,mesh,box,cyl,lathe,curve,beam} from './villa-kit.mjs'
import {steel,enamel} from './modules-kit.mjs'
import {oak,green,brass,ivory,celadon,casework,plinth,pull,facade,splash,strip,display} from './nido-kitchen-kit.mjs'

function basinOutline(w:number,h:number,r:number,n:number){
  const points=[]
  for(let k=0;k<4;k++)for(let j=0;j<=n;j++){
    const a=(k+j/n)*pi/2
    const x=(k===0||k===3?1:-1)*(w/2-r)+r*Math.cos(a)
    const z=(k<=1?1:-1)*(h/2-r)+r*Math.sin(a)
    points.push(new T.Vector2(x,z))
  }
  return points
}

function worktop(g:CostaObject3D,compact:CostaDetail){
  const x=-.253,z=.376,n=compact?2:6
  // A true opening. The bowl rolls over the lip instead of overlapping a
  // flat black patch, so the drain and overflow read in close views.
  const outline=new T.Shape([[-.9,0],[.9,0],[.9,-.66],[-.9,-.66]].map(p=>new T.Vector2(...p)))
  outline.holes.push(new T.Path(basinOutline(.681,.419,.049,n).map(p=>new T.Vector2(x+p.x,-z-p.y))))
  const top=new T.ExtrudeGeometry(outline,{depth:.036,bevelEnabled:false})
  mesh(g,ivory,top.rotateX(-pi/2),0,.874,0)
  box(g,brass,0,.869,.639,1.799,.009,.034)
  const p=[],idx:number[]=[]
  const rows=compact?[[.688,.428,.053,.912],[.651,.386,.039,.911],[.625,.363,.041,.704]]:
    [[.694,.43,.054,.906],[.69,.429,.052,.914],[.666,.404,.044,.914],
     [.658,.397,.041,.908],[.645,.381,.043,.738],[.63,.367,.047,.711],[.598,.332,.052,.704]]
  const count=(n+1)*4
  rows.forEach(([w,d,r,y],i)=>{
    basinOutline(w,d,r,n).forEach((v,j)=>{
      p.push(v.x+x,y,v.y+z)
      if(!i)return
      const a=i*count+j,b=i*count+(j+1)%count
      idx.push(a-count,a,b-count,b-count,a,b)
    })
  })
  const center=p.length/3
  p.push(x,.699,z)
  for(let i=0;i<count;i++)
    idx.push(center-count+i,center,center-count+(i+1)%count)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  const bowl=steel.clone()
  bowl.name="Double wall steel"
  bowl.side=T.DoubleSide
  mesh(g,bowl,geo,0,0,0)
  if(compact)return
  // The underside is visible inside the two service doors.
  cyl(g,brass,x,.702,z,.054,.007,.054,24)
  cyl(g,m.frame,x,.705,z,.042,.006,.042,24)
  cyl(g,steel,x,.709,z,.022,.006,.023,16)
  for(let i=0;i<6;i++)
    box(g,steel,x,.708,z,.076,.003,.004).rotation.y=i*pi/6
  box(g,enamel,x,.85,.184,.079,.013,.009)
  for(let i=0;i<7;i++)box(g,steel,.178+.073*i,.911,.384,.008,.003,.328,.001)
  curve(g,steel,[[x,.707,z],[x,.413,z],[x,.379,.284],[x,.468,.213],[x,.468,.043]],.025,18)
  cyl(g,steel,x,.693,z,.053,.048,.053,14)
}

function faucet(g:CostaObject3D,compact:CostaDetail){
  const mixer=group(g,'Swan neck',-.253,.91,.102)
  cyl(mixer,brass,0,.013,0,.033,.026,.031,compact?8:20)
  cyl(mixer,brass,0,.088,0,.025,.164,.025,compact?8:20)
  curve(mixer,brass,[[0,.163,0],[0,.307,0],[0,.395,.027],[0,.438,.106],[0,.435,.19],
    [0,.391,.247],[0,.329,.253]],.014,compact?10:24)
  cyl(mixer,brass,0,.303,.253,.023,.081,.018,compact?8:16)
  cyl(mixer,enamel,0,.262,.253,.018,.008,.018,compact?8:12)
  cyl(mixer,brass,.034,.094,0,.019,.043,.019,compact?8:16).rotation.z=pi/2
  if(compact)return
  beam(mixer,brass,[.052,.094,0],[.064,.185,.013],.007,.006)
  cyl(mixer,enamel,0,.339,.253,.017,.006,.017,16)
  for(let i=0;i<5;i++)cyl(mixer,steel,0,.28+i*.006,.253,.023,.002,.023,16)
  const soap=group(g,'Soap pump',-.074,.91,.103)
  cyl(soap,celadon,0,.074,0,.041,.148,.045)
  cyl(soap,brass,0,.165,0,.017,.037,.017)
  box(soap,brass,0,.191,.022,.022,.016,.064,.004)
}

function cupboards(root:CostaGroup,g:CostaObject3D,compact:CostaDetail){
  plinth(g,1.8)
  casework(g,1.8,.106,.874,.617,oak,true)
  casework(g,1.8,1.646,2.52,.337)
  strip(g,0,1.646,1.717)
  box(g,oak,.3,2.083,.177,.021,.825,.309)
  box(g,oak,.3,.501,.319,.02,.744,.599)
  if(!compact){
    for(let k=-3;k<=3;k++){
      const x=-.3+.145*k,h=k%2?.148:.193
      cyl(g,k%3?m.bone:celadon,x,1.667+h/2,.203,.058,h,.058,12)
      cyl(g,oak,x,1.68+h,.203,.061,.023,.061,12)
      box(g,brass,x,1.666+h*.53,.261,.043,.041,.005)
    }
    for(let j=0;j<3;j++)for(let k=0;k<4;k++){
      cyl(g,m.bone,-.59+.287*j,1.968+.028*k,.192,.075,.043,.127,14)
    }
  }
  for(const s of [-1,1]){
    const door=group(root,s<0?'SinkLeft':'SinkRight',-.3+s*.596,.488,.651)
    facade(door,-s*.296,0,0,.593,.751,green,compact,true)
    pull(door,-s*.296,.318,0,.245,false,compact)
    const upper=group(root,s<0?'WallLeft':'WallRight',-.3+s*.596,2.083,.37)
    facade(upper,-s*.296,0,0,.593,.867,oak,compact)
    box(upper,brass,-s*.296,-.414,.011,.194,.014,.028,compact?0:.004)
    if(!compact){
      box(g,oak,-.3,2.083+.141*s,.177,1.175,.019,.309)
      for(const part of [door,upper])for(const y of [-.28,.28])
        box(part,steel,-s*.034,y,-.041,.053,.036,.026)
    }
  }
  for(const y of [1.933,2.213])box(g,oak,.594,y,.18,.581,.021,.313)
  // Open shelves for ceramic bowls, cups and the cookbook collection.
  for(let k=0;k<2;k++){
    const x=.458+.271*k
    for(let j=0;j<(compact?2:4);j++){
      const y=1.667+j*.028
      if(compact)cyl(g,m.bone,x,y+.04,.186,.069,.077,.107,8)
      else lathe(g,k?celadon:m.bone,x,y,.186,
        [[0,0],[.06,0],[.074,.009],[.113,.071],[.107,.074],[.065,.017],[0,.015]],14)
    }
    const cup=group(g,'Cup',x,1.944,.196)
    cyl(cup,k?green:celadon,0,.064,0,.054,.128,.061,compact?8:16)
    cyl(cup,enamel,0,.128,0,.054,.002,.054,compact?8:16)
    if(!compact)curve(cup,k?green:celadon,[[.051,.104,0],[.095,.096,0],[.097,.054,0],[.052,.038,0]],.009,8)
  }
  for(let j=0;j<6;j++){
    const y=2.224,h=.196+.046*Math.sin(j*2)
    const x=.391+.057*j
    box(g,[green,m.umber,m.clay][j%3],x,y+h/2,.193,.053,h,.178)
    if(!compact)for(const f of [.17,.79])box(g,brass,x,y+h*f,.283,.052,.009,.003)
  }
}

function dishwasher(root:CostaGroup,g:CostaObject3D,compact:CostaDetail){
  const door=group(root,'Dishwasher',.6,.113,.651)
  facade(door,0,.376,0,.593,.748,green,compact)
  pull(door,0,.626,0,.269,false,compact)
  towel(door,compact)
  box(door,enamel,0,.704,.004,.587,.079,.011)
  display(door,0,.703,.011,'1:45',compact)
  box(g,steel,.597,.493,.043,.56,.715,.032)
  if(compact)return
  for(const s of [-1,1]){
    box(g,steel,.596+.275*s,.492,.327,.023,.749,.563)
    box(g,steel,.597,.491+.349*s,.327,.561,.023,.563)
    cyl(door,brass,s*.216,.703,.012,.017,.009,.017,10).rotation.x=pi/2
    for(let j=0;j<3;j++)
      box(door,m.lamp,s*(.095+.029*j),.704,.014,.011,.005,.007)
  }
  box(door,steel,0,.378,-.037,.527,.664,.021,.009)
  box(door,celadon,0,.484,-.061,.178,.074,.038,.009)
  for(const y of [.242,.588]){
    for(let j=-4;j<=4;j++)box(g,steel,.596+.056*j,y,.313,.006,.009,.473)
    for(const z of [.078,.539]){
      box(g,steel,.597,y,z,.517,.009,.009)
      box(g,steel,.597,y+.091,z,.517,.009,.009)
      for(let k=-4;k<=4;k++)box(g,steel,.596+.056*k,y+.046,z,.006,.092,.006)
    }
    for(const x of [.342,.851])box(g,steel,x,y+.053,.308,.016,.09,.476)
  }
}

function accessories(g:CostaObject3D,compact:CostaDetail){
  const prep=group(g,'Bread board',.685,.91,.114)
  prep.rotation.x=-.143
  box(prep,oak,0,.169,0,.302,.336,.032,compact?0:.015)
  box(prep,oak,0,.381,0,.079,.124,.032,compact?0:.015)
  cyl(prep,brass,0,.406,.016,.019,.006,.019,10).rotation.x=pi/2
  if(!compact){
    cyl(prep,enamel,0,.406,.02,.012,.005,.012,10).rotation.x=pi/2
    for(const s of [-1,1])box(prep,brass,.104*s,.169,.016,.003,.309,.003)
  }
  const herb=group(g,'Kitchen herbs',-.741,.91,.219)
  cyl(herb,m.clay,0,.081,0,.075,.162,.099,compact?8:16)
  cyl(herb,m.dark,0,.162,0,.094,.003,.094,compact?8:16)
  for(let i=0;i<(compact?6:13);i++){
    const h=.081+.131*(1+Math.sin(i*1.82))*.5
    const stem=group(herb,'Stem',0,.163,0,2.401*i)
    beam(stem,m.sage,[0,-.012,0],[.079,h,0],.003,.002,5)
    for(let j=0;j<(compact?1:3);j++){
      const leaf=mesh(stem,i%2?m.sage:m.olive,
        new T.SphereGeometry(1,compact?5:7,compact?3:4),.079-.019*j,h*(1-.25*j),0)
      leaf.scale.set(.064,.008,.026)
      leaf.rotation.z=.49
      leaf.rotation.y=.362*j
    }
  }
}

export function sink(root:CostaGroup,compact:CostaDetail=false){
  const g=group(root,'WashStation')
  cupboards(root,g,compact)
  dishwasher(root,g,compact)
  splash(g,1.8,compact)
  worktop(g,compact)
  faucet(g,compact)
  accessories(g,compact)
  citrus(g,compact)
}

// A woven runner follows a closed fold over the dishwasher rail. It travels
// with the leaf, without needing any parent-scene animation hooks.
function towel(door:CostaObject3D,compact:CostaDetail){
  const linen=m.linen.clone()
  linen.name='Kitchen linen'
  linen.side=T.DoubleSide
  const trim=m.rust.clone()
  trim.name='Kitchen linen • border'
  trim.side=T.DoubleSide
  const rows=[[.357,.021],[.525,.023],[.622,.026],[.635,.028],[.643,.04],[.639,.054],
    [.626,.058],[.492,.062],[.321,.065],[.301,.066],[.294,.067],[.267,.069]]
  const count=compact?6:18
  for(let j=0;j<rows.length-1;j++){
    const p=[],idx:number[]=[]
    for(let i=0;i<=count;i++){
      const t=i/count
      for(let k=j;k<=j+1;k++){
        const [y,z]=rows[k]
        const amp=Math.max(.0012,(.64-y)*.019)
        p.push((t-.5)*.178,y+amp*Math.cos(19*t),z+amp*Math.sin(23*t+.22*k))
      }
      const k=i*2
      if(i)idx.push(k-2,k,k-1,k-1,k,k+1)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    mesh(door,j===9?trim:linen,geo,0,0,0)
  }
}

function citrus(g:CostaObject3D,compact:CostaDetail){
  const bowl=group(g,'Citrus dish',.679,.91,.411)
  lathe(bowl,m.clay,0,0,0,[[0,0],[.066,0],[.077,.008],[.131,.057],[.129,.066],[.066,.016],[0,.012]],compact?10:24)
  for(let i=0;i<5;i++){
    const a=i*pi/2
    const fruit=group(bowl,'Lemon',i===4?0:.063*Math.cos(a),i===4?.122:.071,i===4?0:.063*Math.sin(a),a)
    const lemon=mesh(fruit,i===3?m.olive:m.umber,new T.SphereGeometry(1,compact?6:10,compact?4:7),0,0,0)
    lemon.scale.set(.048,.039,.04)
    lemon.rotation.z=.188+i*.073
    if(!compact&&i%2===0){
      const leaf=mesh(fruit,m.sage,new T.SphereGeometry(1,7,4),.025,.042,0)
      leaf.scale.set(.031,.005,.013)
      leaf.rotation.z=.305
    }
  }
}
