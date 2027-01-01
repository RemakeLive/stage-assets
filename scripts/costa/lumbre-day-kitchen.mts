import type {Object3D as CostaObject3D,Group as CostaGroup,Material as CostaMaterial} from 'three'
import {T,m,sides,PI,sin,cos,group,mesh,box,cyl,lathe,beam,curve,vase,globe,torus,disc,arc} from './lumbre-day-kit.mjs'

function pull(g:CostaObject3D,x:number,y:number,z:number,w:number,vertical=false) {
  const bar=group(g,'Cabinet pull',x,y,z)
  if(vertical)bar.rotation.z=PI/2
  box(bar,m.brass,0,0,.032,w,.012,.014)
  for(const s of sides)box(bar,m.brass,s*(w/2-.026),0,.016,.011,.011,.032)
}
function fronts(g:CostaObject3D,x:number,z:number,w:number) {
  const base=group(g,'Drawer stack',x,0,z)
  box(base,m.trim,0,.476,-.3,w,.794,.582)
  box(base,m.frame,0,.042,-.311,w,.084,.49)
  for(const [y,h] of [[.256,.324],[.559,.268],[.781,.163]] as const){
    box(base,m.walnut,0,y,.002,w-.007,h,.025)
    pull(base,0,y+h/2-.049,.014,.224)
  }
}
function oven(g:CostaObject3D,x:number,y:number,z:number,h:number) {
  const o=group(g,'Convection oven',x,y,z)
  box(o,m.stain,0,0,0,.627,h,.042)
  box(o,m.lacquer,0,0,.021,.601,h-.024,.008)
  box(o,m.grille,0,-.065,.026,.505,h-.234,.005)
  for(let i=-1;i<=1;i++)
    box(o,m.frame,0,-.066+.056*i,.029,.451,.004,.003)
  box(o,m.frame,0,h/2-.061,.03,.592,.087,.017)
  box(o,m.lacquer,0,h/2-.062,.043,.215,.048,.012)
  for (const s of sides){
    disc(o,m.stain,s*.198,h/2-.061,.061,.031,.056,16)
    box(o,m.dark,s*.209,h/2-.047,.09,.006,.015,.003)
    box(o,m.stain,s*.219,h/2-.134,.059,.017,.023,.071)
    box(o,m.dial,s*.039,h/2-.061,.051,.047,.015,.003)
  }
  box(o,m.stain,0,h/2-.136,.095,.535,.023,.028,.008)
}

function towers(g:CostaObject3D) {
  const tall=group(g,'Cold storage and ovens',1.132,0,-4.067)
  box(tall,m.frame,.732,.049,0,1.389,.098,.557)
  box(tall,m.trim,.733,1.307,0,1.465,2.422,.634)
  for(const x of [.009,.791,1.458]) box(tall,m.walnut,x,1.309,.013,.018,2.429,.658)
  box(tall,m.walnut,.733,2.533,.011,1.469,.03,.655)
  for(const x of [.211,.59]) {
    box(tall,m.green,x,1.428,.331,.374,1.272,.039,.017)
    pull(tall,x<.38?.344:.456,1.265,.351,.653,true)
    box(tall,m.walnut,x,2.291,.328,.371,.439,.031)
  }
  for(const y of [.269,.611]) {
    box(tall,m.green,.401,y,.331,.752,.337,.038,.013)
    pull(tall,.401,y+.086,.35,.43)
  }
  for(const [y,h] of [[.391,.572],[1.934,.256],[2.292,.436]] as const){
    box(tall,m.walnut,1.123,y,.325,.642,h,.031)
    pull(tall,1.123,y+(y>1?-.068:.209),.341,.199)
  }
  oven(tall,1.123,.994,.337,.611)
  oven(tall,1.123,1.557,.337,.489)
  for(let i=0;i<14;i++)
    box(tall,m.dark,.071+i*.05,.069,.282,.029,.037,.008)
}

