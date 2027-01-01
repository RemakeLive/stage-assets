import type {Definition as CostaDefinition} from '../../sdk/shared/types.mjs'
import type {Object3D as CostaObject3D,Group as CostaGroup} from 'three'
// The finished floor of Lumbre is the survey datum. Grade is 180 mm
// below it and rises to the threshold along the central approach.
import * as T from 'three'
import {m,box,cyl,group,mesh,pi,beam} from './villa-kit.mjs'
import {finish,seed} from './street-kit.mjs'
import {steel} from './modules-kit.mjs'

const lawn=finish('Fescue',0x82914b,.92,0,'grass')
const earth=finish('Volcanic soil',0x5a4536,.93,0,'asphalt')
const pool=finish('Water caustics',0x5dc8c7,.31,.04,'water')
const ripple=finish('Surface sheen',0x69c2be,.15,.07,'water',{transparent:true,opacity:.49,depthWrite:false,side:T.DoubleSide})
const herbage=[0x697638,0x869449,0x405f41,0x9baf5b,0xc8bb7a].map((c,i)=>finish('Sedge '+i,c,.85,0,null,{side:T.DoubleSide}))
const paving=finish('Pale sandstone',0xdfcbb1,.73,0,'stone')
const iron=finish('Copper verdigris',0x446c62,.53,.43)

function approach(g:CostaObject3D){
  // Adjacent transverse joints do not interrupt the ramp's structural slab.
  const tilt=Math.atan(.18/4.5),d=4.5/Math.cos(tilt)
  const ramp=group(g,'Step free ramp',0,-.09,7.75)
  ramp.rotation.x=tilt
  box(ramp,m.basalt,0,-.067,0,1.96,.09,d)
  for(let i=0;i<8;i++){
    const z=-d/2+(i+.5)*d/8
    for(const side of [-1,1]){
      box(ramp,i%3?m.stone:paving,.49*side,-.014,z,.974,.028,d/8-.006,.003)
      box(ramp,m.brass,side*.993,-.026,z,.018,.052,d/8-.003)
      box(ramp,m.lamp,side*1.008,-.035,z,.012,.013,d/8-.004)
    }
  }
  box(g,m.stone,0,-.065,5.3405,2.95,.13,.319)
  for(let i=0;i<14;i++)box(g,m.frame,0,.001,5.196+i*.022,1.54,.003,.014)
  for(const side of [-1,1]){
    const strip=group(g,'Graded planting',side*3.355,-.18,6.71)
    box(strip,m.basalt,0,.056,0,4.16,.112,1.55)
    box(strip,earth,0,.142,0,4.114,.065,1.494)
    for(const s of [-1,1]){
      box(strip,iron,0,.112,s*.776,4.16,.224,.014)
      box(strip,iron,s*2.079,.112,0,.014,.224,1.544)
    }
  }
  // Porous limestone piers flank the garden. A recessed mail slot and a
  // forged house number give the approach a readable scale.
  const pier=group(g,'Address',1.98,-.18,9.27)
  box(pier,m.basalt,0,.505,0,1.56,1.01,.42)
  for(let i=0;i<4;i++)box(pier,i===2?m.stone:paving,0,.132+i*.253,0,1.6,.248,.45,.008)
  box(pier,m.brass,0,1.03,0,1.625,.022,.463)
  box(pier,m.frame,.285,.819,.237,.736,.108,.026,.007)
  box(pier,m.dark,.285,.815,.254,.668,.054,.022)
  box(pier,m.brass,.285,.852,.266,.69,.017,.055,.003)
  const ring=mesh(pier,m.frame,new T.TorusGeometry(.1,.023,6,24),-.478,.519,.252)
  ring.scale.y=1.54
  mesh(pier,m.frame,new T.TorusGeometry(.098,.023,6,24),-.177,.457,.252)
  const six=mesh(pier,m.frame,new T.TorusGeometry(.098,.023,6,12,pi*.59),-.177,.47,.252)
  six.rotation.z=pi*.41
  six.scale.y=2.05
  box(pier,m.dark,.425,.258,.236,.437,.109,.028)
  box(pier,m.lamp,.425,.228,.256,.4,.025,.016)
}

