// CC0. Paint tiny botanical studies into eight separate patches, using only
// typed arrays. No canvas, asset downloads or image decoder on the hot path.
import * as T from 'three'
const {cos,sin,PI,abs,hypot,max,min,floor}=Math
const cell=256,width=4*cell,height=2*cell

export function sprayTexture(species:string,flowering:boolean){
  const cherry=species==='sakura',pine=species==='pine',oak=species==='oak'
  const colored=flowering&&!cherry
  const bytes=new Uint8Array(width*height*4)
  // Color under transparent pixels avoids black fringes in distant mip levels.
  const bg=colored?[135,154,73]:[232,234,220]
  for(let i=0;i<bytes.length;i+=4){
    bytes[i]=bg[0];bytes[i+1]=bg[1];bytes[i+2]=bg[2]
    // A tiny coverage floor retains RGB through canvas PNG premultiplication.
    // It remains far below the alpha cutoff even in nearest filtering.
    bytes[i+3]=8
  }
  let state=cherry?1256:pine?3754:9266
  const r=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const tint=(c:number[],f:number)=>c.map(k=>max(0,min(255,f*k)))
  let ox=0,oy=0
  function dot(x:number,y:number,radius:number,c:number[]){
    const x0=max(3,floor(x-radius)),y0=max(3,floor(y-radius))
    const x1=min(cell-4,x+radius),y1=min(cell-4,y+radius)
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
      if((i-x)**2+(j-y)**2>radius*radius)continue
      const at=((oy+j)*width+ox+i)*4
      bytes[at]=c[0];bytes[at+1]=c[1];bytes[at+2]=c[2];bytes[at+3]=255
    }
  }
  function stroke(x:number,y:number,u:number,v:number,w:number,c:number[]){
    const count=max(1,Math.ceil(hypot(x-u,y-v)*1.4))
    for(let i=0;i<=count;i++)dot(x+(u-x)*i/count,y+(v-y)*i/count,w,c)
  }
  // Serrata has larger saw teeth and straighter secondary veins. Cherry
  // blades are more elongated, with a fine double serration and a bent tip.
  function leaf(x:number,y:number,a:number,length:number,tone:number){
    const dx=cos(a),dy=sin(a)
    const bend=(r()-.5)*.2,spread=(oak?.25:.207)*(.76+.33*r())
    const color=tint(colored?[153,182,91]:[247,255,219],tone)
    function point(t:number,s=0):[number,number]{
      const h=length*(s+bend*t*t)
      return [x+dx*length*t-dy*h,y+dy*length*t+dx*h]
    }
    for(let j=0;j<=length;j++){
      const t=j/length
      const teeth=(t*(oak?8:15))%1
      const w=spread*sin(PI*t)**(oak?.68:.88)*(1-(oak?.21:.08)*teeth)
      const [u,v]=point(t)
      for(const k of [-1,1]){
        const [p,q]=point(t,w*k)
        stroke(u,v,p,q,.68,tint(color,(.76+.21*t)*(k>0?1:.88)))
      }
    }
    const vein=tint(color,1.08)
    for(let j=0;j<8;j++)stroke(...point(j/8),...point((j+1)/8),.74,vein)
    for(let j=1;j<=6;j++)for(const k of [-1,1]){
      const t=j*.105
      stroke(...point(t),...point(t+.156,k*.78*spread*sin(PI*(t+.156))),.49,tint(vein,.91))
    }
  }
  function flower(x:number,y:number,radius:number){
    const phase=r()*PI,aspect=.62+.38*r()
    const base=tint([255,227+r()*28,243+r()*12],.86+.14*r())
    for(let i=0;i<5;i++){
      const a=i*2*PI/5+phase,c=cos(a),s=sin(a)
      for(let j=1;j<=6;j++){
        const t=j*.11
        dot(x+c*radius*t,y+s*radius*t*aspect,radius*(.117+.21*sin(t*2.2)),
          tint(base,.65+.53*t))
      }
      for(const k of [-1,1])dot(x+radius*(.78*c-.135*s*k),
        y+radius*(.78*s+.135*c*k)*aspect,.193*radius,base)
    }
    dot(x,y,radius*.31,[190,65,104])
    for(let i=0;i<7;i++){
      const a=i*2*PI/7+phase
      const u=cos(a)*radius,v=sin(a)*radius*aspect
      stroke(x,y,x+.32*u,y+.32*v,.42,[246,137,144])
      dot(x+.32*u,y+.32*v,.87,[255,220,134])
    }
  }
  function pollen(x:number,y:number,a:number,length:number,w:number){
    const sway=cos(a)*.6
    const base=pine?[230,157,65]:[235,208,107]
    for(let j=0;j<length;j+=1.4){
      const t=j/length
      const u=x+j*cos(a)+sway*sin(t*PI),v=y+j*sin(a)
      const d=w*(.53+.52*sin(t*PI))
      dot(u,v,d,tint(base,.64+.29*r()))
      for(let k=-1;k<=1;k++)
        dot(u+k*.74*d*sin(a),v-k*.74*d*cos(a),.56*d,tint(base,.77+.37*r()))
    }
  }
  function needles(x:number,y:number,a:number,length:number,brightness:number){
    const base=colored?[96,143,88]:[220,251,231]
    for(let i=0;i<25;i++){
      const q=i/25,t=q*length
      const u=x+cos(a)*t,v=y+sin(a)*t
      const angle=a+(i%2===0?1:-1)*(.2+.88*r())*(1-.57*q)
      const len=22+24*r()
      for(const j of [-1,1]){
        const b=angle+.099*j
        stroke(u,v,u+len*cos(b),v+len*sin(b),.8+.49*r(),
          tint(base,brightness*(.58+.54*r())))
      }
    }
    if(flowering)for(const k of [-1,0,1]){
      pollen(x+cos(a)*length*.56,y+sin(a)*length*.56,a+.38*k,12+r()*8,3.28)
    }
  }
  for(let q=0;q<8;q++){
    ox=q%4*cell;oy=floor(q/4)*cell
    const bend=(r()-.5)*58
    let x=128,y=251
    const wood=colored?[116,82,54]:[127,94,72]
    const shoots=[]
    for(let j=1;j<=6;j++){
      const t=j/6,u=128+bend*sin(PI*t),v=251-184*t
      stroke(x,y,u,v,3-1.76*t,wood)
      x=u;y=v
      for(const k of [-1,1]){
        const angle=-PI/2+k*(1.23-.42*t+.39*(r()-.5))
        const reach=(32+32*r())*(.68+.42*sin(PI*t))
        const bx=u+cos(angle)*reach,by=v+sin(angle)*reach
        stroke(u,v,bx,by,1.35,wood)
        shoots.push({x:u,y:v,bx,by,angle,reach})
      }
    }
    for(const {x,y,bx,by,angle,reach} of shoots){
      if(pine){
        needles(x,y,angle,reach,.84+.19*r())
        continue
      }
      if(cherry&&flowering){
        for(let j=0;j<2;j++){
          const a=angle+(j===0?1:-1)*(.48+.42*r())
          leaf(x,y,a,25+16*r(),.52)
        }
      }else{
        for(let i=0;i<5;i++){
          const t=.22+i*.18
          const a=angle+(i===4?0:(i%2===0?1:-1)*(.68+.37*r()))
          const length=min(28+28*r(),max(19,by-6))
          leaf(x+(bx-x)*t,y+(by-y)*t,a,length,.74+.33*r())
        }
      }
    }
    if(flowering)for(const {x,y,bx,by,angle} of shoots){
      if(cherry){
        for(let i=0;i<5+q%4;i++){
          const t=r(),u=x+(bx-x)*t,v=y+(by-y)*t
          const a=angle+(i%2===0?1:-1)*1.01
          const reach=r()*29,p=u+cos(a)*reach,s=v+sin(a)*reach
          stroke(u,v,p,s,.62,wood)
          flower(p,s,6.2+8.4*r())
        }
        flower(bx,by,9+5*r())
      }else if(oak)for(let i=0;i<2;i++){
        pollen(bx,by,PI/2+(i-.5)*.42,24+22*r(),2.21)
      }
    }
  }
  const map=new T.DataTexture(bytes,width,height,T.RGBAFormat)
  map.name=species+(flowering?' · flowers':' · leaves')
  map.colorSpace=T.SRGBColorSpace
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

