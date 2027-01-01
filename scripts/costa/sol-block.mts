// Infill housing, paving and shade gardens for the four corners of the
// junction. The secondary buildings are exterior sets, with a 3.1 m pitch.
import type {SolDefinition} from "./sol-plan.mjs"
import * as T from 'three'
import {finish,group,box,cyl,beam,seed,mesh} from './street-kit.mjs'
import {mat as m,PI,sin,cos,sheet,series} from './transit-kit.mjs'
import {terrace} from './sol-terrace.mjs'
const chalk=finish('Oyster render',0xf5ead8,.84,0,'concrete')
const pale=finish('Cast limestone',0xe2cba8,.78,0,'stone')
const shade=finish('Recess',0x473e37,.68)
const green=finish('Celadon tile',0x557d70,.27,.08,'stone')
const sea=finish('Solar glazing',0x456474,.15,.42)
const cloud=finish('Sky glazing',0x85a2a3,.16,.28)
const ochre=finish('Ochre render',0xbd723e,.78,0,'concrete')
const coral=finish('Coral render',0xc3896b,.87,0,'concrete')
const plum=finish('Juniper',0x485963,.5,.24)
const leaves=[0x375c32,0x798b41,0x98ac50,0x518047].map((c,i)=>finish('Garden '+i,c,.86,0,null,{side:T.DoubleSide}))

function windows(g:T.Group,width:number,bays:number,h:number,simple:boolean,ground=false){
  const pitch=width/bays
  box(g,shade,0,h/2,0,width,h,.093)
  for(let i=0;i<bays;i++){
    const x=pitch*(i+.5)-width/2
    box(g,i%3?sea:cloud,x,h/2,.051,pitch-.06,h-.11,.034)
    if(!simple){
      box(g,m.dark,x-pitch/2,h/2,.07,.052,h,.07)
      box(g,m.dark,x,h-.44,.07,pitch,.042,.061)
      if(!ground)box(g,plum,x,.367,.074,pitch-.048,.648,.048)
      if(ground)box(g,m.brass,x-pitch*.39,1.05,.114,.017,.5,.048)
    }
  }
  box(g,pale,0,.055,.119,width,.11,.19)
}
function balcony(front:T.Group,simple:boolean){
  box(front,chalk,0,.06,.5,7.46,.18,1.227)
  box(front,m.end,0,-.047,.5,7.31,.038,1.12)
  for(const y of [.24,1.12])box(front,plum,0,y,1.034,7.212,.047,.041)
  if(simple)box(front,m.glass,0,.68,1.034,7.2,.86,.018)
  else for(let i=-29;i<=29;i++)box(front,plum,i*.124,.681,1.034,.019,.86,.02)
  for(const s of [-1,1]){
    box(front,plum,3.58*s,.664,1.034,.051,1.027,.041)
    box(front,plum,3.58*s,1.12,.527,.053,.047,1.054)
    if(!simple)for(let j=0;j<8;j++)box(front,plum,3.58*s,.655,.06+j*.126,.019,.93,.02)
  }
}
export function portal(root:T.Group,simple=false){
  const base=group(root,'Tiled storefront')
  box(base,pale,0,6.49,0,7.37,12.98,8.2)
  windows(group(base,'Shop',0,0,4.132),6.98,5,3.21,simple,true)
  box(base,green,0,2.94,4.348,7.48,.66,.297)
  box(base,m.end,0,2.601,4.514,7.46,.068,.636)
  for(const s of [-1,1])box(base,chalk,s*3.616,1.671,4.41,.338,3.342,.699)
  for(let i=0;i<3;i++){
    const y=3.35+i*3.1
    const g=group(root,'Loggia '+(i+1),0,y,4.13)
    windows(g,6.91,5,2.93,simple)
    balcony(g,simple)
    const sign=i%2===0?-1:1
    for(const s of [-1,1]){
      box(g,chalk,s*3.614,1.532,.171,.267,3.113,.65)
      const side=group(g,'Side bay',3.69*s,0,-4.2,s*PI/2)
      windows(side,6.87,4,2.67,simple)
      for(const x of [-3.5,-1.73,1.73,3.5])box(side,pale,x,1.448,.132,.18,2.91,.368)
      box(side,chalk,0,2.83,.118,7.21,.249,.489)
    }
    for(let j=0;j<(simple?7:15);j++){
      const angle=(simple?.21:.095)*j
      box(g,m.wood,sign*(2.002+angle),1.601,.9,simple?.112:.047,2.856,.14).rotation.y=-sign*.46
    }
    if(!simple){
      box(g,green,-sign*2.51,.367,.715,1.682,.424,.486,.026)
      for(let j=0;j<18;j++){
        const x=-sign*2.51+(j-8.5)*.082
        mesh(g,leaves[j%3],new T.IcosahedronGeometry(1),x,.61+.084*sin(j*2.6),.76).scale.set(.141,.23,.224)
      }
      for(let j=0;j<10;j++)box(g,m.end,2.73-j*.61,3.012,.586,.044,.074,.813)
    }
  }
  const roof=group(root,'Roof deck',0,12.65,0)
  box(roof,chalk,0,.087,.535,7.75,.252,9.61)
  for(const x of [-3.564,3.564])box(roof,pale,x,.475,.32,.141,.585,8.734)
  box(roof,chalk,0,.475,4.721,7.28,.585,.164)
  box(roof,green,.854,.899,-1.79,4.267,1.68,2.864)
  box(roof,pale,.854,1.792,-1.79,4.427,.11,3.102)
  if(!simple)for(let i=0;i<15;i++)box(roof,m.dark,.854,.464+.071*i,-.301,3.914,.023,.143)
}

