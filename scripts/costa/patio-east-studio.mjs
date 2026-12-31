import {T,group,mesh,box,cyl,beam,pi,m,pale,sand,red,buff,oxide,ink,amber,opal,
  metal,cream,paper,brass,sun,ribbon,signFace,forma,disc,stroke} from './patio-east-kit.mjs'
import {books,vase} from './villa-kit.mjs'

// A drafting-room drawing, laid out in millimetre grid proportions. Used
// on the backlit print, the CAD screens and the pinned drafting papers.
function plan(g,side,lite=false) {
  const inkLine=side?paper:oxide
  const high=side?sun:red
  const line=(a,b,c,d,mat=inkLine,w=.012)=>stroke(g,mat,a,b,c,d,.006,w,.003)
  for(const s of [-1,1]){
    line(-.744,.376*s,.717,.376*s)
    line(s*.731,-.377,s*.731,.381)
  }
  line(-.35,.37,-.35,-.112)
  line(.18,-.041,.18,-.38)
  line(.18,.379,.18,.125)
  line(-.727,-.086,-.47,-.086)
  line(-.144,.118,.59,.118)
  line(.544,.118,.544,-.374)
  line(-.228,-.244,.031,-.244,high,.036)
  if(lite)return
  for(let i=0;i<7;i++)line(.573,-.028-i*.048,.713,-.028-i*.048)
  for(let i=0;i<4;i++)line(-.67+i*.071,-.215,-.67+i*.071,-.321)
  for(const x of [-.728,-.352,.18,.73])
    line(x,.413,x,.459,high)
  line(-.73,.436,.73,.436,high)
  for(const s of [-1,1]){
    line(-.23,.246+s*.037,.063,.246+s*.037)
    line(-.089+s*.142,.208,-.089+s*.142,.288)
  }
  for(const x of [.292,.435])disc(g,high,x,.232,.006,.046,.004,8)
}

function receptionCounter(root,lite){
  const g=group(root,'Fluted counter',2.071,0,-.426)
  box(g,ink,-.408,.067,0,2.387,.134,.753)
  box(g,amber,-.411,.595,-.071,2.489,.938,.579)
  box(g,oxide,-.406,.606,.236,2.508,.943,.192)
  box(g,pale,-.413,1.108,0,2.553,.083,.854,lite?0:.019)
  box(g,opal,-.412,1.064,.377,2.405,.014,.018)
  const n=lite?8:31
  for(let i=0;i<n;i++)box(g,ribbon,-.406+((i+.5)/n-.5)*2.466,.605,.337,2.466/n-.019,.867,.077)
  box(g,ink,-.411,.701,.408,1.272,.374,.062,lite?0:.015)
  forma(g,-.411,.705,.447,.197,true)
  box(g,pale,1.341,.749,0,1.064,.075,.814,lite?0:.014)
  box(g,pale,1.806,.362,0,.119,.724,.801,lite?0:.014)
  box(g,m.walnut,-.4,.771,-.576,2.442,.066,.458)
  if(lite){
    box(g,ink,-.571,1.152,-.559,.61,.388,.047)
    return
  }
  const pc=group(g,'Workstation',-.571,.805,-.559)
  box(pc,metal,0,.015,0,.241,.03,.173)
  box(pc,metal,0,.182,0,.061,.338,.021)
  box(pc,ink,0,.347,0,.61,.388,.047,.016).rotation.x=-.106
  box(pc,brass,0,.324,.035,.074,.041,.012)
  box(pc,ink,0,.01,-.164,.457,.02,.11)
  books(g,.462,1.151,.047,2,.073)
  const terminal=group(g,'Visitor tablet',1.287,.793,-.005)
  box(terminal,oxide,0,.011,0,.229,.025,.161)
  box(terminal,metal,0,.066,0,.133,.126,.021).rotation.x=-.2
  const panel=group(terminal,'Tablet',0,.141,0)
  panel.rotation.x=-.964
  box(panel,ink,0,0,0,.282,.192,.023,.009)
  box(panel,signFace,0,0,.014,.254,.162,.009)
  for(let i=0;i<4;i++)box(panel,i===3?sun:opal,-.048,.042-i*.028,.019,.121,.009,.003)
  vase(g,-1.302,1.151,-.002,m.bone,.732,3)
}

