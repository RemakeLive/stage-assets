// Ola • original CC0 coastal mixed-use architecture. Plans in metres, facing +Z.
// A common arc centre carries the café curtain wall through to the roof edge.
import type {Definition} from "../../sdk/shared/types.mjs"
import { atelier } from './urban-atelier.mjs'
import * as T from 'three'
import {
  halfPi, shell, plaster, paving, shadow, bronze, brass, timber, walnut,
  linen, clay, moss, leaf, dark, inside, light, glazing, railGlass,
  group, box, post, curve, footprint, offset, sweep, band, rim,
  slab, curtainWall, garden, bistro, pendant, sign, doorHardware, verticalGarden
} from './urban-kit.mjs'

function coffeeBar(g:T.Group,detailed:boolean) {
  const p = group(g,'Service counter',1.38,.12,-.44)
  box(p,walnut,0,.535,0,5.18,1.07,.78)
  box(p,bronze,0,.065,0,5.32,.13,.858)
  box(p,paving,0,1.071,0,5.47,.087,1.034,.035)
  for (let i=0;i<55;i++) box(p,timber,(i-27)*.095,.578,.396,.072,.891,.066)
  // Polished espresso machine, cups and grinder.
  box(p,bronze,-.74,1.159,0,.91,.086,.52,.039)
  box(p,brass,-.74,1.358,.122,.91,.38,.261,.047)
  box(p,bronze,-.74,1.524,-.039,.908,.159,.486,.046)
  sign(p,-.74,1.368,.256,.128)
  for (const x of [-1.094,-.386]) for (let i=0;i<6;i++) {
    box(p,bronze,x,1.26+i*.043,.255,.131,.013,.009)
  }
  for (const x of [-.95,-.615]) {
    post(p,brass,x,1.41,-.221,.063,.076)
    box(p,walnut,x+.092,1.405,-.224,.179,.025,.037)
    box(p,light,x,1.543,.207,.183,.025,.014)
  }
  for (const s of [-1,1]) {
    box(p,bronze,-.74+.352*s,1.33,-.146,.079,.299,.198)
    for (let i=0; i<3; i++) post(p,plaster,-.77+i*.125,1.659,.1*s,.049,.108,10,.034)
  }
  post(p,brass,-1.465,1.285,0,.09,.334,12,.138)
  post(p,dark,-1.465,1.516,0,.135,.203,12,.07)
  post(p,bronze,-1.465,1.626,0,.145,.025)
  // Glass pastry case and POS terminal
  box(p,bronze,1.538,1.145,0,1.524,.057,.704)
  box(p,glazing,1.538,1.38,0,1.52,.427,.698)
  for (const s of [-1,1]) {
    box(p,brass,1.538+s*.749,1.38,.347,.025,.427,.025)
    box(p,bronze,1.538,1.584,.339*s,1.524,.027,.027)
  }
  box(p,bronze,.348,1.18,.03,.078,.129,.08)
  box(p,dark,.348,1.303,.03,.308,.21,.029).rotation.x = .38
  for (let i=0;i<6;i++) {
    const x = .948+i*.231
    post(p,paving,x,1.187,.1,.104,.023)
    post(p,i%3===0 ? clay : timber,x,1.242,.1,.084,.09,10,.076)
  }
  box(p,timber,0,.52,-1.948,5.23,1.021,.546)
  box(p,paving,0,1.049,-1.948,5.36,.037,.584)
  for (const h of [1.55,2.099,2.679]) {
    box(p,walnut,0,h,-2.038,5.36,.046,.384)
    box(p,light,0,h-.027,-1.894,5.24,.016,.026)
    for (let i=0;i<11;i++) {
      const x = (i-5)*.477
      if (i%5===0) continue
      const m = [shell,timber,leaf][(i+Math.round(4*h))%3]
      const height = .181+.109*(i%3)
      post(p,m,x,h+.025+height/2,-2,height*.37,height,9,height*.45)
      if (detailed) {
        post(p,brass,x,h+.033+height,-2,height*.38,.023,9)
        box(p,linen,x,h+.022+height*.44,-2+height*.418,height*.47,height*.26,.008)
      }
    }
  }
  for (const x of [-2.54,0,2.54]) pendant(p,x,3.614,.126,1.208)
}

