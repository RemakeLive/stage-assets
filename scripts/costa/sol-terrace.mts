// A freestanding sidewalk dining set. The sewn gores and valance share an
// angular grid with the timber ribs. Y=0 is the paving datum.
import * as T from 'three'
import {group,box,beam,cyl,mesh,finish,seed} from './street-kit.mjs'
import {mat as m,tube,sheet,series,PI,sin,cos} from './transit-kit.mjs'

const linen=finish('Linen canopy',0xffedcf,.8,0,'linen',{side:T.DoubleSide})
const moss=finish('Olive canvas',0x718251,.8,0,'linen',{side:T.DoubleSide})
const green=finish('Garden enamel',0x3d5946,.4,.24)
const china=finish('Ivory porcelain',0xfbf1d9,.2)
const clay=finish('Burnished earthenware',0xad5538,.7,0,'concrete')
const herbs=[0x91a254,0x557238,0x365b37].map((c,i)=>finish('Sage '+i,c,.8,0,null,{side:T.DoubleSide}))
const coffee=finish('Espresso',0x532710,.21)

function umbrella(root:T.Group,simple:boolean) {
  const g=group(root,'Striped sunshade')
  cyl(g,m.dark,0,.046,0,.276,.092,.226,16)
  cyl(g,m.wood,0,1.4,0,.032,2.8,.028)
  cyl(g,m.brass,0,2.79,0,.075,.082,.047)
  cyl(g,m.brass,0,2.084,0,.054,.128,.054)
  const arc=PI/5
  for(let i=0;i<10;i++){
    const a=i*arc
    function edge(t:number,r:number,drop=0){
      const u=cos(a)*(1-t)+cos(a+arc)*t,v=sin(a)*(1-t)+sin(a+arc)*t
      return [r*u,2.785-.36*r-.036*r*sin(t*PI)-drop,r*v]
    }
    // At the hub a small radius avoids collapsed pole triangles.
    const grid=series(simple?2:6)
    const stripe=i%2?linen:moss
    sheet(g,stripe,grid,[.04,.65,1.19],(t:number,r:number)=>edge(t,r))
    sheet(g,stripe,grid,[0,1],(t:number,k:number)=>edge(t,1.19,k*(.086+.041*sin(t*PI))))
    if(!simple){
      beam(g,m.wood,[0,2.74,0],edge(0,1.184,.017),.016,.014,6)
      beam(g,m.wood,[0,2.081,0],edge(0,.63,.031),.012,.012,6)
      beam(g,m.brass,edge(0,1.18,.022),edge(0,1.214,.01),.017,.017,6)
    }
  }
}

function chair(g:T.Group,x:number,angle:number,simple:boolean){
  const o=group(g,'Cane bistro chair',x,0,0,angle)
  const legs=[-1,1]
  for(const i of legs)for(const j of legs){
    beam(o,green,[i*.201,.005,j*.207],[i*.162,.433,j*.155],.014,.015,6)
    if(!simple)cyl(o,m.rubber,i*.201,.011,j*.207,.016,.022,.016,6)
  }
  cyl(o,m.wood,0,.441,0,.238,.044,.238,simple?10:24)
  const back=(t:number,h:number)=>[.243*cos(t),h,-.235*sin(t)-.068*(h-.44)]
  if(simple)sheet(o,moss,series(6,.2,PI-.2),[.56,.811],back)
  else{
    for(const h of [.631,.813])tube(o,green,series(12,.18,PI-.18).map(t=>back(t,h)),.016,14,7)
    for(const t of [.22,PI-.22])beam(o,green,back(t,.43),back(t,.814),.014,.014,7)
    for(const [j,t] of series(16,.32,PI-.32).entries()){
      const r=j%2?.072:-.072
      beam(o,j%3?m.wood:m.end,back(t,.631),back(t+r,.814),.009,.009,5)
    }
    for(let j=-3;j<=3;j++){
      const l=Math.sqrt(.213**2-(j*.053)**2)
      box(o,m.end,0,.463,j*.053,2*l,.002,.004)
    }
  }
}
function setting(g:T.Group,x:number){
  const z=x<0?-.087:.073
  cyl(g,china,x,.778,z,.078,.013,.085,20)
  cyl(g,m.ocean,x,.824,z,.046,.083,.058,20)
  cyl(g,china,x,.866,z,.058,.004,.058,20)
  cyl(g,coffee,x,.869,z,.052,.003,.052,20)
  mesh(g,m.ocean,new T.TorusGeometry(.025,.005,6,12),x+.059,.826,z)
  const napkin=group(g,'Napkin and spoon',x,.774,z+(x>0?-.19:.19),x*.93)
  box(napkin,linen,0,.003,0,.153,.006,.08)
  box(napkin,m.steel,-.013,.011,.008,.093,.004,.007)
  cyl(napkin,m.steel,.044,.011,.008,.014,.004,.019,10).scale.x=1.32
}
function planter(g:T.Group,x:number,z:number,simple:boolean){
  cyl(g,clay,x,.205,z,.158,.41,.24,16)
  cyl(g,clay,x,.399,z,.248,.055,.249,16)
  cyl(g,m.earth,x,.427,z,.214,.008,.218,16)
  const rng=seed(x>0?672:388)
  for(let i=0;i<(simple?15:54);i++){
    const a=i*2.4,h=.15+.53*rng(),r=.12+.171*rng()
    const p=(t:number,k:number)=>{
      const w=(.004+.039*sin(t*PI))*k
      return [x+cos(a)*r*t-sin(a)*w,.43+h*(t*1.92-t*t)-.028*Math.abs(k)+.025*t,
        z+sin(a)*r*t+cos(a)*w]
    }
    sheet(g,herbs[i%3],simple?[0,.5,1]:[0,.39,.72,1],[-1,0,1],p)
  }
}

export function terrace(root:T.Group,simple=false){
  umbrella(root,simple)
  const g=group(root,'Marble café table')
  cyl(g,m.brass,0,.369,0,.068,.672,.063,12)
  cyl(g,m.dark,0,.692,0,.092,.061,.231,14)
  cyl(g,m.brass,0,.727,0,.421,.011,.437,24)
  cyl(g,m.sand,0,.751,0,.439,.04,.439,simple?16:36)
  for(const s of [-1,1]){
    chair(g,s*.69,-s*PI/2,simple)
    if(!simple)setting(g,s*.249)
    planter(root,s*1.174,-.364,simple)
  }
}
