import type {Definition as CostaDefinition} from '../../sdk/shared/types.mjs'
import type {Object3D as CostaObject3D,Material as CostaMaterial} from 'three'
// Casa Lumbre. Ground level 0, upper 3.24 m. The companion stair is separate.
import * as T from 'three'
import {m,pi,group,box,cyl} from './villa-kit.mjs'

const bronze=new T.MeshStandardMaterial({name:'Blackened bronze',color:0x342d29,metalness:.45,roughness:.34})
const frost=new T.MeshStandardMaterial({
  name:'Acid-etched glass',color:0xd1e0dd,transparent:true,opacity:.69,roughness:.76,side:T.DoubleSide,
})
const oakLight=m.timber.clone()
oakLight.name='Limed white oak'
oakLight.color.set(0xcc9f71)
const veneer=m.travertine.clone()
veneer.name='Champagne limestone'
veneer.color.set(0xdbc7a8)

function glazing(g:CostaObject3D,x:number,z:number,width:number,count:number,yaw=0,y0=0,y1=3.02,glass=m.glass) {
  const frame=group(g,'Casement',x,y0,z,yaw), h=y1-y0, pitch=width/count
  for(const y of [.034,h-.034]) {
    box(frame,bronze,0,y,0,width,.068,.121)
    box(frame,m.brass,0,y,.063,width,.008,.006)
  }
  for(let i=0;i<=count;i++){
    const u=-width/2+i*pitch
    box(frame,bronze,u,h/2,0,.051,h,.105)
    box(frame,m.frame,u,h/2,.049,.085,h-.136,.019)
    if(i<count)box(frame,glass,u+pitch/2,h/2,0,pitch-.05,h-.135,.014)
  }
}
function tile(g:CostaObject3D,mat:CostaMaterial|CostaMaterial[],x0:number,x1:number,z0:number,z1:number,nx:number,nz:number) {
  const dx=(x1-x0)/nx, dz=(z1-z0)/nz
  for(let i=0;i<nx;i++) {
    const shift=Array.isArray(mat)?(i%3)/3:0
    for(let j=0;j<nz+shift;j++){
      const a=Math.max(z0,z0+dz*(j-shift)), b=Math.min(z1,z0+dz*(j+1-shift))
      box(g,Array.isArray(mat)?mat[(i*7+j*3+i*j)%mat.length]:mat,
        x0+dx*(i+.5),-.007,(a+b)/2,dx-.003,.014,b-a-.003)
    }
  }
}
function wall(g:CostaObject3D,x0:number,x1:number,z0:number,z1:number,h=3.02) {
  box(g,m.wall,(x0+x1)/2,h/2,(z0+z1)/2,x1-x0,h,z1-z0)
}
function masonry(g:CostaObject3D,x:number,z:number,yaw:number,width:number,courses:number,columns:number,height=3.02) {
  const facade=group(g,'Ashlar',x,0,z,yaw)
  const pitch=width/columns, rise=height/courses
  for(let j=0;j<courses;j++)for(let i=0;i<columns+(j%2);i++){
    const a=Math.max(0,(i-.5*(j%2))*pitch)
    const b=Math.min(width,(i+1-.5*(j%2))*pitch)
    box(facade,(j*3+i)%7?veneer:m.stone,(a+b-width)/2,(j+.5)*rise,.017,b-a-.007,rise-.007,.035)
  }
}
function sconce(g:CostaObject3D,x:number,z:number,yaw=0) {
  const light=group(g,'Lantern',x,1.595,z,yaw)
  box(light,bronze,0,0,.031,.117,.564,.068,.007)
  box(light,m.lamp,0,0,.086,.066,.426,.063)
  for(const y of [-.24,.24])box(light,m.brass,0,y,.084,.092,.063,.084)
}
function entry(g:CostaObject3D) {
  // Right pivot parked outward, leaving a straight 1.6 m approach.
  for(const s of [-1,1]){
    const x=1.269*s
    box(g,m.shell,x,1.51,4.5,.516,3.02,.485,.008)
    for(let j=0;j<6;j++)box(g,veneer,x,.252+j*.503,4.76,.508,.494,.045)
    box(g,bronze,s*.991,1.51,4.5,.054,3.02,.172)
    box(g,m.walnut,s*.924,1.317,4.428,.128,2.634,.035)
    box(g,m.brass,s*.88,1.321,4.449,.017,2.6,.011)
    sconce(g,x,4.779)
  }
  glazing(g,0,4.5,1.936,1,0,2.625)
  const door=group(g,'Open pivot',.901,0,4.5,pi/2)
  box(door,m.walnut,-.862,1.315,0,1.761,2.601,.074,.008)
  for(const s of [-1,1]){
    for(let j=0;j<12;j++)
      box(door,j%4?m.oak:m.timber,-1.665+.146*j,1.316,.043*s,.142,2.588,.014)
    box(door,bronze,-1.588,1.26,.059*s,.114,1.664,.018)
    box(door,m.brass,-1.588,1.26,.081*s,.033,1.492,.021)
    for(const y of [.551,1.969])box(door,m.brass,-1.588,y,.066*s,.027,.027,.043)
    cyl(door,m.brass,0,s>0 ? 2.606 : .019,0,.021,.038)
    cyl(door,m.brass,-1.678,1.117,s*.059,.027,.022,.027,16).rotation.x=pi/2
    box(door,bronze,-1.678,1.117,s*.071,.006,.022,.004)
  }
}
function plinth(g:CostaObject3D) {
  box(g,m.basalt,0,-.2,-.18,12.233,.1,9.56)
  box(g,m.shell,0,-.084,-.182,12.638,.14,9.958,.015)
  tile(g,m.tile,-6.304,6.304,-5.139,4.78,11,9)
  box(g,m.basalt,0,-.167,4.982,3.042,.163,.331)
  box(g,m.stone,0,-.051,4.98,3.152,.102,.402,.008)
  box(g,m.lamp,0,-.112,5.15,2.981,.021,.023)
}
function column(g:CostaObject3D,x:number,z:number) {
  const post=group(g,'Bronze corner',x,0,z)
  box(post,bronze,0,1.51,0,.184,3.02,.184,.008)
  const side=Math.sign(x)
  box(post,m.oak,0,1.51,.098,.145,2.82,.022)
  box(post,m.oak,side*.098,1.51,0,.022,2.82,.145)
  for(const y of [.081,2.939]){
    box(post,m.brass,0,y,0,.208,.024,.208)
    box(post,bronze,0,1.51+(y-1.51)*1.031,0,.213,.063,.213)
  }
}
function downpipe(g:CostaObject3D,x:number,z:number) {
  cyl(g,m.frame,x,1.51,z,.045,3.02,.045,12)
  for(const y of [.16,1.51,2.86]){
    box(g,bronze,x,y,z+.052,.042,.045,.134)
    cyl(g,m.brass,x,y,z,.052,.022,.052,12)
  }
  cyl(g,bronze,x,2.961,z,.052,.118,.097,12)
}
function lower(g:CostaObject3D) {
  plinth(g)
  entry(g)
  for(const s of [-1,1]){
    glazing(g,s*3.765,4.5,4.47,3)
    column(g,s*6,4.5)
  }
  wall(g,-6.1,-5.9,-2,2)
  masonry(g,-6.1,0,-pi/2,4,6,4)
  glazing(g,-6,3.25,2.5,2,-pi/2)
  glazing(g,-6,-3.25,2.5,2,-pi/2)
  wall(g,5.9,6.1,-4.6,-1.65)
  masonry(g,6.1,-3.125,pi/2,2.95,6,3)
  glazing(g,6,1.425,6.15,4,pi/2)
  wall(g,1.1,5.9,-4.6,-4.4)
  masonry(g,3.5,-4.6,pi,4.8,6,4)
  glazing(g,-4.025,-4.5,3.95,2,pi)
  glazing(g,.375,-4.5,1.45,1,pi)
  glazing(g,-1.2,-4.5,1.7,1,pi,2.67)
  glazing(g,-2.905,-4.604,1.683,1,pi,0,2.667)
  for(const z of [-4.556,-4.638])
    box(g,m.frame,-2.062,.004,z,3.404,.008,.014)
  box(g,m.brass,-2.091,1.196,-4.696,.026,.407,.028)
  for(const y of [1.01,1.38])box(g,m.brass,-2.091,y,-4.669,.023,.02,.068)
  sconce(g,-6.14,0,-pi/2)
  sconce(g,6.14,-2.17,pi/2)
  sconce(g,1.337,-4.64,pi)
  column(g,-6,-4.5)
  downpipe(g,5.865,-4.694)
}

