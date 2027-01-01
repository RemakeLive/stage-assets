// SPDX-License-Identifier: MIT
import {Euler,Quaternion,Vector3} from 'three'

const sides = [['R',-1],['L',1]]
const tau = Math.PI * 2
const {sin,cos} = Math
const turn = (pitch,yaw,roll=0) => new Quaternion().setFromEuler(new Euler(pitch,yaw,roll))
const joint = (...angles) => ({rotation:turn(...angles).toArray()})
const move = (length,x,y,z) => [length*x,length*y,length*z]
const cycle = (name,duration,sample) => ({name,duration,loop:true,sample:u=>sample(u===1 ? 0:u)})
function ease(t) {
  const v = Math.max(0,Math.min(1,t))
  return v*v*(3-2*v)
}

function pondAnimal(frog,length,body) {
  const delta = (x,y,z) => move(length,x,y,z)
  // The four leg roots are children of Body. Let the torso settle between
  // the shoulders while the pads stay where the model was placed.
  function planted(y) {
    const pose = {Body:{translation:delta(0,y,0)}}
    for (const [side] of sides) for (const end of ['Front','Hind'])
      pose['Leg_'+end+'_'+side] = {translation:delta(0,-y,0)}
    return pose
  }
  const idle = cycle('idle',frog ? 2.4 : 4.6,u=>{
    const t = tau*u
    const pose = planted((frog ? .007 : .004)*(1-cos(2*t)))
    pose.Head = {...joint(-.05*sin(2*t),.16*sin(t),.027*sin(t)),translation:delta(0,.008*sin(2*t),.009*sin(t))}
    if (!frog) pose.Tail = joint(.03*sin(t),.14*sin(t-.6))
    return pose
  })
  const rest = {name:'rest',duration:frog ? .72 : 1.85,loop:false,sample:u=>{
    const lower = ease(u/.86), tuck = ease((u-.15)/.85)
    const pose = planted(-(frog ? .018 : .028)*lower)
    pose.Head = {...joint((frog ? .15 : .12)*tuck,0),translation:delta(0,-.021*tuck,-(frog ? .018 : .085)*tuck)}
    if (!frog) pose.Tail = {...joint(.08*tuck,.14*tuck),translation:delta(0,0,.034*tuck)}
    return pose
  }}

  // The rigid shins have no knee. Rotate at the shoulder and counter-rotate
  // the ankle around the same axes to keep the sole flat during stance.
  const walk = cycle('walk',frog ? .86 : 1.68,u=>{
    const t = tau*u, sway = .012*sin(t), bob = .007*(1-cos(2*t))
    const pose = {
      Body:{translation:delta(sway,bob,0)},
      Head:joint(-.065*sin(2*t-.45),-.09*sin(t),-.035*cos(t))
    }
    if (!frog) pose.Tail = joint(.04,.18*sin(t-.75))
    for (const [side,sign] of sides) for (const front of [true,false]) {
      const key = (front?'Front_':'Hind_')+side
      const phase = (u+(sign<0 ? .5 : 0)+(front ? 0:frog ? .55 : .69))%1
      const swing = frog ? .36 : .28
      const lift = phase<swing ? sin(Math.PI*phase/swing)**2 : 0
      const stride = phase<swing ? 2*ease(phase/swing)-1 : 1-2*(phase-swing)/(1-swing)
      const pitch = -(frog?(front ? .15 : 0) : .19)*stride
      const arc = turn(pitch,-sign*(frog ? .23 : .21)*stride,sign*.12*lift)
      // Ankle offsets as fractions of body length, averaged over both styles.
      const ankle = frog ? new Vector3(sign*(front ? .073 : .177),-.162,front ? .185 : .014)
        : new Vector3(sign*.05,-.114,front ? .075 : -.073)
      const offset = ankle.clone().applyQuaternion(arc).sub(ankle)
      // Clear the square lower shins on voxel models without lifting the pads.
      const clearance = (frog ? .09 : .11)*Math.abs(pitch)
      const rise = lift*(frog ? .067 : .047)
      pose['Leg_'+key] = {rotation:arc.toArray(),translation:delta(-sway,
        rise-bob-offset.y+clearance+.001, (frog ? .046 : .039)*stride-offset.z)}
      pose['Foot_'+key] = {rotation:arc.clone().invert().toArray(),
        translation:delta(0,-clearance,0)}
    }
    return pose
  })

  // The scene waterline is y=0. Use the actual bind height of each style.
  const depth = body ? body[1]/length : frog ? .23 : .16
  const swim = cycle('swim',frog ? .91 : 1.55,u=>{
    const t = tau*u
    // A quick, simultaneous frog kick followed by a longer recovery. The
    // turtle strokes alternating diagonals and rolls with each pull.
    const kick = ease(u/.23)-ease((u-.38)/.62)
    const pose = {
      Body:{...joint(-.08+.025*sin(t),frog ? 0 : .073*sin(t),frog ? 0 : .05*cos(t)),
        translation:delta(0,(frog ? -.05 : -.01)-depth+.012*sin(t),frog ? .065*kick : .016*sin(2*t))},
      Head:joint(-.135-.05*sin(t-.7),frog ? .035*sin(t) : -.09*sin(t))
    }
    if (!frog) pose.Tail = joint(-.06,.24*sin(t-.9))
    for (const [side,sign] of sides) for (const front of [true,false]) {
      const key = (front?'Front_':'Hind_')+side
      const phase = t+(sign<0?Math.PI : 0)+(front ? 0:Math.PI)
      if (frog) {
        pose['Leg_'+key] = front ? joint(.3+.18*kick,sign*(.45+.24*kick),sign*.13)
          : {...joint(.17*kick,sign*1.12*kick,sign*(.04+.12*kick)),translation:delta(0,0,-.065*kick)}
        pose['Foot_'+key] = front ? joint(-.23,sign*.18) : joint(.25-.64*kick,sign*.67*kick)
      } else {
        pose['Leg_'+key] = joint(.095*sin(phase),sign*.69*sin(phase),sign*(.32+.12*cos(phase)))
        pose['Foot_'+key] = joint(.27*cos(phase),sign*.2*sin(phase-.4),-sign*.21)
      }
    }
    return pose
  })
  if (!frog) return [idle,rest,walk,swim]

  // A six-centimetre ballistic hop. Scene travel belongs to the caller.
  const hop = {name:'hop',duration : .56,loop:false,sample:u=>{
    const p = Math.max(0,Math.min(1,(u-.25)/.4))
    const flight = 4*p*(1-p)
    const spring = u<.25 ? sin(Math.PI*u/.25)**2 : u>.65 ? sin(Math.PI*(u-.65)/.35)**2 : 0
    const pose = planted(-.018*spring)
    pose.Body.translation[1] += length*.64*flight
    pose.Body.rotation = turn((p-.52)*flight,0).toArray()
    pose.Head = joint(-.13*flight+.1*spring,0)
    for (const [side,sign] of sides) {
      Object.assign(pose['Leg_Front_'+side],joint(-.64*flight,sign*.18*flight))
      Object.assign(pose['Leg_Hind_'+side],joint(.21*flight,sign*1.14*flight,sign*.22*flight))
      pose['Foot_Front_'+side] = joint(.33*flight,0)
      pose['Foot_Hind_'+side] = joint(-.44*flight,sign*.84*flight)
    }
    return pose
  }}
  return [idle,rest,walk,swim,hop]
}