function samples(root,lite){
  const g=group(root,'Materials wall',2.307,0,-4.721)
  // Full-height fir doors to the left. Three pivoting display boards
  // alternate mineral, stain and ceramic samples over the cabinet.
  box(g,oxide,0,1.573,.097,5.756,3.146,.194)
  box(g,ink,0,.084,.314,5.521,.168,.593)
  box(g,m.walnut,0,.514,.385,5.68,.736,.516)
  box(g,pale,0,.914,.361,5.775,.064,.739)
  for(let i=0;i<8;i++) {
    const x=(i-3.5)*.699
    box(g,amber,x,.51,.672,.687,.698,.056)
    if(!lite)box(g,brass,x,.766,.721,.22,.017,.067)
  }
  for(let i=0;i<3;i++){
    const x=(i-1)*1.774
    const board=group(g,'Sample panel',x,1.956,.331,(i-1)*.074)
    box(board,ink,0,0,0,1.652,1.776,.116)
    box(board,cream,0,0,.067,1.583,1.691,.032)
    const chips=[[m.stone,pale,m.basalt,sand,m.travertine,red,buff,m.stone,m.tile],
      [m.oak,m.timber,amber,m.walnut,amber,m.oak,amber,m.timber,m.walnut],
      [ribbon,oxide,cream,sun,m.clay,red,m.art,m.olive,m.bone]][i]
    for(let j=0;j<9;j++){
      const u=(j%3-1)*.489,y=(1-Math.floor(j/3))*.493
      box(board,chips[j],u,y,.102,i===1?.339:.411,.37,.052)
      if(!lite){
        box(board,ink,u-.104,y-.224,.088,.112,.015,.006)
        box(board,red,u+.118,y-.224,.088,.061,.015,.006)
      }
    }
    if(!lite){
      box(g,amber,x,2.921,.341,1.723,.07,.418)
      box(g,opal,x,2.881,.529,1.671,.023,.033)
    }
  }
  if(!lite) {
    const piece=group(g,'Print',3.955,1.877,.079)
    box(piece,amber,0,0,0,1.855,1.269,.074)
    box(piece,paper,0,0,.046,1.746,1.169,.032)
    plan(group(piece,'Plan',0,0,.067),false)
    box(g,red,3.951,.892,.261,1.903,.066,.48)
    books(g,3.822,.928,.276,3,.17)
  }
}

export function reception(root,lite=false){
  if(lite==='distant'){
    box(root,oxide,2,.565,-.426,3.45,1.13,.844)
    box(root,amber,2.307,1.571,-4.403,5.756,3.142,.626)
    return
  }
  receptionCounter(root,lite)
  samples(root,lite)
}