function guard(g:CostaObject3D,x:number,z:number,length:number,yaw:number,bays:number) {
  const rail=group(g,'Guard',x,0,z,yaw), pitch=length/bays
  box(rail,m.oak,0,1.025,0,length,.053,.068,.008)
  box(rail,bronze,0,.992,0,length,.021,.045)
  box(rail,bronze,0,.055,0,length,.11,.064)
  for(let i=0;i<bays;i++){
    const u=(i+.5)*pitch-length/2
    box(rail,m.glass,u,.544,0,pitch-.012,.896,.018)
    for(const s of [-1,1]){
      box(rail,m.mirror,u+s*(pitch/2-.008),.544,0,.004,.894,.019)
      box(rail,m.brass,u+s*.313*pitch,.104,0,.036,.045,.069)
    }
  }
}
function jamb(g:CostaObject3D,x:number,z:number,width:number,yaw=0) {
  const lintel=group(g,'Pocket reveal',x,0,z,yaw)
  box(lintel,m.wall,0,2.781,0,width+.1,.478,.14)
  box(lintel,m.oak,0,2.522,0,width+.1,.052,.165)
  box(lintel,m.oak,-width/2-.025,1.248,0,.05,2.496,.165)
  for(const d of [-1,1])box(lintel,m.oak,width/2+.025,1.248,d*.059,.05,2.496,.047)
  // Flush pull on the visible edge of the open pocket.
  box(lintel,m.walnut,width/2+.028,1.259,0,.044,2.459,.075)
  box(lintel,m.brass,width/2+.003,1.05,0,.006,.156,.036)
}
function partitions(g:CostaObject3D) {
  for(const s of [-1,1]){
    const x=1.02*s
    wall(g,x-.07,x+.07,-4.4,-4.13)
    wall(g,x-.07,x+.07,-2.93,4.4)
    jamb(g,x,-3.53,1.1,s*pi/2)
    guard(g,s*.783,.025,5.45,pi/2,5)
    // Level returns meet the stair's two 602 mm offset handrails.
    box(g,m.oak,s*.693,1.022,-2.722,.236,.056,.044,.009)
    box(g,bronze,s*.783,.536,-2.682,.043,.973,.044)
    box(g,m.brass,s*.783,.052,-2.686,.083,.103,.073)
    for(let i=0;i<10;i++){
      const z=.041+(i-4.5)*.557
      box(g,m.walnut,s*.943,1.125,z,.024,2.25,.551)
      if(i!==9)box(g,m.brass,s*.941,1.125,z+.2785,.012,2.25,.006)
    }
    box(g,m.brass,s*.933,2.24,.041,.016,.012,5.566)
    box(g,m.lamp,s*.928,2.265,.041,.019,.013,5.562)
  }
  guard(g,0,2.75,1.567,0,2)
  wall(g,1.09,1.485,.05,.19)
  wall(g,2.635,5.9,.05,.19)
  jamb(g,2.06,.12,1.05)
}
function slab(g:CostaObject3D) {
  // Four independent rectangles leave the full stairwell void unbridged.
  for(const s of [-1,1]){
    box(g,m.wall,3.49*s,-.117,0,5.54,.206,9.54)
    box(g,m.wall,0,-.117,3.735*s,1.44,.206,2.07)
    tile(g,m.stone,-.72,.72,3.735*s-1.035,3.735*s+1.035,2,3)
  }
  tile(g,[oakLight,oakLight,m.timber,oakLight],-6.26,-.72,-4.77,4.77,25,6)
  tile(g,m.tile,.72,6.26,-4.77,.12,6,6)
  tile(g,[oakLight,m.timber,oakLight],.72,6.26,.12,4.77,25,3)
  // Shadow reveals below the perimeter nosing and the projecting terrace.
  for(const s of [-1,1]){
    box(g,bronze,s*6.268,-.181,0,.027,.047,9.532)
    box(g,bronze,0,-.181,s*4.786,12.543,.047,.032)
  }
  box(g,m.stone,6.284,-.108,3.842,.298,.216,1.842)
  box(g,m.shell,-3.63,-.117,5.535,5.54,.206,1.53,.011)
  tile(g,veneer,-6.391,-.869,4.77,6.289,9,3)
  box(g,m.walnut,-3.63,-.236,5.422,5.418,.032,1.602)
  box(g,m.lamp,-3.63,-.254,6.059,5.298,.009,.025)
  // Thin portico across the right half of the front façade.
  box(g,m.frame,2.746,-.109,5.115,7.212,.218,.69,.009)
  box(g,m.timber,2.746,-.223,5.087,7.161,.016,.638)
}
function sunScreen(g:CostaObject3D,x:number,z:number,yaw:number,n:number,pitch=.145) {
  const blades=group(g,'Brise soleil',x,0,z,yaw)
  for(const y of [.057,2.963])box(blades,bronze,0,y,0,n*pitch,.108,.159)
  for(let i=0;i<n;i++){
    const slat=box(blades,i%4?m.oak:m.timber,(i-(n-1)/2)*pitch,1.51,0,.045,2.802,.164)
    slat.rotation.y=.513
  }
}
function balcony(g:CostaObject3D) {
  // Centre panel is stacked against the western light, maintaining a real opening.
  glazing(g,-5.174,4.5,1.652,1)
  glazing(g,-1.857,4.5,1.686,1)
  glazing(g,-3.524,4.5,1.648,1,0,2.633)
  glazing(g,-5.167,4.594,1.622,1,0,0,2.641)
  for(const z of [4.535,4.633])
    box(g,m.frame,-4.31,.004,z,3.316,.008,.014)
  for(const y of [1.017,1.382])box(g,m.brass,-4.396,y,4.684,.025,.023,.087)
  box(g,m.brass,-4.396,1.2,4.74,.024,.417,.029)
  box(g,m.stone,-6.184,1.51,5.336,.265,3.02,1.913,.011)
  box(g,m.stone,-1.015,1.51,5.432,.224,3.02,1.72,.011)
  guard(g,-3.578,6.121,4.945,0,4)
  sunScreen(g,-5.657,5.915,0,5)
  sunScreen(g,-1.528,5.915,0,5)
}
function upper(g:CostaObject3D) {
  slab(g)
  partitions(g)
  balcony(g)
  wall(g,-6.1,-5.9,-2.5,2.2)
  masonry(g,-6.1,-.15,-pi/2,4.7,6,4)
  glazing(g,-6,-3.45,1.9,2,-pi/2)
  glazing(g,-6,3.35,2.3,2,-pi/2)
  wall(g,-6.1,-1.02,-4.6,-4.4)
  wall(g,1.02,6.1,-4.6,-4.4)
  for(const s of [-1,1])masonry(g,s*3.56,-4.6,pi,5.08,6,5)
  glazing(g,0,-4.5,2.04,2,pi)
  wall(g,5.9,6.1,-4.4,.12,1.6)
  masonry(g,6.1,-2.14,pi/2,4.52,3,4,1.6)
  glazing(g,6,-2.14,4.52,3,pi/2,1.6,3.02,frost)
  glazing(g,6,2.31,4.38,3,pi/2)
  glazing(g,3.51,4.5,4.98,3)
  glazing(g,0,4.5,2.04,2)
  sunScreen(g,0,4.722,0,12,.16)
  sunScreen(g,5.171,4.834,0,12,.14)
  sunScreen(g,6.327,3.826,pi/2,10,.17)
  for(const s of [-1,1])column(g,s*6,4.5)
  downpipe(g,5.865,-4.694)
  for(const x of [-4.36,-2.635,2.635,4.36])sconce(g,x,-4.637,pi)
}

