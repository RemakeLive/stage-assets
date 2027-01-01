import type {Wind} from './wind.mjs'
interface DriftOptions {sources:number[][];wind:Wind;release?:(p:number[],t:number)=>number[];count?:number;seed?:number;duration?:number}
// Hanami · CC0. Renderers share one periodic simulation in metres and seconds.
// This module is independent of Three, the DOM, playback rate and wall time.
const {abs,cos,sin,PI,hypot,min,max,floor,round,exp}=Math
const tau=2*PI,gravity=9.81,minSize=.0001
const smooth=(x:number)=>{
  x=min(1,max(0,x))
  return x*x*(3-2*x)
}

// Same 160 radial segments and three sloping soil rings as park-land.mjs.
// The parametric angle isn't the polar angle. Use the actual sector edge,
// then the ratio of signed triangle areas to find the fractional radius.
const bank=Array.from({length:161},(_,i)=>{
  const a=tau*i/160
  const wave=1+.094*sin(3*a)+.068*cos(5*a)+.047*sin(8*a)+.037*cos(11*a)
  const x=8.18*cos(a)*wave+.69*cos(a)**2
  const z=3.31*sin(a)*(1+(wave-1)*min(1,abs(x)*.37))+.097*cos(a*8)
  return {x,z,angle:Math.atan2(z,x)+(i>80?tau:0)}
})
function shore(x:number,z:number){
  let a=Math.atan2(z,x)
  if(a<bank[0].angle)a+=tau
  let low=0,high=160
  while(high-low>1){
    const mid=(low+high)>>1
    if(bank[mid].angle<a)low=mid
    else high=mid
  }
  const u=bank[low],v=bank[high]
  return (x*(v.z-u.z)-z*(v.x-u.x))/(u.x*v.z-u.z*v.x)
}

export function surface(x:number,z:number,y:number){
  if(abs(x)<=1.04&&abs(z)<3.85){
    const deck=.0375+.795*(1-(z/3.85)**2)
    // Let petals carried under the bridge float through its shadow.
    if(y>=deck-.024)return deck
  }
  if(z>=3.85&&z<=17.92||z<=-3.85&&z>=-8.46){
    const k=min(1,(-z-3.85)/4.57)
    const path=z>0?1.1*sin((z-3.85)*.4):3.9*smooth(k)
    if(abs(x-path)<1.089+(z<0?.66*sin(PI*k)**2:0))return .0295
  }
  if(abs(x)>10.9||abs(z)>4.25)return 0
  const r=shore(x,z)
  if(r>=1)return 0
  const soil=r>.972?-.156*(1-r)/.028:-.156-.234*(.972-r)/.042
  return max(soil,-.18+.003*sin(x*7+z*13))
}

function sequence(seed:number,i:number){
  let n=(seed^Math.imul(i+1,0x9e3779b9))>>>0
  return ()=>{
    n=(n+0x6d2b79f5)>>>0
    let a=Math.imul(n^(n>>>15),n|1)
    a^=a+Math.imul(a^(a>>>7),a|61)
    return ((a^(a>>>14))>>>0)/4294967296
  }
}

