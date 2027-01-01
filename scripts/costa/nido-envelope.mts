import type {Definition,Builder} from "../../sdk/shared/types.mjs"
import type {Detail as CostaDetail} from '../../sdk/shared/types.mjs'
import type {Object3D as CostaObject3D,Group as CostaGroup} from 'three'
import {display} from './nido-display.mjs'
// Nido. Floor level zero, north at -Z. Wall elements use the aperture
// centreline as datum and their nominal widths include the frame.
import * as T from 'three'
import {group,mesh,box,cyl,beam,lathe,globe,artwork,books,vase,pi,m} from './villa-kit.mjs'
import {finish} from './street-kit.mjs'
const plaster=finish('Honey plaster',0xf3dfc4,.79,0,'concrete')
const milk=finish('Veined ivory onyx',0xffefd3,.34,0,'onyx')
const flint=finish('Blue burnished tile',0x34777b,.27,0,'fired')
const cotto=finish('Sun fired clay',0xd28357,.74,0,'fired')
const dune=finish('Dune oak',0xd6ac7d,.53,0,'oak')
const sand=finish('Pearl oak',0xe0ba90,.52,0,'oak')
const chalk=finish('Porous chalk',0xe8d3b1,.79,0,'stone')
const reeds=finish('Sage blades',0x61774a,.68,0,null,{side:T.DoubleSide})
const frost=finish('Etched satin',0xa1c0bd,.46,.03,null,{side:T.DoubleSide,transparent:true,opacity:.66,depthWrite:false})

