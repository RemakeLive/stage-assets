import type {Group} from 'three'
import type { Detail } from '../shared/types.mjs'
import type {Cut, Opening, Palette, Wall} from './types.mjs'
// Trazo • original CC0-1.0 centreline wall system, metres, exterior toward local +Z.
// The wall core, reveals and finish share the same rectangular cuts. A
// passage is a raw opening, suitable for placing a separate pivot or gate.
import {group} from '../shared/geometry.mjs'
import {envelope} from './wall-skin.mjs'
import {joinery} from './wall-joinery.mjs'

const kinds=['window','door','passage','slider']
const finishes=['plaster','stone','timber','fins']
const tolerance=1e-7

// Accept transoms stacked above a lower bay. Intersections require an
// overlap on *both* axes, so a shared boundary is a valid detail.
function apertures(list:Opening[],width:number,height:number) {
  const cuts:Cut[]=[]
  for(const {kind,x,width:w,height:h,sill=0} of list){
    if(!kinds.includes(kind))throw new RangeError('Unknown wall opening '+kind)
    if(![x,w,h,sill].every(Number.isFinite)||w<=0||h<=0||
      sill<0||sill+h>height+tolerance||Math.abs(x)+w/2>width/2+tolerance){
      throw new RangeError('Opening exceeds the wall or has invalid dimensions')
    }
    if(kind!=='window'&&sill!==0)throw new RangeError('Only windows can have a raised sill')
    const a=Math.max(-width/2,x-w/2),b=Math.min(width/2,x+w/2)
    const top=Math.min(height,sill+h)
    for(const c of cuts)if(Math.min(b,c.b)-Math.max(a,c.a)>tolerance&&
      Math.min(top,c.top)-Math.max(sill,c.sill)>tolerance)throw new RangeError('Overlapping wall openings')
    cuts.push({a,b,sill,top,kind})
  }
  return cuts.sort((u,v)=>u.a-v.a||u.sill-v.sill)
}

/**
 * Build one wall into a supplied Three group. All positions are local to
 * root. Width and depth include the finish. Openings use the rough width,
 * height and X centre, not the clear size inside the joinery. The glazed
 * frames stay within the wall. Door leaves swing out toward +Z.
 *
 * Clear routes, where W and H are nominal aperture dimensions in metres
 *   passage   full W by H
 *   slider    centred (W − .072) / 2 from Y .008 to H − .048
 *   door      W − .120 when W ≤ 1.35, shifted 24 mm toward −X
 *             otherwise centred min(W, 2.48) − .168, to H − .048
 * Each open leaf ends at Z = .027 − depth / 2 + (min(W, 2.48) − .072) / N
 * where N = 1 for a single door and 2 for paired doors.
 * @param {import('three').Group} root
 * @param {{width:number,height:number,depth:number,cladding?:string,openings?:Array}} spec
 * @param {Record<string, import('three').MeshStandardMaterial>} palette
 * @param {boolean|'distant'} lite
 */
export function wall(root:Group,spec:Omit<Wall,'type'>,palette:Palette,lite:Detail=false) {
  const {width,height,depth,cladding='plaster',openings=[]}=spec
  if(![width,height,depth].every(Number.isFinite)||width<=0||height<=0||depth<.12)
    throw new RangeError('Wall requires positive dimensions and at least 120 mm depth')
  if(!finishes.includes(cladding))throw new RangeError('Unknown wall finish '+cladding)
  const cuts=apertures(openings,width,height)
  const frame=group(root,'Trazo '+cladding+' wall')
  envelope(frame,width,height,depth,cladding,cuts,palette,lite)
  for(const {a,b,sill,top,kind} of cuts)if(kind!=='passage'){
    const bay=group(frame,kind,(a+b)/2,sill,0)
    joinery(bay,kind,b-a,top-sill,depth,palette,lite)
  }
  return frame
}
