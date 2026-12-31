// Patio Sur • pressed metal lanterns and a two-level recirculating fountain.
import * as T from 'three'
import {group,mesh,cyl,box,beam,m,finish} from './street-kit.mjs'
import {lathe} from './villa-kit.mjs'

const {PI,sin,cos}=Math
const tau=PI*2
const shell=finish('Bronze enamel',0x164e52,.38,.47)
const brushed=finish('Brushed warm brass',0xd7aa65,.34,.72)
const stone=finish('San Cristóbal limestone',0xe1c9a6,.69,0,'stone')
const glaze=finish('Sea blue tile',0x29646e,.31,.06,'fired')
const shading=finish('Reed shadow',0x175460,.33,.1,'fired')
const water=finish('Sky reflections',0x56b6bb,.22,.16,'water')
const foam=finish('Whitewater',0xc4f1ef,.19,.07,'water')
const sheet=finish('Cascade',0x96ded9,.23,.04,'water',{side:T.DoubleSide,opacity:.69,transparent:true,depthWrite:false})

export function rill(root,lite=false){
  const far=lite==='distant',n=far?12:lite?24:52
  const bowl=group(root,'Reeded basin')
  if(far)cyl(bowl,stone,0,.194,0,1.614,.388,1.614,n)
  else {
    lathe(bowl,glaze,0,0,0,[[1.477,0],[1.477,.082],[1.587,.122],[1.59,.358],[1.482,.358],[1.482,.194],[0,.194]],n)
    lathe(bowl,stone,0,0,0,[[1.637,.333],[1.637,.391],[1.617,.407],[1.379,.407],[1.359,.387],[1.359,.309]],n)
    lathe(bowl,brushed,0,0,0,[[1.604,.307],[1.604,.334]],n)
  }
  if(!lite){
    for(let j=0;j<104;j++){
      const p=group(bowl,'Ceramic rib',0,0,0,tau*j/104)
      box(p,j%3===0?shading:glaze,0,.215,1.587,.079,.181,.043)
      if(j%4===0)box(p,m.grout,0,.407,1.492,.009,.002,.232)
    }
  }
  const pool=group(root,'Pool and aerators')
  if(far)cyl(pool,water,0,.386,0,1.371,.012,1.371,n)
  else {
    const stations=lite?4:11
    const profile=[]
    for(let i=0;i<=stations;i++){
      profile.push([1.404*(1-i/stations),.334+.0035*sin(i*4.55)])
    }
    lathe(pool,water,0,0,0,profile,n)
  }
  const cap=group(root,'Spun bronze trumpet')
  lathe(cap,shell,0,0,0,far?[[.238,.277],[.115,.81],[.576,1.19]]:
    [[.265,.277],[.265,.367],[.211,.407],[.134,.472],[.123,.81],[.159,.935],
      [.272,1.048],[.463,1.124],[.577,1.182],[.593,1.212]],n)
  lathe(cap,brushed,0,0,0,[[.597,1.199],[.597,1.227],[.532,1.227]],n)
  lathe(cap,water,0,0,0,[[.567,1.222],[0,1.232]],n)
  if(far)return
  cyl(cap,brushed,0,.729,0,.155,.053,.155,n)
  cyl(cap,brushed,0,.457,0,.19,.022,.19,n)
  // Eight divided overspill sheets leave the curved core visible.
  const fans=8
  for(let j=0;j<fans;j++){
    const a=tau*j/fans,width=.441
    const geometry=new T.BufferGeometry(),p=[],f=[]
    const steps=lite?2:9
    for(let k=0;k<=steps;k++){
      const t=k/steps,r=.569+.352*t,h=1.23-.91*t*t
      const spread=width*(1-.53*t)*(1+.056*sin(t*15+.78*j))
      for(const b of [a-spread*.5,a+spread*.5])p.push(r*cos(b),h,r*sin(b))
      const q=k*2
      if(k)f.push(q-2,q,q+1,q-2,q+1,q-1)
    }
    geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
    geometry.setIndex(f)
    geometry.computeVertexNormals()
    mesh(pool,sheet,geometry)
    const u=.916*cos(a),v=.916*sin(a)
    if(!lite)for(const radius of [.103,.159]){
      lathe(pool,foam,u,.341,v,[[radius+.008,0],[radius,.008],[radius-.012,0]],14)
    }
    if(!lite){
      for(let k=0;k<6;k++){
        const size=.009+.007*(1+sin(j*4+k*2.14))
        const b=a+k*2.3999,s=.056+.064*k/6
        const spray=mesh(pool,foam,new T.IcosahedronGeometry(size),u+s*cos(b),.347+.024*(1+sin(b)),v+s*sin(b))
        spray.scale.y=1.36
      }
      const b=a+PI/8
      const curve=new T.QuadraticBezierCurve3(new T.Vector3(.045*cos(b),1.215,.045*sin(b)),
        new T.Vector3(.193*cos(b),1.945,.193*sin(b)),new T.Vector3(.42*cos(b),1.216,.42*sin(b)))
      mesh(pool,foam,new T.TubeGeometry(curve,11,.011,5,false))
    }
  }
  cyl(cap,shell,0,1.25,0,.073,.072,.062,lite?6:16)
  cyl(cap,brushed,0,1.28,0,.066,.017,.066,lite?6:16)
}