function cooktop(g:CostaObject3D) {
  const cook=group(g,'Induction range',3.747,.91,-4.041)
  box(cook,m.lacquer,0,.011,0,1.012,.024,.541,.011)
  for(const x of [-.319,.319])for(const z of [-.122,.122]){
    torus(cook,m.frame,x,.024,z,.102,.003,24).rotation.x=PI/2
    box(cook,m.stain,x,.025,z,.038,.002,.003)
    box(cook,m.stain,x,.025,z,.003,.002,.038)
  }
  for(const s of sides){
    box(cook,m.frame,s*.06,.024,0,.093,.004,.406)
    for(let i=-4;i<=4;i++)
      box(cook,m.lacquer,s*.06,.027,.041*i,.079,.003,.023)
  }
  for(const x of [-.099,-.054,.054,.099])cyl(cook,m.dial,x,.025,.231,.007,.003,.007,8)
  const pot=group(cook,'Stock pot',-.319,.027,-.122)
  lathe(pot,m.stain,0,0,0,[[0,0],[.089,0],[.111,.013],[.113,.145],[.108,.152],[0,.152]],24)
  lathe(pot,m.frame,0,.151,0,[[0,0],[.115,0],[.115,.008],[.047,.025],[0,.025]],24)
  cyl(pot,m.brass,0,.187,0,.019,.029,.027,14)
  for(const s of sides)
    curve(pot,m.frame,[[.104*s,.115,-.041],[.154*s,.122,-.034],[.154*s,.122,.034],[.104*s,.115,.041]],.008,7)
}

