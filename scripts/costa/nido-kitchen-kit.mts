import type {Detail as CostaDetail} from "../../sdk/shared/types.mjs"
import type {Object3D as CostaObject3D,Group as CostaGroup,Material as CostaMaterial,ColorRepresentation as CostaColorRepresentation} from 'three'
// Original Nido joinery. The rear plane of every piece is Z=0, floor Y=0.
// Countertop at .910, tall unit and wall cupboard crowns at 2.520.
import * as T from 'three'
import {m,pi,group,mesh,box,cyl} from './villa-kit.mjs'
import {enamel,steel} from './modules-kit.mjs'

const finish=(name:string,color:CostaColorRepresentation,roughness:number,metalness=0,surface?:string)=>{
  const mat=new T.MeshStandardMaterial({name,color,roughness,metalness})
  if(surface)mat.userData.surface=surface
  return mat
}
export const oak=finish('Blonde smoked oak',0xdeb78a,.5,0,'oak')
export const green=finish('Lacquer • petrol',0x275556,.32)
export const brass=finish('Champagne brass',0xe3be82,.31,.59)
export const ivory=finish('Ivory chip terrazzo',0xfff4df,.43,0,'terrazzo')
export const celadon=finish('Salt glaze',0xc1d3be,.19)
export const tint=finish('Smoked oven glass',0x172124,.1,.24)
Object.assign(tint,{transparent:true,depthWrite:false,opacity:.43,side:T.DoubleSide})

export function plinth(g:CostaObject3D,w:number) {
  box(g,enamel,0,.053,.277,w-.003,.106,.542)
  box(g,brass,0,.089,.55,w-.003,.014,.007)
}

// Carcass left open at the front so drawers, shelves and cavities are usable.
export function casework(g:CostaObject3D,w:number,lo:number,hi:number,d:number,mat=oak,openTop=false){
  const h=hi-lo,y=(lo+hi)/2
  box(g,mat,0,y,.012,w,h,.024)
  for(const s of [-1,1]){
    box(g,mat,s*(w/2-.01),y,(d+.024)/2,.02,h,d-.024)
    if(!openTop||s<0)box(g,mat,0,y+s*(h/2-.01),(d+.024)/2,w-.04,.02,d-.024)
  }
}

// A continuous ribbed panel with rounded flutes facing the viewer.
function reeding(g:CostaObject3D,x:number,y:number,z:number,w:number,h:number,compact:CostaDetail){
  const p=[],idx:number[]=[],n=compact?Math.round(w/.071):Math.round(w/.035)
  const m=compact?2:4
  for(let j=0;j<=n*m;j++){
    const xx=x+w*(j/(n*m)-.5),zz=z+.0065*Math.sin(pi*(j%m)/m)
    p.push(xx,y-h/2,zz,xx,y+h/2,zz)
    const k=j*2
    if(j)idx.push(k-2,k,k-1,k-1,k,k+1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  mesh(g,green,geo,0,0,0)
}

export function pull(g:CostaObject3D,x:number,y:number,z:number,length:number,vertical:boolean,compact:CostaDetail) {
  const bar=group(g,'Bar pull',x,y,z)
  if(vertical)bar.rotation.z=pi/2
  box(bar,brass,0,0,.042,length,.017,.018,compact?0:.007)
  for(const s of [-1,1]){
    const u=s*(length/2-.03)
    box(bar,brass,u,0,.019,.018,.015,.044)
    if(!compact)cyl(bar,enamel,u,0,.002,.014,.009,.014,8).rotation.x=pi/2
  }
}

// Z is the front datum. Doors are 29 mm thick and can hinge about this line.
export function facade(g:CostaObject3D,x:number,y:number,z:number,w:number,h:number,mat:CostaMaterial,compact:CostaDetail,ribbed=false) {
  box(g,mat,x,y,z-.0145,w,h,.029,compact?0:.004)
  if(ribbed){
    reeding(g,x,y-.045,z+.0005,w-.042,h-.135,compact)
    box(g,brass,x,y+h/2-.105,z+.001,w-.042,.004,.004)
  }
}

export function drawer(root:CostaGroup,name:string,x:number,lo:number,hi:number,width:number,compact:CostaDetail,ribbed=false){
  const w=width-.006,h=hi-lo-.006
  const g=group(root,name,x,(lo+hi)/2,.651)
  facade(g,0,0,0,w,h,green,compact,ribbed)
  pull(g,0,h/2-.056,0,Math.min(.309,w*.456),false,compact)
  if(compact)return g
  box(g,oak,0,-h/2+.045,-.308,w-.078,.017,.551)
  box(g,oak,0,0,-.58,w-.078,h-.079,.017)
  for(const s of [-1,1]){
    box(g,oak,(w/2-.034)*s,0,-.309,.016,h-.072,.556)
    box(g,steel,(w/2-.02)*s,-h/2+.06,-.309,.014,.029,.556)
  }
  return g
}

export function splash(g:CostaObject3D,w:number,compact:CostaDetail){
  box(g,compact?celadon:m.bone,0,1.278,.009,w,.736,.018)
  if(compact)return
  const count=Math.round(w/.06)
  for(let j=0;j<count;j++)for(let k=0;k<3;k++){
    const x=(j+.5)*w/count-w/2
    box(g,(j+3*k)%11?celadon:m.bone,x,1.032+.245*k,.023,.057,.241,.011)
  }
}

export function strip(g:CostaObject3D,x:number,y:number,w:number){
  box(g,brass,x,y-.008,.305,w,.016,.033)
  box(g,m.lamp,x,y-.016,.305,w-.021,.006,.021)
}

export function highDoor(g:CostaObject3D,x:number,w:number,lo:number,hi:number,compact:CostaDetail){
  facade(g,x,(lo+hi)/2,.37,w-.006,hi-lo-.007,oak,compact)
  box(g,brass,x,lo+.023,.381,w*.322,.014,.028,compact?0:.004)
}

// Seven-segment readouts with actual lit bars at appliance scale.
export function display(g:CostaObject3D,x:number,y:number,z:number,value:string,compact:CostaDetail,size=.011){
  const span=value.length*size*1.56
  box(g,enamel,x,y,z,span+.026,size*3.4,.008)
  if(compact){
    box(g,m.lamp,x,y,z+.005,span-.004,size,.003)
    return
  }
  const masks=['abcdef','bc','abged','abcgd','fgbc','afgcd','afgecd','abc','abcdefg','abcdfg']
  for(let i=0;i<value.length;i++){
    const cx=x+size*1.56*(i-(value.length-1)/2),c=value[i]
    if(c===':'){
      for(const s of [-1,1])box(g,m.lamp,cx,y+s*size*.47,z+.005,.002,.002,.002)
      continue
    }
    const segments=c==='-'?'g':masks[Number(c)]
    const bars=[[0,1],[.5,.5],[.5,-.5],[0,-1],[-.5,-.5],[-.5,.5],[0,0]]
    for(const letter of segments){
      const [dx,dy]=bars[letter.charCodeAt(0)-97]
      box(g,m.lamp,cx+dx*size,y+dy*size,z+.005,size*(dx?.15:.82),size*(dx?.82:.15),.002)
    }
  }
}
