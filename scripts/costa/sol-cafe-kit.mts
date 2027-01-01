// Miga · bakery on the rounded corner. All dimensions in metres.
import * as T from 'three'
import {m,pi,mesh,group,box} from './villa-kit.mjs'

const finish=(name:string,color:T.ColorRepresentation,roughness:number,metalness=0)=>new T.MeshStandardMaterial({name,color,roughness,metalness})
export const olive=finish('Celadon glaze',0x657547,.23)
export const green=finish('Deep laurel glaze',0x324838,.28)
export const copper=finish('Copper flashing',0xce8151,.32,.65)
export const crust=finish('Hazelnut crust',0xb65823,.78)
export const croissant=finish('Butter pastry',0xe59a41,.63)
export const crumb=finish('Floured scoring',0xffcc82,.91)
export const coffee=finish('Roasted coffee',0x44221a,.56)
export const steel=finish('Nickel',0xb4aca2,.24,.61)
export const ink=finish('Cast enamel',0x2a2d26,.4)

export function outline(g:T.Group,mat:T.Material,points:number[][],depth:number,z:number) {
  const shape=new T.Shape(points.map(p=>new T.Vector2(...p)))
  shape.closePath()
  const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false})
  return mesh(g,mat,geo,0,0,z-depth/2)
}

// Original geometric lettering. All four glyphs are solid relief with
// real contours (the triangular counter in A is an opening).
function word(g:T.Group,mat:T.Material,compact:boolean) {
  const stroke=.146
  outline(g,mat,[[-2.4,0],[-2.4,1],[-2.202,1],[-1.836,.34],[-1.47,1],
    [-1.272,1],[-1.272,0],[-1.44,0],[-1.44,.706],[-1.786,.092],
    [-1.889,.092],[-2.231,.706],[-2.231,0]],.104,0)
  box(g,mat,-.822,.5,0,.187,1,.104)
  const arc=[], n=compact?11:24
  for(const [start,end,r] of [[.692,2*pi-.117,.516],[2*pi-.117,.692,.344]]){
    for(let i=0;i<=n;i++){
      const a=start+(end-start)*i/n
      arc.push([.136+Math.cos(a)*r,.5+Math.sin(a)*r])
    }
  }
  outline(g,mat,arc,.104,0)
  box(g,mat,.454,.438,0,.392,stroke,.105)
  // Recessed crossbar meets the two splayed legs.
  outline(g,mat,[[.953,0],[1.368,1],[1.571,1],[1.998,0],[1.804,0],
    [1.468,.814],[1.138,0]],.104,0)
  box(g,mat,1.47,.302,0,.537,.127,.102)
}

export function sign(g:T.Group,x:number,y:number,z:number,yaw:number,scale:number,compact:boolean) {
  const letters=group(g,'Cast letters',x,y,z,yaw)
  letters.scale.setScalar(scale)
  const face=group(letters,'MIGA',.2,-.5,0)
  word(face,m.lamp,compact)
  if(!compact) {
    const shadow=group(letters,'Copper backing',.2,-.5,-.073)
    word(shadow,copper,true)
  }
  for(const s of [-1,1]){
    box(letters,copper,s*2.676,0,0,.478,.034,.071)
    for(let i=0;i<3;i++)for(const t of [-1,1])
      box(letters,m.umber,s*(2.532+.164*i),.074*t,0,.121,.06,.065).rotation.z=-s*t*.632
  }
}