function larder(root:CostaGroup) {
  const g=group(root,'Stone worktop and tiled splashback')
  for(let i=0;i<4;i++) fronts(g,2.927+.655*i,-3.778,.655)
  box(g,m.walnut,5.552,.483,-4.069,.649,.764,.59)
  box(g,m.stone,4.238,.891,-4.061,3.287,.056,.672,.009)
  box(g,m.tile,4.24,1.32,-4.378,3.259,.825,.034)
  const tiles=[m.bone,m.stone,m.jade]
  for(let i=0;i<31;i++) for(let j=0;j<2;j++) {
    const color=tiles[(i+8*j)%11?i%5===0?1:0:2]
    box(g,color,2.666+.1033*i,1.109+j*.372,-4.354,.099,.368,.016)
  }
  box(g,m.trim,4.231,2.107,-4.202,3.269,.839,.378)
  for(let i=0;i<6;i++) {
    const x=2.871+i*.544
    box(g,m.green,x,2.113,-3.997,.535,.824,.034)
    box(g,m.brass,x,1.716,-3.973,.426,.011,.026)
  }
  box(g,m.walnut,4.231,1.676,-4.179,3.273,.051,.425)
  box(g,m.lamp,4.231,1.648,-4.066,3.148,.007,.033)
  box(g,m.stain,3.748,1.622,-4.097,1.059,.069,.565,.016)
  for(const x of [3.517,3.982]) {
    box(g,m.frame,x,1.586,-4.091,.429,.006,.375)
    cyl(g,m.lamp,x,1.581,-3.884,.028,.01,.028,10)
  }
  for(const x of [2.835,4.581]){
    box(g,m.frame,x,1.157,-4.336,.155,.081,.013)
    for(const s of sides)disc(g,m.dark,x+s*.036,1.157,-4.323,.027,.014,10)
  }
  const side=group(g,'Return',5.265,0,-2.723,-PI/2)
  for(const x of [-.654,0,.654]) fronts(side,x,0,.654)
  box(side,m.walnut,.984,.481,-.284,.029,.778,.612)
  box(side,m.stone,0,.891,-.278,1.998,.056,.673,.008)
  box(side,m.tile,-.021,1.066,-.615,2.034,.301,.039)
  for(const y of [1.611,2.097]) {
    box(side,m.walnut,0,y,-.436,1.784,.051,.334,.008)
    for(const x of [-.582,.582]) box(side,m.brass,x,y-.031,-.442,.036,.018,.304)
  }
  for(const s of sides) {
    const post=group(side,'Shelf suspension',s*.582,0,0)
    cyl(post,m.brass,0,1.676,-.311,.009,1.131,.009,8)
    for(const y of [1.111,2.242])box(post,m.brass,0,y,-.451,.031,.024,.309)
  }
  for (const x of [-.698,-.51,-.312]){
    cyl(side,m.jade,x,1.747,-.452,.074,.219,.074,14)
    cyl(side,m.timber,x,1.87,-.452,.078,.029,.078,14)
  }
  vase(side,.304,2.123,-.404,m.clay,.946,4)
  for(let j=0;j<4;j++) {
    const mat = j%2?m.stone:m.bone
    cyl(side,0===j?m.oak:mat,-.206,2.138+.028*j,-.434,.119,.024,.139,16)
  }
  espresso(side)
  // Hand-thrown crock and turned utensils.
  const crock=group(g,'Kitchen tools',2.945,.919,-4.081)
  lathe(crock,m.jade,0,0,0,[[0,0],[.069,0],[.088,.017],[.089,.171],[.084,.183],[.078,.183],[.075,.026],[0,.026]],16)
  for(let i=-2;i<=2;i++){
    const a=i*2.4,t=.089+.017*cos(2*a)
    const p=[cos(a)*t,.293+.037*sin(2*a),sin(a)*t]
    beam(crock,i%2?m.walnut:m.timber,[0,.026,0],p,.008,.009,7)
    const spoon=mesh(crock,i%2?m.walnut:m.timber,new T.SphereGeometry(1,9,6),...p)
    spoon.scale.set(.028,.052,.008)
    spoon.rotation.set(sin(a)*.36,a,-cos(a)*.36)
  }
  for(const [x,h] of [[4.683,1],[4.846,.799]] as const){
    const mill=group(g,'Pepper grinder',x,.919,-4.114)
    mill.scale.setScalar(h)
    lathe(mill,x>4.7?m.oak:m.walnut,0,0,0,[[0,0],[.059,0],[.056,.043],[.033,.119],[.042,.18],
      [.054,.194],[.054,.23],[.029,.252],[0,.252]],14)
    cyl(mill,m.brass,0,.192,0,.056,.012,.056,14)
    cyl(mill,m.brass,0,.256,0,.011,.014,.012,10)
  }
  const oil=group(side,'Oil cruets',-.394,.919,-.381)
  for(const x of [-.079,.079]){
    lathe(oil,x<0?m.sage:m.art,x,0,0,[[0,0],[.046,0],[.049,.031],[.048,.175],[.019,.21],[.016,.274],[0,.275]],14)
    cyl(oil,m.timber,x,.284,0,.014,.024,.016,10)
    cyl(oil,m.bone,x,.098,0,.05,.068,.05,14)
  }
  for(const x of [.152,.381,.616]){
    lathe(side,x<.5?m.bone:m.jade,x,1.637,-.401,[[0,0],[.041,0],[.052,.089],[.044,.089],[.034,.011],[0,.011]],12)
    torus(side,m.bone,x+.049,1.682,-.401,.032,.006,12)
  }
}

