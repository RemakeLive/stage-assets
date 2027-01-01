// SPDX-License-Identifier: MIT
// Y points up, north is -Z, east is +X. All radiance values are relative linear RGB.
const deg = Math.PI / 180
const clamp = (x: number) => Math.max(0, Math.min(1, x))
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a))
  return t*t*(3-2*t)
}
const lerp = (a: number,b: number,t: number) => a+(b-a)*t
const mix = (a: number[],b: number[],t: number) => a.map((v,i)=>lerp(v,b[i],t))
export const scale = (a: number[],t: number) => a.map(x=>x*t)
const add = (...v: number[][]) => [0,1,2].map(i=>v.reduce((s,c)=>s+c[i],0))
const dot = (a: number[],b: number[])=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const wrap = (t: number,d: number) => ((t%d)+d)%d
type Ray = ArrayLike<number> & Iterable<number>
const unit = (v: Ray) => {
  const l = Math.hypot(...v)
  if (!Number.isFinite(l)||l===0||v.length!==3) throw RangeError('Expected a nonzero direction')
  return [v[0]/l,v[1]/l,v[2]/l]
}
export function direction(azimuth: number, elevation: number) {
  if (!Number.isFinite(azimuth)||!Number.isFinite(elevation)) throw RangeError("Expected finite angles")
  const a = azimuth*deg, h = elevation*deg
  return [Math.sin(a)*Math.cos(h),Math.sin(h),-Math.cos(a)*Math.cos(h)]
}
function solar(c: SkySettings) {
  if (c.azimuth != null) return direction(c.azimuth,c.elevation)
  const a = (wrap(c.hour,24)-12)*15*deg, l=c.latitude*deg, d=c.declination*deg
  const meridian = Math.cos(a)*Math.cos(d)
  return [-Math.sin(a)*Math.cos(d),Math.sin(l)*Math.sin(d)+Math.cos(l)*meridian,
    Math.sin(l)*meridian-Math.cos(l)*Math.sin(d)]
}

const fields = {
  hour:[0,24,15.7],latitude:[-90,90,38],declination:[-24,24,0],
  azimuth:[0,360], elevation:[-90,90],
  turbidity:[1,10,2.2], rayleigh:[0,2,1], mie:[0,3,1], anisotropy:[0,.95,.78],
  exposure:[.3,2,1], coverage:[0,1,.46], cirrus:[0,1,.24], density:[0,3,1],
  wind:[0,4,1], heading:[0,360,35], loop:[0,3600,24],
  seed:[0,4294967295,152238], moonAzimuth:[0,360,267], moonElevation:[-90,90,11],
  moon:[0,2,1], stars:[0,2,1], sunRadius:[.1,2,.44]
}
type SunAngles = 'azimuth' | 'elevation'
export type SkySettings = Readonly<Record<Exclude<keyof typeof fields, SunAngles>, number> & (
  { azimuth: number; elevation: number } | { azimuth?: undefined; elevation?: undefined }
)>
export type SkyInput = Partial<Record<keyof typeof fields, number>>
const record = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v)
function complete(c: Record<string, number>): c is Record<string, number> & SkySettings {
  return Object.keys(fields).every(key => key === 'azimuth' || key === 'elevation' || Object.hasOwn(c,key))
    && (c.azimuth === undefined) === (c.elevation === undefined)
}
export function recipe(input: unknown = {}): SkySettings {
  if (!record(input)) throw TypeError('Expected sky settings')
  for (const key of Object.keys(input)) if (!Object.hasOwn(fields,key)) throw TypeError('Unknown sky setting '+key)
  const c: Record<string, number> = {}
  for (const [key,[min,max,fallback]] of Object.entries(fields)) {
    const x=Object.hasOwn(input,key)?input[key]:fallback
    if (x===undefined && fallback===undefined) continue
    if (typeof x !== 'number' || !Number.isFinite(x)||x<min||x>max) throw RangeError('Invalid '+key)
    c[key]=x
  }
  if (!Number.isInteger(c.seed)) throw RangeError('Expected a uint32 seed')
  if (!complete(c)) throw RangeError('Specify both azimuth and elevation')
  if (c.loop>0 && c.loop<1) throw RangeError('Loop must be zero or at least a second')
  return Object.freeze(c)
}
export const presets = Object.freeze({
  day:recipe({hour:15.6,coverage:.49,cirrus:.25,turbidity:1.55}),
  haze:recipe({hour:15.6,coverage:.49,cirrus:.25,turbidity:8.6}),
  sunset:recipe({hour:17.80,coverage:.435,cirrus:.48,turbidity:3.2,exposure:1.05}),
  overcast:recipe({hour:15.6,coverage:.905,density:1.38,cirrus:.68,turbidity:4.3}),
  twilight:recipe({hour:18.43,coverage:.38,cirrus:.37,turbidity:2.8,exposure:1.35}),
  night:recipe({hour:22.1,coverage:.27,cirrus:.18,turbidity:1.8,exposure:1.65})
})
export function qualityFor(width: number, height: number, dpr=1, mode='auto') {
  if (![width,height,dpr].every(x=>Number.isFinite(x)&&x>0)) throw RangeError('Positive viewport required')
  if (!['auto','light','hero'].includes(mode)) throw TypeError('Unknown sky quality')
  const light = mode==='light'||(mode==='auto' && width<=760)
  const budget = light?740000:3840000
  const ratio = Math.min(light?1:2,dpr,Math.sqrt(budget/(width*height)))
  const w = Math.min(budget,Math.max(1,Math.floor(width*ratio)))
  const h = Math.min(Math.floor(budget/w),Math.max(1,Math.floor(height*ratio)))
  return {quality:light?'light':'hero',width:w,height:h,reflectionScale:light?.25:.5,
    viewSteps:light?16:44,shadowSteps:light?2:5}
}

