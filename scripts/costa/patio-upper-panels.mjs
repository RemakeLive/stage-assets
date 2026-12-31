// Each cassette occupies a 4 m bay and one 3.2 m rise. The local origin is
// the front edge of the interior slab at floor level. The apron is below it.
import {box,post,group,sweep,offset,cap,halfPi} from './urban-kit.mjs'
import {
  stone,ivory,clay,terracotta,teal,brass,dusk,cool,blind,sage,sky,
  glass,jade,lamp,pane,drape,trough,cascade,
} from './patio-upper-kit.mjs'

function casement(g,type,lite){
  const warm=type==='veil'||type==='winter'
  const niche=type==='niche'
  const sill=niche?.67:0
  const lintel=niche?2.49:2.61
  const width=niche?2.88:3.48
  const y=(sill+lintel)/2,h=lintel-sill
  const edge=width/2
  const paint=niche?terracotta:ivory
  if(lite==='distant'){
    box(g,paint,0,1.495,-.11,4,2.99,.18)
    box(g,warm?dusk:sky,0,y,-.01,width,h,.04)
    box(g,teal,0,y,.012,.072,h,.03)
    return
  }
  for(const s of [-1,1]){
    box(g,paint,s*(2+edge)/2,1.495,-.1,2-edge,2.99,.2)
    if(!lite)box(g,stone,s*1.978,1.495,.015,.042,2.99,.03)
  }
  box(g,paint,0,(2.99+lintel)/2,-.1,width,2.99-lintel,.2)
  if(niche)box(g,paint,0,sill/2,-.1,width,sill,.2)
  // A shallow shadow box behind the glass keeps the apartment private
  // without revealing a hollow shell through the opposite facade.
  box(g,warm?dusk:cool,0,y,-.853,width+.02,h,.046)
  if(!lite){
    for(const s of [-1,1]){
      box(g,warm?dusk:cool,s*(edge+.015),y,-.504,.032,h,.671)
      box(g,teal,s*(edge-.029),y,-.083,.058,h,.115)
    }
    const w=niche?.89:warm?.56:.73
    drape(g,-edge+w/2+.048,sill+.056,-.29,w,h-.128,13,niche?sage:blind)
    drape(g,edge-w*.346-.073,sill+.057,-.294,w*.72,h-.13,11)
    if(warm){
      post(g,teal,-.308,2.367,-.47,.011,.521,5)
      post(g,lamp,-.308,2.078,-.47,.188,.156,10,.267)
    }else{
      box(g,blind,0,lintel-.183,-.211,width-.095,.356,.022)
      box(g,brass,0,lintel-.364,-.21,width-.087,.021,.032)
    }
  }else{
    box(g,blind,warm?-1.01:.81,y,-.271,.683,h-.14,.018)
  }
  if(!lite){
    // A low relief print behind the curtains gives parallax to the bay.
    if(type!=='veil'){
      const x=type==='niche'?-.345:.534
      box(g,teal,x,1.478,-.804,.841,.923,.063)
      box(g,blind,x,1.478,-.768,.799,.883,.013)
      post(g,warm?terracotta:clay,x+(warm?.164:-.128),1.628,-.756,.173,.011,14).rotation.x=halfPi
      box(g,niche?terracotta:sage,x,1.237,-.751,.753,.278,.019)
      for(let i=0;i<4;i++)box(g,teal,x+(warm?-.286:.025)+.076*i,1.41,-.721,.031,.611,.013)
    }
    if(type==='arc'||niche){
      box(g,teal,0,lintel+.103,.011,width+.073,.038,.067)
      box(g,brass,0,lintel+.091,.051,width+.077,.013,.015)
    }
  }
  if(type==='winter')return
  pane(g,glass,0,y,-.082,width-.04,h-.075)
  for(const py of [sill+.031,lintel-.031])box(g,teal,0,py,-.081,width,.062,.134)
  for(const x of [-width/6,width/6]){
    box(g,teal,x,y,-.074,.049,h,.107)
    if(!niche&&!lite)box(g,brass,x,1.091,.01,.026,.361,.063)
  }
}