function cafe(g:T.Group,standalone:boolean) {
  const p = group(g,'Ola • café')
  if (standalone) {
    const outline = footprint(-3.65,-3.05,3.3)
    slab(p,outline,.12,.12)
    slab(p,outline,4.24,.38)
    band(p,bronze,offset(outline,-.07),4.276,.105,.092,true)
    solar(p,2.73,4.24,-1.164,4)
    condenser(p,-1.694,4.24,-1.361)
    box(p,plaster,1.68,1.991,-2.883,10.27,3.74,.27)
    box(p,plaster,-3.44,1.99,.768,.26,3.74,7.575)
    for (let i=0;i<5;i++) {
      box(p,shadow,-3.58,1.956,i*1.326-2,.035,2.844,1.159)
      box(p,inside,-3.599,1.944,i*1.326-2,.017,2.639,.981)
    }
    for (let i=0;i<2;i++) {
      box(p,shadow,2.614+i*1.757,2.04,-3.02,1.67,1.755,.035)
      for (let j=0;j<14;j++) box(p,bronze,2.614+i*1.757,1.274+j*.118,-3.058,1.647,.039,.099).rotation.x = .39
    }
    box(p,bronze,-1.496,1.351,-3.033,1.315,2.47,.05)
    box(p,walnut,-1.496,1.344,-3.064,1.202,2.401,.035)
    box(p,brass,-1.037,1.15,-3.098,.03,.415,.055)
  }
  const line = [-3.3,-2.13,-.95,.2,2.6,3.9].map(x=>[x,4.45,0,1])
  line.push(...curve(1.5,6),...[1.55,.15,-1.25,-2.75].map(z=>[6.7,z,1,0]))
  curtainWall(p,line,.12,3.275,2.32)
  doorHardware(p,1.4,.12,4.45)
  band(p,walnut,offset(line,.024),3.561,.41,.39)
  band(p,light,offset(line,.33),3.47,.053,.024)
  const brow = [[-3.32,5.71,0,1],...curve(2.76),[7.96,-2.75,1,0]]
  band(p,bronze,brow,3.39,.16,.483)
  band(p,brass,offset(brow,.079),3.193,.009,.024)
  sweep(p,timber,brow,[[-1.261,3.438],[-.08,3.438]])
  for (const x of [-2.78,-1.46,-.14,2.94,4.26]) {
    box(p,walnut,x,3.361,5.112,.054,.135,1.058)
    post(p,light,x,3.28,5.242,.058,.027)
  }
  sign(p,1.399,3.404,5.812,.365)
  const side = group(p,'Blade sign',8.058,3.412,.003,halfPi)
  sign(side,0,0,0,.35)
  box(p,plaster,1.686,3.807,.823,10.036,.072,7.195)
  box(p,clay,1.652,1.991,-2.717,10.021,3.736,.078)
  box(p,shell,-3.269,1.95,.786,.086,3.636,7.167)
  for (let i=0;i<28;i++) box(p,timber,-3.202,1.967,i*.198-1.734,.08,3.514,.099)
  coffeeBar(p,standalone)
  for (const [x,z,angle] of [[-1.6,3.179,0],[4.088,3.19,0],[5.729,.183,halfPi],[-1.454,5.319,0],[4.154,5.319,0],[7.542,.66,halfPi]]) {
    bistro(p,x,.12,z,angle,z>4.45 || x>6.7 ? timber : clay)
    if (z<4.45 && x<6.7) pendant(p,x,3.77,z,1.589)
  }
  garden(p,5.709,.12,5.043,1.23)
  garden(p,-2.846,.12,5.481,.712,1)
  const patio = group(p,'Terrace planters',7.419,.12,-1.348,halfPi)
  garden(patio,0,0,0,1.743,2)
  verticalGarden(p,5.475,.12,3.31,2)
  if (standalone) {
    // A banquette, three hanging globes, and paired wall reliefs.
    box(p,walnut,5.331,.365,-2.263,2.346,.43,.758)
    box(p,linen,5.331,.618,-2.219,2.358,.118,.712,.053)
    box(p,clay,5.331,.921,-2.548,2.341,.659,.167,.071)
    for (let i=0;i<3;i++) {
      const x = 4.658+i*.681
      pendant(p,x,3.77,-1.402,1.197+.216*(i%2))
      post(p,bronze,x,.496,-1.41,.04,.74)
      post(p,paving,x,.862,-1.41,.304,.047,20)
    }
    for (const x of [4.771,5.969]) {
      box(p,brass,x,2.173,-2.645,1.121,1.514,.043)
      box(p,linen,x,2.173,-2.616,1.048,1.44,.025)
      post(p,x>5 ? leaf : clay,x,2.298,-2.593,.387,.023,28).rotation.x = halfPi
      box(p,walnut,x,1.814,-2.575,.77,.403,.023)
    }
  }
}