function draftingTable(g,lite) {
  for(const x of [-1.78,1.78]) {
    for(const s of [-1,1])box(g,ink,x,.355,s*.613,.076,.71,.069)
    box(g,ink,x,.053,0,.084,.053,1.279)
    if(!lite)beam(g,m.brass,[x,.057,-.606],[x,.709,.6],.018)
  }
  box(g,m.walnut,0,.698,0,3.721,.072,1.235)
  box(g,amber,0,.754,0,4.067,.057,1.688,lite?0:.016)
  box(g,ink,0,.788,0,3.851,.015,.101)
  for(const s of [-1,1]){
    const station=group(g,'Design station',-s*.92,.785,0,s===1?0:pi)
    box(station,oxide,0,.009,.48,1.255,.014,.657)
    box(station,metal,0,.027,.251,.317,.043,.197)
    box(station,metal,0,.196,.254,.083,.373,.044)
    const panel=group(station,'CAD drawing',0,.363,.253)
    panel.rotation.x=-.094
    box(panel,ink,0,0,0,.897,.514,.059,lite?0:.013)
    box(panel,signFace,0,0,.034,.864,.468,.012)
    const p=group(panel,'Draft',0,0,.041)
    p.scale.setScalar(.428)
    plan(p,true,lite)
    box(station,metal,-.022,.032,.638,.47,.028,.152)
    if(lite){
      box(station,cream,.819,.013,.489,.381,.012,.508)
      continue
    }
    for(let i=0;i<4;i++)box(station,ink,-.017,.047,.593+i*.029,.433,.005,.021)
    box(station,m.bone,.367,.048,.636,.061,.055,.119,.027)
    const board=group(station,'Plans',.789,.017,.462,-.118)
    box(board,paper,0,0,0,.457,.012,.548)
    const work=group(board,'Detail',0,.011,0)
    work.rotation.x=-pi/2
    work.rotation.z=pi/2
    work.scale.setScalar(.289)
    plan(work,false)
    box(board,sun,-.173,.017,.041,.015,.016,.285).rotation.y=.214
    const light=group(station,'Adjustable lamp',-.754,0,.329)
    cyl(light,ink,0,.025,0,.11,.049,.102,12)
    const A=[0,.05,0],B=[-.174,.412,0],C=[.095,.703,.011]
    beam(light,brass,A,B,.014);beam(light,brass,B,C,.014)
    for(const point of [A,B,C])disc(light,ink,...point,.039,.051,10)
    cyl(light,oxide,.099,.653,.011,.118,.149,.056,14).rotation.z=.334
    cyl(light,opal,.123,.585,.011,.101,.022,.093,14).rotation.z=.334
    for(const [x,z] of [[.679,.14],[.936,.178]]){
      cyl(station,cream,x,.101,z,.041,.202,.041,10)
      for(let j=0;j<4;j++)
        beam(station,[red,m.walnut,ink,sun][j],[x,.163,z],[x+(j-1.5)*.043,.304+j*.017,z+.025*Math.sin(j)],.007)
    }
  }
}

function chair(g,lite){
  cyl(g,ink,0,.272,0,.061,.39,.04,lite?6:12)
  box(g,m.rust,0,.491,0,.562,.117,.521,lite?0:.054)
  box(g,m.rust,0,.734,.247,.562,.433,.079,lite?0:.039).rotation.x=.129
  if(lite){
    box(g,ink,0,.039,0,.493,.078,.416)
    return
  }
  for(const s of [-1,1]){
    box(g,ink,s*.221,.581,.258,.039,.36,.032)
    box(g,ink,s*.221,.427,.116,.036,.046,.301)
    box(g,brass,s*.274,.557,0,.025,.253,.033)
    box(g,amber,s*.274,.677,0,.058,.03,.302,.014)
  }
  for(let j=0;j<5;j++){
    const leg=group(g,'Caster',0,0,0,2*pi*j/5)
    beam(leg,ink,[0,.121,0],[.294,.067,0],.032,.021)
    disc(leg,ink,.297,.042,0,.042,.059,10)
    disc(leg,metal,.297,.042,0,.017,.064,8)
  }
}