// Texture small parts separately so the leaf midrib and overlapping cone
// scales stay readable even on the smaller version of each mesh.
export function detailTexture(species:string,kind:string){
  if(species==='pine'&&kind==='leaf'||species==='sakura'&&kind==='fruit')return null
  const size=128,data=new Uint8Array(size*size*4)
  const frac=(x:number)=>x-floor(x)
  const ridge=(x:number,w:number)=>max(0,1-abs(x)/w)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size
    const s=abs(2*u-1)
    const grain=sin(x*.63+y*1.2)*cos(x*3.7-y*.94)*.04
    let light
    if(kind==='leaf'){
      const phase=v*(species==='sakura'?10:8)-s*.92-.42*s*s
      const vein=ridge(frac(phase)-.5,.068)
      light=.862+.105*vein+.14*ridge(s,.035)+grain+.02*cos(phase*11*PI)
    }else if(kind==='petal'){
      light=.956+.05*sin(PI*(9*s+1.47*v))+grain*.4
    }else if(kind==='fruit'&&species==='oak'&&v>.41){
      light=.935+.045*sin(PI*28*u)+grain
    }else{
      const bud=kind==='buds',cap=species==='oak'&&!bud
      const row=v*(bud?5:cap?14:9)
      const d=2*abs(frac(u*(bud?5:cap?21:11)+.5*floor(row))-.5)
      const t=frac(row)
      const edge=t-.83+.26*d*d
      light=.72+.24*t-.24*d*d-.39*ridge(edge,.13)+.19*ridge(edge+.16,.17)+grain
      if(bud)light=.51+.49*light
    }
    const at=(y*size+x)*4
    data[at]=data[at+1]=data[at+2]=min(255,max(0,light*255))
    data[at+3]=255
  }
  const map=new T.DataTexture(data,size,size,T.RGBAFormat)
  map.name=species+' · '+kind
  map.colorSpace=T.SRGBColorSpace
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}