function lantern(g,lite){
  const far=lite==='distant'
  if(far){
    cyl(g,shell,0,1.765,0,.094,3.53,.064,5)
    cyl(g,m.diffuser,0,3.517,0,.298,.107,.432,7)
    cyl(g,shell,0,3.64,0,.446,.155,.154,7)
    return
  }
  const n=lite?7:12
  cyl(g,shell,0,1.71,0,.078,3.41,.051,n)
  cyl(g,shell,0,.112,0,.149,.224,.12,n)
  cyl(g,brushed,0,.242,0,.116,.039,.116,n)
  lathe(g,m.diffuser,0,0,0,[[.067,3.36],[.341,3.494],[.398,3.568]],n)
  lathe(g,shell,0,0,0,[[.43,3.549],[.43,3.604],[.164,3.729],[0,3.729]],n)
  if(lite)return
  cyl(g,m.iron,0,.013,0,.202,.026,.202,16)
  for(let i=0;i<4;i++){
    const a=PI*i/2
    cyl(g,m.steel,.172*cos(a),.04,.172*sin(a),.015,.027,.015,6)
  }
  for(const y of [.739,.764,3.006,3.037])cyl(g,brushed,0,y,0,y<1?.078:.066,.013,y<1?.078:.066,10)
  cyl(g,shell,0,3.346,0,.077,.063,.097,12)
  lathe(g,brushed,0,0,0,[[.431,3.543],[.431,3.563]],20)
  for(let j=0;j<6;j++){
    const a=j*PI/3
    beam(g,shell,[.061*cos(a),3.123,.061*sin(a)],[.397*cos(a),3.546,.397*sin(a)],.019,.013,5)
  }
  box(g,m.dark,0,.489,.079,.054,.248,.018)
  for(const y of [.392,.587])cyl(g,m.steel,0,y,.092,.006,.013,.006,6).rotation.x=PI/2
}

// Opposing traffic sees a diamond on the near kerb. The walking
// figure is geometry so the sign still reads in offline exports.
function warning(g,lite){
  const plate=group(g,'Crossing caution',0,2.508,.127)
  const dia=(mat,u,s,d)=>box(plate,mat,0,0,u,s,s,d).rotation.z=PI/4
  dia(m.dark,0,.798,.039)
  dia(m.yellow,.021,.762,.008)
  dia(m.dark,.027,.705,.007)
  dia(m.yellow,.032,.671,.006)
  if(lite==='distant')return
  if(!lite){
    for(const y of [-.214,.214]){
      cyl(plate,m.steel,0,y,-.123,.07,.029,.07,8)
      box(plate,m.iron,0,y,-.042,.078,.035,.056)
    }
  }
  const path=(x,y,X,Y,w=.042)=>{
    box(plate,m.dark,(x+X)/2,(y+Y)/2,.039,Math.hypot(X-x,Y-y),w,.007).rotation.z=Math.atan2(Y-y,X-x)
  }
  cyl(plate,m.dark,-.052,.196,.04,.049,.009,.049,lite?6:12).rotation.x=PI/2
  path(-.042,.127,.029,-.049,.079)
  path(-.031,.117,-.106,.037)
  path(-.106,.037,-.182,.014)
  path(-.012,.107,.085,.16)
  path(.077,.16,.12,.059)
  path(.012,-.04,-.092,-.178,.054)
  path(.015,-.038,.105,-.086,.051)
  path(.098,-.08,.156,-.166,.052)
  if(!lite)for(let j=-3;j<=3;j++)path(.062*j-.011,-.213,.062*j+.011,-.213,.024)
}
export function lamps(root,lite=false){
  const walk=group(root,'Storefront lights')
  const street=group(root,'Street lights')
  for(const s of [-1,1]){
    for(const [x,z] of [[13.17,4.27],[13.79,-8.85],[24.48,10.8]])lantern(group(walk,'Plaza lantern',s*x,0,z),lite)
    warning(group(street,'Crossing approach',s>0?4.62:-5.63,0,s>0?13.175:23.06,s*PI/2),lite)
    for(const [x,z] of [[4.62,13.175],[5.63,23.06],[20.31,23.42]])lantern(group(street,'Street lantern',s*x,0,z),lite)
  }
}