function curve(w,d,r,n){
  const edge=w/2
  const path=[[-edge,0,-1,0]]
  for(const s of [-1,1])for(let i=0;i<=n;i++){
    const angle=(s<0?i/n-1:i/n)*halfPi
    const x=Math.sin(angle), z=Math.cos(angle)
    path.push([s*(edge-r)+r*x,d-r+r*z,x,z])
  }
  path.push([edge,0,1,0])
  return path
}

// Carry a rolled drip edge, laminated balustrade and brass handrail around
// matching radii. Avoid coincident back caps against the building slab.
function round(g,winter,lite){
  const d=winter?.91:1.39
  const w=winter?3.45:3.914
  if(lite==='distant'){
    box(g,stone,0,-.102,d/2,w,.204,d)
    box(g,winter?dusk:sky,0,winter?1.31:.54,d*.51,w-.11,winter?2.62:1.08,d*.94)
    if(winter)box(g,terracotta,0,2.766,d/2,w,.296,d)
    else box(g,jade,.88,1.037,d-.312,1.29,.365,.357)
    for(const x of [-.533,.533])box(g,teal,x,winter?1.31:.54,d*.981,.043,winter?2.62:1.08,.039)
    box(g,brass,0,winter?2.583:1.086,d*.973,w-.052,.064,.084)
    return
  }
  const path=curve(w,d,winter?.55:.459,lite?2:5)
  sweep(g,stone,path,[[-.026,-.208],[0,-.172],[0,-.014],[-.014,0]])
  cap(g,stone,offset(path,-.014),0,true)
  cap(g,stone,offset(path,-.026),-.208,false)
  const p=offset(path,-.078)
  const top=winter?2.57:1.094
  sweep(g,glass,p,[[0,.054],[0,top]])
  sweep(g,teal,p,[[-.046,.001],[.046,.001],[.046,.094],[-.046,.094],[-.046,.001]])
  sweep(g,winter?teal:brass,p,[[-.027,top-.047],[.027,top-.047],[.027,top],[-.027,top],[-.027,top-.047]])
  if(winter){
    sweep(g,terracotta,path,[[0,2.57],[0,2.955]])
    cap(g,terracotta,path,2.57,false)
    cap(g,terracotta,path,2.955,true)
    if(!lite)sweep(g,brass,path,[[.002,2.627],[.002,2.655]])
  }
  const straight=w/2-(winter?.55:.459)
  for(const x of lite?[0]:[-straight,0,straight]){
    box(g,teal,x,top/2,d-.076,winter?.048:.027,top,.061)
  }
  if(!lite){
    for(const s of [-1,1])box(g,teal,s*(w/2-.078),top/2,.044,.069,top,.084)
    sweep(g,brass,path,[[.001,-.163],[.001,-.146]])
  }
  if(!winter){
    if(lite){
      box(g,stone,.801,.267,d-.378,1.521,.534,.386)
      box(g,jade,.8,.692,d-.373,1.336,.36,.426)
      box(g,sage,-.914,.224,.49,.87,.448,.593)
    }
    else{
      trough(g,.706,0,d-.394,1.55,.535,24)
      cascade(g,.699,.505,d-.189,1.133,.322)
      for(let i=0;i<7;i++)box(g,clay,-1.357+i*.118,.191,.759,.102,.337,.035)
      box(g,stone,-.988,.197,.466,.88,.394,.563)
      box(g,sage,-.988,.423,.466,.91,.072,.582)
      box(g,blind,-1.291,.571,.33,.24,.302,.16).rotation.x=-.21
    }
  }else if(lite){
    box(g,clay,.19,.226,.347,1.704,.452,.567)
  }else{
    box(g,clay,.19,.226,.347,1.704,.452,.567)
    box(g,sage,.19,.534,.172,1.696,.398,.194)
    box(g,blind,-.37,.61,.292,.316,.315,.179).rotation.z=.25
    trough(g,-1.251,0,.186,.528,.583,14)
    box(g,terracotta,.716,.676,.305,.359,.37,.182).rotation.z=-.18
    box(g,brass,.19,.145,.634,1.728,.027,.017)
    for(const s of [-1,1])box(g,teal,s*1.552,1.32,.388,.039,2.482,.069)
    for(let i=0;i<11;i++)box(g,clay,-.905+i*.181,2.763,d+.006,.126,.141,.019)
  }
}

