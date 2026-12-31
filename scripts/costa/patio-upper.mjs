import {facadePlan} from '../../src/patio-bays.js'
// Patio Sur · four storeys above the entrance hall, plus the west arcade.
// Survey coordinates are metres. Both buildings use a four-metre front bay.
import {display,sideEntry} from './patio-upper-shops.mjs'
import {box,post,group,halfPi} from './urban-kit.mjs'
import {teal,stone,ivory,terracotta,brass,dusk,cool,blind,sky,clay,glass,lamp,pane,drape,trough} from './patio-upper-kit.mjs'
import {panel} from './patio-upper-panels.mjs'
import {clubhouse,coping} from './patio-upper-roof.mjs'
import {landing} from './patio-upper-access.mjs'

function deck(g,w,d,y,opening){
  const block=(a,b,c,e)=>box(g,stone,(a+b)/2,y-.105,(c+e)/2,b-a,.21,e-c)
  if(!opening)return block(-w/2,w/2,-d,0)
  // Local front z=0 is survey z=-2, so the opening is exactly
  // x -3.8…-.75 and z -13.8…-7.8, without an overhanging floor finish.
  block(-12,-3.8,-12,0)
  block(-.75,12,-12,0)
  block(-3.8,-.75,-12,-11.8)
  block(-3.8,-.75,-5.8,0)
}

// The corridor and stair end lights are open to daylight. A recessed
// shadow lining in the private bays keeps the two facades visually separate.
function windows(g,w,n,level,lite,side,open){
  const spacing=w/n
  if(lite==='distant')box(g,ivory,0,1.495,-.103,w,2.99,.192)
  for(let i=0;i<n;i++){
    const see=i===open
    const shift=see&&!side?.275:0
    const x=(i-(n-1)*.5)*spacing+shift
    const sill=see?.732:side?.803:.966
    const head=2.511,h=head-sill,y=(head+sill)/2
    const a=spacing*(side?.631:.655)
    const warm=(i+level*2)%5===1&&!see
    const fin=(i+2*level)%3===1
    if(lite==='distant'){
      box(g,warm?dusk:sky,x,y,.001,a,h,.025)
      if(fin)box(g,terracotta,x-a*.45,y,.07,a*.27,h+.154,.147)
      continue
    }
    const outer=side&&i===0?terracotta:ivory
    for(const s of [-1,1]){
      box(g,outer,x+s*(spacing+a)/4-shift/2,1.495,-.1,(spacing-a)/2-s*shift,2.99,.2)
    }
    box(g,outer,x,sill*.5,-.1,a,sill,.2)
    box(g,outer,x,(head+2.99)*.5,-.1,a,2.99-head,.2)
    box(g,stone,x,sill-.031,.044,a+.2,.08,.331)
    if(!see)box(g,warm?dusk:cool,x,y,-.195,a,h,.019)
    pane(g,glass,x,y,-.071,a,h)
    box(g,teal,x+.107,y,-.072,.042,h,.105)
    if(lite){
      if(fin)box(g,terracotta,x-a*.397,y,.133,a*.263,h+.111,.145)
      continue
    }
    for(const s of [-1,1]){
      box(g,teal,x+s*(a*.5-.025),y,-.079,.051,h,.109)
      box(g,teal,x,y+s*(h*.5-.025),-.081,a-.101,.051,.117)
    }
    if(see){
      for(const dy of [.98,1.122])box(g,brass,x,dy,.154,a+.189,.032,.043)
      for(const s of [-1,1])box(g,teal,x+s*(a*.5+.067),.93,.139,.038,.424,.059)
    }else{
      const sw=(i+level)%2?-.253:.253
      drape(g,x+a*sw,sill+.047,-.137,a*.337,h-.094,11)
      const drop=.18+((i*3+level*7)%5)*.105
      box(g,blind,x,head-drop/2,-.102,a-.114,drop,.015)
    }
    if(fin){
      for(let j=0;j<6;j++)box(g,j%2?clay:terracotta,x-a*.515+j*.126,y,.114,.063,h+.087,.208).rotation.y=.311
      box(g,terracotta,x,head+.065,.111,a+.209,.106,.397)
    }
  }
}

function housing(g,w,d,count,lite,main){
  for(let level=0;level<=count;level++){
    const y=4+3.2*level
    deck(g,w,d,y,main&&level===0)
    if(level===count)break
    const rear=group(g,'Rear lights',0,y,-d,Math.PI)
    windows(rear,w,w/4,level,lite,false,main&&!level?3:-1)
    for(const s of [-1,1]){
      const side=group(g,'Side lights',s*w/2,y,-d/2,s*halfPi)
      windows(side,d-.4,main?4:3,level,lite,true,main&&!level?(s===1?1:2):-1)
    }
  }
}

