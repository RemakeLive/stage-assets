// Alto · glulam portal frame, warm roof and folded metal rainwater goods.
// Datum is the finished floor. X measures across the gable, +Z faces the valley.
import {group,box,cyl,m,pi} from './villa-kit.mjs'
import {finish} from './street-kit.mjs'
import {drainage} from './alto-roof-water.mjs'

const smoked=finish('Smoked cedar',0x9b5e38,.53,0,'oak')
const sapwood=finish('Smoked cedar lamina',0xa56640,.56,0,'oak')
const honey=finish('Amber cedar soffit',0xd9a570,.57,0,'oak')
const heart=finish('Quarter sawn cedar',0xcd9461,.59,0,'oak')
const iron=finish('Blackened cleat',0x3b3732,.42,.49)
const slate=finish('Charcoal zinc',0x42474b,.47,.47)
const weld=finish('Folded seam',0x52585a,.39,.53)
const ridge=1.5
const eave=8.25
const rear=-5.35, front=5.7, span=front-rear, mid=(front+rear)/2
export const soffit=x=>5.5-Math.abs(x-ridge)*2.26/(x<ridge?8.4:5.4)

// Change only the height of each end of the prism. Both halves retain
// vertical, mating mitres at the ridge and square plumb cuts at the eaves.
function pitched(g,material,x0,x1,base,height,z,depth){
  const x=(x0+x1)/2, datum=soffit(x)
  const b=box(g,material,x,datum+base+height/2,z,Math.abs(x0-x1),height,depth)
  const p=b.geometry.attributes.position
  for(let i=0;i<p.count;i++){
    const px=x+p.getX(i)
    p.setY(i,p.getY(i)+soffit(px)-datum)
  }
  b.geometry.computeVertexNormals()
  return b
}

function frame(root,lite=false){
  const timber=group(root,'Cedar posts and ring beams')
  const shoes=group(root,'Post shoes and girder cleats')
  for(const s of [-1,1]){
    const z=s*3.9
    for(const x of [-6.9,s<0?-4:-3,ridge,6.9]){
      box(timber,smoked,x,1.528,z,.202,2.944,.202,lite?0:.003)
      box(shoes,iron,x,.028,z,.217,.056,.217)
      if(lite)continue
      // A saddle protects the post end from splash. Two flanges and
      // socket bolts secure the cross-head above the timber shoulders.
      const corner=Math.abs(x)>6
      for(const side of [-1,1]){
        if(corner&&side!==s)continue
        box(shoes,iron,x,.106,z+side*.106,.168,.105,.012)
        box(shoes,iron,x,2.988,z+side*.108,.104,.296,.012)
        box(shoes,iron,x,3.119,z+side*.109,corner?.163:.335,.106,.012)
        for(const [dx,y] of [[0,.107],[0,2.896],[-.122,3.119],[.122,3.119]]){
          cyl(shoes,m.brass,x+(corner?dx*.4:dx),y,z+side*.121,.016,.014,.016,6).rotation.x=pi/2
        }
      }
    }
    box(timber,smoked,ridge,4.37,z,.16,2.26,.16)
    box(shoes,iron,ridge,3.285,z,.177,.09,.177)
    const layers=lite?1:5
    for(let i=0;i<layers;i++){
      box(timber,i%2?sapwood:smoked,0,3+(i+.5)*.24/layers,z,14.01,.24/layers,.206)
    }
    box(timber,smoked,s*6.9,3.12,0,.202,.24,7.594)
  }
}