function border(g:CostaObject3D){
  const random=seed(619)
  const bunches:number[][][]=herbage.map(()=>[])
  function clump(x:number,y:number,z:number,h:number,w:number){
    for(let i=0;i<31;i++){
      const a=i*2.4+random()*.37,k=.57+.43*random()
      const r=w*(.22+.78*random()),b=h*k*(1-.48*r/w)
      const out=bunches[Math.floor(random()*4.25)]
      const p=(t:number,q:number)=>[x+Math.cos(a)*t*r+Math.sin(a)*q,y+b*(2.6*t-1.6*t*t)+.004,
        z+Math.sin(a)*t*r-Math.cos(a)*q]
      const l=.022*(1+random())
      out.push(p(0,-l),p(.47,-l*.66),p(.47,l*.66),p(0,-l),p(.47,l*.66),p(0,l),
        p(.47,-l*.66),p(1,0),p(.47,l*.66))
    }
  }
  for(const side of [-1,1]){
    for(let k=0;k<20;k++){
      const x=side*(1.6+k*.183),z=6.41+(k%2)*.59
      clump(x,-.004,z,.24+random()*.47,.28+random()*.26)
      if(k%5===1){
        const h=.55+random()*.14
        beam(g,m.sage,[x,0,z],[x-.06,h,z-.085],.006,.005,5)
        for(let n=0;n<3;n++){
          const geo=new T.IcosahedronGeometry(.052,0)
          mesh(g,n===2?m.clay:m.umber,geo,x-.06+.044*Math.cos(n*2.4),h+.04*n,z-.085+.044*Math.sin(n*2.4))
        }
      }
    }
    for(let i=0;i<20;i++)clump(side*(9.49+random()*.39),-.18,-8.75+i*.83,.56+random()*.65,.42+.22*random())
  }
  for(const [i,points] of bunches.entries()){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
    geo.computeVertexNormals()
    mesh(g,herbage[i],geo,0,0,0)
  }
}

