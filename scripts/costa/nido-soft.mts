import type {Detail as CostaDetail} from "../../sdk/shared/types.mjs"
import type {Definition as CostaDefinition} from '../../sdk/shared/types.mjs'
import type {Group as CostaGroup} from 'three'
// Individual furniture in its layout frame. The shared GLB exporter stores
// the translation required to restore each back edge at Z = 0.
import {
  T,PI,cos,sin,group,box,beam,mesh,cyl,finish,brass,black,
  glow,grid,tube,loft,circle
} from './nido-soft-kit.mjs'
import {sofa} from './nido-soft-seat.mjs'
import {bed} from './nido-soft-bed.mjs'
import {wardrobe} from './nido-soft-wardrobe.mjs'

const base=finish('Travertine',0xd1b899,.556,0,'stone')
const enamel=finish('Enamelled petrol',0x225453,.27,.15)
const ricePaper=finish('Rice silk shade',0xffe4b5,.684,0,'linen',
  {side:T.DoubleSide,emissive:0xffaa58,emissiveIntensity:.316})

function lamp(root:CostaGroup,low:CostaDetail=false) {
  const g=group(root,'Cantilever and travertine foot')
  const sides=low?10:24
  cyl(g,black,0,.013,.184,.168,.026,.174,sides)
  cyl(g,base,0,.064,.184,.184,.086,.173,sides)
  cyl(g,brass,0,.111,.184,.151,.011,.151,sides)
  cyl(g,enamel,0,.129,.184,.092,.027,.053,sides)
  cyl(g,brass,0,.743,.184,.021,1.244,.017,low?8:16)
  cyl(g,enamel,0,.313,.184,.041,.361,.037,sides)
  cyl(g,brass,0,.501,.184,.042,.026,.042,sides)
  // Telescopic neck and fork accommodate the adjustable cantilever.
  const hinge=group(g,'Pivot',0,1.37,.184)
  cyl(hinge,enamel,0,0,0,.062,.088,.062,sides).rotation.z=PI/2
  for(const s of [-1,1]) {
    cyl(hinge,brass,.046*s,0,0,.038,.018,.038,sides).rotation.z=PI/2
    if(!low)cyl(hinge,black,.058*s,0,0,.013,.015,.013,6).rotation.z=PI/2
  }
  tube(g,brass,[[0,1.278,.105],[0,1.37,.184],[0,1.631,.368],
    [0,1.735,.487],[0,1.714,.523],[0,1.648,.515],[0,1.567,.523]],.016,low?10:27,low?6:10)
  beam(g,enamel,[0,1.217,.054],[0,1.305,.129],.051,.037,low?8:16)
  if(!low) {
    // Captive flex and rocker switch on the base, within the footprint.
    tube(g,black,[[0,1.247,.176],[0,1.254,.116],[0,1.309,.113],[0,1.341,.161]],.006,11,5)
    for(let j=0;j<7;j++)cyl(g,black,0,.696+j*.013,.184,.022,.007,.022,10)
    cyl(g,black,.091,.121,.181,.023,.017,.023,12)
    box(g,enamel,.091,.133,.181,.027,.013,.028,.006).rotation.x=.22
  }

  // The pleats taper continuously into a spun metal cap. A secondary
  // diffuser and visible concentric ribs finish the underside of the lamp.
  const shade=group(root,'Pleated silk and diffuser',0,1.423,.539)
  shade.rotation.x=-.144
  const rings=[[.204,-.102],[.215,-.092],[.217,-.077],[.191,-.034],
    [.143,.034],[.086,.091],[.068,.098]]
  const profile=low?rings.filter((p,i)=>[0,2,4,6].includes(i)):rings
  loft(shade,ricePaper,profile.map(([r,y])=>circle(low?20:96,a=>{
    const radius=r*(1+(low?0:.041)*cos(a*48))
    return [radius*sin(a),y,radius*cos(a)]
  })),false)
  cyl(shade,enamel,0,.109,0,.077,.038,.058,sides)
  cyl(shade,brass,0,.149,0,.046,.064,.033,sides)
  cyl(shade,glow,0,-.096,0,.197,.011,.193,low?14:32)
  if(!low) {
    for(const [r,m] of [[.211,brass],[.184,enamel],[.091,brass]] as const) {
      mesh(shade,m,new T.TorusGeometry(r,.0045,6,40),0,-.102,0).rotation.x=PI/2
    }
    for(let j=0;j<3;j++){
      const a=j*PI*2/3
      beam(shade,brass,[0,-.106,0],[sin(a)*.186,-.106,cos(a)*.186],.003,.003,5)
    }
  }
  mesh(shade,glow,new T.SphereGeometry(.054,low?8:16,low?5:10),0,-.086,0)
  cyl(shade,black,.063,-.172,.042,.002,.141,.002,6)
  cyl(shade,brass,.063,-.264,.042,.011,.058,.008,low?6:10)
}

