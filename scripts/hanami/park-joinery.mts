// Original joinery for the Hanami walking circuit. All dimensions in metres.
import * as T from 'three'
import {m,finish,group,mesh,box,cyl,beam} from '../costa/street-kit.mjs'
const {PI,sin,cos,abs}=Math
const lacquer=finish('Vermilion',0xc13422,.36,.06)
const edge=finish('Oxblood',0x742926,.4,.04)
const cap=finish('Blue-black lacquer',0x202c2e,.3,.19)
const plank=finish('Rain-polished cedar',0x9e664b,.52,0,'oak')
const pale=finish('Sapwood',0xd59858,.54,0,'oak')
const copper=finish('Patinated copper',0x667f74,.54,.48)
const tile=finish('Smoked clay',0x31484b,.68)
const stone=finish('Pitted basalt',0x787365,.85,0,'stone')
const ash=finish('Weathered granite',0xbab498,.87,0,'stone')
const paper=finish('Washi',0xffebbf,.68)
const shoji=finish('Amber lamp',0xffcb7e,.58,0,null,{emissive:0xffb356,emissiveIntensity:.72})

function knob(g:T.Group,x:number,y:number,z:number,r:number){
  const profile=[[.64,0],[.68,.42],[.94,.45],[1,.77],[.8,1.03],[.48,1.24],[.31,1.42],[.01,1.79]]
  mesh(g,m.brass,new T.LatheGeometry(profile.map(([u,v])=>new T.Vector2(u*r,v*r)),10),x,y,z)
}

export function crossing(g:T.Group){
  const length=7.7,half=length/2,camber=.795
  const arch=(z:number)=>.035+camber*(1-(z/half)**2)
  function arc(mat:T.Material,x:number,y:number,w:number,h:number){
    const geo=new T.BoxGeometry(w,h,length,1,1,42)
    const p=geo.attributes.position
    for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+arch(p.getZ(i)))
    geo.computeVertexNormals()
    mesh(g,mat,geo,x,y,0)
  }
  arc(cap,0,-.118,2.04,.095)
  for(let i=0;i<43;i++){
    const z=length*((i+.5)/43-.5),slope=2*z*camber/half**2
    const d=length/43*Math.hypot(1,slope)
    box(g,i%5===3?m.wood:plank,0,arch(z)-.033,z,2.09,.071,d-.009).rotation.x=Math.atan(slope)
    if(i%2)for(const s of [-1,1])cyl(g,cap,s*.8,arch(z)+.004,z,.015,.004,.015,6)
  }
  for(const side of [-1,1]){
    const x=side*1.022
    arc(edge,x,-.139,.135,.293)
    arc(lacquer,x,.032,.169,.124)
    arc(cap,x,.102,.172,.019)
    arc(lacquer,x,.469,.075,.069)
    arc(lacquer,x,.802,.093,.075)
    arc(lacquer,x,.937,.122,.132)
    arc(cap,x,1.013,.138,.025)
    for(let i=-4;i<=4;i++){
      const z=i*.937,y=arch(z),w=abs(i)===4?.168:.115
      box(g,lacquer,x,y+.398,z,w,1.378,w)
      for(const [h,thick] of [[-.226,.056],[.16,.073],[1.046,.051]])box(g,cap,x,y+h,z,w+.012,thick,w+.012)
      box(g,m.brass,x,y+1.083,z,w+.014,.019,w+.014)
      knob(g,x,y+1.093,z,w*.48)
      if(i<4)for(const d of [.313,.626]){
        const v=z+d
        box(g,lacquer,x,arch(v)+.46,v,.041,.697,.042)
      }
    }
    for(const z of [-3.12,3.12]){
      cyl(g,edge,x*.746,-.075,z,.121,.534,.121,12)
      cyl(g,stone,x*.746,-.227,z,.235,.29,.228,12)
    }
  }
  for(const z of [-3.755,3.755])box(g,stone,0,-.177,z,2.436,.326,.267)
  for(let i=-3;i<=3;i++)box(g,edge,0,arch(i*.937)-.193,i*.937,2.387,.125,.131)
}