const floorHeight = 3.18, firstFloor = 4.24, floors = 4
const roofHeight = firstFloor+floorHeight*floors
function lobby(g:T.Group) {
  const p = group(g,'Lobby and service bay')
  slab(p,rim,.12,.12)
  box(p,shadow,-.003,2.024,-4.401,16.63,3.808,3.346)
  box(p,shadow,-5.838,2.024,.519,4.939,3.808,6.772)
  box(p,bronze,-3.338,2.023,.809,.12,3.806,7.26)
  box(p,shell,-7.706,2.024,4.954,1.201,3.808,2.113)
  box(p,shell,-3.66,2.024,4.947,.609,3.808,2.103)
  box(p,walnut,-5.516,2.024,3.926,3.202,3.808,.117)
  // Setback pivot doors under the apartment portal.
  const doorLine = [-7.1,-6.506,-4.564,-3.957].map(x=>[x,4.621,0,1])
  box(p,dark,-5.524,1.836,4.125,2.975,3.43,.021)
  curtainWall(p,doorLine,.139,3.214,2.32)
  doorHardware(p,-5.535,.139,4.621)
  box(p,walnut,-5.535,3.591,5.015,3.16,.624,2.167)
  for (const x of [-6.481,-5.535,-4.589]) post(p,light,x,3.266,5.398,.09,.036,16)
  box(p,bronze,-7.368,1.372,6.031,.284,.544,.056)
  for (const h of [1.232,1.313,1.394]) box(p,brass,-7.369,h,6.066,.119,.028,.023)
  box(p,light,-7.369,1.531,6.066,.159,.079,.023)
  // Bronze screen, back lane service door and louvered parking entrance.
  for (let i=0;i<20;i++) box(p,walnut,8.39,2.012,-5.995+.159*i,.171,3.783,.087)
  for (let i=0;i<21;i++) box(p,bronze,4.157,.251+i*.144,-6.117,6.1,.127,.059)
  box(p,brass,4.157,3.314,-6.157,6.336,.074,.203)
  box(p,bronze,-.155,1.349,-6.089,1.661,2.506,.077)
  box(p,shadow,-.155,1.339,-6.149,1.527,2.434,.049)
  box(p,brass,.411,1.128,-6.197,.032,.541,.069)
  for (let i=0;i<4;i++) {
    box(p,shell,-7.286+1.581*i,1.991,-6.122,1.561,3.742,.091)
    box(p,dark,-8.331,1.95,-4.839+2.184*i,.08,2.988,2.031)
    box(p,inside,-8.389,1.96,-4.839+2.184*i,.042,2.766,1.889)
  }
  for (let i=0;i<19;i++) box(p,walnut,-8.392,2.009,2.954+.163*i,.147,3.762,.097)
}

function recessedWindow(g:T.Group,x:number,w:number,variant:number) {
  box(g,bronze,x,1.511,.081,w,2.106,.162)
  box(g,variant===2 ? dark : inside,x,1.511,.17,w-.133,1.954,.019)
  if (variant) {
    const left = variant===1 ? -1 : 1
    box(g,linen,x+left*w*.278,1.518,.184,w*.311,1.935,.014)
  }
  box(g,glazing,x,1.513,.204,w-.138,1.94,.012)
  box(g,bronze,x,1.511,.214,.048,1.976,.06)
  for (const y of [.452,2.57]) box(g,shell,x,y,.164,w+.179,.079,.387)
  for (const s of [-1,1]) box(g,shell,x+s*(w/2+.04),1.511,.146,.082,2.078,.348)
}