// Two independent light sources. Moon position is an artistic control, not an ephemeris.
export type SkyFrame = ReturnType<typeof evaluate>
export function evaluate(settings: SkyInput = {}, seconds: unknown = 0) {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds)||Math.abs(seconds)>1e5) throw RangeError('Invalid sky time')
  const c=recipe(settings), sun=solar(c), moon=direction(c.moonAzimuth,c.moonElevation)
  const t=c.loop ? wrap(seconds,c.loop):seconds
  const phase=c.loop?Math.PI*2*t/c.loop:0
  const u=c.wind*(c.loop ? Math.sin(phase)*.135 : t*.035)
  const v=c.wind*(c.loop ? (1-Math.cos(phase))*.085 : 0)
  const a=c.heading*deg
  const drift=[u*Math.sin(a)-v*Math.cos(a),-u*Math.cos(a)-v*Math.sin(a)]
  const h=sun[1], day=smooth(-.15,.095,h), noon=smooth(.012,.39,h)
  const night=1-smooth(-.21,-.045,h)
  const lunar=night*c.moon*smooth(-.04,.08,moon[1])
  const haze=(c.turbidity-1)/9
  const grey=smooth(.54,.92,c.coverage)*smooth(0,.85,c.density)
  const mass=1/Math.sqrt(Math.max(0,h)**2+.0024)
  const sunColor=[1,Math.exp(-(.056+.06*haze)*mass),Math.exp(-(.16+.14*haze)*mass)]
  const direct=smooth(-.012,.03,h)*4.8*Math.exp(-(.037+.15*haze)*mass)
  const sunPower=direct*(1-grey*.97)
  const blue=scale([.009,.022,.059],1-.48*night)
  const zen=add(blue,scale(mix([.009,.085,.33],[.28,.34,.47],haze),
    (.18+.82*c.rayleigh)*day*(.2+.8*noon)))
  const edge=add(scale([.024,.061,.105],.65+.35*lunar),
    scale([.53,.755,.98],day*(.037+.963*noon)),
    scale([.34,.44,.54],haze*day))
  const afterglow=smooth(-.23,-.046,h)*(1-smooth(.025,.29,h))
  const upperWarm=smooth(-.145,.008,h)*(1-smooth(.035,.29,h))
  const sunset=mix([1,.085,.045],[1,.222,.032],smooth(-.115,.105,h))
  const zenith=mix(zen,scale([.29,.36,.44],.03+.86*day),grey*.82)
  const horizon=mix(edge,scale([.52,.59,.67],.07+day),grey)
  const fog=add(horizon,scale(sunset,afterglow*(1-grey*.72)*.38))
  const ambient=add(mix(zenith,horizon,.28),scale(sunset,upperWarm*.09))
  const cloudBase=add(scale(ambient,.54),scale([.038,.039,.044],day))
  const cloudTop=add(scale(ambient,1.23),scale([.17,.183,.20],day))
  const cloudSun=add(scale(mix([1,.092,.028],sunColor,smooth(-.06,.07,h)),
    (1.24+1.25*noon)*smooth(-.126,.036,h)*(1-grey*.64)*(1-.35*haze)),
    scale([.055,.10,.23],lunar))
  const lightColor=mix([.38,.62,1],sunColor,1-night)
  const blend=smooth(-.127,-.065,h)
  const axis=mix(moon,sun,blend)
  const lightDirection=Math.hypot(...axis)<.00001 ? sun:unit(axis)
  const lightPower=sunPower+.13*lunar
  return {settings:c,seconds:t,sun,moon,drift,day,noon,night,lunar,haze,grey,sunset,
    afterglow,upperWarm,sunColor,sunPower,zenith,horizon,fog,ambient,cloudBase,cloudTop,
    cloudSun,lightColor,lightDirection,lightPower,exposure:c.exposure}
}