// A surface-mounted sliding door, open by default. The leading stile
// clears a 1.02 m doorway. The guide remains fixed in the header.
function slider(root:CostaGroup,lite:CostaDetail=false){
  const frame=group(root,'Door lining')
  for(const s of [-1,1]){
    box(frame,m.walnut,s*.548,1.155,0,.044,2.31,.185)
    for(const t of [-1,1])box(frame,m.oak,s*.563,1.166,t*.095,.073,2.332,.023)
  }
  box(frame,m.oak,0,2.279,0,1.051,.062,.18)
  box(frame,m.frame,-.568,2.341,.144,2.348,.067,.074)
  box(frame,m.brass,-.568,2.343,.188,2.348,.018,.015)
  const leaf=group(root,'Reeded_leaf',-1.152,0,.145)
  box(leaf,m.walnut,0,1.154,0,1.158,2.27,.045,lite?0:.008)
  for(const s of [-1,1]){
    box(leaf,dune,0,1.154,s*.026,1.128,2.219,.012)
    box(leaf,m.brass,.458,1.087,s*.041,.064,.309,.019)
    box(leaf,m.dark,.458,1.087,s*.052,.035,.255,.01)
  }
  for(let i=0;i<(lite?9:21);i++)box(leaf,m.oak,-.533+i*(lite?.064:.026),1.155,.043,lite?.039:.016,2.217,.024,lite?0:.006)
  for(const s of [-1,1])box(leaf,m.frame,s*.392,2.294,0,.039,.089,.024)
}
function sash(root:CostaGroup,lite:CostaDetail=false){
  const frame=group(root,'Awning frame')
  for(const s of [-1,1]){
    box(frame,m.walnut,s*.875,.655,0,.05,1.31,.187)
    box(frame,m.frame,0,.65+s*.626,0,1.7,.048,.17)
  }
  box(frame,milk,0,.02,.018,1.8,.04,.277)
  const glass=group(root,'Awning_light',0,1.25,0)
  for(const s of [-1,1]){
    box(glass,m.frame,.827*s,-.592,0,.038,1.184,.062)
    box(glass,m.frame,0,-.592+s*.57,0,1.629,.044,.062)
    box(glass,m.brass,.824*s,-.088,.038,.022,.14,.019)
  }
  box(glass,frost,0,-.59,0,1.62,1.116,.021)
  box(glass,m.brass,0,-1.158,.046,.185,.021,.033)
  if(!lite)for(let i=0;i<53;i++)cyl(glass,frost,(i-26)*.03,-.593,.012,.009,1.095,.009,6)
}
// Three-track veranda frame. Panels stack over the two outer lights.
// The centre stays clear in both the Stage structure and the baked asset.
function veranda(root:CostaGroup,lite:CostaDetail=false){
  const trim=group(root,'Recessed track')
  for(const s of [-1,1]){
    box(trim,dune,s*1.775,1.365,0,.05,2.73,.188)
    box(trim,m.frame,s*1.738,1.361,0,.029,2.722,.18)
  }
  box(trim,m.oak,0,2.693,0,3.5,.074,.197)
  for(const z of [-.063,0,.063]){
    box(trim,m.brass,0,.004,z,3.5,.008,.013)
    box(trim,m.frame,0,2.638,z,3.5,.036,.043)
  }
  for(const i of [-1,1]){
    const pane=group(root,i===1?'East_panel':'West_panel',i*1.166,0,0)
    for(const s of [-1,1]){
      box(pane,m.frame,s*.556,1.315,0,.038,2.609,.059)
      box(pane,m.oak,0,1.316+s*1.274,0,1.081,.061,.059)
      box(pane,m.brass,-.521*i,1.134+.148*s,.045,.02,.021,.073)
    }
    box(pane,m.glass,0,1.328,0,1.084,2.498,.014)
    cyl(pane,m.brass,-.521*i,1.134,.08,.012,.35,.012,10)
    box(pane,dune,.505*i,1.315,-.067,.05,2.59,.054)
    if(!lite)for(let k=0;k<3;k++)box(pane,m.brass,.556*i,.39+k*.96,.029,.026,.078,.018)
  }
}
// 1.8 x 2.8 m extruded breeze blocks. Each ceramic has a through-opening.
function screen(root:CostaGroup,lite:CostaDetail=false){
  const g=group(root,'Terracotta lattice')
  const radius=.133
  const section=new T.Shape()
  section.moveTo(-.148,-.148)
  for(const [x,y] of [[.148,-.148],[.148,.148],[-.148,.148]] as const)section.lineTo(x,y)
  section.closePath()
  const hole=new T.Path()
  hole.absarc(0,0,radius,0,2*pi,true)
  section.holes.push(hole)
  const geo=new T.ExtrudeGeometry(section,{depth:.124,bevelEnabled:false,curveSegments:lite?4:9})
  for(let j=0;j<9;j++)for(let i=0;i<6;i++){
    const x=(i-2.5)*.3,y=.2+j*.3
    mesh(g,(i+j)%3?cotto:m.travertine,geo,x,y,-.062)
    box(g,cotto,x,y,0,.26,.026,.112).rotation.z=(i+j)%2?pi/4:-pi/4
  }
  for(const y of [.025,2.775])box(g,m.stone,0,y,0,1.8,.05,.179)
}
function rail(root:CostaGroup,lite:CostaDetail=false){
  const g=group(root,'Bronze guard')
  for(const x of [-.912,0,.912]) {
    box(g,m.frame,x,.547,0,.042,1.094,.056)
    box(g,m.brass,x,.033,0,.086,.066,.086)
  }
  for(const y of [.09,1.052])box(g,m.frame,0,y,0,1.9,.034,.042)
  box(g,m.oak,0,1.097,0,1.9,.06,.082,lite?0:.012)
  for(let i=-8;i<=8;i++)if(i)box(g,m.frame,i*.101,.568,0,.014,.956,.024)
  const trough=group(root,'Folded planter',0,0,.17)
  box(trough,m.art,0,.547,0,1.714,.31,.252,lite?0:.024)
  box(trough,m.dark,0,.704,0,1.663,.011,.208)
  box(trough,m.brass,0,.668,.128,1.695,.02,.008)
  for(const x of [-.712,.712]){
    box(trough,m.frame,x,.381,-.049,.031,.034,.357)
    box(trough,m.frame,x,.485,-.172,.031,.211,.035)
  }
  for(let i=0;i<9;i++){
    const x=(i-4)*.178
    for(let j=0;j<(lite?6:16);j++){
      const a=j*2.4+i*1.524,h=.128+.24*Math.sin(i*2+j*.54)**2
      const w=.044+.021*Math.cos(j*.71)
      const leaf=new T.BufferGeometry()
      leaf.setAttribute('position',new T.Float32BufferAttribute([
        0,0,0, .055,h*.53,-w, .079,h*.62,0, .055,h*.53,w, .154,h,0,
      ],3))
      leaf.setIndex([0,1,2,0,2,3,1,4,2,2,4,3])
      leaf.computeVertexNormals()
      mesh(trough,j%2?reeds:m.sage,leaf,x,.705,.016*Math.sin(i)).rotation.y=a
    }
  }
}