function serviceWalls(p:T.Group,i:number) {
  const back = group(p,'Lane elevation',0,0,-5.881,Math.PI)
  const west = group(p,'West elevation',-8.087,0,0,-halfPi)
  box(p,plaster,-1.18,1.43,-1.195,13.81,2.86,9.37)
  box(p,plaster,5.946,1.43,-1.77,.633,2.86,8.22)
  box(p,shell,-6.678,1.43,4.783,2.822,2.86,2.591)
  box(p,shell,7.258,1.43,-4.187,2,2.86,3.386)
  box(p,clay,6.496,1.43,-5.919,3.164,2.86,.097)
  for (let j=0;j<8;j++) {
    box(p,timber,5.274+.152*j,1.427,-6.146,.055,2.846,.181).rotation.y = .33
  }
  for (const [j,x] of [-6.496,-3.389,-.307,2.882,6.006].entries()) {
    recessedWindow(back,x,j===4 ? 1.412 : 2.126,(i+j)%3)
  }
  for (const [j,x] of [-4.41,-1.731,1.081,3.841].entries()) recessedWindow(west,x,1.798,(3+i-j)%3)
  box(p,bronze,-8.127,1.43,5.558,.082,2.86,.972)
  box(p,dark,-6.618,1.43,6.095,2.933,2.86,.064)
  box(p,inside,-6.619,1.43,6.134,2.615,2.625,.043)
  for (let j=0;j<15;j++) {
    const x = -8.027+.184*j
    box(p,j%4 ? timber : walnut,x,1.43,6.193,.061,2.86,.189).rotation.y = -.36
  }
  for (let j=0;j<7;j++) box(p,timber,-8.212,1.43,5.021+.174*j,.163,2.86,.059)
  // Stack bond joints across the stair tower and a narrow side light.
  for (const y of [.948,1.922]) box(p,paving,8.262,y,-4.216,.013,.018,3.314)
  box(p,bronze,8.31,1.43,-4.721,.134,2.86,1.153)
  box(p,inside,8.381,1.43,-4.721,.021,2.644,1.011)
  for (let j=0;j<6;j++) box(p,walnut,8.402,1.43,-5.171+.18*j,.141,2.86,.051)
}

function balconyGuard(g:T.Group,path:number[][]) {
  sweep(g,railGlass,path,[[0,.122],[0,1.041]])
  band(g,bronze,path,.083,.111,.144)
  band(g,bronze,path,1.064,.061,.048)
  band(g,brass,path,1.088,.053,.01)
  for (const [x,z,nx,nz] of path) {
    box(g,bronze,x,.589,z,.027,.933,.059).rotation.y = Math.atan2(nx,nz)
  }
}

