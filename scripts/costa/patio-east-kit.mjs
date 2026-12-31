// Estudio Forma. Pale limestone, glazed bricks and oil-rubbed bronze.
import * as T from 'three'
import {group,mesh,box,cyl,beam,pi,m} from './villa-kit.mjs'
import {finish} from './street-kit.mjs'
export {T,group,mesh,box,cyl,beam,pi,m}
export const pale=finish('Veta limestone',0xf0dbc0,.67,0,'stone')
export const sand=finish('Buena terrazzo',0xe4d5c4,.56,0,'terrazzo')
export const red=finish('Fired loam',0xc86642,.67,0,'fired')
export const buff=finish('Salmon clay',0xe38f65,.69,0,'fired')
export const oxide=finish('Oxidised copper',0x205057,.34,.31)
export const ink=finish('Bronzed blue',0x243539,.42,.38)
export const amber=finish('Oiled ash',0xb67a4d,.48,0,'oak')
export const metal=finish('Matte nickel',0x969f9d,.37,.59)
export const ribbon=finish('Etched ceramic',0x68a39e,.38,0,'fired')
export const opal=finish('Backlit ivory',0xffeacc,.37,0,null,{emissive:0xffce88,emissiveIntensity:.67})
export const window=finish('Recessed smoked glazing',0x457075,.17,.32)
export const cream=finish('Mount board',0xf8f0dc,.68)
export const paper=finish('Cotton paper',0xfffcf5,.74)
export const brass=finish('Brushed champagne',0xe6b76c,.33,.58)
export const sun=finish('Saffron enamel',0xf9ab28,.44,.14)
export const mint=finish('Pool enamel',0x69bbaf,.31,.13)
export const aqua=finish('Cool LED',0xc7f9eb,.34,.06,null,{emissive:0x8be5cd})
export const black=finish('Carbon',0x242628,.62,0,'rubber')
export const glass=finish('Coated storefront',0xb5dad8,.13,.16,null,
  {transparent:true,opacity:.139,depthWrite:false,side:T.DoubleSide})
export const signFace=finish('Mineral screen',0x1f2933,.15,.14)

// Flat strokes stay legible at the width of a pedestrian sign.
export function stroke(g,mat,x1,y1,x2,y2,z,w,d=.007) {
  box(g,mat,(x1+x2)/2,(y1+y2)/2,z,Math.hypot(x2-x1,y2-y1)+w*.35,w,d)
    .rotation.z=Math.atan2(y2-y1,x2-x1)
}
export function disc(g,mat,x,y,z,r,h=.012,n=14) {
  return cyl(g,mat,x,y,z,r,h,r,n).rotation.x=pi/2
}
export function ring(g,mat,x,y,z,r,w,n=18) {
  mesh(g,mat,new T.RingGeometry(r-w,r,n),x,y,z)
}
// Geometric stencil lettering for the studio and scale models.
export function forma(g,x,y,z,s,lit=false) {
  const mark=group(g,'FORMA lettering',x,y,z)
  mark.scale.setScalar(s)
  const mat=lit?opal:ink
  const line=(a,b,c,d)=>stroke(mark,mat,a,b,c,d,0,.13,.06)
  // F
  line(-2.26,-.5,-2.26,.51);line(-2.29,.47,-1.63,.47);line(-2.26,0,-1.78,0)
  ring(mark,mat,-1.048,0,.031,.528,.133,32)
  // R
  line(-.294,-.5,-.294,.51);line(-.322,.47,.125,.47)
  line(.125,.47,.303,.318);line(.303,.322,.303,.138)
  line(.303,.138,.141,-.004);line(.142,-.004,-.295,-.004);line(.011,-.01,.336,-.5)
  // M and A
  line(.604,-.5,.604,.51);line(.604,.49,.968,-.077)
  line(.968,-.077,1.328,.49);line(1.328,.51,1.328,-.5)
  line(1.552,-.5,1.95,.494);line(1.95,.494,2.342,-.5)
  line(1.676,-.178,2.201,-.178)
}