// Each particle gets a private clock origin and independent random stream.
// The source changes behind a short, subpixel-scale hold. Preserve the
// discontinuity when baking sparse transform keys using breaks(i).
export function drift({sources,wind,release=point=>point,count=500,seed=24,duration=22}:DriftOptions){
  if(!Number.isInteger(count)||count<0||!Number.isFinite(duration)||duration<=0)
    throw RangeError('Expected a particle count and a positive duration')
  if(!sources||(!sources.length&&count)||typeof wind!=='function')
    throw TypeError('Petal anchors and a wind field are required')
  for(const point of sources){
    if(!point||point.length!==3||!point.every(Number.isFinite))
      throw TypeError('Expected finite [x,y,z] anchors')
  }

  // Two integrations per stored frame. Adjust dt by a fraction of a tick
  // for non-integral clip lengths so there is no partial interval at wrap.
  const frames=Math.ceil(duration*30)
  const dt=duration/(2*frames),stride=7
  const data=new Float32Array(count*frames*stride)
  const resets:Float64Array[]=[]
  const dryDrag=exp(-11*dt),wetDrag=exp(-6*dt)
  for(let i=0;i<count;i++){
    const rand=sequence(seed,i)
    const reset=[]
    let start=floor(rand()*frames)
    const flights=[]
    let total=0
    // Allocate more of the loop to high releases. Avoid forcing a petal
    // to land at key time: a late gust can keep it in the air as it fades.
    for(;;){
      const anchor=sources[floor(rand()*sources.length)]
      const terminal=.83+.42*rand()
      const weight=max(.5,anchor[1])/terminal+1.12+rand()*1.17
      if(flights.length&&total+weight>duration*1.025)break
      flights.push({anchor,terminal,weight})
      total+=weight
    }
    let elapsed=0,offset=0
    for(const {anchor,terminal,weight} of flights){
      elapsed+=weight
      const end=round(frames*elapsed/total),length=end-offset
      offset=end
      const span=length*dt*2
      reset.push(start*duration/frames)
      let [x,y,z]=release(anchor,start*duration/frames)
      let vx=0,vy=0,vz=0,landed=false
      const size=.026+.034*rand()**1.5
      const clearance=.003+size*.11
      const drag=gravity/(terminal*terminal)
      const freq=6+5*rand(),phase=tau*rand(),heading=tau*rand()
      const spin=(rand()>.5?1:-1)*(.87+2.08*rand())
      let pitch=0,yaw=heading,roll=0
      for(let tick=0;tick<2*length;tick++){
        const age=tick*dt,t=((2*start+tick)%(2*frames))*dt
        const air=wind(t,x,y,z)
        const flap=phase+age*freq
        const curl=sin(flap),twist=cos(flap*.67+phase)
        const level=y>1.1?0:surface(x,z,y)
        if(tick%2===0){
          const k=(i*frames+(start+tick/2)%frames)*stride
          const fade=smooth((age-.05)/.32)*smooth((span-age-.11)/.47)
          data[k]=x;data[k+1]=y;data[k+2]=z
          data[k+3]=pitch;data[k+4]=yaw;data[k+5]=roll
          // A negative size is an internal marker, never a rendered scale.
          data[k+6]=tick?size*fade:-1
        }

        if(landed){
          // Ground arrests lateral motion quickly. Water instead carries
          // a small part of the local air velocity along the surface.
          const wet=level<-.171
          if(wet){
            vx=wetDrag*vx+(1-wetDrag)*(.039*air[0]+.016*sin(2*t+z))
            vz=wetDrag*vz+(1-wetDrag)*(.039*air[2]+.014*cos(1.8*t+x))
            yaw+=dt*(.13*spin+.16*sin(1.8*t+x))
          }else{
            vx*=dryDrag
            vz*=dryDrag
          }
          const u=x+dt*vx,v=z+dt*vz
          const h=surface(u,v,y)
          // Stop at an edge instead of snapping between the deck and pond.
          if(abs(h-level)<.009){
            x=u;z=v;y=h+clearance
          }else vx=vz=0
          pitch*=dryDrag
          roll*=dryDrag
          continue
        }

        // Spatial eddies are shared by nearby petals. The phase and yaw
        // of each folded blade give it its own flutter and lateral lift.
        const eddy=sin(.93*x+.51*z-2.36*t+.43*y)
        const wake=cos(.84*z-1.17*y+1.85*t)
        const wx=air[0]+.18*eddy+.07*wake
        const wy=air[1]+.12*eddy*wake
        const wz=air[2]+.27*wake-.14*eddy
        const spinRate=spin*(1+.34*twist)+.75*eddy
        yaw+=dt*spinRate
        const touch=smooth((y-level-clearance)/.16)
        pitch=touch*(.84*curl+.24*wake)
        roll=touch*(.48*twist+.23*eddy)
        const lift=gravity*(.46*curl+.21*twist)
        const dx=vx-wx+dt*lift*cos(yaw)
        const dy=vy-wy-dt*gravity
        const dz=vz-wz+dt*lift*sin(yaw)
        // Integrate quadratic relative-air drag analytically between
        // force kicks. Tilting a petal reduces its projected drag area.
        const area=.64+.36*cos(pitch)*cos(roll)
        const damping=1/(1+dt*drag*area*hypot(dx,dy,dz))
        vx=wx+dx*damping
        vy=wy+dy*damping
        vz=wz+dz*damping
        x+=vx*dt
        z+=vz*dt
        const h=y>1.1?0:surface(x,z,y)
        y+=vy*dt
        if(y<h+clearance){
          y=h+clearance
          landed=true
          vy=0
          vx*=.085
          vz*=.085
        }
      }
      start=(start+length)%frames
    }
    resets.push(Float64Array.from(reset.sort((a,b)=>a-b)))
  }

  function sample(i:number,t:number,out:number[]|Float32Array=[]){
    const f=((t%duration+duration)%duration)*frames/duration
    // Correct rounding on exact frame boundaries returned by breaks().
    const n=floor(f+1e-9)
    const a=(i*frames+n%frames)*stride,b=(i*frames+(n+1)%frames)*stride
    const u=data[b+6]<0?0:max(0,f-n)
    for(let j=0;j<stride;j++)out[j]=data[a+j]+u*(data[b+j]-data[a+j])
    out[6]=max(minSize,out[6])
    return out
  }
  return {sample,count,bytes:data.byteLength+resets.reduce((n,a)=>n+a.byteLength,0),
    breaks:(i:number)=>Array.from(resets[i])}
}