export function seat(g:T.Group){
  for(const s of [-1,1]){
    const x=.761*s
    for(const z of [-.177,.177]){
      box(g,stone,x,.056,z,.178,.112,.164)
      box(g,cap,x,.237,z,.078,.328,.077)
    }
    box(g,cap,x,.367,0,.088,.07,.557)
    box(g,cap,x,.526,-.232,.062,.717,.059).rotation.x=-.135
    box(g,cap,x,.57,.156,.043,.278,.05)
    box(g,m.wood,x,.698,-.012,.083,.045,.502,.014)
    cyl(g,m.brass,x,.721,.167,.011,.002,.011,8)
  }
  for(let i=-2;i<=2;i++)box(g,i%2?plank:m.wood,0,.428,i*.101,1.866,.055,.089,.008)
  for(let i=0;i<3;i++){
    const y=.604+i*.111,z=-.195-i*.016
    box(g,i%2?m.wood:plank,0,y,z,1.842,.101,.047,.008).rotation.x=-.135
    for(const x of [-.76,.76])beam(g,m.brass,[x,y,z+.02],[x,y,z+.028],.009,.009,8)
  }
}

export function lantern(g:T.Group){
  const ring=(mat:T.Material,y:number,r:number,top:number,h:number,n=8)=>{cyl(g,mat,0,y+h/2,0,r,h,top,n).rotation.y=PI/n}
  ring(stone,-.026,.342,.34,.11)
  ring(ash,.084,.334,.223,.081)
  ring(stone,.165,.224,.222,.041)
  ring(ash,.206,.188,.132,.088)
  ring(ash,.294,.114,.113,.385)
  ring(stone,.65,.155,.155,.053)
  ring(ash,.703,.173,.299,.096)
  ring(stone,.799,.299,.296,.048)
  ring(ash,.847,.287,.264,.045)
  ring(shoji,.892,.171,.171,.316,12)
  for(let k=0;k<6;k++){
    const leaf=group(g,'Lantern screen',0,0,0,k*PI/3)
    box(leaf,ash,0,1.051,.204,.052,.329,.057)
    box(leaf,stone,0,1.148,.188,.089,.117,.039)
    leaf.rotation.y+=PI/6
  }
  ring(stone,1.205,.261,.251,.052)
  ring(ash,1.257,.426,.42,.041,6)
  ring(ash,1.298,.42,.281,.043,6)
  ring(ash,1.341,.281,.156,.061,6)
  ring(ash,1.402,.156,.087,.054,6)
  ring(stone,1.456,.096,.099,.048)
  ring(ash,1.504,.085,.086,.068)
  ring(ash,1.572,.086,.009,.083)
  for(let i=0;i<6;i++){
    const a=(i+.5)*PI/3,x=cos(a),z=sin(a)
    beam(g,stone,[.097*x,1.445,.097*z],[.403*x,1.316,.403*z],.017,.008,6)
  }
}

function hipRoof(g:T.Group){
  // Flared roof with individually rolled hip tiles and a timber soffit.
  const section=(k:number,u:number,v:number):[number,number,number]=>{
    const spread=(1-v)*(.93+.07*(1-v))
    const a=3.09*spread+.475*v,b=2.58*spread
    const x=k%2?a:a*u,s=k<2?1:-1
    return [s*x,3.1+.24*u**4*(1-v)**3+.69*v+.51*v**2,s*(k%2?-b*u:b)]
  }
  for(let k=0;k<4;k++){
    const geo=new T.PlaneGeometry(1,1,24,8)
    const p=geo.attributes.position
    for(let i=0;i<p.count;i++){
      const u=-p.getX(i)*2,v=.5-p.getY(i)
      p.setXYZ(i,...section(k,u,v*.99))
    }
    geo.computeVertexNormals()
    mesh(g,finish('Blue tile',0x39575b,.48,.08,null,{side:T.DoubleSide}),geo)
    const strip=(mat:T.Material,start:number[],end:number[],y:number,r:number,rt=r)=>{
      start[1]+=y;end[1]+=y
      beam(g,mat,start,end,r,rt,5)
    }
    for(let i=0;i<24;i++){
      const u=i/12-1,t=(i+1)/12-1
      strip(tile,section(k,u,0),section(k,t,0),-.025,.075)
      strip(m.end,section(k,u,0),section(k,t,0),-.121,.063)
      if(i%2===0)strip(m.brass,section(k,u,0),section(k,t,0),-.071,.016)
      if(i%2)for(let j=0;j<5;j++){
        strip(tile,section(k,u,j/5),section(k,u,(j+1)/5),.014,.047,.037)
        strip(m.wood,section(k,u,j/5),section(k,u,(j+1)/5),-.159,.048,.037)
      }
    }
    for(let i=0;i<8;i++)strip(cap,section(k,1,i/8),section(k,1,(i+1)/8),.066,.08)
    const [x,y,z]=section(k,1,0)
    knob(g,x,y+.091,z,.064)
  }
  beam(g,cap,[-.589,4.31,0],[.589,4.31,0],.116,.116,10)
  for(const x of [-.553,.553])knob(g,x,4.41,0,.07)
}

