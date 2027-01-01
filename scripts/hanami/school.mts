// One normalized loop, sampled by both the annual viewer and Stage.
// XZ radii are constrained to two sheltered basins clear of the bridge.
export type FishId='koi'|'goldfish'|'carp'
export const school:[FishId,number,number][]=[
  ['koi',1.12,0],['goldfish',1.21,1],['carp',1.03,2],['koi',.88,3],['koi',.94,4],
  ['goldfish',1.28,5],['goldfish',1,6],
  ['carp',1,7],['koi',.93,8],['goldfish',1.23,9]
]
const tau=2*Math.PI
export function swim(i:number,cycle:number){
  const u=cycle-Math.floor(cycle),t=tau*u,west=i>=7,inner=i===5||i===6
  // Winter slows the outer school. The inner pair moves against the shoal.
  const offset=west?(i-7)/3:inner?(i-5)/2:i/5
  const rate=inner?-2:west?1:2
  const a=(offset+.063)*tau+rate*(t-.19*Math.sin(t))+.085*Math.sin(i+3*t)
  const rx=inner?.8:west?1.47:1.81,rz=inner?.4:west?1.04:1.19
  const x=(west?-3.84:4.12)+rx*Math.cos(a)+.09*Math.sin(2*a)
  const z=rz*Math.sin(a)+.09*Math.cos(3*a)
  const y=-.405+.058*Math.sin(3*t+i*2.7)+.02*Math.sin(7*t-i)
  const phase=(24+i%4*4)*t+i*2.29-.8*Math.sin(t)
  const yaw=Math.atan2(Math.sign(rate)*(-rx*Math.sin(a)+.18*Math.cos(2*a)),
    Math.sign(rate)*(rz*Math.cos(a)-.27*Math.sin(3*a)))+.046*Math.cos(phase)
  return {position:[x,y,z],yaw,phase}
}
