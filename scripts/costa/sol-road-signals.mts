import {
  T, m, finish, group, mesh, box, cyl, beam, halfPi, radial, teal,
  white, red, face
} from './sol-road-kit.mjs'

const green=finish('Emerald LED',0x16b665,.31,.05,null,{emissive:0x00d45c,emissiveIntensity:1.04})
const stop=finish('Vermilion LED',0xe12017,.32,.05,null,{emissive:0xff1512,emissiveIntensity:1.06})
// The distant model bakes signal colour into vertex attributes.
const compactGreen=finish('Emerald marker',0x1afe88,.35)
const compactStop=finish('Vermilion marker',0xff281b,.35)
const phase=(go:boolean,low:boolean)=>low?(go?compactGreen:compactStop):(go?green:stop)
const black=finish('Signal hood',0x172123,.62,.23)
const louver=finish('Louver lining',0x182020,.68,.18,null,{side:T.DoubleSide})
const yellow=finish('Amber safety rim',0xf2b644,.46,.21)
const dormant=[
  finish('Idle green lens',0x18433b,.23,.11),
  finish('Idle amber lens',0x603f23,.23,.11),
  finish('Idle red lens',0x502125,.23,.11)
]
const {PI,cos,sin}=Math

function disc(p:T.Group,m:T.Material,x:number,y:number,z:number,r:number,d:number,n=16) {
  const o=cyl(p,m,x,y,z,r,d,r,n)
  o.rotation.x=halfPi
  return o
}

// Original sign glyphs with shared miter joins, including the closed O.
function stroke(g:T.Group,m:T.Material,z:number,w:number,path:number[][]) {
  const pts=path.map(([x,y])=>new T.Vector2(x,y))
  const closed=pts[0].equals(pts[pts.length-1])
  const norms=pts.slice(1).map((b,i)=>{
    const d=b.clone().sub(pts[i])
    return new T.Vector2(d.y,-d.x).normalize()
  })
  const profile=pts.map((p,i)=>{
    const a=norms[i-1]??(closed?norms[norms.length-1]:norms[0])
    const b=norms[i]??(closed?norms[0]:norms[norms.length-1])
    const v=a.clone().add(b).normalize()
    v.multiplyScalar(w*.5/Math.max(.33,v.dot(a)))
    return [[p.x+v.x,p.y+v.y,z],[p.x-v.x,p.y-v.y,z]]
  })
  for(let j=1;j<profile.length;j++) {
    const [a,b]=profile[j-1],[c,d]=profile[j]
    face(g,m,[a,c,d,b],[0,0,1])
  }
}

function foundation(p:T.Group,h:number,low:boolean,heavy=false) {
  const r=heavy?.109:.088
  cyl(p,m.dark,0,h/2,0,r,h,r*.65,low?7:16)
  cyl(p,m.iron,0,.053,0,r+.113,.106,r+.043,low?7:18)
  if(low)return
  cyl(p,m.dark,0,.266,0,r+.017,.389,r+.004,16)
  for(const y of [.443,.514,h-.078]) cyl(p,m.brass,0,y,0,y>1?r*.764:r+.018,.03,y>1?r*.764:r+.018,16)
  for(let j=0;j<6;j++) {
    const a=PI*j/3
    cyl(p,m.steel,(r+.064)*sin(a),.062,(r+.064)*cos(a),.016,.035,.016,6)
  }
  box(p,m.iron,0,.773,r-.007,.098,.313,.017)
  for(const y of [.641,.904]) disc(p,m.steel,0,y,r+.007,.007,.013,6)
}

function arrow(g:T.Group,m:T.Material,x:number,y:number,z:number,scale:number,dir:number) {
  const pt=(a:number,b:number)=>[x+a*dir*scale,y+b*scale,z]
  face(g,m,[pt(-.55,-.078),pt(.184,-.078),pt(.184,.078),pt(-.55,.078)],[0,0,1])
  face(g,m,[pt(.534,0),pt(.097,.332),pt(.097,-.332)],[0,0,1])
}

