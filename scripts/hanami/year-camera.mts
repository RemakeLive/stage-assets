// One continuous non-leap year. Locked view for the seasonal contact sheet.
export const duration=30
export const matched={from:[.6,1.6,9.47],to:[.03,1.81,.23],fov:55}
const start:[number[],number[]]=[[.03,1.66,14.34],[.23,2.2,5.15]]
const segments:[number,number,number,number[],number[],number[],number[]][]=[
  [0,9.6,54,...start,[.47,1.55,7.23],[-.26,1.61,-1.46]],
  [9.6,12,58,[-9.7,1.64,2.66],[-6.65,1.53,3.59],[-9.12,1.81,3.06],[-6.7,1.77,3.8]],
  [12,16.6,46,[5.68,2.56,2.57],[4.4,-.31,-.03],[4.37,1.96,2.48],[3.81,-.31,.1]],
  [16.6,20.6,49,[.24,1.72,4.75],[.44,1.63,-4.5],[-.28,2.34,-.09],[2.12,1.51,-7.45]],
  [20.6,24.6,54,[9.27,9.93,4.16],[.41,1.4,-.9],[6.61,6.97,.89],[.33,1.55,-1.22]],
  [24.6,30,54,[.61,1.61,8.77],[.13,1.85,.46],...start]
]
export const shots=segments.flatMap(([t,u,fov,from,to,end,look])=>[
  {at:t*1000,from,to,fov,cut:t>0},{at:u*1000-1,from:end,to:look,fov}
])
export function cameraAt(seconds:number){
  const now=seconds*1000
  for(let i=0;i<shots.length;i+=2){
    const a=shots[i],b=shots[i+1]
    if(now>=b.at+1&&i+2<shots.length)continue
    const u=Math.max(0,Math.min(1,(now-a.at)/(b.at-a.at)))
    const lerp=(p:number[],q:number[])=>p.map((x,j)=>x+(q[j]-x)*u)
    return {from:lerp(a.from,b.from),to:lerp(a.to,b.to),fov:a.fov}
  }
  throw Error('Missing camera segments')
}
