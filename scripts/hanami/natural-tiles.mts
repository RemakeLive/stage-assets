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
function bark(cherry:boolean){
  const rng=stream(1921),n=128,{pixel,line,png}=raster(n)
  const marks=Array.from({length:n},()=>rng())
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const t=y*2*PI/n
    const p=x+2.1*sin(t+sin(x*PI/8))+.63*sin(4*t+x*PI/16)
    const ridge=marks[(floor(p*.25)*4+n)%n],fiber=marks[(floor(p)+n)%n]
    const shade=min(255,floor((112+ridge*78+fiber*41+rng()*25)/6)*6)
    pixel(x,y,[shade,shade,shade])
  }
  for(let i=0;i<(cherry?132:42);i++){
    const x=rng()*n,y=rng()*n,w=1+rng()**2*(cherry?15:5)
    line(x,y,x+w,y-1,.62,[232,228,222])
    line(x,y+1,x+w,y,.74,[91,73,67])
  }
  return png()
}

// A single spray per quadrant. Root at the bottom, free tip at the top.
// V = 0 means the top of the PNG for a glTF texture.
function foliage(type:string){
  const flower=type==='flower',pine=type==='needle',oak=type==='oak'
  const {dot,line,png}=raster(512,flower?[255,213,228]:[192,204,160])
  const random=stream(737)
  const scale=(c:number[],f:number)=>c.map(v=>min(255,floor(v*f)))
  function blossom(x:number,y:number,r:number){
    const phase=random()*PI,shade=.84+.16*random()
    const tint=scale([255,199+floor(50*random()),241],shade)
    // Five notched petals, throat and pollen.
    for(let i=0;i<5;i++){
      const a=phase+i*2*PI/5,c=cos(a),s=sin(a)
      for(let j=1;j<=5;j++){
        const l=r*j*.13
        dot(x+c*l,y+s*l,r*(.18+j*.029),scale(tint,.57+.087*j))
      }
      for(const side of [-1,1])
        dot(x+r*(c*.78+side*s*.14),y+r*(s*.78-side*c*.14),r*.198,tint)
    }
    dot(x,y,r*.28,[192,61,96])
    for(let i=0;i<5;i++){
      const a=phase+i*2*PI/5
      dot(x+cos(a)*r*.25,y+sin(a)*r*.25,max(.75,r*.065),[255,216,152])
    }
  }
  function leaf(x:number,y:number,angle:number,len:number,green=false){
    const c=cos(angle),s=sin(angle)
    const shade=.54+floor(random()*10)*.05
    const base=green?[136,148,87]:[251,255,224]
    for(let i=0;i<len;i++){
      const t=i/len,w=sin(t*PI)**.76*len*(oak?.25+.08*sin(t*24):.215)
      const centerX=x+c*i,centerY=y+s*i
      const color=scale(base,shade*(.76+.22*t))
      dot(centerX,centerY,max(w,.75),color)
    }
    line(x,y,x+c*len*.89,y+s*len*.89,.65,scale(base,shade*1.08))
  }
  for(let q=0;q<4;q++){
    const x=128+256*(q%2),y=249+256*floor(q/2)
    const bend=(random()-.5)*53
    const brown=flower?[107,64,57]:[143,115,82]
    const shoots=[]
    let a=x,b=y
    for(let i=0;i<6;i++){
      const u=x+bend*sin((i+1)*.32),v=y-30*(i+1)
      line(a,b,u,v,2.5-i*.26,brown)
      shoots.push([a,b,u,v])
      a=u;b=v
      for(const side of [-1,1]){
        const dx=side*(i===0?49:i===5?26:58+random()*13)
        const dy=-25-random()*18
        const offset=-side*bend*.32
        const p=a+dx+offset,r=b+dy
        line(a,b,p,r,1.34,brown)
        shoots.push([a,b,p,r])
      }
    }
    for(const [x1,y1,x2,y2] of shoots){
      const angle=Math.atan2(y2-y1,x2-x1)
      const count=pine?40:flower?1:6
      for(let i=0;i<count;i++){
        const t=random(),u=x1+(x2-x1)*t,v=y1+(y2-y1)*t
        const a=angle+(i%2===0?1:-1)*(.24+random()*.99)
        const length=pine?13+random()*15:22+random()*13
        if(pine)line(u,v,u+cos(a)*length,v+sin(a)*length,.65+.35*random(),
          scale([238,255,221],.43+floor(random()*16)/28))
        else leaf(u,v,a,length,flower)
      }
    }
    if(flower)for(const [x1,y1,x2,y2] of shoots){
      for(let i=0;i<4;i++){
        const t=random()
        blossom(x1+(x2-x1)*t+random()*26-13,y1+(y2-y1)*t+random()*21-10,7+random()*8)
      }
    }
  }
  return png()
}
export const tiles={
  hanamiCherryBark:bark(true),hanamiFurrows:bark(false),
  hanamiBloom:foliage('flower'),hanamiPine:foliage('needle'),
  hanamiOak:foliage('oak'),hanamiLeaf:foliage('leaf'),
}