// Faceted linen folds sit inside the glass, leaving clear sightlines at the doors.
function drape(g:T.Group,x:number,z:number,w:number,angle = 0) {
  const p = group(g,'Drape',x,0,z,angle)
  const folds = Array.from({length:14},(_,i)=>[(i/13-.5)*w,i%2 ? .047 : -.037,0,1])
  sweep(p,linen,folds,[[0,.087],[0,2.61]])
}
function apartment(g:T.Group,i:number) {
  const p = group(g,'Residence '+(i+1),0,firstFloor+i*floorHeight,0)
  slab(p,rim,0,.32)
  band(p,bronze,offset(rim,-.067),-.326,.071,.028,true)
  serviceWalls(p,i)
  const glassLine = [-5.256,-3.956,-2.606,-1.256,.044,1.333,2.622,3.911].map(x=>[x,4.45,0,1])
  glassLine.push(...curve(1.5,6),...[1.587,.225,-1.137,-2.5].map(z=>[6.7,z,1,0]))
  curtainWall(p,glassLine,.044,2.642)
  const backing = [[-5.27,4.03,0,1],...curve(1.08,6),[6.28,-2.5,1,0]]
  sweep(p,i%3 ? dark : inside,backing,[[0,0],[0,2.86]])
  band(p,walnut,glassLine,2.773,.246,.174)
  // Side returns and short structural shear piers.
  for (const x of [-5.185,.05]) box(p,shell,x,1.43,4.294,.212,2.86,.821)
  box(p,shell,6.551,1.43,-2.434,.76,2.86,.192)
  post(p,shell,6.482,1.43,4.337,.133,2.86,20)
  for (const [j,x] of [-4.591,-1.915, .785,3.249].entries()) {
    const w = [1.024,.784,.535][(j+i)%3]
    drape(p,x+.104*Math.sin(i*3+j),4.28,w)
  }
  drape(p,6.508,1.922,.67+i*.153,halfPi)
  drape(p,6.508,-1.881,.942,halfPi)
  for (const x of [-2.672,2.684]) box(p,brass,x,1.132,4.53,.021,.453,.051)
  // A second lining gives the corner glazing a reading nook and sconce.
  const alcove = group(p,'Corner lamp',5.2+1.28*.707,0,2.95+1.28*.707,Math.PI/4)
  box(alcove,i%2 ? walnut : timber,0,1.334,-.127,.658,2.626,.044)
  box(alcove,brass,0,1.843,-.03,.042,.536,.164)
  post(alcove,light,0,1.869,.057,.079,.376,16)
  // Transparent rail turns the street corner on the outer radius.
  const guard = [-5.29,-3.979,-2.668,-1.357,-.046,1.265,2.576,3.887].map(x=>[x,6.097,0,1])
  guard.push(...curve(3.147),...[1.587,.225,-1.137,-2.5].map(z=>[8.347,z,1,0]))
  balconyGuard(p,guard)
  // Sliding timber privacy screens alternate between open and stacked positions.
  const x0 = i%2 ? -1.474 : .185
  for (let j=0;j<10;j++) box(p,timber,x0+.145*j,1.43,5.906,.06,2.86,.167).rotation.y = i%2 ? .47 : -.41
  for (const v of [.034,2.802]) box(p,bronze,-.003,v,5.91,3.057,.067,.133)
  for (let j=0;j<7;j++) box(p,walnut,.049,1.43,4.736+.154*j,.168,2.86,.058)
  for (const x of [-3.938,-1.389,1.323,4.005]) post(p,light,x,2.845,5.188,.089,.024,12)
  const side = group(p,'Return balcony',7.596,0,.275,halfPi)
  garden(side,.543,0,.249,i%2 ? 1.982 : 1.325,i+1)
  garden(p,i%2 ? 1.416 : -3.72,0,5.766,2.248,i)
  garden(p,5.948,0,5.456,1.162,i+2)
  verticalGarden(p,i%2 ? 4.292 : -1.287,0,5.212,i)
  bistro(p,i%2 ? -3.3 : 3.26,0,5.224,.074*i,i%2 ? linen : timber)
}

