// SPDX-License-Identifier: MIT
// Original CC0 mackerel coat. Chart coordinates are in pixels of the hero atlas.
// First/last columns of a wrapped chart meet on the underside or back.
import * as T from 'three'

const charts = {
  face:[0,0,1024,296], body:[0,296,512,480], tail:[512,296,152,480],
  fore:[664,296,160,480], hind:[824,296,200,480],
  ear:[0,776,272,248], eye:[272,776,248,248], toe:[520,776,504,248]
}
const gap = 8
export function chartUV(name,u,v) {
  const [x,y,w,h] = charts[name]
  return [(x+gap+(w-gap*2)*u)/1024,(y+gap+(h-gap*2)*v)/1024]
}
const {abs,sin,cos,sqrt,floor,PI,max,min,exp} = Math
const clamp = a=>max(0,min(1,a))
const lerp = (a,b,n)=>a+(b-a)*n
const mix = (a,b,n)=>[lerp(a[0],b[0],n),lerp(a[1],b[1],n),lerp(a[2],b[2],n)]
const scale = (a,n)=>[a[0]*n,a[1]*n,a[2]*n]
function ease(a,b,t) {
  const s=clamp((t-a)/(b-a))
  return s*s*(3-2*s)
}
const line = (d,w)=>ease(w*1.58,w*.46,abs(d))
const gaussian = x=>exp(-x*x)

function grain(seed) {
  function hash(x,y) {
    let h=Math.imul(x,0x9e3779b1)^Math.imul(y,0x1b873593)^seed
    h=Math.imul(h^(h>>>16),0x85ebca6b)
    h=Math.imul(h^(h>>>13),0xc2b2ae35)
    return ((h^(h>>>16))>>>0)/2147483648-1
  }
  return (x,y)=>{
    const i=floor(x), j=floor(y), u=x-i, v=y-j
    return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)
  }
}