export function desks(root,lite=false){
  if(lite==='distant') {
    box(root,amber,-4.383,.378,.011,4.067,.756,1.689)
    return
  }
  const g=group(root,'Shared drawing bench',-4.383,0,.011)
  draftingTable(g,lite)
  for(const s of [-1,1])
    chair(group(root,'Chair',-4.383-s*.92,0,.011+1.241*s,s===1?.188:pi+.228),lite)
  // Flat file drawers and a pinned development elevation on the end wall.
  const file=group(root,'Project archive',-7.715,0,.371,pi/2)
  box(file,m.walnut,0,.519,.338,4.84,1.038,.682)
  box(file,pale,0,1.069,.354,4.952,.062,.762)
  for(const x of [-1.56,0,1.56]){
    const n=lite?1:6
    for(let i=0;i<n;i++){
      const h=.868/n,y=.106+(i+.5)*h
      box(file,amber,x,y,.691,1.511,h-.012,.043)
      if(!lite)for(const s of [-1,1])box(file,brass,x+s*.416,y,.729,.201,.022,.043)
    }
    const print=group(file,'Pinned sheet',x,2.077,.074)
    box(print,ink,0,0,0,1.475,1.312,.067)
    box(print,x===0?oxide:paper,0,0,.041,1.408,1.24,.024)
    const sheet=group(print,'Drafting study',0,0,.056)
    sheet.scale.setScalar(.821)
    if(x===0||lite)plan(sheet,x===0,lite)
    else {
      const sloped=x>0
      for(const y of [-.382,-.041,.287])box(sheet,ink,0,y,.004,1.471,.013,.008)
      for(let j=0;j<6;j++){
        const p=-.681+j*.274
        box(sheet,oxide,p,-.045,.004,.012,.676,.008)
        if(j===0)continue
        box(sheet,sloped?red:oxide,p-.137,-.182,.005,.186,.199,.01)
        box(sheet,ink,p-.137,.061,.005,.222,.159,.01)
        for(let k=0;k<3;k++)box(sheet,paper,p-.207+k*.071,.062,.013,.008,.157,.007)
      }
      if(sloped)for(const s of [-1,1])stroke(sheet,red,.74*s,.291,0,.554,.004,.024)
      else box(sheet,red,0,.317,.005,1.526,.041,.012)
    }
  }
  const waiting=group(root,'Visitor bench',-1.355,0,3.55)
  box(waiting,amber,0,.349,0,1.936,.105,.578,lite?0:.028)
  for(const s of [-1,1]){
    box(waiting,ink,s*.811,.164,0,.092,.328,.504)
    box(waiting,m.moss,s*.48,.463,0,.919,.139,.546,lite?0:.054)
  }
  if(!lite){
    books(waiting,-.583,.535,.015,2,-.218)
    books(file,1.561,1.102,.37,4,-.048)
    for(let i=0;i<4;i++){
      const u=-1.89+i*.097
      cyl(file,paper,u,1.419,.357,.044,.638,.044,10)
      cyl(file,ink,u,1.739,.357,.028,.006,.028,10)
    }
  }
}