// A demountable roof lounge including a sleeper deck.
function loungeChair(g:T.Group,x:number,z:number,angle:number,wide = false) {
  const p = group(g,'Outdoor seat',x,.099,z,angle)
  const w = wide ? 2.387 : .81
  for (const s of [-1,1]) {
    for (const v of [-1,1]) box(p,bronze,s*(w/2-.055),.135,v*.303,.056,.27,.056)
    box(p,walnut,s*(w/2+.026),.487,0,.074,.493,.758,.029)
    box(p,timber,s*(w/2+.026),.745,0,.103,.036,.811,.017)
  }
  box(p,walnut,0,.279,0,w,.106,.809)
  box(p,timber,0,.601,-.332,w,.608,.067).rotation.x = -.133
  for (let i=0;i<(wide ? 3 : 1);i++) {
    const dx = wide ? (i-1)*w/3 : 0
    box(p,linen,dx,.417,.028,.776,.168,.731,.076)
    box(p,linen,dx,.719,-.219,.761,.471,.172,.082).rotation.x = -.144
    if (wide && i!==1) {
      const pillow = box(p,i ? clay : moss,dx*1.146,.707,-.018,.44,.436,.153,.071)
      pillow.rotation.set(-.317,-.267*(i-1),.284*(i-1))
    }
  }
}
function pavilion(g:T.Group) {
  box(g,walnut,0,.032,0,7.636,.064,4.602)
  for (let i=0;i<31;i++) box(g,timber,0,.076,(i-15)*.149,7.662,.046,.143)
  for (const s of [-1,1]) {
    for (const v of [-1,1]) {
      box(g,bronze,s*3.587,1.406,v*2.078,.118,2.618,.118)
      box(g,brass,s*3.587,.179,v*2.078,.144,.156,.144)
    }
    box(g,bronze,s*3.587,2.652,0,.132,.205,4.512)
    box(g,bronze,0,2.652,s*2.078,7.623,.205,.136)
    box(g,light,0,2.543,s*2.078,7.111,.013,.029)
    for (let i=0;i<12;i++) {
      box(g,timber,s*(3.386-i*.158),1.353,-2.078,.078,2.397,.155).rotation.y = .445*s
    }
    garden(g,s*2.874,.099,-1.576,1.041,s+1)
    loungeChair(g,s*2.12,.392,-s*1.901)
  }
  for (let i=0;i<34;i++) box(g,timber,(i-16.5)*.222,2.827,0,.093,.142,4.78).rotation.z = -.24
  loungeChair(g,0,-1.321,0,true)
  for (const x of [-1.634,1.634]) pendant(g,x,2.762,-1.267,1.147)
  post(g,bronze,0,.353,.204,.371,.494,20,.421)
  post(g,paving,0,.625,.204,.63,.058,28)
  post(g,clay,.178,.78,.146,.127,.254,17,.096)
  post(g,clay,.178,.94,.146,.053,.096,17,.123)
  post(g,clay,.178,1.006,.146,.054,.046,17)
  post(g,walnut,.178,1.029,.146,.043,.004,17)
  box(g,walnut,-.26,.671,.337,.321,.033,.241).rotation.y = .163
  box(g,linen,-.27,.702,.345,.28,.029,.206).rotation.y = -.18
}

function solar(g:T.Group,x:number,y:number,z:number,n:number) {
  const p = group(g,'Solar array',x,y,z)
  for (let i=0;i<n;i++) {
    const dx = (i-(n-1)/2)*1.172
    const panel = group(p,'Panel',dx,.39,0)
    panel.rotation.x = .217
    box(panel,bronze,0,0,0,1.137,.053,2.124)
    box(panel,dark,0,.031,0,1.087,.015,2.074)
    for (let j=-2;j<3;j++) box(panel,inside,j*.17,.041,0,.008,.005,2.05)
    for (let j=-4;j<5;j++) box(panel,inside,0,.042,.225*j,1.06,.005,.006)
    for (const s of [-1,1]) box(p,bronze,dx,.185-s*.091,.817*s,1.064,.37-s*.182,.071)
  }
}
function condenser(g:T.Group,x:number,y:number,z:number) {
  const p = group(g,'Roof condenser',x,y,z)
  for (const s of [-1,1]) box(p,shadow,s*.421,.072,0,.173,.144,1.198)
  box(p,paving,0,.594,0,1.26,.912,1.104,.041)
  for (const s of [-1,1]) {
    box(p,shadow,0,.616,s*.55,1.063,.691,.036)
    for (let i=0;i<11;i++) box(p,bronze,0,.321+i*.06,s*.575,1.103,.03,.043).rotation.x = s*.52
  }
  post(p,bronze,0,1.061,0,.429,.036,24)
  post(p,dark,0,1.081,0,.39,.01,24)
  post(p,paving,0,1.107,0,.109,.059)
  for (let i=0;i<7;i++) {
    const a = 2*Math.PI*i/7
    box(p,shadow,.226*Math.sin(a),1.098,.226*Math.cos(a),.122,.029,.304).rotation.y = a+.228
  }
  for (let i=-7;i<=7;i++) box(p,bronze,.05*i,1.139,0,.009,.011,2*Math.sqrt(.16-(.05*i)**2))
}