export function pavilion(g:T.Group){
  hipRoof(g)
  box(g,m.end,0,.315,0,4.65,.129,3.88)
  for(let i=-10;i<=10;i++)
    box(g,i%2?m.wood:plank,i*.22,.413,0,.214,.073,3.87)
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      const x=s*2.006,z=t*1.61
      box(g,stone,x,.154,z,.385,.318,.385)
      box(g,edge,x,1.63,z,.165,2.46,.165)
      box(g,cap,x,.593,z,.187,.301,.187)
      box(g,m.brass,x,.75,z,.193,.033,.193)
      for(let n=0;n<3;n++){
        const dx=n*.199+.296
        box(g,m.wood,x,2.51+n*.139,z,dx,.163,.245)
        box(g,m.end,x,2.571+n*.139,z,.23,.108,dx)
      }
    }
    box(g,edge,s*2,2.911,0,.14,.17,4.55)
    box(g,edge,0,2.911,s*1.61,5.34,.17,.14)
    box(g,m.brass,0,2.84,s*1.61,5.03,.021,.145)
    box(g,plank,0,.319,s*1.977,4.71,.175,.09)
    box(g,plank,s*2.358,.319,0,.093,.175,4.05)
    for(let j=-3;j<=3;j++)box(g,edge,s*2,.686,j*.401,.053,.58,.051)
    for(const y of [.548,.95])box(g,edge,s*2,y,0,.076,.081,3.181)
    // Paper lamps with split bamboo hoops.
    const x=s*1.398,z=1.6
    cyl(g,cap,x,2.593,z,.007,.512,.007,6)
    mesh(g,shoji,new T.SphereGeometry(.215,14,10),x,2.224,z).scale.y=1.361
    for(let n=-3;n<=3;n++){
      const r=.217*Math.sqrt(1-(n*.238)**2)
      cyl(g,m.end,x,2.224+n*.069,z,r,.011,r,14)
    }
    for(const y of [1.941,2.507])cyl(g,cap,x,y,z,.103,.055,.103,12)
    // Open sliding lattice panels.
    const frame=group(g,'Lattice',s*1.281,.449,-1.605)
    box(frame,paper,0,1.155,0,1.268,2.252,.061)
    for(let n=-3;n<=3;n++)
      box(frame,m.end,n*.21,1.152,.038,abs(n)===3?.06:.021,2.293,.039)
    for(let n=0;n<=7;n++)
      box(frame,m.end,0,n*.326,.038,1.311,n%7===0?.061:.022,.039)
    box(frame,m.wood,0,.196,.045,1.192,.259,.044)
  }


  for(let j=0;j<2;j++){
    const z=2.189+j*.373,y=.3-.15*j
    box(g,m.end,0,(y-.066)/2,z,2.036,y-.066,.349)
    box(g,m.wood,0,y-.033,z,2.126,.066,.371)
  }
  box(g,finish('Reed tatami',0xe6cd91,.76,0,'linen'),0,.481,0,3.46,.063,2.46)
  for(const x of [-1.64,-.555,.555,1.64])box(g,copper,x,.514,0,.046,.009,2.42)
  const cloth=finish('Indigo cushion',0x205555,.91,0,'linen')
  for(const s of [-1,1]){
    box(g,cloth,s*1.05,.585,0,.636,.142,.596,.057)
    box(g,cap,s*.47,.648,0,.074,.264,.493)
    cyl(g,paper,s*.399,.891,.123,.063,.099,.073,14)
    cyl(g,m.end,s*.399,.94,.123,.061,.003,.061,14)
  }
  box(g,m.end,0,.813,0,1.25,.059,.67,.014)
  cyl(g,tile,0,.926,0,.136,.171,.102,16)
  cyl(g,m.brass,0,1.021,0,.11,.029,.054,16)
  mesh(g,m.brass,new T.TorusGeometry(.127,.012,6,16,PI),0,1.006,0)
  beam(g,tile,[.04,.903,.053],[.119,1.016,.165],.059,.023)
}