function lining(g,lights,side,lite){
  const edge=eave*side
  // 1.2 m nominal framing bays. The last two exposed rafters double as
  // bargeboards. Splayed downlights follow the ceiling normal.
  const bays=9, rafter=.135, step=(span-rafter)/bays
  const angle=Math.atan((soffit(edge)-5.5)/(edge-ridge))
  pitched(g,lite?honey:m.walnut,ridge,edge-side*.012,.048,.202,mid,span-.04)
  for(let i=0;i<=bays;i++){
    const z=rear+rafter/2+i*step
    pitched(g,smoked,ridge,edge,0,.24,z,rafter)
    if(i===bays)continue
    pitched(g,smoked,ridge,ridge+side*.08,0,.053,z+step/2,step-rafter)
    if(lite)continue
    const boards=6, width=(step-rafter)/boards
    for(let b=0;b<boards;b++){
      const pz=z+rafter/2+(b+.5)*width
      // Slip joints stagger across adjacent rows.
      const cuts=side<0?3:2
      for(let c=0;c<cuts;c++){
        const seam=k=>k===0?ridge+side*.08:k===cuts?edge:ridge+(edge-ridge)*(k/cuts+((i+b+k)%3-1)*.046)
        pitched(g,(i+c+b)%3?honey:heart,seam(c)+side*.003,seam(c+1)-side*.003,.022,.03,pz,width-.005)
      }
    }
  }
  for(const x of side<0?[-5.78,-3.5,-1.22,.92]:[2.94,5.51]){
    for(const z of [-4.695,4.962]){
      const fitting=group(lights,'Downlight',x,soffit(x)+(lite?.048:.022),z)
      fitting.rotation.z=angle
      cyl(fitting,iron,0,-.024,0,.107,.052,.107,lite?6:16)
      cyl(fitting,m.lamp,0,-.054,0,.072,.008,.072,lite?6:16)
      if(!lite)cyl(fitting,m.brass,0,-.050,0,.092,.007,.092,16)
    }
  }
}

function standingSeam(g,side,lite){
  const edge=eave*side, joint=span/24
  // Drip lip at the low end. Seams run down both pitches, never across
  // the falling water. The pan continues over the eaves into the trough.
  pitched(g,slate,ridge,edge+side*.043,.249,.031,mid,span)
  pitched(g,weld,edge+side*.037,edge+side*.046,.221,.056,mid,span)
  for(let i=0;i<=24;i++){
    const z=rear+i*joint
    pitched(g,weld,ridge,edge+side*.034,.279,.042,z,lite?.025:.013)
    if(!lite)pitched(g,slate,ridge,edge+side*.034,.316,.014,z,.029)
  }
  // Turn the verge flashing down over the bargeboard, exposing the cedar.
  for(const s of [-1,1]){
    const z=s>0?front:rear
    pitched(g,slate,ridge,edge,.164,.164,z+s*.015,.041)
    if(!lite)pitched(g,weld,ridge,edge,.158,.02,z+s*.023,.046)
  }
  // Cleats join the bargeboard halves across the ridge mitre.
  if(!lite)for(const end of [-1,1]){
    const z=end>0?front:rear
    pitched(g,iron,ridge,ridge+side*.292,.023,.104,z+end*.007,.015)
    for(const distance of [.068,.217]){
      const x=ridge+side*distance
      cyl(g,m.brass,x,soffit(x)+.074,z+end*.022,.016,.016,.016,6).rotation.x=pi/2
    }
  }
  // A dark insect mesh upstand under a vented, overhanging weather cap.
  pitched(g,iron,ridge,ridge+side*.202,.279,.101,mid,span+.068)
  pitched(g,weld,ridge,ridge+side*.306,.377,lite?.036:.026,mid,span+.111)
  pitched(g,weld,ridge+side*.29,ridge+side*.308,.346,.047,mid,span+.111)
  if(!lite)for(let i=0;i<12;i++){
    const z=rear+i*2*joint+.025
    pitched(g,slate,ridge,ridge+side*.308,.402,.011,z,.031)
  }
}

function roof(root,lite=false){
  const timber=group(root,'Laminated rafters and cedar lining')
  const lights=group(root,'Eave downlights')
  const zinc=group(root,'Zinc pans and ventilated ridge')
  for(const s of [-1,1]){
    lining(timber,lights,s,lite)
    standingSeam(zinc,s,lite)
  }
}
function rain(root,lite=false){
  drainage(root,lite,soffit)
}

export const altoRoof=[
  ['costa-alto-frame','Alto · glulam frame','Buildings',frame,{height:0}],
  ['costa-alto-roof','Alto · asymmetric standing seam roof','Buildings',roof,{height:0}],
  ['costa-alto-rain','Alto · box gutters and downpipes','Buildings',rain,{height:0}],
]