function espresso(g:CostaObject3D) {
  const machine=group(g,'Espresso machine',.327,.919,-.345)
  box(machine,m.frame,0,.032,0,.468,.064,.413,.023)
  box(machine,m.stain,0,.208,-.114,.431,.353,.196,.028)
  box(machine,m.stain,0,.348,.02,.465,.156,.412,.027)
  box(machine,m.frame,0,.35,.231,.424,.104,.021,.009)
  disc(machine,m.bone,0,.358,.247,.041,.022,18)
  box(machine,m.dark,.009,.355,.26,.003,.045,.003).rotation.z=-.668
  for(const x of [-.152,.152])disc(machine,m.stain,x,.351,.264,.026,.053,12)
  for(let j=-6;j<=6;j++) box(machine,m.stain,.026*j,.066,.083,.011,.005,.229)
  for(const x of [-.078,.078]){
    cyl(machine,m.frame,x,.254,.092,.042,.041,.044,12)
    cyl(machine,m.stain,x,.229,.092,.009,.034,.009,8)
    lathe(machine,m.bone,x,.069,.096,[[0,0],[.03,0],[.039,.071],[.033,.071],[.025,.015],[0,.015]],12)
    torus(machine,m.bone,x+.034,.106,.095,.021,.005,12)
  }
  beam(machine,m.trim,[.075,.244,.102],[.139,.236,.271],.013)
  curve(machine,m.stain,[[-.189,.274,.114],[-.193,.128,.162],[-.224,.104,.209]],.007,7)
}

function basin(g:CostaObject3D) {
  // Real cut-out through the quartz, with the stainless rim seated inside it.
  const sink=group(g,'Undermount basin',-.341,0,-.047)
  box(sink,m.stain,0,.709,0,.613,.021,.434,.009)
  for(const s of sides){
    box(sink,m.stain,s*.304,.808,0,.014,.197,.438)
    box(sink,m.stain,0,.808,s*.212,.601,.197,.014)
    box(sink,m.stain,s*.31,.907,0,.026,.012,.451)
    box(sink,m.stain,0,.907,s*.219,.628,.012,.024)
  }
  cyl(sink,m.dark,0,.721,0,.049,.004,.049,16)
  cyl(sink,m.stain,0,.723,0,.034,.004,.034,12)
  for(let j=0;j<7;j++)cyl(sink,m.frame,.023*cos(j*2*PI/7),.726,.023*sin(j*2*PI/7),.005,.002,.005,6)
  cyl(sink,m.brass,0,.996,-.324,.037,.176,.031,18)
  curve(sink,m.brass,[[0,1.038,-.324],[0,1.277,-.324],[0,1.34,-.292],
    [0,1.347,-.147],[0,1.31,-.104],[0,1.217,-.104]],.018,18)
  cyl(sink,m.frame,0,1.211,-.104,.023,.041,.024,14)
  beam(sink,m.brass,[.011,1.019,-.324],[.062,1.019,-.324],.021)
  beam(sink,m.brass,[.062,1.019,-.324],[.062,1.139,-.339],.007)
  cyl(sink,m.green,.227,1.008,-.337,.035,.195,.035,12)
  cyl(sink,m.frame,.227,1.12,-.337,.018,.039,.018,10)
  box(sink,m.frame,.248,1.145,-.337,.081,.014,.016)
}

function stool(g:CostaObject3D,x:number) {
  const base=group(g,'Counter stool',x,0,.929)
  for(const s of sides)for(const k of sides)
    beam(base,m.frame,[s*.171,.004,k*.167],[s*.131,.623,k*.13],.013,.018,7)
  for(const s of sides){
    beam(base,m.brass,[s*.155,.226,-.153],[s*.155,.226,.153],.008)
    beam(base,m.brass,[-.155,.226,s*.153],[.155,.226,s*.153],.008)
  }
  cyl(base,m.walnut,0,.615,0,.221,.037,.223,20)
  lathe(base,m.leather,0,.633,0,[[0,0],[.209,0],[.218,.022],[.212,.046],[.171,.059],[0,.059]],20)
}

