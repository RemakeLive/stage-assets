// Alto · each trough has two low points and four planes falling at 1:200.
// Cast catch pits discharge at the deck edge or into the rear gravel bed.
import * as T from 'three'
import {box,cyl,group,mesh,m,pi} from './villa-kit.mjs'
import {finish} from './street-kit.mjs'

const zinc=finish('Mottled zinc',0x535555,.46,.54,'concrete')
const dark=finish('Oil rubbed bronze',0x483b31,.42,.55)
const copper=finish('Weathered copper',0xad7048,.43,.62)
const outlet=8.35, wall=7.13
const fall=z=>Math.abs(Math.abs(z)-3.9)*.005

function trough(g,y,side,lite){
  // Form the sides and hem independently of the base, keeping both
  // 132 mm scuppers open all the way down to their collection hoppers.
  function fold(x,dy,w,h,a,b,mat=zinc){
    const rise=fall(b)-fall(a)
    box(g,mat,side*x,y+dy+(fall(a)+fall(b))/2,(a+b)/2,w,h,Math.hypot(b-a,rise))
      .rotation.x=-Math.atan2(rise,b-a)
  }
  for(const [a,b] of [[-5.35,-3.9],[-3.9,0],[0,3.9],[3.9,5.7]]){
    const cutA=Math.abs(a)===3.9, cutB=Math.abs(b)===3.9
    fold(outlet,.006,.204,.012,a+(cutA?.066:0),b-(cutB?.066:0),dark)
    for(const s of [-1,1]){
      fold(outlet+.097*s,.09,.012,.161,a,b)
      if(!lite)fold(outlet+.084*s,.006,.036,.012,cutA?a:b-.066,cutA?a+.066:b,dark)
    }
    fold(outlet+.092,.176,.035,.021,a,b,dark)
  }
  for(const z of [-5.35,5.7])box(g,zinc,side*outlet,y+.091+fall(z),z,.208,.184,.016)
  if(lite)return
  for(let i=0;i<16;i++){
    const z=-5.14+i*.702, base=y+fall(z)
    if(Math.abs(Math.abs(z)-3.9)<.15)continue
    box(g,dark,side*8.315,base-.006,z,.304,.016,.041)
    box(g,dark,side*8.17,base+.039,z,.014,.087,.041)
    box(g,dark,side*8.46,base+.077,z,.015,.174,.041)
    cyl(g,copper,side*8.469,base+.136,z,.011,.009,.011,6).rotation.z=pi/2
  }
}

// Two swept bends carry water across the eave to the upright pipe.
// The centre line drops 76 mm between the bends.
function offset(g,y,z,side,lite){
  const p=(x,dy)=>new T.Vector3(side*x,y-dy,z)
  const line=new T.CurvePath()
  line.add(new T.CubicBezierCurve3(p(outlet,.086),p(outlet,.169),p(8.283,.228),p(8.204,.234)))
  line.add(new T.LineCurve3(p(8.204,.234),p(7.276,.31)))
  line.add(new T.CubicBezierCurve3(p(7.276,.31),p(7.197,.316),p(wall,.375),p(wall,.46)))
  mesh(g,zinc,new T.TubeGeometry(line,lite?10:30,.055,lite?6:12),0,0,0)
}

function drain(g,y,side,z,lite){
  const bottom=0, top=y-.46, x=side*wall, n=lite?7:16
  cyl(g,dark,side*outlet,y-.048,z,.062,.098,.095,n)
  // Removable leaf grate over the rain head.
  if(!lite)for(let i=-2;i<=2;i++)box(g,dark,side*outlet,y+.014,z+i*.025,.146,.008,.008)
  offset(g,y,z,side,lite)
  cyl(g,zinc,x,(top+bottom)/2,z,.055,top-bottom,.055,n)
  cyl(g,dark,x,bottom+.123,z,.071,.246,.068,n)
  const pit=side*7.142
  box(g,dark,pit,-.16,z,.268,.28,.244)
  box(g,zinc,pit,-.013,z,.278,.014,.254)
  if(lite)box(g,dark,pit,-.003,z,.268,.006,.245)
  else for(let i=-6;i<=6;i++)box(g,dark,pit,-.003,z+i*.018,.267,.006,.012)
  for(const h of [.56,1.81]){
    cyl(g,copper,x,h,z,.061,.039,.061,n)
    box(g,dark,side*7.058,h,z,.12,.044,.035)
    if(lite)continue
    box(g,dark,side*7.011,h,z,.026,.149,.061)
    for(const sign of [-1,1]){
      cyl(g,m.brass,side*7.03,h+sign*.056,z,.009,.012,.009,6).rotation.z=pi/2
    }
  }
  if(lite)return
  // Union collar and capped side cleanout above the buried shoe.
  for(const h of [top,bottom+.25])cyl(g,dark,x,h,z,.065,.061,.065,n)
  cyl(g,copper,side*outlet,y-.086,z,.068,.026,.068,n)
  cyl(g,copper,x,top-.037,z,.061,.02,.061,n)
  cyl(g,dark,x+side*.04,.357,z,.042,.091,.042,n).rotation.z=pi/2
  cyl(g,copper,x+side*.09,.357,z,.047,.017,.047,8).rotation.z=pi/2
  cyl(g,dark,x+side*.104,.357,z,.02,.012,.02,6).rotation.z=pi/2
}
export function drainage(root,lite,soffit){
  for(const side of [-1,1]){
    const g=group(root,side<0?'West rainwater run':'East rainwater run')
    const y=soffit(side*8.25)+.01
    trough(g,y,side,lite)
    for(const z of [-3.9,3.9])drain(g,y,side,z,lite)
  }
}
