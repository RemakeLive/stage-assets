// SPDX-License-Identifier: MIT
// CC0 motion. +Y is up, +Z forward. The catalog's Wing_L is on +X.
import {Quaternion,Euler} from 'three'
const pi=Math.PI, tau=2*pi
const q=(x=0,y=0,z=0,order='XYZ')=>new Quaternion().setFromEuler(new Euler(x,y,z,order)).toArray()
const r=(...v)=>({rotation:q(...v)})
const smooth=(a,b,x)=>{
  const u=Math.min(1,Math.max(0,(x-a)/(b-a)))
  return u*u*(3-2*u)
}
const sides=[['L',1],['R',-1]]
const wingRate={seagull:3,pigeon:5,duck:4,goose:3,swan:2,sparrow:8,crow:4,owl:3,chicken:5}

export function birdClips({species,length:L,body}){
  const [,y]=body, rate=wingRate[species]
  const root=(dy,dz,...e)=>({translation:[0,dy*L,dz*L],rotation:q(...e)})
  // The bind geometry has folded wings pointing backwards. First roll the
  // chord into the flight plane, then sweep outward, then raise the span.
  function wing(side,spread,elevation,sweep,twist){
    const roll=side*spread*(1.45+twist)
    const a=q(0,-side*spread*sweep,side*spread*elevation,'ZYX')
    return {rotation:new Quaternion(...a).multiply(new Quaternion(...q(0,0,roll))).normalize().toArray()}
  }
  function idle(u){
    const p=tau*u, breath=Math.sin(2*p), look=Math.sin(p)
    const pose={Body:root(0,0),Tail:r(.044*Math.sin(2*p-.5)-.044*Math.sin(-.5)),
      Neck:r(.028*breath,.06*look),Head:r(-.022*breath+.058*Math.sin(3*p),.29*look,.05*Math.sin(2*p))}
    for(const [label,s] of sides){
      pose['Wing_'+label]=r(.018*breath,-s*.021*(1-Math.cos(2*p)))
      pose['Leg_'+label]=r()
      pose['Foot_'+label]=r()
    }
    return pose
  }
  function air(u,flap){
    const p=tau*u, a=p*2*rate
    // The body follows the downstroke and moves much less than the wingtip.
    const bob=.012*Math.sin(p)+(flap?.023*Math.cos(a):0)
    const pitch=-.012*Math.sin(2*p)+(flap?.033*Math.cos(a-.35):0)
    const roll=.064*Math.sin(p)
    const pose={Body:root(.72+bob,0,pitch,.025*Math.sin(p),roll),
      Tail:r(.07*Math.sin(2*p)-pitch,.035*Math.sin(p)),
      Neck:r(.24-pitch*.6,0,-roll*.55),Head:r(-.24-pitch*.4,.035*Math.sin(p),-roll*.4)}
    for(const [label,s] of sides){
      const height=flap?.12+.76*Math.sin(a)+.095*Math.sin(2*a-.2):.135+.035*Math.sin(p)
      const sweep=flap?1.31+.119*Math.cos(a):1.38
      pose['Wing_'+label]=wing(s,1,height,sweep,flap?.22*Math.cos(a-.2):.012*Math.sin(p))
      pose['Leg_'+label]=r(1.37,0,s*.05)
      pose['Foot_'+label]=r(1.11)
    }
    return pose
  }
  function land(u){
    if(u>=1)return idle(0)
    const touchdown=.80, t=Math.min(1,u/touchdown)
    const flare=Math.sin(pi*smooth(.05,.755,u))**2
    const tuck=1-smooth(.15,.65,u), extend=1-smooth(.57,.80,u)
    const spread=1-smooth(.68,.99,u)
    // Ground plane is Y=0. Feet reach neutral before contact. All forward
    // travel, pitch, and vertical motion stop by touchdown.
    const pose={Body:root(.72*(1-smooth(0,1,t)),-1.38*(1-t)**2,-.245*flare),
      Tail:r(.23*flare),Neck:r(.24*tuck+.16*flare),Head:r(-.24*tuck+.085*flare)}
    for(const [label,s] of sides){
      const height=.135+.77*flare*Math.sin(tau*2*u*rate)+.72*Math.sin(pi*smooth(.55,.98,u))
      pose['Wing_'+label]=wing(s,spread,height,1.38+.10*flare,.17*flare*Math.cos(tau*2*u*rate))
      pose['Leg_'+label]=r(1.37*tuck,0,s*.05*tuck)
      pose['Foot_'+label]=r(1.11*tuck+.085*(extend-tuck))
    }
    return pose
  }
  function paddle(u){
    const p=tau*u, a=3*p, roll=.049*Math.sin(a-.35)
    // Body pivot stays above water, hip pivots below it. Recovery toes
    // point down to reduce their projected area on the return stroke.
    const pose={Body:root(.062-y/L+.008*Math.sin(2*a)+.007*Math.sin(p),.009*Math.cos(2*a),
      .028*Math.sin(2*a-.4),.048*Math.cos(a),roll),Tail:r(.055*Math.sin(2*a),.06*Math.sin(a)),
      Neck:r(.075*Math.cos(2*a),.09*Math.sin(p),-.55*roll),
      Head:r(-.048*Math.cos(2*a),.17*Math.sin(p+.27),-.4*roll)}
    for(const [label,s] of sides){
      const stroke=s*Math.sin(a), recovery=(1-s*Math.cos(a))/2
      pose['Leg_'+label]=r(.39+.58*stroke,0,s*(.13+.08*stroke))
      pose['Foot_'+label]=r(-.31*stroke+.85*recovery,s*.2*recovery)
      pose['Wing_'+label]=r(.024*Math.sin(2*a),-s*.035)
    }
    return pose
  }
  function settle(u){
    const t=smooth(0,.91,u)
    const pose=idle(0)
    pose.Neck=r(.31*t,-.18*t)
    pose.Head=r(.33*t,.18*t,-.13*t)
    pose.Tail=r(.14*t)
    for(const [side,s] of sides)pose['Wing_'+side]=r(.06*t,-s*.055*t)
    return pose
  }
  function step(u){
    const p=tau*u, bob=(1-Math.cos(2*p))*.5
    const pose=idle(0)
    pose.Head=r(.075*Math.sin(2*p),.045*Math.sin(p))
    pose.Neck=r(.12*Math.sin(2*p-.5))
    pose.Tail=r(.05*bob,.08*Math.sin(p))
    for(const [side,s] of sides){
      const angle=s*.31*Math.cos(p), lift=Math.max(0,s*Math.sin(p))**2
      pose['Leg_'+side]={...r(angle),translation:[0,.039*L*lift,0]}
      pose['Foot_'+side]=r(-angle-.08*lift)
      pose['Wing_'+side]=r(.045*s*Math.sin(p),-s*.042*bob)
    }
    return pose
  }
  const clips=[
    {name:'idle',duration:4,loop:true,sample:idle},
    {name:'rest',duration:1.6,loop:false,sample:settle},
    {name:'walk',duration:species==='chicken'?.64:.84,loop:true,sample:step}
  ]
  if(species!=='chicken')clips.push(
    {name:'glide',duration:2,loop:true,sample:u=>air(u,false)},
    {name:'fly',duration:2,loop:true,sample:u=>air(u,true)},
    {name:'land',duration:2,loop:false,sample:land})
  if(['duck','swan','goose','seagull'].includes(species))
    clips.push({name:'swim',duration:4,loop:true,sample:paddle})
  return clips
}