function food(g:CostaObject3D){
  const prep=group(g,'Chopping board',.513,.907,.044,-.188)
  box(prep,m.timber,0,.017,0,.511,.033,.346,.014)
  box(prep,m.timber,.283,.018,0,.152,.028,.091,.013)
  cyl(prep,m.trim,.329,.032,0,.014,.002,.014,10)
  box(prep,m.wool,.017,.039,.099,.349,.009,.082)
  box(prep,m.frame,-.063,.049,.102,.192,.012,.029)
  box(prep,m.stain,.096,.049,.098,.141,.006,.04)
  lathe(prep,m.clay,-.032,.034,-.063,[[0,0],[.094,0],[.161,.106],[.153,.115],[.079,.025],[0,.025]],20)
  for(let i=0;i<5;i++){
    const a=i*PI/2
    const o=mesh(prep,i%3?m.umber:m.olive,new T.SphereGeometry(.057,9,6),
      -.032+(i<4?.081*cos(a):0),i<4?.132:.197,-.063+(i<4?.079*sin(a):0))
    o.scale.y=.927
  }
}

function island(root:CostaGroup) {
  const g=group(root,'Waterfall island',3.081,0,-2.082)
  box(g,m.trim,0,.071,-.127,1.809,.142,.558)
  box(g,m.green,0,.39,-.129,1.915,.574,.667)
  // The carcass is open directly under the sink.
  box(g,m.green,.466,.762,-.129,.978,.179,.667)
  box(g,m.green,-.808,.762,-.129,.297,.179,.667)
  box(g,m.green,0,.762,.194,1.915,.179,.021)
  for(const sign of sides) box(g,m.stone,sign*1.014,.427,0,.067,.854,.989,.011)
  // The four deck pieces have matching seams at ±.219 from the sink centre.
  for(const [x,w] of [[-.8495,.396],[.5085,1.078]] as const) box(g,m.stone,x,.876,0,w,.062,.99)
  box(g,m.stone,-.341,.876,-.3805,.621,.062,.229)
  box(g,m.stone,-.341,.876,.3335,.621,.062,.323)
  for(let i=0;i<37;i++)box(g,m.green,-.918+i*.051,.476,.216,.037,.74,.043)
  for(const x of [-.634,0,.634]){
    box(g,m.walnut,x,.481,-.472,.627,.706,.023)
    box(g,m.brass,x,.772,-.493,.243,.011,.027)
  }
  basin(g)
  food(g)
  for(const x of [-.421,.421])stool(g,x)
}

function chair(g:CostaObject3D,x:number,z:number,yaw:number,mat:CostaMaterial){
  const seat=group(g,'Sling chair',x,0,z,yaw)
  for(const s of sides){
    for(const k of sides) beam(seat,m.walnut,[s*.208,.004,k*.21],[s*.164,.412,k*.165],.016,.023,7)
    beam(seat,m.walnut,[s*.164,.384,-.156],[s*.213,.791,-.157],.023,.019,8)
    box(seat,m.walnut,s*.166,.384,0,.029,.03,.351)
  }
  box(seat,m.oak,0,.408,0,.411,.042,.432,.018)
  box(seat,mat,0,.445,.011,.44,.069,.446,.034)
  arc(seat,m.walnut,-1.402,1.402,14,[[-.018,.613],[.012,.613],[.018,.633],[.015,.789],[.006,.802],[-.021,.802]],
    (t,r,y)=>[(.255-r)*sin(t),y+.027*cos(t),-(.249-r)*cos(t)-.021])
  for(const s of sides)
    disc(seat,m.brass,s*.206,.719,-.115,.008,.011,8)
}

function dinnerware(g:CostaObject3D,x:number,z:number,yaw:number) {
  const place=group(g,'Place setting',x,.766,z,yaw)
  box(place,m.canvas,0,.003,0,.464,.006,.342,.002)
  lathe(place,m.bone,0,.006,0,[[0,0],[.078,0],[.136,.018],[.134,.026],[.083,.013],[0,.013]],16)
  lathe(place,m.jade,0,.019,0,[[0,0],[.054,0],[.091,.05],[.086,.056],[.05,.009],[0,.009]],16)
  box(place,m.moss,-.179,.011,0,.066,.009,.229)
  box(place,m.brass,-.179,.019,.026,.013,.007,.158)
  box(place,m.brass,-.179,.019,-.067,.028,.006,.034)
  for(let i=-1;i<=1;i++) box(place,m.brass,-.179+.011*i,.019,-.094,.005,.006,.032)
  box(place,m.brass,.169,.012,.053,.017,.011,.121)
  box(place,m.stain,.163,.011,-.057,.025,.005,.103)
  lathe(place,m.smoke,.165,.005,-.178,[[0,0],[.034,0],[.034,.008],[.005,.012],[.004,.084],
    [.044,.113],[.037,.178]],12)
  torus(place,m.stain,.165,.181,-.178,.037,.0015,12).rotation.x=PI/2
}

