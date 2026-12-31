// Test occupied volumes directly against the GLB triangles after all groups
// settle. These envelopes test an animation set, not building regulations.
import {checkCameras,survey} from './lumbre-check.mjs'

export function walk(props,accessor){
  const {clear,contact,floor}=survey(props.objects,accessor)
  function passage(name,left,right,a,b){
    clear(name,[left,.019,a],[right,2.1,b])
    for(const x of [left+.033,(left+right)/2,right-.033]){
      for(const z of [a+.052,(a+b)/2,b-.052]){
        // Check continuity across the joints between adjacent boards.
        if(!contact(x,0,z))floor(x,0,z)
      }
    }
  }
  passage('Front leaves',-.94,.94,3.285,5.84)
  passage('Entry to private rooms',.192,2.949,2.482,3.495)
  passage('Garden aisle',2.076,2.985,-3.721,2.939)
  passage('Spa opening',2.2,4.862,-3.23,-2.261)
  passage('Bed access',2.2,4.785,1.598,2.59)
  passage('West circulation',-3.284,0,3.052,4.18)
  passage('Dining approach',-3.55,-2.18,-3.888,3.281)
  passage('Cooking aisle',-6.783,-2.917,-4.575,-3.56)
  passage('Winter light',-3.64,2.67,-4.38,-2.357)
  for(const x of [-.8,0,.8])for(const z of [5.542,5.921,6.173,7.17,8.957,9.78,10.361])
    floor(x,-.26*Math.max(0,z-5.896)/4.604,z)
  checkCameras(props.shots,clear)
}