function border(g:T.Group,x:number,z:number,w:number,d:number,simple:boolean,number:number){
  const bed=group(g,'Rain garden '+number,x,.25,z)
  box(bed,m.rust,0,.179,0,w,.358,d)
  box(bed,m.earth,0,.364,0,w-.065,.016,d-.065)
  const rng=seed(420+number)
  const count=Math.round(w*d*2.57)
  for(let j=0;j<count;j++){
    const cx=(rng()-.5)*(w-.38),cz=(rng()-.5)*(d-.38)
    const h=.212+rng()*.407
    if(simple){
      mesh(bed,leaves[j%4],new T.IcosahedronGeometry(1),cx,.477,cz).scale.set(.271,h*.65,.227)
      continue
    }
    for(let k=0;k<7;k++){
      const a=k*2.399+j*.11,r=.099+.189*rng(),dy=h*(.9+.13*rng())
      sheet(bed,leaves[(k+j)%4],[0,.63,1],[-1,0,1],(t:number,u:number)=>{
        const v=(.006+.077*sin(t*PI))*u
        return [cx+r*cos(a)*t-v*sin(a),.38+dy*(2*t-t*t)-.032*Math.abs(u)*sin(t*PI),cz+r*sin(a)*t+v*cos(a)]
      })
    }
    if(j%4===1){
      beam(bed,m.grass,[cx,.375,cz],[cx+.051,.48+h,cz],.008,.006,5)
      mesh(bed,j%8===1?m.orange:m.yellow,new T.IcosahedronGeometry(.062),cx+.051,.48+h,cz).scale.y=1.471
    }
  }
}
function fountain(g:T.Group,simple:boolean){
  const o=group(g,'Circular reflecting basin',10.92,.25,11.78)
  const water=finish('Lagoon',0x418a86,.2,.15,'water')
  cyl(o,pale,0,.188,0,2.283,.376,2.25,48)
  cyl(o,water,0,.38,0,2.084,.011,2.09,48)
  cyl(o,green,0,.691,0,.331,.612,.271,24)
  cyl(o,m.brass,0,.986,0,.668,.063,.678,32)
  if(simple)return
  for(const r of [.728,.881,1.64,1.704]){
    mesh(o,m.glass,new T.TorusGeometry(r,.013,4,48),0,.391,0).rotation.x=PI/2
  }
  for(let i=0;i<16;i++){
    const a=i*PI/8
    sheet(o,m.glass,series(7),[-.01,.01],(t:number,u:number)=>{
      const r=.61+t*.995
      return [cos(a)*r-u*sin(a),1.04+.65*t-1.31*t*t,sin(a)*r+u*cos(a)]
    })
  }
}
export function squares(root:T.Group,simple=false) {
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const g=group(root,'Paving '+sx+' '+sz)
    const east=sx===1,south=sz===1
    const cx=sx*15.25,cz=sz*13.25
    box(g,m.grout,cx,.1125,cz,17.5,.225,13.5)
    const n=simple?2:14,k=simple?2:11
    for(let i=0;i<n;i++)for(let j=0;j<k;j++){
      const a=17.5/n,b=13.5/k
      const surface=(i+j*5)%9<2&&!simple?m.sand:m.edge
      box(g,surface,sx*(6.5+a*(i+.5)),.2375,sz*(6.5+b*(j+.5)),a-.006,.025,b-.006)
    }
    if(east&&south){
      fountain(g,simple)
      border(g,16.28,10.33,1.53,6.02,simple,1)
      border(g,11.01,16.94,6.65,1.39,simple,2)
      box(g,m.grass,20.83,.255,14.02,5.77,.01,10.85)
    }else{
      const side=east?1:-1
      border(g,side*7.322,sz*15.546,1.334,6.4,simple,3+sx*2+sz)
      if(south||east)border(g,sx*17.621,sz*7.433,8.72,1.54,simple,7+sx+sz)
      if(!east&&!south)border(g,-22.877,-14.12,1.698,8.026,simple,10)
    }
  }
}
export const solBlock:SolDefinition[]=[
  ['costa-mesa','Miga · parasol terrace','Furniture',terrace],
  ['costa-portal','Portal · loggia apartments','Buildings',portal],
  ['costa-alameda','Alameda · corner plazas','Landscape',squares],
]