function terrace(g:CostaObject3D){
  // Interlocking slats surround a raised reflecting pool. Each submerged
  // mosaic line remains visible through the shallow transparent top sheet.
  box(g,m.basalt,0,-.104,-7.43,12,.16,4.57)
  for(let i=0;i<42;i++){
    const x=(i-20.5)*.281
    const inner=i>=3&&i<30
    box(g,i%6===1?m.oak:m.timber,x,-.016,inner?-5.817:-7.428,.275,.032,inner?1.348:4.57)
    if(inner)box(g,m.timber,x,-.016,-9.468,.275,.032,.508)
  }
  const basin=group(g,'Tiled basin',-1.265,0,-7.86)
  box(basin,pool,0,.017,0,7.58,.058,2.71)
  for(let i=-23;i<=23;i++)box(basin,iron,i*.158,.046,0,.004,.003,2.69)
  for(let i=-8;i<=8;i++)box(basin,iron,0,.046,i*.157,7.56,.003,.004)
  for(const s of [-1,1]){
    box(basin,m.basalt,s*3.76,.157,0,.125,.314,2.728)
    box(basin,m.basalt,0,.157,s*1.302,7.50,.314,.13)
    box(basin,m.stone,s*3.76,.331,0,.219,.034,2.809,.008)
    for(let i=0;i<10;i++)box(basin,m.stone,((i+.5)/10-.5)*7.28,.331,s*1.302,.723,.034,.216,.006)
  }
  const water=new T.PlaneGeometry(7.42,2.5,50,19).rotateX(-pi/2)
  const p=water.attributes.position
  for(let i=0;i<p.count;i++)p.setY(i,.004*Math.sin(p.getX(i)*6.8+p.getZ(i)*3.19)+.003*Math.cos(p.getZ(i)*13.65))
  water.computeVertexNormals()
  mesh(basin,ripple,water,0,.279,0)
  for(let i=0;i<2;i++){
    const chair=group(g,'Sun lounger',3.54+i*1.45,0,-7.66)
    for(const s of [-1,1]){
      box(chair,m.frame,s*.358,.18,0,.042,.055,2.04)
      for(const k of [-1,1])box(chair,m.frame,s*.358,.079,k*.835,.042,.158,.041)
    }
    for(let k=0;k<18;k++)box(chair,m.oak,0,.239,-.972+k*.113,.828,.037,.105,.004)
    box(chair,m.wool,0,.32,-.392,.818,.127,1.27,.041)
    const recline=group(chair,'Raised backrest',0,.484,.619)
    recline.rotation.x=-.41
    box(recline,m.wool,0,0,0,.818,.138,.805,.033)
    box(recline,i?m.rust:m.moss,0,.102,.175,.748,.092,.249,.036)
  }
  for(const x of [2.92,5.69])for(const z of [-6.48,-9.46]){
    box(g,m.frame,x,1.31,z,.093,2.62,.093,.009)
    box(g,steel,x,.088,z,.128,.176,.128)
  }
  for(const x of [2.92,5.69])box(g,m.oak,x,2.631,-7.97,.122,.166,3.221,.008)
  for(let i=0;i<22;i++)box(g,m.timber,4.305,2.778,-9.55+i*.15,3.11,.128,.069,.006).rotation.x=.32
}
// Recessed shower and towel rail against the exterior service wall.
// The drip tray covers the joint between the rear plinth and the timber deck.
function rinse(g:CostaObject3D){
  const p=group(g,'Teak shower',2.27,0,-4.694,pi)
  box(p,m.frame,0,1.35,.019,1.36,2.67,.045)
  for(let i=0;i<18;i++)box(p,i%3===2?m.timber:m.oak,(i-8.5)*.074,1.35,.051,.066,2.67,.034,.003)
  box(p,m.stone,0,.023,.751,1.416,.046,1.42,.011)
  box(p,m.dark,0,.05,.75,1.292,.014,1.28)
  for(let i=0;i<16;i++)box(p,m.oak,(i-7.5)*.081,.061,.75,.075,.015,1.28)
  for(const y of [.683,1.163,2.266]){
    beam(p,m.frame,[0,y,.066],[0,y,.129],.031,.024,12)
    beam(p,m.brass,[0,y,.063],[0,y,.075],.052,.052,16)
  }
  beam(p,steel,[0,.65,.126],[0,2.367,.126],.015,.015,10)
  beam(p,steel,[0,2.366,.126],[0,2.366,.72],.018,.018,10)
  beam(p,steel,[0,2.366,.72],[0,2.294,.72],.018,.018,10)
  cyl(p,m.frame,0,2.282,.72,.179,.026,.143,28)
  cyl(p,steel,0,2.266,.72,.164,.009,.164,28)
  for(let i=0;i<4;i++)for(let j=0;j<12;j++){
    const a=j*pi/6,r=.042+.031*i
    cyl(p,m.frame,r*Math.cos(a),2.259,.72+r*Math.sin(a),.005,.009,.005,5)
  }
  beam(p,m.frame,[-.223,1.04,.137],[.223,1.04,.137],.034,.034,16)
  for(const s of [-1,1])beam(p,m.brass,[.17*s,1.04,.069],[.17*s,1.04,.179],.026,.026,14)
  const rack=group(p,'Towels',-2.072,0,.072)
  for(const x of [-.647,.647])box(rack,steel,x,1.24,0,.034,.042,.182)
  box(rack,m.brass,0,1.24,.089,1.344,.033,.027,.007)
  for(const x of [-.3,.3]){
    box(rack,x>0?m.linen:m.moss,x,.884,.112,.528,.753,.068,.028)
    for(const h of [.558,.59])box(rack,x>0?m.moss:m.linen,x,h,.147,.519,.012,.004)
  }
  const back=group(g,'Glass wind screen',0,-.18,-9.835)
  box(back,m.frame,0,.129,0,22,.258,.089)
  box(back,m.frame,0,1.241,0,22,.023,.041)
  for(let i=0;i<16;i++){
    const x=(i-7.5)*1.375
    box(back,m.glass,x,.71,0,1.364,1.04,.018)
    for(const side of [-1,1])box(back,steel,x+side*.51,.265,0,.023,.074,.043)
  }
}

function grounds(root:CostaGroup){
  const base=group(root,'Boundary and lawn')
  box(base,lawn,0,-.305,0,24,.25,20)
  for(const s of [-1,1]){
    box(base,m.basalt,s*11.8,.034,0,.24,.476,19.99)
    box(base,paving,s*11.8,.296,0,.28,.054,19.994)
    for(let i=0;i<14;i++)box(base,paving,s*7.39,-.15,-8.19+i*1.11,1.18,.059,.934,.01)
  }
  approach(group(root,'Threshold and approach'))
  border(group(root,'Native grasses'))
  terrace(group(root,'Pergola and water garden'))
  rinse(group(root,'Outdoor shower and screen'))
}
export const land:CostaDefinition[]=[['costa-lumbre-court','Lumbre · water garden and entry','Landscape',grounds]]