const voile=finish('Voile',0xfff7e9,.883,0,'linen',{
  side:T.DoubleSide,transparent:true,opacity:.626,depthWrite:false
})
const drape=finish('Warm gauze',0xe2c5a3,.861,0,'linen',{
  side:T.DoubleSide,transparent:true,opacity:.829,depthWrite:false
})
function curtains(root:CostaGroup,low:CostaDetail=false) {
  const track=group(root,'Double track')
  box(track,black,0,2.786,.1055,3.6,.028,.211)
  for(const z of [.047,.175]) {
    box(track,brass,0,2.764,z,3.581,.023,.033)
    box(track,black,0,2.753,z,3.565,.011,.01)
  }
  for(const s of [-1,1]){
    const p=group(root,s<0?'West panel':'East panel')
    for(const outer of [false,true]){
      const width=outer?.407:.662, pleats=outer?5:7
      const m=outer?drape:voile
      // The narrow gathers at the header relax into deeper folds at the hem.
      // A small sideways drift keeps the two panels naturally asymmetric.
      const fabric=(u:number,v:number)=>{
        const a=2*PI*u*pleats
        const drift=sin(PI*u)*(1-v)*(.019*cos(5*v+3*u+s)+.009*sin(7*u))
        const wave=a+.198*sin(6*v+u*4+s)*(1-v)+.107*sin(4*a)*v
        const swell=(outer?.036:.032)*(1-.27*v)
        const x=1.779-width*u+drift
        const y=v*2.749+(1-v)*(.004*(1-cos(a))+.009*sin(PI*u)**2)
        const z=(outer?.171:.053)+swell*cos(wave)+.013*(1-v)*sin(8*u+s+3*v)
        return [s*x,y,z]
      }
      grid(p,m,pleats*8,low?7:12,fabric,s<0)
      if(!low) {
        // Double-folded hem with a separate return at the leading edge.
        grid(p,m,pleats*8,1,(u,v)=>{
          const [x,y,z]=fabric(u,.005+.024*v)
          return [x,y,z+.002]
        },s<0)
        grid(p,m,1,12,(u,v)=>{
          const [x,y,z]=fabric(1,v)
          return [x+s*.014*u,y,z-.029*u]
        })
        for(let i=0;i<=pleats;i++){
          const x=s*(1.779-width*i/pleats)
          const z=outer?.175:.047
          box(track,brass,x,2.737,z,.018,.031,.04)
          box(track,black,x,2.725,z+.014,.016,.018,.041)
        }
      }
    }
  }
}

export const nidoSoft:CostaDefinition[]=[
  ['costa-nido-sofa','Nido · cloud sofa','Furniture',sofa,{height:0}],
  ['costa-nido-bed','Nido · upholstered bed','Furniture',bed,{height:0}],
  ['costa-nido-wardrobe','Nido · open wardrobe','Furniture',wardrobe,{height:0}],
  ['costa-nido-lamp','Nido · reading lamp','Furniture',lamp,{height:0}],
  ['costa-nido-curtains','Nido · linen curtains','Furniture',curtains,{height:0}]
]
