import {survey,checkCameras} from './lumbre-check.mjs'
export function checkSenda(
  props:{objects:Parameters<typeof survey>[0];shots:Parameters<typeof checkCameras>[0]},
  accessor:Parameters<typeof survey>[1],
){
  const {clear,floor}=survey(props.objects,accessor)
  checkCameras(props.shots,clear)
  clear('Front door',[-.7,.025,4.47],[.7,2.14,7.35])
  clear('Turning room',[-.43,.025,2],[2.15,2.12,4.47])
  clear('Landing',[-1.22,3.224,-4.68],[3.21,5.35,-3.224])
  clear('Spa',[2.33,3.224,-3.98],[4.51,5.35,-2.78])
  clear('Suite',[-2.92,3.224,-4.41],[-.88,5.35,-3.27])
  clear('Corridor',[-1.32,3.224,-3.29],[.501,5.35,3.14])
  clear('Balcony',[-.08,3.224,2.05],[1.54,5.35,5.32])
  for(const dx of [-.47,0,.47]){
    for(const z of [2,3.25,5,5.44,5.71,6,7.39,8.33,10.43])
      floor(dx,-Math.max(0,(z-5.896)*.26/4.604),z)
    for(let i=0;i<17;i++){
      const y=(i+1)*3.2/18,z=1.745-(i+.5)*.29
      floor(1.35+dx,y,z)
      clear('Tread '+(i+1),[.8,y+.01,z-.135],[1.9,y+2.055,z+.135])
    }
    for(const z of [-3.25,-3.64,-4.39])floor(1.35+dx,3.2,z)
    for(const z of [2.71,3.21,3.64,4.72])floor(.73+dx,3.2,z)
  }
  for(const x of [-2.51,-1.42,-.46,.32,2.34,3.44,3.98])floor(x,3.2,-3.67)
}