function deck(g:CostaObject3D,lite:CostaDetail=false){
  box(g,m.shell,0,-.163,.928,11.4,.26,10.436)
  // Stagger the joints without protruding past the rectangular edge.
  if(lite)box(g,dune,0,-.0165,0,11.32,.033,8.34)
  else for(let i=0;i<33;i++){
    const z=(i-16)*.251
    let x=-5.58
    for(let j=0;x<5.58-.001;j++){
      const width=Math.min(5.58-x,j?1.86:1.86-.62*(i%3))
      box(g,(i*7+j)%5===0?sand:dune,x+width/2,-.0165,z,width-.002,.033,.2495)
      x+=width
    }
  }
  for(let i=0;i<19;i++)for(let j=0;j<4;j++)
    box(g,m.travertine,(i-9)*.6,-.022,4.39+.5*j,.595,.03,.495)
  // Bathroom floor covers the floorboards by 6 mm and sits flush with the sill.
  for(let i=0;i<9;i++)for(let j=0;j<7;j++)
    box(g,milk,1.25+.5*i,.003,-3.86+.5*j,.497,.006,.497)
}
function divider(g:CostaObject3D){
  // Door openings are 1.14 wide, measured before the oak linings.
  for(const [a,b] of [[-4.11,-2.63],[-1.49,1.02],[2.16,4.11]] as const){
    box(g,m.wall,.9,1.415,(a+b)/2,.18,2.83,b-a)
    for(const x of [.799,1.001])box(g,m.oak,x,.046,(a+b)/2,.022,.092,b-a)
  }
  for(const z of [-2.06,1.59])box(g,m.wall,.9,2.57,z,.18,.52,1.14)
  box(g,m.wall,3.25,1.415,-.51,4.52,2.83,.18)
  box(g,m.walnut,3.25,.043,-.406,4.52,.086,.026)
}
function entry(g:CostaObject3D,lite:CostaDetail=false){
  box(g,m.wall,-2.942,1.415,-4.2,5.496,2.83,.18)
  box(g,m.wall,3.195,1.415,-4.2,4.99,2.83,.18)
  box(g,m.wall,.253,2.58,-4.2,.894,.5,.18)
  box(g,m.walnut,.253,1.164,-4.197,.894,2.328,.074)
  box(g,m.timber,.253,1.155,-4.153,.833,2.255,.026)
  for(const x of [-.184,.69])box(g,m.frame,x,1.163,-4.128,.028,2.326,.068)
  box(g,m.brass,.557,1.084,-4.13,.068,.256,.033)
  beam(g,m.brass,[.557,1.148,-4.116],[.557,1.148,-4.052],.016)
  beam(g,m.brass,[.557,1.148,-4.052],[.421,1.148,-4.052],.013)
  if(!lite)for(let i=0;i<6;i++)box(g,m.walnut,.267,.254+i*.354,-4.138,.785,.007,.007)
}
function shell(root:CostaGroup,lite:CostaDetail=false){
  deck(group(root,'Staggered oak and marble'),lite)
  const g=group(root,'Envelope')
  entry(g,lite)
  divider(g)
  // Clerestory in spa, three-panel bays on both sides of the loggia.
  box(g,plaster,-5.6,1.415,0,.18,2.83,8.22)
  box(g,m.oak,-5.493,.05,0,.034,.1,8.22)
  box(g,plaster,5.6,1.415,1.325,.18,2.83,5.57)
  box(g,plaster,5.6,1.415,-3.685,.18,2.83,.85)
  box(g,plaster,5.6,.595,-2.36,.18,1.19,1.8)
  box(g,plaster,5.6,2.665,-2.36,.18,.33,1.8)
  for(const [a,b] of [[-5.69,-4.4],[-.8,1.35],[4.95,5.69]] as const){
    box(g,m.wall,(a+b)/2,1.415,4.2,b-a,2.83,.18)
    box(g,chalk,(a+b)/2,.239,4.301,b-a,.478,.022)
    for(let x=a+.055;x<b-.03;x+=lite?.168:.081)
      box(g,m.timber,x,1.644,4.328,lite?.076:.036,2.31,.074)
  }
  for(const x of [-2.6,3.15])box(g,m.wall,x,2.78,4.2,3.6,.1,.18)
  for(const x of [-5.566,5.566])box(g,chalk,x,1.415,6.005,.206,2.83,.202)
  box(g,chalk,0,2.924,5.21,11.382,.188,1.95)
  for(let i=0;i<19;i++)box(g,m.oak,(i-9)*.582,2.812,5.161,.563,.036,1.829)
  // Ribbed acoustic wall in sleeping area. Art is shallow ceramic relief.
  box(g,m.oak,5.488,1.348,1.865,.044,2.696,4.097)
  for(let i=0;i<(lite?38:76);i++)box(g,i%4?dune:sand,5.45,1.348,-.153+i*(lite?.108:.054),.042,2.696,lite?.082:.041)
  box(g,m.lamp,5.45,2.706,1.865,.051,.018,4.09)
  const mural=group(g,'Arc triptych',-5.476,1.716,1.8,pi/2)
  for(const i of [-1,0,1]){
    const panel=group(mural,'Layer',i*.689,0,0)
    box(panel,m.brass,0,0,0,.655,1.168,.035)
    box(panel,i?m.linen:m.art,0,0,.022,.624,1.135,.015)
    const tone=[m.clay,m.umber,m.art][i+1]
    cyl(panel,tone,0,.254-.139*(i+1),.034,.242,.009,.242,36).rotation.x=pi/2
    for(let j=0;j<9;j++){
      const h=.182+.17*Math.sin(.38*j+i)+.2
      box(panel,j%2?m.brass:tone,(j-4)*.063,-.531+h/2,.047,.043,h,.012)
    }
  }
  const head=group(g,'Headboard wall',5.414,1.836,1.9,-pi/2)
  artwork(head,0,0,0,1.373,.797,1)
  const spa=group(g,'Pool tile dado')
  if(lite)box(spa,flint,3.245,1.39,-4.093,4.49,2.78,.03)
  else for(let x=0;x<32;x++)for(let y=0;y<10;y++)
    box(spa,(x+2*y)%7?flint:m.art,1.075+x*.14,.146+.278*y,-4.093,.137,.275,.03)
  for(let i=0;i<5;i++)box(g,milk,-2.49+.602*(i-2),1.551,-4.095,.599,1.468,.029)
  const ceil=group(root,'Roof and lighting')
  box(ceil,m.wall,0,2.914,-.048,11.394,.168,8.49)
  for(const [x,z] of [[-4.78,-2.99],[-3.08,-2.99],[-1.38,-2.99],[-.02,-2.06],[-.02,1.59],
    [1.86,-3.09],[4.33,-3.09],[1.98,.78],[4.553,.78],[-4.34,.34],[-1.78,.34],[-4.34,3.32],[-1.78,3.32]] as const){
    cyl(ceil,m.frame,x,2.815,z,.07,.031,.07,12)
    cyl(ceil,m.lamp,x,2.792,z,.053,.016,.053,12)
  }
  for(const [x,z,h,r] of [[-2.94,-1.204,.873,.227],[-2.557,-1.237,.650,.141],[-3.276,-1.074,.575,.13]] as const){
    cyl(ceil,m.frame,x,2.811,z,.062,.038)
    cyl(ceil,m.brass,x,2.82-h/2,z,.007,h,.007,6)
    cyl(ceil,m.brass,x,2.82-h,z,r*.33,.094,r*.33,12)
    globe(ceil,x,2.80-h-r,z,r)
  }
}