// Sectional model of a coastal institute. Every layer is a cut contour,
// with two stepped, cantilevered gallery volumes and a round reading hall.
export function maquette(root,lite=false){
  const g=group(root,'Plinth and cut contours')
  const sky=lite==='distant'
  box(g,ink,0,.071,0,2.102,.142,1.407)
  box(g,amber,0,.481,0,2.252,.696,1.544,lite?0:.018)
  box(g,brass,0,.825,0,2.267,.017,1.566)
  box(g,pale,0,.862,0,2.352,.068,1.624,lite?0:.011)
  box(g,oxide,0,.916,0,2.238,.041,1.518)
  if(sky){
    box(g,paper,-.124,1.121,-.128,1.47,.371,.573)
    return
  }
  const levels=lite?2:8
  for(let i=0;i<levels;i++) {
    const t=(i+1)/levels
    const shape=new T.Shape()
    const corners=lite?12:32
    for(let j=0;j<corners;j++){
      const a=j*2*pi/corners,s=.92+.08*Math.cos(4*a+i*.212)
      const x=(-.13*t)+(1.022-.262*t)*s*Math.cos(a)
      const z=(.697-.252*t)*s*Math.sin(a)+.068*Math.sin(5*a)-.079*t
      if(j===0)shape.moveTo(x,z);else shape.lineTo(x,z)
    }
    shape.closePath()
    const cut=new T.ExtrudeGeometry(shape,{depth:.143/levels,bevelEnabled:false})
    mesh(g,i%2?cream:paper,cut,0,.936+i*.143/levels,0).rotation.x=-pi/2
  }
  const art=group(root,'Exhibition wings',0,1.078,0)
  const n=lite?10:24
  cyl(art,paper,.54,.094,.004,.221,.194,.221,n)
  cyl(art,oxide,.54,.216,.004,.211,.056,.211,n)
  cyl(art,paper,.54,.254,.004,.24,.027,.24,n)
  cyl(art,brass,.54,.276,.004,.17,.018,.17,n)
  for(const level of [0,1]){
    const p=group(art,'Reading hall',-.213+level*.231,level*.144,-.089+level*.107)
    box(p,paper,0,.017,0,.888,.034,.372)
    box(p,oxide,0,.077,0,.772,.098,.269)
    box(p,paper,0,.135,0,.946,.022,.409)
    if(!lite)for(const s of [-1,1])for(let i=-4;i<=4;i++)
      box(p,paper,i*.092,.082,.15*s,.019,.109,.018)
  }
  box(art,paper,-.32,.172,-.229,.226,.352,.166)
  box(art,red,-.32,.349,-.229,.222,.012,.166)
  box(art,paper,0,.12,.196,.257,.239,.14)
  box(art,red,0,.195,.276,.084,.109,.025)
  if(!lite) {
    // Roof garden, light wells and sunshades on the model. Thin bronze
    // lines read as brass shim stock in the 1:40 sectional maquette.
    for(const s of [-1,1]){
      box(art,amber,.018,.297,.018+s*.197,.948,.013,.013)
      box(art,amber,.018+s*.467,.297,.018,.013,.013,.388)
      box(art,amber,-.213,.138,-.089+s*.206,.946,.01,.009)
    }
    for(let j=0;j<4;j++){
      const x=-.321+j*.171
      box(art,oxide,x,.298,-.056,.117,.018,.136)
      box(art,ribbon,x,.314,-.056,.093,.027,.112)
      for(const z of [-.119,.005])box(art,cream,x,.315,z,.116,.036,.013)
    }
    box(art,red,.024,.299,.119,.758,.014,.045)
    for(let j=0;j<8;j++){
      const x=-.316+j*.096
      box(art,m.moss,x,.316,.119,.074,.023,.034)
    }
    for(let i=0;i<17;i++){
      const u=2*pi*i/17
      box(art,paper,.54+.213*Math.sin(u),.216,.004+.213*Math.cos(u),.013,.071,.013)
    }
    cyl(art,oxide,.54,.288,.004,.123,.012,.123,24)
    cyl(art,ribbon,.54,.296,.004,.099,.006,.099,24)
    box(art,brass,-.317,.321,-.143,.185,.012,.016)
    for(let i=0;i<6;i++){
      const x=-.387+i*.028
      box(art,oxide,x,.296,-.141,.015,.038,.012)
    }
    for(let j=0;j<4;j++){
      const z=.318+j*.077
      box(art,brass,-.066,.208-.058*j,z,.006,.102,.006)
    }
    box(art,amber,-.066,.175,.411,.009,.01,.347).rotation.x=.65
    for(let i=0;i<9;i++){
      box(art,paper,0,.139-i*.029,.289+i*.038,.136,.028,.04)
      box(art,paper,.065,.138-i*.029,.289+i*.038,.013,.058,.042)
    }
  }
  for(let i=0;i<21;i+=lite?2:1) {
    const a=.288+i*.293
    const x=.847*Math.cos(a)-.06,z=.49*Math.sin(a)
    if(Math.abs(x)<.133||x>.563&&Math.abs(z)<.199)continue
    const h=.071+.05*(1+Math.sin(8*a))
    cyl(art,amber,x,h*.5-.113,z,.006,h+.064,.006,5)
    const tree=mesh(art,i%3===1?ribbon:m.moss,new T.IcosahedronGeometry(.054,0),x,h-.069,z)
    tree.scale.y=1.65
  }
  if(lite){
    box(art,red,.024,.299,.119,.758,.014,.045)
    box(art,ribbon,-.053,.311,-.056,.594,.023,.112)
    box(art,m.moss,.024,.316,.119,.734,.023,.034)
    return
  }
  for(const s of [-1,1]) {
    const plate=group(g,'Brass caption',0,.67,.776*s,s===1?0:pi)
    box(plate,brass,0,0,0,.768,.175,.021)
    forma(plate,-.177,0,.018,.067)
    for(let j=0;j<4;j++)box(plate,ink,.198,.041-j*.03,.012,.271,.009,.004)
  }
  for(let i=0;i<32;i++)box(g,pale,(i-15.5)*.067,.349,.779,.018,.391,.021)
}