// Angular clear-air radiance. The GPU reads a small table baked from this same function.
// Angular distances rather than cosines are used to allocate more samples to the aureole.
export function air(f: SkyFrame,y: number,cosine: number) {
  const c=f.settings
  const h=clamp(y), mu=Math.min(1,Math.max(-1,cosine))
  const g=c.anisotropy, d=Math.sqrt(2-2*mu)
  const ray=(1+mu*mu)*.75
  const mie=(1-g*g)/Math.pow(1+g*g-2*g*mu,1.5)
  const slant=Math.exp(-h*(6.5-3.8*f.haze))
  const molecular=mix(scale(f.zenith,1+(ray-1)*.5*c.rayleigh),f.horizon,slant)
  const clear=1-.86*f.grey
  const glare=clear*c.mie*f.day*(.003+.029*f.haze)*(mie+110*Math.exp(-47*d)+420*Math.exp(-153*d))
  const warm=f.afterglow*clear*(.053+.88*Math.pow(clamp(mu),4))*Math.exp(-h*7.7)
  const band=f.upperWarm*clear*Math.exp(-h*3.7)*(.057+.15*Math.pow(clamp(mu),3))
  return add(molecular,scale(f.sunColor,glare),scale(f.sunset,warm),scale([1,.28,.087],band))
}
export function sampleSky(f: SkyFrame,dir: Ray,{disk=true}={}) {
  const ray=unit(dir)
  const mu=dot(ray,f.sun), ml=dot(ray,f.moon)
  const sunDistance=Math.sqrt(Math.max(0,2-2*mu))
  const moonDistance=Math.sqrt(Math.max(0,2-2*ml))
  const diskPower=disk && ray[1]>0?48*smooth(-.009,.018,f.sun[1])*
    (1-smooth(.91,1.07,sunDistance/(f.settings.sunRadius*deg))):0
  return add(air(f,ray[1],mu),scale(f.sunColor,diskPower),
    scale([.26,.49,1],f.lunar*(.12*Math.exp(-13*moonDistance)+
      (disk&&ray[1]>0?2.4*(1-smooth(.008,.009,moonDistance)):0))))
}
export function sampleReflection(f: SkyFrame,incident: Ray,normal: Ray,options?: { disk?: boolean }) {
  const ray=unit(incident), n=unit(normal)
  return sampleSky(f,add(ray,scale(n,-2*dot(ray,n))),options)
}