function insect(dragon,length) {
  // Wing plates already incline in the bind pose. Front and hind panels
  // close together on a butterfly, but beat out of phase on a dragonfly.
  function wings(pose,angles) {
    for (const front of [true,false]) {
      const [elevation,twist=0] = angles(front)
      for (const [side,sign] of sides)
        pose['Wing_'+(front?'Front_':'Hind_')+side] = joint(twist,0,sign*elevation)
    }
    return pose
  }
  const idle = cycle('idle',dragon ? 2.6 : 3.2,u=>{
    const t = tau*u
    return wings({Head:joint(.08*sin(2*t),.22*sin(t)),Tail:joint(.075*sin(t),.08*sin(t-.4))},
      front=>[dragon ? .045*sin(3*t+(front ? 0 : 1)) : .32*(1-cos(2*t+(front ? 0 : .12)))])
  })
  const rest = {name:'rest',duration:dragon ? .75 : 1.16,loop:false,sample:u=>{
    const settle = ease(u)
    return wings({Head:joint(.16*settle,0),Tail:joint((dragon ? .14 : -.1)*settle,0)},
      front=>[(dragon ? -.095:front ? .98 : 1.05)*ease((u-(front ? 0 : .08))/.92)])
  }}
  const fly = cycle('fly',dragon ? .075 : .18,u=>{
    const t = tau*u
    const pose = {
      Body:{...joint((dragon ? -.025 : -.12)+.037*sin(t),0,.025*cos(t)),
        translation:move(length,0,(dragon ? .18 : .3)+(dragon ? .006 : .031)*cos(t-.7),0)},
      Head:joint(.048-.026*sin(t),0),
      Tail:joint(-.13+(dragon ? .035 : .14)*sin(t-.9),.035*cos(t))
    }
    for (const [side,sign] of sides) for (const part of ['Front','Middle','Hind'])
      pose['Leg_'+part+'_'+side] = joint(.62+.04*sin(t),0,-sign*.16)
    return wings(pose,front=>{
      const phase = t-(front ? 0:dragon ? 2.55 : .13)
      const elevation = dragon ? -.09+.41*cos(phase) : (front ? -.024 : .045)+.91*cos(phase)
      return [elevation,(dragon ? .14 : .11)*sin(phase)]
    })
  })
  return [idle,rest,fly]
}

export function pondClips({species,length,body}) {
  if (species==='frog'||species==='turtle') return pondAnimal(species==='frog',length,body)
  if (species==='dragonfly'||species==='butterfly') return insect(species==='dragonfly',length)
  throw new Error('Unknown pond species '+species)
}
