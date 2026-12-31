// East is +X, downslope is +Z. The terrace surface is the finish datum.
import * as T from 'three'
import {m,group,box,mesh,cyl} from './villa-kit.mjs'
import {finish} from './street-kit.mjs'
const ember=finish('Sawn cedar',0xb67441,.55,0,'oak')
const russet=finish('Tea stain',0x895134,.49,0,'walnut')
const oak=finish('Fumed chestnut',0xd6a272,.49,0,'oak')
const shale=[0x827365,0x736961,0x8d7e6e,0x615954,0x948671].map((c,i)=>finish('Split gneiss '+i,c,.87,0,'gneiss'))
const plaster=finish('Kaolin render',0xefdcc4,.83,0,'concrete')
const green=finish('Serpentine',0x3c6962,.31,0,'gneiss')
const top=x=>5.5-2.26*Math.abs(x-1.5)/(x<1.5?8.4:5.4)

function floor(root,lite){
  const base=group(root,'Suspended foundation slab')
  box(base,m.shell,0,-.15,0,14,.2,8)
  box(base,m.basalt,0,-.035,0,14,.03,8)
  for(const x of [-6.977,6.977])box(base,m.frame,x,-.02,0,.046,.04,8)
  const g=group(root,'Staggered wide planks')
  const boards=[oak,...[0xc99566,0xdeb083,0xd7a778].map((c,i)=>finish('Planed ash '+i,c,.49,0,'oak'))]
  const rows=lite?20:40
  for(let r=0;r<rows;r++){
    const depth=8/rows,z=(r+.5)*depth-4
    const end=z<-.4?1.5:6.954
    for(let a=-6.954,j=0;a<end;j++){
      const b=Math.min(end,a+(lite?14:j===0?1.1+(r*7%5)*.53:3.25))
      box(g,boards[(r+3*j+Math.floor(r/5))%4],(a+b)/2,-.01,z,b-a-.002,.02,depth-.002)
      a=b
    }
    if(z<-.4)box(g,m.stone,4.227,-.01,z,5.454,.02,depth-.002)
  }
  for(let i=0;i<9;i++)for(let j=0;j<6;j++)
    box(g,m.travertine,1.8+i*.6,.003,-3.7+j*.6,.597,.006,.597)
  box(g,m.brass,1.498,.003,-2.2,.012,.006,3.6)
}

function splitStone(g,lite,a,b,z,h=3){
  const count=lite?5:16
  for(let row=0;row<count;row++){
    for(let x=a,j=0;x<b;j++){
      const n=13*row+7*j+Math.floor(a*500)
      const next=Math.min(b,x+(lite?4:.36+.59*(.5+.5*Math.sin(n*21))))
      const end=b-next<.15?b:next
      box(g,shale[Math.abs(n)%5],(x+end)/2,(row+.5)*h/count,z+.009*Math.sin(n),
        end-x-.009,h/count-.009,.068)
      x=end
    }
  }
}
function planks(g,lite,a,b,z,y=0,h=3){
  const n=Math.ceil((b-a)/(lite?.53:.139)),w=(b-a)/n
  for(let i=0;i<n;i++)box(g,i%7===0?russet:ember,a+(i+.5)*w,y+h/2,z,w-.007,h,.036)
}