function veil(g,lite){
  box(g,stone,0,-.104,.66,3.89,.208,1.32)
  if(lite==='distant'){
    box(g,terracotta,-1.192,1.495,1.219,1.425,2.99,.157)
    box(g,teal,.69,.541,1.241,2.418,1.082,.057)
    box(g,brass,.69,1.086,1.248,2.418,.059,.078)
    for(let i=0;i<4;i++)box(g,clay,-1.697+i*.33,1.495,1.317,.083,2.99,.071)
    return
  }
  // Pivoting sun fins in top and bottom tracks.
  const n=lite?5:10
  for(let i=0;i<n;i++)box(g,i%3?terracotta:clay,-1.887+(i+.5)*1.388/n,1.485,
    1.18,lite?.144:.065,2.96,.2).rotation.y=-.491
  for(const y of [.036,2.962])box(g,teal,-1.208,y,1.182,1.473,.059,.159)
  box(g,brass,.731,1.067,1.237,2.358,.054,.059)
  for(const s of [-1,1]){
    box(g,teal,s*1.864,.551, .591,.047,1.102,.055)
    pane(g,glass,s*1.864,.541,.603,1.206,1.05,s*halfPi)
    box(g,brass,s*1.864,1.068,.607,.059,.054,1.214)
  }
  if(lite){
    pane(g,glass,.689,.536,1.233,2.32,1.058)
    box(g,teal,.715,.074,1.237,2.338,.065,.061)
    box(g,stone,.969,.731,.446,1.181,.049,.455)
    return
  }
  box(g,teal,.715,.074,1.237,2.338,.065,.061)
  for(let i=0;i<=21;i++)box(g,teal,-.433+i*.1095,.561,1.238,.025,.974,.048)
  // A short outdoor writing table and slung chair.
  box(g,stone,.969,.731,.446,1.181,.049,.455)
  for(const s of [-1,1]){
    box(g,teal,.969+s*.512,.359,.446,.034,.719,.394)
    box(g,teal,.971+s*.194,.234,.878,.032,.468,.324)
  }
  box(g,clay,.973,.447,.878,.458,.062,.405)
  box(g,terracotta,.973,.653,1.066,.452,.402,.048).rotation.x=.11
  trough(g,.614,.756,.469,.432,.171,8)
  box(g,brass,1.174,.781,.44,.363,.041,.257)
  box(g,ivory,1.166,.797,.438,.363,.021,.254)
  post(g,teal,1.395,.832,.493,.059,.148,8)
  box(g,brass,-1.197,.084,1.274,1.434,.031,.027)
  box(g,brass,-1.197,2.914,1.274,1.434,.031,.027)
}

function niche(g,lite){
  box(g,stone,0,-.105,.086,4,.209,.172)
  box(g,stone,0,.651,.297,3.27,.124,.615)
  box(g,terracotta,0,2.558,.288,3.289,.131,.607)
  for(const s of [-1,1])box(g,terracotta,s*1.587,1.601,.276,.126,1.822,.541)
  if(lite==='distant'){
    box(g,jade,-.634,.918,.323,1.356,.531,.348)
    box(g,clay,1.192,1.606,.458,.62,1.773,.161)
    return
  }
  const n=lite?4:9
  for(let i=0;i<n;i++)box(g,i%3?clay:terracotta,.721+.789*(i+.5)/n,1.599,.451,
    lite?.12:.045,1.779,.168).rotation.y=.71
  if(lite){
    box(g,jade,-.607,1.092,.349,1.243,.323,.286)
    box(g,stone,-.605,.824,.355,1.36,.222,.317)
  }
  else{
    trough(g,-.661,.713,.372,1.358,.239,23)
    cascade(g,-.672,.936,.651,.97,.478)
    for(let i=0;i<8;i++)box(g,clay,-1.328+.188*i,.276,.009,.149,.439,.032)
    for(const s of [-1,1])for(let i=0;i<5;i++)
      box(g,i%2?clay:terracotta,s*(1.692+.061*i),1.495,.022,.032,2.977,.048)
    for(const y of [.727,2.472])box(g,brass,0,y,.508,3.096,.032,.089)
  }
}

export function panel(type){
  return (root,lite=false)=>{
    const g=group(root,'Facade cassette')
    casement(g,type,lite)
    if(type==='arc'||type==='winter')round(g,type==='winter',lite)
    else if(type==='veil')veil(g,lite)
    else niche(g,lite)
  }
}
