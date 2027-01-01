// Botanical studies, CC0. Original pixels, drawn offline with no external images.
import {deflateSync} from 'node:zlib'
import {chunk} from '../pixel-glb.mjs'

export function stream(seed:number){
  let s=seed>>>0
  return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
}
const {abs,cos,sin,floor,min,max,PI,hypot}=Math
function raster(n:number,background?:number[]){
  const raw=Buffer.alloc((n*4+1)*n)
  function pixel(x:number,y:number,c:number[],a=255){
    if(x<0||y<0||x>=n||y>=n)return
    let i=floor(y)*(n*4+1)+1+floor(x)*4
    raw[i++]=c[0]
    raw[i++]=c[1]
    raw[i++]=c[2]
    raw[i]=a
  }
  if(background)for(let j=0;j<n;j++)for(let i=0;i<n;i++)pixel(i,j,background,0)
  function dot(x:number,y:number,r:number,c:number[]){
    for(let j=floor(y-r);j<=y+r;j++)for(let i=floor(x-r);i<=x+r;i++)
      if((x-i)**2+(y-j)**2<r*r)pixel(i,j,c)
  }
  function line(x:number,y:number,u:number,v:number,r:number,c:number[]){
    const m=Math.ceil(hypot(u-x,v-y)*1.4)
    for(let i=0;i<=m;i++)dot(x+(u-x)*i/m,y+(v-y)*i/m,r,c)
  }
  function png(){
    const h=Buffer.alloc(13)
    h.writeUInt32BE(n)
    h.writeUInt32BE(n,4)
    h[8]=8
    h[9]=6
    return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),
      chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))])
  }
  return {pixel,dot,line,png}
}
// Cherry lenticels weather into horizontal slits in the young bark.
// Periodic relief is sampled for all three PBR channels, including the seam.
function bark(){
  const n=192,random=stream(481)
  const base=raster(n),normal=raster(n),rough=raster(n)
  const relief=new Float32Array(n*n)
  const index=(x:number,y:number)=>((y+n)%n)*n+(x+n)%n
  const marks=Array.from({length:n},()=>random())
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x*2*PI/n,v=y*2*PI/n
    const bend=x+2.4*sin(2*v+sin(u*7))+.68*sin(7*v+u*9)
    const k=floor(bend)
    const fiber=marks[(k+n)%n],ridge=marks[(floor(k/6)*6+n)%n]
    relief[index(x,y)]=.36*ridge+.17*fiber+.18*sin(4*u+v)+.12*sin(13*u+3*cos(2*v))+
      .07*sin(v*19+2*sin(4*u))+.06*random()
  }
  for(let i=0;i<166;i++){
    const x=floor(random()*n),y=floor(random()*n)
    const span=3+floor(random()**2*27)
    for(let j=0;j<span;j++){
      const t=j/span,k=y+floor(.7*sin(t*PI)+t*1.8)
      const strength=sin(PI*t)**.45*(.34+.12*random())
      relief[index(x+j,k)]-=strength
      relief[index(x+j,k-1)]+=.77*strength
      if(span>12)relief[index(x+j,k+1)]+=.39*strength
    }
  }
  const level=(v:number,step:number)=>min(255,max(0,Math.round(v/step)*step))
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const h=relief[index(x,y)]
    const value=level(146+h*100,6)
    base.pixel(x,y,[value,level(value*(.94+.08*h),6),level(value*(.93+.09*h),6)])
    const dx=relief[index(x-1,y)]-relief[index(x+1,y)]
    // Positive tangent Y follows increasing V, down the glTF image.
    const dy=relief[index(x,y-1)]-relief[index(x,y+1)]
    const f=127/hypot(dx,dy,1)
    normal.pixel(x,y,[level(128+dx*f,8),level(128+dy*f,8),level(128+f,4)])
    rough.pixel(x,y,[255,level(238-h*58,8),0])
  }
  return {woodlandBark:base.png(),woodlandGrain:normal.png(),woodlandRough:rough.png()}
}

// Nine independent, layered botanical drawings. Each has a blossom at
// the same local UV (1/2, 1/6), the attachment point for loose petals.
function bloom(){
  const cell=192,n=cell*3,random=stream(5021)
  const {line,dot,png}=raster(n,[255,221,234])
  const tint=(c:number[],f:number)=>c.map(channel=>min(255,floor(channel*f)))
  function flower(x:number,y:number,r:number,light:number){
    const angle=random()*2*PI
    const color=tint([255,205+random()*50,242],light)
    for(let i=0;i<5;i++){
      const a=angle+i*2*PI/5,c=cos(a),s=sin(a)
      for(let j=1;j<5;j++){
        const d=r*j*.167
        dot(x+c*d,y+s*d,r*(.14+j*.044),tint(color,.61+.092*j))
      }
      for(const k of [-1,1])
        dot(x+r*(.78*c+.14*k*s),y+r*(.78*s-.14*k*c),.19*r,color)
    }
    dot(x,y,r*.28,[187,60,90])
    for(let i=0;i<5;i++){
      const a=angle+i*2*PI/5
      dot(x+cos(a)*.27*r,y+sin(a)*.27*r,.86,[255,211,135])
    }
  }
  for(let q=0;q<9;q++){
    const x=cell*(q%3)+96,y=cell*floor(q/3)+32
    const wood=[118,73,66],bend=(random()-.5)*46
    const clusters=[]
    let bx=x,by=y+155
    for(let i=1;i<=6;i++){
      const t=i/6
      const cx=x+bend*sin(PI*t),cy=y+155*(1-t)
      line(bx,by,cx,cy,2.2-t*1.45,wood)
      if(i<6)for(const sign of [1,-1]){
        const reach=(32+random()*36)*(i===1?.6:1)
        const endX=x+sign*reach,endY=cy-7-random()*25
        line(cx,cy,endX,endY,1.08,wood)
        const a=Math.atan2(endY-cy,endX-cx)+sign*.75
        const len=12+random()*17
        for(let j=1;j<len;j++)
          dot(cx+cos(a)*j,cy+sin(a)*j,sin(PI*j/len)*5,[157,160,92])
        line(cx,cy,cx+cos(a)*len,cy+sin(a)*len,.52,[205,199,132])
        clusters.push([endX,endY],[endX*.5+cx*.5,endY*.5+cy*.5])
      }
      clusters.push([cx,cy])
      bx=cx;by=cy
    }
    for(const layer of [0,1])for(const [u,v] of clusters){
      const count=layer===0?1:1+floor(2*random())
      for(let i=0;i<count;i++){
        const a=random()*2*PI,d=random()*13
        flower(u+d*cos(a),v+d*sin(a),5+random()*6,.7+layer*.17+random()*.12)
      }
    }
    flower(x,y,11,1)
  }
  return png()
}

export const tiles={...bark(),woodlandBlossom:bloom()}