function downlight(g:CostaObject3D,x:number,y:number,z:number) {
  cyl(g,bronze,x,y-.012,z,.081,.024,.081,10)
  cyl(g,m.lamp,x,y-.025,z,.059,.005,.059,10)
}
function lights(g:CostaObject3D) {
  for(const s of [-1,1]){
    for(const y of [3.02,6.26]){
      for(const x of [2.09,4.71])
        for(const z of [-3.15,-.62,1.87,3.57])downlight(g,s*x,y,z)
      if(s>0 && y===3.02)continue // keep the kitchen and dining pendant bays clear
      for(let j=0;j<2;j++){
        const x=3.36*s,z=-1.93+j*4.2
        box(g,bronze,x,y-.008,z,.054,.016,1.931)
        box(g,m.lamp,x,y-.017,z,.026,.008,1.884)
      }
    }
  }
  for(const z of [-3.564,3.673])downlight(g,0,3.02,z)
  for(const x of [-5.117,-2.093,1.525,4.877])downlight(g,x,x<0 ? 2.988 : 3.009,5.046)
}
function roof(g:CostaObject3D) {
  // Four slabs frame a clear 1.60 × 5.70 m roof light.
  for(const s of [-1,1]){
    box(g,m.wall,s*3.718,.118,0,5.836,.236,10.596)
    box(g,m.wall,0,.118,s*4.074,1.6,.236,2.448)
    box(g,m.basalt,s*3.725,.241,0,5.77,.015,10.52)
    box(g,m.basalt,0,.241,s*4.074,1.6,.015,2.39)
    box(g,m.stone,s*6.577,.288,0,.142,.136,10.596)
    box(g,m.stone,0,.288,s*5.226,13.02,.136,.141)
    box(g,m.frame,s*6.63,.062,0,.04,.039,10.59)
    box(g,m.frame,0,.062,s*5.297,13.258,.039,.032)
    box(g,bronze,s*.817,.244,0,.081,.384,5.796)
    box(g,m.brass,s*.776,.122,0,.018,.069,5.78)
    box(g,m.lamp,s*.758,.121,0,.021,.017,5.706)
    box(g,bronze,0,.245,s*2.864,1.559,.381,.072)
  }
  for(let i=0;i<5;i++){
    box(g,m.glass,0,.397,(i-2)*1.139,1.582,.02,1.108)
    if(i)box(g,m.frame,0,.417,(i-2.5)*1.139,1.59,.089,.061)
  }
  // The shade over the balcony has a recessed oak soffit, repeated at the back.
  for(const s of [-1,1]){
    box(g,m.shell,-3.635,.118,s*5.799,5.53,.236,1.002,.008)
    box(g,m.basalt,-3.635,.243,s*5.767,5.475,.016,.949)
    box(g,m.frame,-3.635,.062,s*6.273,5.534,.036,.046)
    for(let i=0;i<29;i++)
      box(g,i%6?m.timber:m.oak,-3.635+(i-14)*.178,-.012,s*5.375,.174,.024,1.564)
    for(const x of [-5.655,-1.615])
      box(g,m.lamp,x,-.026,s*5.254,.025,.009,1.267)
  }
}
function build(g:CostaObject3D) {
  lower(group(g,'Floor one'))
  upper(group(g,'Floor two',0,3.24))
  const top=group(g,'Roof and lighting')
  roof(group(top,'Sky lantern',0,6.26))
  lights(top)
}

export const shell:CostaDefinition[]=[['costa-lumbre-shell','Casa Lumbre · shell','Buildings',build]]
