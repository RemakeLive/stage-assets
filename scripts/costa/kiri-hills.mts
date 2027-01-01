import type {Group as CostaGroup} from 'three'
import * as T from 'three'
import {mesh} from './villa-kit.mjs'
import {finish} from './street-kit.mjs'

// Removable tour context. Fit a ring to the four straight sides of the site.
export function hills(root:CostaGroup){
  const pos:number[]=[],colors:number[]=[],indices:number[]=[]
  const near=new T.Color(0x667444),far=new T.Color(0x264d51)
  const n=128
  const {cos,sin,PI,max,abs}=Math
  const rings=[0,.26,1.5,4,7,11,15,21,25,28,34,38,45,56,80]
  for(const [j,r] of rings.entries()){
    for(let i=0;i<n;i++){
      const a=2*PI*i/n,b=1/max(abs(cos(a)),abs(sin(a)))
      const h=.45+.26*sin(7*a+r*.061)+.16*sin(17*a-r*.084)+.09*sin(31*a)+.06*cos(i*31)
      const y=-.265+Math.min(1,r/26)*h*(12+3.9*sin(r*.25))+max(0,r-31)*.15
      pos.push(cos(a)*(b*11.99+r),y,sin(a)*(b*10.49+r))
      colors.push(...near.clone().lerp(far,Math.min(1,r/17)).multiplyScalar(.91+.09*cos(i+j)+.15*sin(j*2.4)).toArray())
      if(j){
        const v=n*j+i,w=n*j+(i+1)%n
        indices.push(v-n,w-n,v,v,w-n,w)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  mesh(root,finish('Cloud forest',0xffffff,.91,0,'canopy',{vertexColors:true}),geo,0,0,0)
}