function pedestrian(p:T.Group,side:number,walk:boolean,low:boolean) {
  const head=group(p,'Pedestrian phase',-side*.221,2.507,0,-side*halfPi)
  box(head,black,0,0,0,.411,.479,.244,low?0:.033)
  box(head,m.dark,0,.23,.052,.411,.027,.277)
  box(head,m.iron,0,0,-.143,.088,.373,.127)
  if(!low) {
    box(head,m.iron,0,0,.126,.382,.448,.016)
    box(head,black,0,0,.14,.36,.425,.016)
    for(const s of [-1,1]) {
      box(head,black,.194*s,.095,.152,.019,.267,.142)
      box(head,m.brass,0,.209*s,-.152,.036,.025,.137)
    }
  }
  const lit=phase(walk,low)
  disc(head,lit,walk?.034:0,.122,.15,.038,.007,low?7:13)
  const line=(path:number[][],w=.03)=>stroke(head,lit,.157,w,path)
  if(walk) {
    line([[-.095,.019],[-.043,.064],[.021,.066],[.058,.014],[.102,-.006]])
    line([[.019,.074],[-.018,-.036]],.054)
    line([[-.015,-.014],[-.039,-.074],[-.107,-.143]],.037)
    line([[-.017,-.016],[.044,-.065],[.06,-.152]],.037)
  } else {
    line([[0,.073],[0,-.046]],.064)
    for(const s of [-1,1]) {
      line([[s*.021,.049],[s*.067,.038],[s*.081,-.045]])
      line([[s*.026,-.032],[s*.026,-.151]])
    }
  }
  const button=group(p,'Crossing call',0,1.068,-.127,PI)
  box(button,yellow,0,0,0,.167,.314,.126,low?0:.031)
  if(low)return
  box(button,black,0,0,.061,.143,.286,.031,.014)
  arrow(button,white,0,.082,.079,.109,side)
  disc(button,m.steel,0,-.037,.079,.056,.027)
  disc(button,yellow,0,-.037,.091,.039,.021)
  for(let j=0;j<4;j++) disc(button,white,-.024+j*.016,-.117,.078,.005,.006,5)
}