function table(root:CostaGroup){
  const g=group(root,'Oak refectory table',3.662,0,1.923)
  for(const s of sides){
    const pier=group(g,'Trestle',s*.577,0,0)
    for(const k of sides){
      box(pier,m.walnut,0,.367,k*.216,.124,.718,.147,.024).rotation.x=-k*.253
      box(pier,m.brass,0,.017,k*.302,.13,.034,.147,.006)
    }
    box(pier,m.walnut,0,.66,0,.165,.082,.776,.019)
    box(pier,m.oak,0,.23,0,.051,.086,.471)
  }
  box(g,m.walnut,0,.641,0,1.463,.098,.133)
  box(g,m.timber,0,.731,0,1.836,.07,1.013,.031)
  box(g,m.canvas,0,.768,0,.318,.004,1.012)
  for(const s of sides){
    box(g,m.rust,.129*s,.771,0,.018,.003,1.008)
    box(g,m.canvas,0,.642,.506*s,.318,.244,.008,.003)
    for(let i=-5;i<=5;i++)
      box(g,m.canvas,i*.029,.498,.506*s,.011,.048,.006)
  }
  for(const s of sides)for(const k of sides){
    chair(g,.438*s,k*.748,k===1?PI:0,s===1?m.moss:m.leather)
    dinnerware(g,.438*s,k*.287,k===1?0:PI)
  }
  vase(g,0,.771,.032,m.bone,.728,5)
  for(const x of [-.124,.124]){
    cyl(g,m.brass,x,.783,-.116,.039,.034,.039,10)
    cyl(g,m.linen,x,.841,-.116,.025,.107,.026,10)
  }
}

function lamps(root:CostaGroup){
  const g=group(root,'Bronze pendants')
  box(g,m.frame,3.081,2.998,-2.082,1.614,.043,.089,.011)
  for(let i=-1;i<=1;i++){
    const x=3.081+.678*i
    cyl(g,m.frame,x,2.644,-2.082,.006,.696,.006,6)
    cyl(g,m.brass,x,2.267,-2.082,.039,.108,.039,12)
    lathe(g,m.frame,x,2.04,-2.082,[[.168,0],[.176,.01],[.075,.161],[.058,.18],[0,.18]],20)
    cyl(g,m.brass,x,2.046,-2.082,.172,.011,.169,20)
    globe(g,x,2.041,-2.082,.071)
  }
  cyl(g,m.frame,3.662,3.002,1.923,.291,.036,.291,24)
  for(let j=0;j<5;j++){
    const a=2*PI*j/5, r=[.139,.173,.117,.162,.147][j]
    const x=3.662+cos(a)*.383, z=1.923+sin(a)*.291
    const y=[1.841,2.081,1.767,2.215,1.976][j]
    beam(g,m.frame,[3.662+cos(a)*.213,2.993,1.923+sin(a)*.172],[x,y+r, z],.004,.004,6)
    cyl(g,m.brass,x,y+r,z,.049,.076,.049,12)
    globe(g,x,y,z,r)
  }
}

export function buildRight(g:CostaGroup) {
  const kitchen=group(g,'Walnut and celadon galley')
  towers(kitchen)
  cooktop(kitchen)
  larder(kitchen)
  island(g)
  table(g)
  lamps(g)
}