// Same base / marking / accent / bib order as the Pet Studio recipe.
export const tabby = ['#b38e69','#302421','#895a39','#fff3d9']
export function coat(seed,compact,palette,iris,tuxedo,legs) {
  const N=compact?512:1024, n=grain(seed)
  const [honey,ink,amber,ivory,green]=[...palette,iris].map(color=>{
    const hex=new T.Color(color).getHex()
    return [hex>>>16,hex>>8&255,hex&255]
  })
  const rgba=new Uint8Array(N*N*4), rough=new Uint8Array(N*N*4)
  function pigment(chart,u,v,w,h) {
    if(chart==='body') u=.5+abs(u-.5)
    const a=(u-.5)*2*PI, c=cos(a), s=sin(a), X=u*w, Y=v*h
    // Correlated guard hairs oriented along each chart's growth direction.
    let dx=0,dy=1
    if(chart==='body') {dx=.64*s;dy=.86}
    if(chart==='face') {dx=sin(a*1.6);dy=(v-.4)*1.6}
    const length=max(.1,sqrt(dx*dx+dy*dy))
    dx/=length;dy/=length
    const g=.36*n(.85*X,.85*Y)+.31*n(.85*(X+dx),.85*(Y+dy))+
      .25*n(.85*(X+2*dx),.85*(Y+2*dy))+.18*n(.85*(X+3*dx),.85*(Y+3*dy))
    const mottling=n(19*c+11*s,24*v)
    const t=v+.012*g+.007*mottling
    const lint=1+.40*g+.065*mottling+.035*n(X*.18,Y*.18)
    let color=honey
    if(chart==='eye') {
      const x=(u-.5)*2,y=(v-.5)*2,r=sqrt(x*x+y*y), theta=Math.atan2(y,x)
      const stria=n(77*theta,r*9)*.19+n(155*theta,r*3)*.13
      const pupil=abs(x)/.31 + (y/.92)**2
      color=mix([191,132,51],green,ease(.15,.63,r))
      color=scale(color,.97+stria-.48*y-.28*gaussian((r-.82)/.15))
      color=mix(color,[12,18,17],ease(.87,.97,r))
      return [mix(color,[6,9,13],ease(1.035,.965,pupil)),39]
    }
    if(tuxedo&&chart!=='ear'){
      const m=abs(a)*55+g*2.4, y=234+94*t
      const base=mix(honey,ink,.28+.13*mottling+.31*c)
      let bib=0
      if(chart==='face') bib=ease(4,-3,m-4-.0019*(293-y)**3)*ease(296,285,y)
      if(chart==='body') bib=ease(-.43,-.56,c+.075*g+.085*mottling+.12*sin(t*24))*ease(.67,.40,t)
      if(chart==='fore'||chart==='hind') bib=ease(.32,.28,t-.05*c-.03*s)
      if(chart==='toe') bib=1
      color=mix(base,ivory,bib)
    } else if(chart==='face') {
      // Distances around the skull are converted to approximate millimetres
      // for the M, pale eyeliner, cheek sweeps and bifurcating nose bridge.
      const m=abs(a)*55+g*2.3, y=234+v*94+1.9*g+.85*mottling
      const ex=m-21, ey=y-281-.18*ex
      const e=sqrt((ex/11.4)**2+(ey/8.6)**2)
      color=mix(honey,amber,.74*gaussian(m/14)*gaussian((y-273)/20))
      const brow=line(m-6-.1*(y-307),3.4)*ease(298,311,y)
      const mLine=line(m-17+.68*(y-297),2.1)*ease(295,299,y)*ease(318,308,y)
      const wing=line(m-20-(y-302)*.38,3.5)*ease(299,306,y)
      const cap=line(m-31-(y-304)*.65,3.7)*ease(296,314,y)
      const flick=line(ey+2+.08*max(0,m-36)+2*sin(.11*m),1.94)*ease(28,36,m)*ease(103,68,m)
      const cheek=line(y-257-.21*m-3*sin(.055*m+1.7),3.6)*ease(16,32,m)*ease(114,70,m)
      const jaw=line(y-238-.29*m+3*sin(.063*m),3.1)*ease(32,44,m)*ease(115,76,m)
      const blaze=line(m-14+.34*(281-y),1.45)*ease(260,276,y)*ease(282,278,y)
      const stripes=max(brow,mLine,wing,cap,flick,cheek,jaw,blaze,
        .8*line(sin(m*.134+.03*y),.48)*ease(88,98,m))
      color=mix(color,ivory,.81*line(e-1.39,.41))
      color=mix(color,ivory,max(ease(261,252,y),gaussian((y-254)/10)*ease(36,19,m)))
      color=mix(color,ink,max((.82+.12*mottling)*stripes,ease(1.23,1,e)))
    } else if(chart==='body') {
      const flank=(1-c)/2
      const bend=t+(.039-.16*ease(.71,.31,t))*flank+.009*sin(t*38+4*flank)+.013*sin(t*22-7*flank)
      const bars=line(sin(PI*15*bend),.55+.18*sin(23*bend+.8))*ease(.91,.58,flank+.11*sin(t*39))
      const broken=.40+.56*ease(-.6,.36,n(bend*30,flank*13))
      color=mix(honey,amber,.68*ease(.59,.02,flank))
      color=mix(color,ink,max(bars*broken,.95*ease(.075,.009,flank)))
      color=mix(color,ivory,ease(.59,.995,flank+.037*mottling+.055*g))
      const ruff=mix(honey,ink,.77*line(sin((t+.04*flank)*PI*12),.55))
      color=mix(color,mix(ruff,ivory,ease(.44,.82,flank+.025*sin(t*22)+.048*g)),ease(.32,.18,t))
    } else if(chart==='tail') {
      color=mix(honey,amber,.29+.19*c)
      color=mix(color,ink,max(line(sin(t*PI*10+.35*s+.18*sin(t*22)),.65),ease(.84,.89,t)))
    } else if(chart==='fore'||chart==='hind') {
      const wave=t+.035*s+.018*sin(t*18+2*s)
      const bands=line(sin(wave*PI*8),.61)*ease(.13,.38,t)*ease(1,.73,t)
      color=mix(honey,ink,bands*(.72+.17*mottling))
      color=mix(color,ivory,ease(.23,.15,t-.03*c))
    } else if(chart==='ear') {
      const pink=mix([98,47,46],[238,155,149],ease(.12,.8,t))
      color=mix(honey,ink,.64*ease(.16,.9,t))
      color=mix(color,ivory,.75*ease(.09,.49,c+.14*g))
      color=mix(color,pink,ease(.39,.72,c+.21*g)*ease(.97,.73,t))
    } else color=ivory
    const rgb=scale(color,lint), roughness=Math.round(210+g*38)
    if(legs[chart] && v>.51) {
      const [x,y,amount]=legs[chart](u,v)
      if(amount>0) {
        const [torso,r]=pigment('body',x,y,...charts.body.slice(2))
        return [mix(rgb,torso,amount),Math.round(lerp(roughness,r,amount))]
      }
    }
    return [rgb,roughness]
  }
  for(const [name,[x,y,w,h]] of Object.entries(charts)) {
    for(let j=y*N/1024;j<(y+h)*N/1024;j++) for(let i=x*N/1024;i<(x+w)*N/1024;i++){
      let u=((i+.5)*1024/N-x-gap)/(w-2*gap)
      const v=clamp(((j+.5)*1024/N-y-gap)/(h-2*gap))
      u=name==='eye'?clamp(u):u-floor(u)
      const [rgb,r]=pigment(name,u,v,w,h), p=4*(j*N+i)
      for(let k=0;k<3;k++) rgba[p+k]=min(255,max(0,Math.round(rgb[k])))
      rgba[p+3]=rough[p]=rough[p+2]=rough[p+3]=255
      rough[p+1]=r
    }
  }
  function tex(data,label) {
    const t=new T.DataTexture(data,N,N)
    t.name=(tuxedo?'Tuxedo ':'Tabby ')+label
    t.minFilter=T.LinearMipMapLinearFilter
    t.magFilter=T.LinearFilter
    t.generateMipmaps=true
    t.needsUpdate=true
    return t
  }
  const map=tex(rgba,'guard hairs and iris')
  map.colorSpace=T.SRGBColorSpace
  // Differentiate the directional guard-hair field on the padded charts.
  // Use a lower frequency for the normal map and keep the wet iris smooth.
  const width=N/2, normal=new Uint8Array(width*width*4)
  const height=(x,y)=>rough[4*(min(N-1,max(0,y))*N+min(N-1,max(0,x)))+1]
  for(let y=0;y<width;y++)for(let x=0;x<width;x++){
    const i=4*(y*width+x),u=x*2,v=y*2
    const strength=height(u,v)>120?.66:0
    const dx=clamp(.5+(height(u-1,v)-height(u+1,v))*strength/256)
    const dy=clamp(.5+(height(u,v-1)-height(u,v+1))*strength/256)
    normal[i]=min(252,Math.round(dx*64)*4)
    normal[i+1]=min(252,Math.round(dy*64)*4)
    normal[i+2]=255
    normal[i+3]=255
  }
  const normalMap=new T.DataTexture(normal,width,width)
  normalMap.needsUpdate=true
  return {map,normalMap,roughnessMap:tex(rough,'micro roughness')}
}