function visor(g:T.Group,y:number,r:number) {
  const pos=[],idx=[]
  for(let j=0;j<=12;j++) {
    const a=(j/12-.5)*3.432
    const x=r*sin(a), dy=r*cos(a), k=pos.length/3
    pos.push(x,y+dy,.17,x*1.013,y+dy*1.013,.262+.124*cos(a))
    if(j) idx.push(k-2,k-1,k,k,k-1,k+1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  mesh(g,louver,geo)
}

function signalHead(g:T.Group,x:number,y:number,scale:number,go:boolean,low:boolean) {
  const p=group(g,'Three aspect head',x,y,.167)
  p.scale.setScalar(scale)
  box(p,m.dark,0,0,0,.431,1.193,.294,low?0:.054)
  box(p,yellow,0,0,.123,.492,1.238,.051)
  box(p,black,0,0,.151,.452,1.197,.024)
  if(!low) {
    box(p,m.iron,0,0,-.157,.144,1.084,.039)
    // Three service doors, each with its own hinge and latch.
    for(const y of [-.377,0,.377]) {
      box(p,black,0,y,-.155,.347,.348,.027)
      for(const s of [-1,1]) {
        cyl(p,m.steel,-.169,y+.098*s,-.169,.012,.067,.012,6)
        box(p,m.iron,.158,y+.106*s,-.17,.061,.028,.021)
      }
    }
    for(const s of [-1,1]) {
      box(p,m.iron,0,s*.377,.164,.401,.018,.013)
      for(const k of [-1,1]) disc(p,m.steel,.191*k,s*.563,.164,.01,.009,6)
    }
  }
  for(let i=0;i<3;i++) {
    const y=(i-1)*.377
    const on=(go&&i===0)||(!go&&i===2)
    const mat=on?phase(go,low):dormant[i]
    disc(p,mat,0,y,.182,.142,.034,low?8:20)
    if(low) {
      box(p,black,0,y+.15,.218,.304,.021,.158)
    } else {
      disc(p,m.iron,0,y,.171,.167,.014,18)
      visor(p,y,.161)
      if(on) {
        for(let j=-2;j<=2;j++) {
          const w=2*Math.sqrt(.137**2-(j*.045)**2)
          box(p,dormant[i],0,y+.045*j,.199,w,.003,.004)
        }
      }
    }
  }
}

function mast(g:T.Group,go:boolean,low:boolean) {
  const pole=group(g,'Cantilever',3.99,.25,7.42)
  foundation(pole,6.082,low,true)
  beam(pole,m.dark,[0,5.762,0],[-1.642,6.018,0],.078,.069,low?6:12)
  beam(pole,m.dark,[-1.626,6.015,0],[-2.586,6.015,0],.069,.061,low?6:12)
  beam(pole,m.dark,[-2.209,6.009,0],[-2.209,5.391,0],.043,.043,low?6:10)
  if(!low) {
    beam(pole,m.dark,[0,5.067,0],[-1.396,5.964,0],.034,.028)
    for(const y of [5.074,5.764]) cyl(pole,m.brass,0,y,0,.092,.113,.092,14)
    for(const x of [-1.87,-2.478]) beam(pole,m.brass,[x,6.015,0],[x+.032,6.015,0],.076,.076,12)
  }
  signalHead(pole,-2.209,5.301,1,go,low)
  signalHead(pole,0,3.327,.8,go,low)
  pedestrian(pole,1,!go,low)
  blade(pole,go,low)
}

// A pair of street plates set in a custom monoline alphabet.
const glyph:Record<string,number[][][]>={
  S:[[[.316,.379],[.207,.5],[-.214,.5],[-.33,.374],[-.33,.153],[-.218,.038],
    [.202,-.038],[.33,-.158],[.33,-.359],[.191,-.5],[-.195,-.5],[-.331,-.38]]],
  O:[[[-.344,.31],[-.183,.5],[.183,.5],[.344,.31],[.344,-.308],[.183,-.5],
    [-.183,-.5],[-.344,-.308],[-.344,.31]]],
  L:[[[-.287,.5],[-.287,-.5],[.307,-.5]]],
  M:[[[-.396,-.5],[-.396,.371],[0,-.143],[.396,.371],[.396,-.5]]],
  A:[[[-.38,-.5],[0,.394],[.38,-.5]],[[-.286,-.183],[.286,-.183]]],
  R:[[[-.313,-.5],[-.313,.5],[.181,.5],[.33,.36],[.33,.106],
    [.19,-.033],[-.312,-.033]],[[.021,-.033],[.371,-.5]]],
  3:[[[-.319,.386],[-.14,.5],[.153,.5],[.301,.379],[.301,.157],[.143,.023],
    [-.064,.023]],[[.14,.023],[.317,-.103],[.317,-.36],[.155,-.5],[-.141,-.5],[-.317,-.386]]]
}

function lettering(g:T.Group,z:number,text:string,size:number,material:T.Material) {
  for(let i=0;i<text.length;i++) for(const path of glyph[text[i]]) {
    stroke(g,material,z,.143*size,path.map(([x,y])=>[size*(x+i-(text.length-1)*.5),size*y]))
  }
}

function blade(p:T.Group,go:boolean,low:boolean) {
  // Approach from the east or west → cross street MAR.
  const b=group(p,'Enamel blade',0,4.39,.132)
  box(b,m.iron,0,0,-.045,1.71,.5,.068,low?0:.032)
  box(b,white,0,0,-.008,1.662,.459,.017)
  box(b,teal,0,0,.006,1.619,.421,.016)
  lettering(b,.019,go?'MAR':'SOL',.278,white)
  arrow(b,white,.597,0,.02,.242,1)
  if(low)return
  disc(b,yellow,-.612,0,.022,.064,.009,16)
  for(let j=0;j<8;j++) {
    const a=j*PI/4
    stroke(b,yellow,.024,.016,[[sin(a)*.084-.612,cos(a)*.084],[sin(a)*.133-.612,cos(a)*.133]])
  }
  for(const x of [-.579,.579]) box(b,m.dark,x,0,-.094,.043,.413,.036)
  for(const y of [-.103,.103]) box(b,m.dark,0,y,-.1,.323,.041,.069)
}

function streetlight(p:T.Group,side:number,low:boolean) {
  const head=group(p,'Sol lantern',0,0,0,-side*halfPi)
  if(low) {
    beam(head,m.dark,[0,4.743,0],[0,5.341,.561],.062,.046,6)
    box(head,m.dark,0,5.34,1.072,.132,.091,1.098)
    box(head,m.dark,0,5.31,1.689,.421,.187,.957)
    box(head,m.diffuser,0,5.206,1.718,.323,.036,.812)
    return
  }
  // Continuous tubular swan neck with a second tension strut.
  const path=new T.CatmullRomCurve3([[0,4.644,0],[0,5.081,.157],[0,5.318,.489],
    [0,5.341,.874],[0,5.341,1.366]].map(pt=>new T.Vector3(...pt)))
  mesh(head,m.dark,new T.TubeGeometry(path,13,.053,9,false))
  beam(head,m.brass,[0,4.523,0],[0,5.338,.972],.027,.019)
  beam(head,m.brass,[0,5.341,1.067],[0,5.341,1.144],.067,.067,12)
  const lamp=group(head,'Prismatic lamp',0,5.303,1.66)
  box(lamp,m.dark,0,0,0,.428,.176,1.022,.079)
  box(lamp,m.iron,0,-.079,.034,.376,.047,.866,.022)
  box(lamp,m.diffuser,0,-.104,.034,.313,.021,.808)
  for(const x of [-.099,0,.099]) box(lamp,m.brass,x,-.116,.034,.013,.014,.807)
  for(let i=-3;i<=3;i++) {
    box(lamp,m.dark,i*.042,.091,0,.016,.017,.58)
    box(lamp,m.dark,0,-.116,i*.104+.034,.307,.011,.011)
  }
}

function speedLimit(p:T.Group,low:boolean) {
  const s=group(p,'Thirty',-.461,2.711,.081)
  box(s,m.dark,.248,0,-.061,.602,.049,.043)
  disc(s,m.iron,0,0,-.023,.401,.039,low?12:28)
  disc(s,red,0,0,.004,.397,.023,low?12:28)
  disc(s,white,0,0,.019,.331,.009,low?12:28)
  lettering(s,.031,'3O',.294,black)
  if(!low)for(const y of [-.283,.283]) disc(s,m.iron,0,y,.029,.009,.008,6)
}

function controller(g:T.Group,low:boolean) {
  // Single service enclosure on the southeast footway, set behind the kerb.
  const p=group(g,'Signal cabinet',4.008,.25,9.947,halfPi)
  box(p,m.stone,0,.092,0,.853,.184,.522,low?0:.027)
  box(p,teal,0,.733,0,.771,1.124,.447,low?0:.033)
  box(p,m.dark,0,1.299,0,.823,.044,.491,low?0:.018)
  if(low)return
  box(p,m.iron,0,.741,.222,.701,1.01,.027)
  box(p,teal,0,.741,.239,.678,.991,.013)
  for(let j=0;j<8;j++) box(p,m.dark,0,.316+j*.025,.251,.515,.013,.023)
  for(const y of [.334,1.167]) cyl(p,m.steel,-.338,y,.248,.011,.098,.011,8)
  box(p,m.dark,.269,.787,.254,.068,.201,.024,.009)
  box(p,m.steel,.269,.79,.268,.023,.104,.014)
  face(p,yellow,[[0,1.069,.248],[-.101,.889,.248],[.101,.889,.248]],[0,0,1])
  stroke(p,black,.25,.014,[[.013,1.013],[-.022,.956],[.021,.956],[-.009,.911]])
  for(let i=0;i<5;i++) {
    const x=(i-2)*.13
    box(p,m.iron,x,.781,-.227,.072,.134,.017)
    box(p,m.dark,x,.781,-.239,.051,.113,.013)
  }
}

export function signals(root:T.Group,low=false) {
  const control=group(root,'Signal phase • Avenida del Sol')
  const lights=group(root,'Lighting and street signs')
  controller(control,low)
  for(const [label,end,yaw,eastWest] of radial) {
    const stopLine=group(control,label,0,0,0,yaw)
    const arm=group(lights,label,0,0,0,yaw)
    mast(stopLine,eastWest,low)
    const crossing=group(arm,'Near side lantern',-3.99,.25,7.42)
    foundation(crossing,4.813,low)
    streetlight(crossing,-1,low)
    pedestrian(crossing,-1,!eastWest,low)
    const approach=group(arm,'Approach lantern',3.99,.25,end-3.17)
    foundation(approach,4.813,low)
    streetlight(approach,1,low)
    speedLimit(approach,low)
  }
}