function mainBlock(root,lite=false){
  const g=group(root,'Residential slabs and outer walls',0,0,-2)
  housing(g,24,12,4,lite,true)
}

function retail(g,lite){
  const bays=group(g,'Shop fronts')
  box(bays,stone,0,.087,-5,16,.174,10)
  box(bays,stone,0,1.98,-9.89,16,3.616,.22)
  for(const s of [-1,1])box(bays,ivory,s*7.888,1.98,-5,.221,3.616,9.582)
  box(bays,stone,0,3.432,-.197,16,.716,.395)
  if(!lite)for(const side of [-1,1])sideEntry(bays,side)
  for(let i=0;i<4;i++){
    const p=group(bays,'Retail bay',-6+4*i)
    const canvas=i%2?teal:terracotta
    box(p,i%2?cool:dusk,0,1.631,-.994,4,2.932,.104)
    for(const s of [-1,1])box(p,stone,s*1.842,1.618,-.404,.316,2.913,.811)
    box(p,canvas,0,2.905,.467,3.345,.132,1.403).rotation.x=.31
    box(p,canvas,0,2.595,1.144,3.344,.203,.043)
    if(lite==='distant')continue
    box(p,teal,-.521,.34,-.31,2.328,.34,.097)
    pane(p,glass,0,1.64,-.298,3.374,2.87)
    for(let k=0;k<4;k++)box(p,teal,(k-1.5)*1.104,1.645,-.293,.059,2.917,.118)
    for(const y of [.196,2.402,3.044])box(p,teal,0,y,-.303,3.4,.065,.139)
    if(lite)continue
    box(p,brass,.728,1.227,-.179,.034,.87,.047)
    for(const y of [.884,1.56])box(p,brass,.728,y,-.219,.032,.033,.084)
    for(let j=0;j<8;j++)box(p,ivory,-1.55+j*.438,2.975,.489,.128,.009,1.381).rotation.x=.31
    box(p,ivory,0,2.526,1.168,3.347,.019,.011)
    box(p,teal,0,3.417,.049,3.16,.535,.101)
    box(p,lamp,-1.279,3.42,.102,.178,.178,.019).rotation.z=.785
    display(p,i)
    if(i<3)trough(p,2,0,.327,.81,.543,18)
    box(p,stone,1.127,.051,.147,1.236,.102,.303)
    box(p,brass,1.127,.104,.277,1.213,.006,.024)
  }
}

function westWing(root,lite=false){
  const g=group(root,'West arcade',-15,0,0,halfPi)
  retail(g,lite)
  housing(g,16,10,2,lite,false)
  const roof=group(g,'Utility court',0,10.4)
  coping(roof,16,10,lite)
  box(roof,ivory,-3.366,1.233,-5.114,4.171,2.47,3.515)
  box(roof,terracotta,-3.366,2.511,-5.114,4.678,.135,4.047)
  if(lite)return
  box(roof,teal,-3.255,1.121,-3.326,1.205,2.242,.097)
  box(roof,lamp,-3.09,2.326,-3.282,.425,.078,.104)
  for(const x of [1.072,3.338,5.61]){
    box(roof,teal,x,.533,-5.432,1.782,1.066,2.113)
    post(roof,stone,x,1.143,-5.432,.697,.167,20)
    post(roof,teal,x,1.235,-5.432,.616,.036,20)
    for(let i=0;i<9;i++){
      box(roof,stone,x,.143+i*.099,-4.372,1.734,.046,.055)
      box(roof,teal,x+.129*(i-4),1.276,-5.432,.031,.041,Math.sqrt(.3764-((i-4)*.129)**2)*2)
    }
    trough(roof,x,.018,-1.037,1.966,.729,25)
  }
}

const unit=(slug,title,build)=>['costa-patio-'+slug,'Patio Sur · '+title,'Buildings',build,{height:0}]
export const patioUpper=[
  unit('residence','residential shell',mainBlock),
  unit('landing','apartment gallery',landing),
  unit('club','rooftop garden',clubhouse),
  unit('arc','rounded balcony',panel('arc')),
  unit('veil','louvered terrace',panel('veil')),
  unit('niche','terracotta flower window',panel('niche')),
  unit('winter','winter garden',panel('winter')),
  unit('arcade','west shopping wing',westWing),
]

export const patioUpperPlan=[
  ...['residence','landing','club','arcade'].map(id=>['patio-'+id,0,0,0,0]),
  ...facadePlan(0),
]