function sunbed(g:T.Group,x:number,z:number) {
  const p = group(g,'Chaise',x,0,z)
  for (const s of [-1,1]) {
    box(p,walnut,s*.387,.27,0,.054,.142,2.121)
    for (const v of [-1,1]) box(p,bronze,s*.38,.119,v*.884,.061,.238,.081)
  }
  const back = group(p,'Raised back',0,.321,-.237)
  back.rotation.x = .6
  for (let i=0;i<8;i++) box(back,timber,0,.025,-.068-.102*i,.71,.047,.082)
  for (let i=0;i<13;i++) box(p,timber,0,.346,-.209+.101*i,.71,.047,.082)
  box(back,linen,0,.108,-.424,.695,.119,.765,.041)
  box(back,clay,0,.211,-.619,.673,.087,.286,.041)
  box(p,linen,0,.425,.423,.698,.119,1.231,.045)
}

function roof(g:T.Group) {
  const p = group(g,'Sky terrace',0,roofHeight,0)
  slab(p,rim,0,.32)
  band(p,shell,offset(rim,-.14),.201,.202,.402,true)
  band(p,paving,offset(rim,-.14),.409,.247,.032,true)
  const edge = offset(rim,-.163)
  band(p,bronze,edge,1.107,.058,.047,true)
  sweep(p,railGlass,edge,[[0,.419],[0,1.097]],true)
  for (let i=0;i<edge.length;i++) {
    const [x,z] = edge[i], [xx,zz] = edge[(i+1)%edge.length]
    const count = Math.ceil(Math.hypot(xx-x,zz-z)/1.33)
    for (let j=0;j<count;j++) box(p,bronze,x+(xx-x)*j/count,.755,z+(zz-z)*j/count,.03,.697,.03)
  }
  // Lift headhouse with a bronze door facing the open circulation aisle.
  box(p,shell,-5.14,1.521,-3.569,4.967,3.042,3.772)
  box(p,bronze,-5.14,3.067,-3.569,5.131,.078,3.947)
  box(p,paving,-5.14,3.131,-3.569,5.223,.085,4.046)
  box(p,bronze,-4.202,1.183,-1.664,1.568,2.366,.107)
  box(p,walnut,-4.202,1.162,-1.597,1.403,2.273,.044)
  box(p,brass,-3.676,1.146,-1.551,.038,.492,.072)
  for (let i=0;i<12;i++) box(p,timber,-7.469+i*.207,1.52,-1.619,.079,3.031,.164).rotation.y = -.34
  for (let i=0;i<16;i++) box(p,bronze,-2.608,.591+i*.112,-3.732,.105,.051,2.423).rotation.z = .473
  solar(p,.465,0,-4.231,4)
  for (const x of [4.14,5.889]) condenser(p,x,0,-4.193)
  for (let i=0;i<17;i++) box(p,walnut,3.673+i*.203,.782,-2.982,.09,1.564,.159).rotation.y = .437
  for (const z of [-1.933,-.79]) garden(p,5.477,0,z,2.375)
  for (const x of [3.35,5.081]) sunbed(p,x,2.397)
  for (const x of [-5.013,-2.396,.221,2.838]) garden(p,x,0,5.438,2.527,1)
  verticalGarden(p,6.72,0,1.172,3)
  verticalGarden(p,-6.934,0,4.124,2)
  pavilion(group(g,'Timber pergola',-1.923,roofHeight,2.357))
}

export const urban:Definition[] = [
  ['costa-bruma','Bruma ceramics atelier','Buildings',atelier],
  ['costa-ola','Ola corner apartments','Buildings',g=>{
    lobby(g)
    cafe(g,false)
    const apartments = group(g,'Residences and balconies')
    for (let i=0;i<floors;i++) apartment(apartments,i)
    roof(g)
  }],
  ['costa-ola-cafe','Ola corner café','Buildings',g=>cafe(g,true)],
  ['costa-ola-pergola','Ola rooftop lounge','Buildings',g=>pavilion(group(g,'Timber pergola'))]
]

// Common construction datums and subassemblies for the furnished variant.
export { lobby, cafe, apartment as shellLevel, roof, balconyGuard, firstFloor, floorHeight, floors }
