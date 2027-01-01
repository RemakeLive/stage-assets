import type {Group} from 'three'
import type {Detail} from '../shared/types.mjs'
import type {Palette,Opening} from './types.mjs'
import {group,insetBox as box,cyl} from '../shared/geometry.mjs'

// All units are metres. The lining runs the full wall depth. It has two
// projecting cheeks and a bed for the rear frame, giving a deeper shadow
// on thick masonry walls without moving the inside daylight plane.
const jamb=.036,head=.048
function lining(g:Group,w:number,h:number,d:number,p:Palette,lite:Detail) {
  const y=h-head
  for(const side of [-1,1]){
    const x=side*(w-jamb)/2
    if(lite)box(g,p.timber,x,y/2,0,jamb,y,d)
    else {
      box(g,p.metal,x,y/2,-d/2+.022,jamb,y,.044)
      box(g,p.timber,x,y/2,.011,jamb,y,d-.066)
      box(g,p.trim,x,y/2,d/2-.019,jamb,y,.006)
      box(g,p.metal,x,y/2,d/2-.008,jamb,y,.016)
    }
  }
  box(g,p.shade,0,h-head/2,0,w,head,d-.018)
  box(g,p.metal,0,h-head/2,-d/2+.0045,w,head,.009)
  box(g,lite?p.shade:p.trim,0,h-head/2,d/2-.0045,w,head,.009)
}

// The sill occupies 52 mm of the rough height. A high transom divides tall
// lights, while the equal bays keep a long kitchen window at human scale.
function windowBay(g:Group,w:number,h:number,d:number,p:Palette,lite:Detail) {
  const y=.052,span=h-head-y,z=-d/2+.035
  const count=Math.ceil(w/(lite?1.847:1.426))
  const centre=y+span/2
  const step=w/count
  const top=span>1.676?y+span-.435:h-head-.042
  for(let j=0;j<count;j++){
    const centreX=step*(j-(count-1)/2)
    if(lite)box(g,p.glass,centreX,centre,z,step,span,.012)
    else {
      box(g,p.glass,centreX,(top+y)/2,z,step-.039,top-y,.012)
      if(span>1.676)box(g,p.glass,centreX,(h-head+top)/2,z,step-.039,h-head-top,.012)
    }
  }
  box(g,p.stone,0,.019,0,w,.038,d)
  box(g,p.metal,0,.045,z,w,.014,.063)
  for(let i=1;i<count;i++)
    box(g,p.metal,w*(i/count-.5),centre,z,.046,span,.064)
  if(span>1.676)box(g,p.metal,0,y+span-.414,z,w,.043,.066)
  if(lite)return
  box(g,p.trim,0,.043,d/2-.018,w,.01,.014)
  box(g,p.metal,0,y+span-.021,z,w,.042,.064)
  for(const s of [-1,1])
    box(g,p.metal,(w-.043)*s/2,centre,z,.043,span,.064)
  // Fixing beads on the exposed return, and one brass catch per vent.
  for(let j=0;j<count;j++){
    const bay=step,u=bay*(j-(count-1)/2)
    for(const s of [-1,1]){
      box(g,p.trim,u+s*(bay/2-.029),(top+y)/2,z+.02,.012,top-y,.012)
      box(g,p.metal,u+s*(bay/2-.031),top-.046,z-.012,.016,.064,.021)
    }
    box(g,p.metal,u,y+.03,z,bay-.048,.047,.037)
    box(g,p.trim,u,y+.045,z-.022,.128,.016,.014)
    box(g,p.trim,u,y+.055,z-.014,.014,.031,.022)
  }
}

// Two centre-opening panels are parked in front of the sidelights. Glass
// is drawn once per stack to avoid transparent overdraw. Each stack covers
// a quarter of the lined span. Tracks finish 8 mm above the floor.
function slider(g:Group,w:number,h:number,d:number,p:Palette,lite:Detail){
  const y=.008,H=h-head-y
  const z0=-d/2+.026,z1=z0+.051
  const span=w/4
  box(g,p.stone,0,.002,0,w,.004,d)
  for(const z of [z0,z1]){
    box(g,p.trim,0,.006,z,w,.004,.013)
    if(!lite)box(g,p.metal,0,h-head+.004,z,w,.008,.023)
  }
  for(const s of [-1,1]){
    const x=1.5*span*s
    const stack=group(g,s===1?'Right stack':'Left stack',x,y,0)
    box(stack,p.glass,0,H/2,z1,span-.029,H-.057,.012)
    for(const z of lite?[z1]:[z0,z1]){
      for(const t of [-1,1]){
        box(stack,p.metal,t*(span-.038)/2,H/2,z,.038,H,.042)
        box(stack,p.timber,0,H/2+t*(H-.053)/2,z,span-.076,.053,.043)
      }
    }
    if(lite||H<.64)continue
    const handle=-s*(span/2-.02),centre=Math.min(1.08,H/2)
    const length=Math.min(.407,H*.573)
    for(const t of [-1,1]) {
      const z=t<0?z0:z1
      box(stack,p.shade,handle,centre,z+t*.022,.03,length+.052,.004)
      if(t>0)for(const sign of [-1,1])
        box(stack,p.trim,handle,centre+sign*length/2,z+t*.025,.018,.013,.029)
      // Keep a flush finger pull on the interior face, and a round bar
      // on the outside when there is room for it inside the wall line.
      if(t<0)box(stack,p.trim,handle,centre,z0-.024,.017,length,.004)
      else cyl(stack,p.trim,handle,centre,z1+.034,.008,length,.008,8)
    }
  }
}