// Context only. Keep the footprint of the playable crossing empty. Each
// strip faces inward and the four exits continue between the façades.
function perimeter(root:T.Group,far=false,compact=false) {
  const g=group(root,'Connecting streets')
  for(let i=0;i<4;i++){
    const width=i%2?20:24,depth=i%2?24:20
    const o=group(g,'Perspective '+i,0,0,0,PI*i/2)
    const length=55-depth,z=-(depth+length/2)
    box(o,m.road,0,.05,z,7,.1,length)
    for(let k=1;k<length/3;k++)box(o,m.stripe,0,.102,-depth-3*k,.094,.004,1.36)
    for(const s of [-1,1]){
      box(o,m.stone,s*(width+3.5)/2,.125,z,width-3.5,.25,length)
      box(o,m.edge,s*3.59,.262,z,.18,.024,length)
      box(o,m.stripe,s*3.24,.102,z,.081,.004,length)
      const avenue=group(o,'Street canopy')
      for(let k=0;k<4;k++){
        const u=s*5.28,v=-depth-4.12-7.76*k,h=3.82+.55*sin(i+k)
        beam(avenue,m.end,[u,.25,v],[u,h,v],.176,.104,6)
        for(let n=0;n<(far?1:4);n++){
          const x=u+.76*cos(n*2.4),y=h+.16*n,p=v+.78*sin(n*2.4)
          const crown=new T.IcosahedronGeometry(1,compact?0:1)
          const pos=crown.attributes.position
          for(let j=0;j<pos.count;j++){
            const a=pos.getX(j),b=pos.getY(j),c=pos.getZ(j)
            const r=1+.095*cos(21*a+17*b+41*c+n+k)
            pos.setXYZ(j,a*r,b*r,c*r)
          }
          crown.computeVertexNormals()
          mesh(avenue,leaves[(k+n)%4],crown,x,y,p).scale.set(1.127,1.25+.264*sin(n),1.25)
          if(!compact){
            beam(avenue,m.end,[u,h-1.47,v],[x,y,p],.076,.031,5)
            for(let j=0;j<8;j++){
              const a=j*2.4+n,t=.28*j-1
              const r=Math.sqrt(1-t*t)
              const leaf=mesh(avenue,leaves[(n+j)%4],new T.PlaneGeometry(.24,.38),
                x+1.14*r*cos(a),y+t*1.27,p+1.26*r*sin(a))
              leaf.rotation.set(.51+.88*sin(j),-a,j*.61)
            }
          }
        }
      }
      box(o,s===-1?green:pale,6.3*s,4.66,-53.7,12.6,9.32,2.4)
      for(let j=0;j<3;j++)box(o,cloud,6.3*s,1.56+3.06*j,-52.471,11.31,1.72,.11)
    }
  }
  for(const sx of [-1,1])for(const sz of [-1,1])box(g,m.stone,sx*39.5,.125,sz*37.5,31,.25,35)
  const towers=group(root,'Horizon')
  const rng=seed(230)
  for(let i=0;i<4;i++){
    const facade=group(towers,'Frontage '+i,0,0,0,PI*i/2)
    const start=i%2?24:20
    for(const s of [-1,1]){
      for(const [x,z,w,d] of [[12,start+5.7,9,8],[22,start+6.42,10,9],
        [12,start+16.8,9.5,11],[i%2?42:32,start+10.64,9,12],[12,48.6,10.5,7.4]]){
        const levels=2+Math.floor(rng()*4)
        const block=group(facade,'Infill',x*s,.25,-z)
        const wall=[pale,coral,chalk,green,ochre][Math.floor(5*rng())]
        const height=3.2*levels+.56
        box(block,wall,0,height/2,0,w,height,d)
        box(block,pale,0,height+.04,0,w+.16,.16,d+.15)
        box(block,plum,0,height+.64,.46,w*.52,1.11,d*.32)
        for(const angle of [0,-s*PI/2]){
          const front=group(block,'Brise soleil',0,0,0,angle)
          const a=angle?d:w,b=angle?w:d
          for(let j=0;j<levels;j++){
            const h=j*3.2
            box(front,j?sea:plum,0,h+1.54,b/2+.033,a-.82,1.84,.071)
            if(!far)box(front,chalk,0,h+.551,b/2+.14,a-.6,.181,.47)
            if(!far&&x<25&&z<34){
              box(front,plum,0,h+2.1,b/2+.089,a-.73,.035,.047)
              box(front,j?pale:m.end,0,h+2.61,b/2+.344,a-.36,.092,j?.742:1.376)
              if(j){
                box(front,plum,0,h+1.344,b/2+.38,a-.46,.054,.048)
                box(front,m.glass,0,h+.996,b/2+.38,a-.46,.649,.025)
              }
            }
          }
          if(!far)for(let j=-2;j<=2;j++)
            box(front,wall,j*a*.149,height/2,b/2+.155,j===1?.71:.23,height,.283)
          if(!far&&x<25&&z<34)for(const n of [-1,1]){
            box(front,chalk,n*(a/2-.244),height/2,b/2+.19,.367,height,.436)
            for(let j=0;j<5;j++)box(front,m.wood,n*(a*.273+j*.101),height*.5+1.62,b/2+.367,.062,height-3.24,.168)
          }
        }
      }
    }
  }
}
export {perimeter}
solBlock.push(['costa-horizonte','Horizonte · city backdrop','Buildings',perimeter])
