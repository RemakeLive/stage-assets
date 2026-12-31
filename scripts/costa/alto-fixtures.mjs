import * as T from 'three'
import {box,cyl,group,mesh,m,artwork,globe,beam} from './villa-kit.mjs'
import {soffit} from './alto-roof.mjs'
import {finish} from './street-kit.mjs'

const slate=finish('Split graphite',0x534b46,.7,0,'gneiss')
const basalt=finish('Split andesite',0x69625a,.73,0,'gneiss')
const fire=finish('Amber glass',0xc45221,.36,0,null,{emissive:0xff731e,emissiveIntensity:1.25})

// Ventless electric cassette with a split stone chase and a log niche.
function hearth(root,lite){
  const g=group(root,'Andesite chimney breast')
  box(g,m.dark,0,1.49,.18,2.91,2.98,.36)
  box(g,m.basalt,0,.138,.29,3.15,.276,.58,lite?0:.015)
  box(g,m.travertine,0,.295,.34,3.23,.04,.68,lite?0:.012)
  for(const [x,w] of [[-1.19,.53],[.873,.198],[1.41,.092]])
    box(g,basalt,x,.613,.443,w,.608,.17)
  for(let i=0;i<(lite?4:13);i++){
    const h=2.07/(lite?4:13),split=.33*Math.sin(4.83*i)
    for(const [l,r] of [[-1.455,split-.5],[split-.5,split+.62],[split+.62,1.455]])
      box(g,(i+l*8)%3>1?basalt:slate,(l+r)/2,.925+(i+.5)*h,.435,
        r-l-.006,h-.009,.151+.026*Math.sin(i*.3+l))
  }
  box(g,m.oak,0,.946,.31,3.13,.09,.62,lite?0:.013)
  artwork(g,0,1.967,.565,1.76,1.31,1)
  const insert=group(root,'Hearth cassette')
  box(insert,m.frame,-.075,.6,.419,1.69,.558,.112)
  box(insert,m.dark,-.075,.605,.479,1.638,.443,.017)
  for(let k=0;k<17;k++){
    const x=-.837+.095*k,h=.049+.12*(.5+.5*Math.sin(k*7.8))
    if(!lite)cyl(insert,fire,x,.41+h/2,.505,.04,h,.003,6).rotation.z=.23*Math.cos(k*2)
    box(insert,fire,x,.428,.495,.094,.054,.019)
  }
  box(insert,m.glass,-.075,.607,.529,1.635,.438,.01)
  if(!lite){
    for(let j=0;j<5;j++)for(let i=0;i<3;i++){
      const x=1.047+i*.108+.019*(j%2),y=.384+j*.11
      cyl(insert,m.walnut,x,y,.449,.056,.154,.055,9).rotation.x=Math.PI/2
      cyl(insert,m.timber,x,y,.529,.047,.009,.046,9).rotation.x=Math.PI/2
    }
  }
}

// Adjustable downrods attach to the pitched timber ceiling.
function luminaires(root,lite){
  const p=group(root,'Woven pendants')
  for(const [x,z,y,r] of [[-4.37,-1.47,2.094,.385],[-1.53,1.515,3.025,.434],[-.77,1.679,2.844,.265],[-1.36,2.242,2.64,.253]]){
    const h=soffit(x)-y+.024
    cyl(p,m.frame,x,y+h/2,z,.012,h,.012,8)
    cyl(p,m.frame,x,y+h-.02,z,.086,.042,.086,12).rotation.z=Math.atan(2.26/8.4)
    cyl(p,m.brass,x,y+.196,z,.055,.131,.055,10)
    globe(p,x,y,z,r*.39)
    for(const [dy,s] of [[-.107,1],[.09,.836],[.21,.164]])mesh(p,m.oak,new T.TorusGeometry(r*s,.011,4,lite?10:28),x,y+dy,z).rotation.x=Math.PI/2
    if(!lite)for(let i=0;i<26;i++){
      const a=i*Math.PI/13,pt=(s,y0,t)=>[x+r*s*Math.cos(a+t),y+y0,z+r*s*Math.sin(a+t)]
      beam(p,m.timber,pt(.164,.21,0),pt(.836,.09,.12),.008,.011,5)
      beam(p,m.timber,pt(.836,.09,.12),pt(1,-.107,.26),.011,.007,5)
    }
  }
  const lights=group(root,'Bed and bath rails')
  for(const [x,z] of [[6.32,3.05],[6.32,.35]])cyl(lights,m.frame,x,2.837,z,.09,.082,.09,12)
  box(lights,m.walnut,4.2,2.835,3.707,3.66,.087,.164)
  for(const z of [-2.01,1.712]){
    box(lights,m.frame,4.2,2.85,z,3.6,.056,.084)
    for(const x of [2.66,3.755,5.73]){
      cyl(lights,m.frame,x,2.761,z,.062,.133,.062,12)
      cyl(lights,m.lamp,x,2.69,z,.05,.009,.05,12)
    }
  }
  for(const x of [1.985,6.415]){
    box(lights,m.frame,x,1.663,4.112,.122,.47,.119)
    cyl(lights,m.lamp,x,1.68,4.182,.046,.406,.046,10)
  }
}
export const altoFixtures=[
  ['costa-alto-hearth','Alto · electric stone hearth','Furniture',hearth,{height:0}],
  ['costa-alto-pendants','Alto · woven pendant lighting','Furniture',luminaires,{height:0}],
]