function shell(root,lite){
  const rear=group(root,'Arrival facade')
  for(const [a,b] of [[-6.799,-4.101],[-3.899,-3.8],[-2.2,1.399],[1.601,6.799]]){
    box(rear,plaster,(a+b)/2,1.5,-3.9,b-a,3,.2)
    if(b<0)planks(rear,lite,a,b,-4.019)
    else splitStone(rear,lite,a,b,-4.031)
  }
  box(rear,m.walnut,-3,2.91,-3.9,1.6,.18,.2)
  // Interior partition and transoms. Sliders are existing Nido components.
  const core=group(root,'Service spine')
  let last=-3.8
  for(const z of [-1.8,1.65]){
    const a=z-.57
    box(core,plaster,1.5,1.5,(a+last)/2,.16,3,a-last)
    box(core,plaster,1.5,2.655,z,.16,.69,1.14)
    last=z+.57
  }
  box(core,plaster,1.5,1.5,(last+3.8)/2,.16,3,3.8-last)
  box(core,plaster,4.19,1.5,-.4,5.22,3,.16)
  box(core,m.walnut,4.19,2.95,0,5.22,.1,7.598)
  box(core,m.wall,4.19,2.889,0,5.218,.022,7.594)
  for(const y of [3.04,5.403])box(core,m.walnut,1.5,y,0,.15,.08,7.6)
  for(let j=0;j<8;j++){
    box(core,m.glass,1.5,4.222,-3.325+j*.95,.018,2.282,.92)
    box(core,m.frame,1.5,4.222,-3.795+j*.95,.086,2.282,.034)
  }
  for(let i=0;i<5;i++)box(core,ember,1.395,3.215+.231*i,0,.17,.041,7.6).rotation.z=.22
  const east=group(root,'Bedroom and spa',6.9,0,0,-Math.PI/2)
  for(const [a,b] of [[-3.799,-2.9],[-1.1,3.799]]){
    box(east,plaster,(a+b)/2,1.5,0,b-a,3,.2)
    planks(east,lite,a,b,-.12)
  }
  box(east,plaster,-2,.575,0,1.8,1.15,.2)
  box(east,plaster,-2,2.73,0,1.8,.54,.2)
  for(let i=0;i<18;i++)box(east,m.oak,-2.85+i*.1,1.83,-.274,.029,1.78,.15).rotation.y=.51
  for(const y of [.94,2.725])box(east,m.frame,-2,y,-.218,1.85,.042,.245)
  for(let i=0;i<(lite?12:36);i++)box(east,i%3===0?oak:ember,.165+(i+.5)*3.06/(lite?12:36),
    1.43,.14,3.06/(lite?12:36)-.012,2.86,.07)
  const n=lite?5:21
  for(let i=0;i<n;i++)for(let j=0;j<(lite?1:7);j++)
    box(core,green,1.58+(i+.5)*5.22/n,(j+.5)*2.876/(lite?1:7),-3.785,5.22/n-.004,2.876/(lite?1:7)-.005,.029)
  const west=group(root,'Kitchen and window seat',-6.9,0,0,Math.PI/2)
  box(west,plaster,1.45,1.5,0,4.7,3,.2)
  splitStone(west,lite,-.9,3.8,-.143)
  for(const [y,h] of [[.55,1.1],[2.85,.3]])box(west,plaster,-2.35,y,0,2.9,h,.2)
  for(let j=0;j<=4;j++)box(west,ember,-3.77+j*.71,1.9,0,.06,1.6,.188)
  for(const y of [1.13,2.67])box(west,m.oak,-2.35,y,0,2.9,.06,.235)
  box(west,m.glass,-2.35,1.9,0,2.8,1.5,.018)
  for(let i=0;i<8;i++)box(west,ember,-2.35,1.205+i*.201,-.216,2.89,.028,.227).rotation.x=-.48
  for(const x of [-3.74,-.96])box(west,m.frame,x,1.9,-.21,.048,1.64,.239)
  const front=group(root,'Terrace openings')
  for(const [a,b,c] of [[-6.799,-3.101,-4.95],[-2.899,1.399,-.8],[1.601,6.799,4.2]]){
    for(const [p,q] of [[a,c-1.8],[c+1.8,b]]){
      box(front,plaster,(p+q)/2,1.5,3.9,q-p,3,.2)
      if(q-p>.72)splitStone(front,lite,p,q,4.032)
      else planks(front,lite,p,q,4.02)
    }
    box(front,m.walnut,c,2.865,3.9,3.6,.27,.197)
    for(let j=0;j<4;j++)box(front,ember,c,2.77+.061*j,4.02,3.588,.033,.089)
    box(front,m.lamp,c,2.733,3.86,3.46,.009,.024)
  }
}
function triangles(root,lite){
  for(const k of [-1,1]){
    const g=group(root,k>0?'Valley lights':'Hill lights',0,0,k*3.9)
    for(const [a,b,n] of [[-6.9,1.42,8],[1.58,6.9,5]]){
      const slope=(top(b)-top(a))/(b-a)
      box(g,m.walnut,(a+b)/2,(top(a)+top(b))/2-.033,0,
        Math.hypot(b-a,top(b)-top(a)),.06,.134).rotation.z=Math.atan(slope)
      for(let i=0;i<n;i++){
        const x=a+(b-a)*i/n,u=a+(b-a)*(i+1)/n
        const h=top(x)-3.24
        if(i)box(g,m.frame,x,3.24+h/2,0,.045,h,.116)
        const shape=new T.Shape()
        shape.moveTo(x,3.24)
        shape.lineTo(u,3.24)
        if(top(u)>3.241)shape.lineTo(u,top(u))
        if(h>.001)shape.lineTo(x,top(x))
        shape.closePath()
        mesh(g,m.glass,new T.ExtrudeGeometry(shape,{depth:.016,bevelEnabled:false}),0,0,-.008)
      }
      box(g,m.frame,(a+b)/2,3.261,0,b-a,.042,.119)
      if(!lite)for(let x=a+.11;x<b;x+=.26){
        const h=top(x)-3.24
        box(g,ember,x,3.24+h/2,k*.145,.036,h,.125).rotation.y=.43
      }
    }
  }
}
// 1.60 m entrance frame. Pivot axis remains in the hinge stile.
function door(root,lite){
  const g=group(root,'Pivot frame')
  for(const x of [-.77,.77])box(g,m.walnut,x,1.41,0,.06,2.82,.223)
  box(g,m.walnut,0,2.79,0,1.48,.06,.223)
  box(g,m.frame,0,.007,0,1.48,.014,.188)
  const leaf=group(root,'Alto_pivot',-.66,0,0,-Math.PI/2)
  box(leaf,russet,.66,1.382,0,1.462,2.71,.067)
  for(const s of [-1,1]){
    planks(leaf,lite,-.07,1.39,s*.052,.033,2.70)
    for(const y of [.765,1.589])box(leaf,m.brass,1.22,y,s*.097,.038,.038,.069)
    cyl(leaf,m.brass,1.22,1.177,s*.142,.019,.945,.019,12)
    box(leaf,m.frame,1.337,1.08,s*.076,.057,.167,.018)
    cyl(leaf,m.brass,1.337,1.079,s*.087,.015,.013,.015,12).rotation.x=Math.PI/2
  }
  for(const y of [.018,2.745])cyl(g,m.brass,-.66,y,0,.032,.029)
}
export const altoShell=[
  ['costa-alto-floor','Alto · slab and ash floor','Buildings',floor,{height:0}],
  ['costa-alto-walls','Alto · stone and cedar enclosure','Buildings',shell,{height:0}],
  ['costa-alto-lights','Alto · screened clerestories','Buildings',triangles,{height:0}],
  ['costa-alto-pivot','Alto · cedar pivot entry','Buildings',door,{height:0}],
]