function tables(root:CostaGroup,lite:CostaDetail=false){
  const g=group(root,'Woven border')
  box(g,m.linen,0,.008,0,2.316,.016,2.838,.007)
  for(const s of [-1,1]){
    for(let i=0;i<3;i++){
      box(g,i?m.canvas:m.blue,s*(1.09-i*.033),.017,0,.013,.002,2.761)
      box(g,i?m.canvas:m.blue,0,.017,s*(1.363-i*.033),2.175,.002,.013)
    }
    if(!lite)for(let i=-36;i<=36;i++)
      box(g,m.wool,i*.031,.008,s*1.447,.018,.009,.06)
  }
  const stones=group(root,'Travertine and oak')
  for(const [x,z,r,h,mat] of [[.105,.284,.56,.362,milk],[-.173,-.558,.37,.476,m.oak]] as const){
    const n=lite?18:40
    lathe(stones,m.walnut,x,.018,z,[[0,0],[r*.585,0],[r*.585,h-.021],[0,h-.021]],n)
    for(let j=0;j<n;j++){
      const a=j*2*pi/n
      box(stones,m.timber,x+Math.sin(a)*r*.595,h/2+.011,z+Math.cos(a)*r*.595,r*3.23/n,h-.035,.027).rotation.y=a
    }
    lathe(stones,mat,x,h,z,[[0,0],[r-.013,0],[r,.016],[r,.058],[r-.012,.067],[0,.067]],n)
  }
  books(stones,.17,.429,.152,2,.624)
  vase(stones,-.173,.543,-.558,m.art,.876,lite?1:4)
  const cup=group(stones,'Espresso',-.096,.429,.47)
  cyl(cup,m.bone,0,.008,0,.084,.016,.093,18)
  cyl(cup,m.bone,0,.063,0,.041,.096,.052)
  cyl(cup,m.dark,0,.108,0,.047,.009)
  mesh(cup,m.bone,new T.TorusGeometry(.025,.007,6,14),.052,.067,0)
}
function bedside(root:CostaGroup,lite:CostaDetail=false){
  const g=group(root,'Tambour night table')
  cyl(g,m.frame,0,.042,0,.195,.084,.195,18)
  cyl(g,m.oak,0,.248,0,.239,.356,.239,24)
  const n=lite?18:40
  for(let i=0;i<n;i++){
    const a=i*2*pi/n
    box(g,dune,.238*Math.sin(a),.245,.238*Math.cos(a),1.262/n,.335,.022).rotation.y=a
  }
  cyl(g,m.brass,0,.422,0,.24,.014,.24,n)
  cyl(g,milk,0,.451,0,.266,.044,.261,n)
  books(g,-.068,.473,.07,2,.1)
  const pendant=group(root,'Suspended opal')
  cyl(pendant,m.frame,0,2.786,0,.076,.028,.076,16)
  cyl(pendant,m.brass,0,2.113,0,.006,1.32,.006,6)
  cyl(pendant,m.brass,0,1.42,0,.032,.16,.032,12)
  globe(pendant,0,1.221,0,.163)
  mesh(pendant,m.brass,new T.TorusGeometry(.254,.009,6,32),0,1.199,0)
}
const shellParts:[string,string,string,Builder][] =[
  ['shell','Nido · apartment shell','Buildings',shell],
  ['slider','Senda · reeded sliding door','Architecture',slider],
  ['sash','Brisa · fluted awning window','Architecture',sash],
  ['veranda','Solana · loggia opening','Architecture',veranda],
  ['screen','Disco · ceramic breeze blocks','Architecture',screen],
  ['rail','Huerto · planted balustrade','Landscape',rail],
  ['display','Veta · sideboard and gallery shelves','Furniture',display],
  ['tables','Islas · nesting tables and rug','Furniture',tables],
  ['bedside','Órbita · nightstand and opal pendant','Furniture',bedside],
]
export const nidoEnvelope:Definition[]=shellParts.map(([id,...rest])=>['costa-nido-'+id,...rest,{height:0}])