// Right-hinged leaf up to 1.35 m. Wider portals use a pair and, above
// 2.48 m, fixed sidelights. Both leaves are parked at 90 degrees. Recessed
// handles fit inside the 48 mm thickness to preserve the clear route.
function door(g:Group,w:number,h:number,d:number,p:Palette,lite:Detail){
  const clear=Math.min(w,2.48)-2*jamb
  const count=w>1.35?2:1
  const H=h-head-.018,L=clear/count-.01
  const seat=-d/2+.037
  if(w>2.48001) {
    const panel=(w-2.48)/2
    for(const s of [-1,1]){
      const x=s*(clear+panel)/2
      box(g,p.glass,x,(h-head)/2,seat,panel,h-head,.012)
      const rail=Math.min(.038,panel)
      box(g,p.metal,s*(clear+rail)/2,(h-head)/2,seat,rail,h-head,.072)
      box(g,p.metal,x,.043,seat,panel,.086,.072)
    }
  }
  for(const s of count===1?[1]:[-1,1]){
    const leaf=group(g,s===1?'Open right door':'Open left door',s*(clear-.048)/2,.012,seat)
    if(lite){
      box(leaf,p.timber,0,H/2,L/2,.048,H,L)
      continue
    }
    box(leaf,p.shade,0,H/2,L/2,.028,H,L)
    const boards=Math.max(3,Math.round((L-.128)/.124))
    const pitch=(L-.128)/boards
    for(const face of [-1,1]){
      const x=.019*face
      for(let j=0;j<boards;j++)box(leaf,p.timber,x,H/2,.046+(j+.5)*pitch,.01,H-.078,pitch-.005)
      for(const t of [-1,1]){
        box(leaf,p.accent,x,H/2+t*(H-.039)/2,(L-.082)/2,.01,.039,L-.082)
        box(leaf,p.trim,x,H/2+t*(H-.092)/2,L-.054,.010,.014,.041)
      }
      box(leaf,p.timber,x,H/2,.023,.01,H-.078,.046)
      const y=Math.min(1.081,H/2),length=Math.min(.454,H*.45)
      box(leaf,p.timber,x,(y-length/2)/2,L-.041,.009,y-length/2,.082)
      box(leaf,p.timber,x,(y+length/2+H)/2,L-.041,.009,H-y-length/2,.082)
      box(leaf,p.metal,x,y,L-.041,.009,length,.082)
      box(leaf,p.trim,x,y,L-.061,.01,length-.034,.026)
    }
    if(H>1)for(const y of [.146,H/2,H-.146])
      cyl(leaf,p.trim,.023*s,y,.014,.012,.105,.012,8)
  }
}

export function joinery(g:Group,kind:Opening['kind'],w:number,h:number,d:number,p:Palette,lite:Detail){
  // Support shallow strip windows without inverting the top and sill.
  if(h<.25||w<.35){
    if(kind==='window')box(g,p.glass,0,h/2,0,w,h,.012)
    return
  }
  const span=w-2*jamb
  if(lite==='distant'){
    if(kind==='window'){
      box(g,p.metal,0,h/2,0,w,h,.019)
      return
    }
    if(kind==='slider'){
      for(const s of [-1,1])
        box(g,p.metal,s*(span*.375+jamb/2),h/2,0,span*.25+jamb,h,.018)
      box(g,p.shade,0,h-head/2,0,span*.5,head,.018)
      return
    }
  }
  lining(g,w,h,d,p,lite)
  if(kind==='window')windowBay(g,span,h,d,p,lite)
  if(kind==='slider')slider(g,span,h,d,p,lite)
  if(kind==='door')door(g,w,h,d,p,lite)
}
