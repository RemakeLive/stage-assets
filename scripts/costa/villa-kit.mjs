// Casa Mirador · one Three.js unit = one metre, front faces +Z.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const surface = (name, color, tag, roughness = .78, metalness = 0, extra = {}) => {
  const material = new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  if (tag) material.userData.surface = tag
  return material
}
export const m = {
  wall: surface('Chalk limewash', 0xf7edde, 'concrete'),
  shell: surface('Oyster cast concrete', 0xe3d7c3, 'concrete'),
  travertine: surface('Brushed travertine', 0xc7aa89, 'stone'),
  basalt: surface('Basalt', 0x504941, 'stone'),
  stone: surface('Honed limestone', 0xe6d8c4, 'stone', .54),
  tile: surface('Cream terrazzo', 0xd4c4b0, 'terrazzo', .48),
  timber: surface('Oiled oak', 0xc38b55, 'oak', .55),
  oak: surface('Smoked oak', 0x985f39, 'oak', .47),
  walnut: surface('American walnut', 0x6a402d, 'walnut', .44),
  dark: surface('Shadow reveal', 0x302a27, null, .56),
  frame: surface('Anodized bronze', 0x483b30, null, .38, .58),
  brass: surface('Satin brass', 0xd09858, null, .34, .66),
  glass: surface('Low iron glazing', 0x9ccbd5, null, .14, .18,
    { transparent: true, opacity: .125, side: T.DoubleSide, depthWrite: false }),
  mirror: surface('Silver mirror', 0xa9c4c4, null, .16, .53),
  lamp: surface('Warm opal', 0xffefd1, null, .35, 0, { emissive: 0xffd89c, emissiveIntensity: .92 }),
  bone: surface('Glazed porcelain', 0xfff7e8, null, .22),
  clay: surface('Oxide clay', 0xb55b42),
  umber: surface('Burnished saffron', 0xe2a048),
  art: surface('Peacock ink', 0x23494c),
  olive: surface('Olive leaves', 0x718345, null, .7, 0, { side: T.DoubleSide }),
  sage: surface('Bay leaves', 0x395b42, null, .7, 0, { side: T.DoubleSide }),
  linen: surface('Ivory linen', 0xf6ebdd, 'linen'),
  canvas: surface('Flax canvas', 0xc9ac89, 'linen'),
  wool: surface('Merino fleece', 0xe8dac7, 'linen'),
  moss: surface('Moss upholstery', 0x71745a, 'linen'),
  rust: surface('Cinnamon velvet', 0xb96445, 'linen'),
  blue: surface('Indigo cotton', 0x36585b, 'linen'),
}
export const pi = Math.PI
export function group(parent, name, x=0, y=0, z=0, yaw=0) {
  const g = new T.Group()
  g.name = name
  g.position.set(x,y,z)
  g.rotation.y = yaw
  parent.add(g)
  return g
}
export function mesh(g, mat, geometry, x, y, z) {
  const o = new T.Mesh(geometry, mat)
  o.position.set(x,y,z)
  g.add(o)
  return o
}
export function box(g, mat, x,y,z, w,h,d, bevel=0) {
  const geo = bevel
    ? new RoundedBoxGeometry(w,h,d,1,Math.min(w*.49,h*.49,d*.49,bevel))
    : new T.BoxGeometry(w,h,d)
  return mesh(g,mat,geo,x,y,z)
}
export function cyl(g, mat, x,y,z, r,h, rt=r,n=16) {
  return mesh(g,mat,new T.CylinderGeometry(rt,r,h,n),x,y,z)
}
export function lathe(g, mat, x,y,z, profile,n=20) {
  const geo=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),n)
  // A profile meeting the axis needs only one triangle per sector at the pole.
  const faces=[], stride=profile.length
  for(let i=0;i<n;i++)for(let j=0;j<stride-1;j++) {
    const a=i*stride+j, b=a+stride
    if(profile[j][0]>0)faces.push(a,b,a+1)
    if(profile[j+1][0]>0)faces.push(b+1,a+1,b)
  }
  geo.setIndex(faces)
  geo.normalizeNormals()
  return mesh(g,mat,geo,x,y,z)
}
export function beam(g, mat, start, end, r, rt=r, n=8) {
  const a = new T.Vector3(...start), b = new T.Vector3(...end)
  const c = a.clone().lerp(b,.5)
  const o = cyl(g,mat,c.x,c.y,c.z,r,a.distanceTo(b),rt,n)
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize())
  return o
}
export function curve(g, mat, points, radius=.009, segments=12, closed=false) {
  const path = new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)), closed)
  return mesh(g,mat,new T.TubeGeometry(path,segments,radius,6,closed),0,0,0)
}
// Inflate soft furnishings with a superellipsoid cross-section.
export function soft(g, mat, x,y,z, w,h,d, power=.48) {
  const geo = new T.SphereGeometry(1,16,10)
  const p = geo.attributes.position
  const bend = a=>Math.sign(a)*Math.pow(Math.abs(a)<1e-6 ? 0 : Math.abs(a),power)
  for(let i=0; i<p.count; i++)
    p.setXYZ(i,bend(p.getX(i))*w/2,bend(p.getY(i))*h/2,bend(p.getZ(i))*d/2)
  // The gradient of the implicit surface stays continuous over the UV seam.
  const normal=geo.attributes.normal
  const grad=(v,s)=>Math.sign(v)*Math.abs(2*v/s)**(2/power-1)/s
  for(let i=0; i<p.count; i++)
    normal.setXYZ(i,grad(p.getX(i),w),grad(p.getY(i),h),grad(p.getZ(i),d))
  geo.normalizeNormals()
  return mesh(g,mat,geo,x,y,z)
}
export function books(g, x,y,z, n=3, angle=0) {
  const stack = group(g,'Books',x,y,z,angle)
  for(let i=0;i<n;i++) {
    const b = group(stack,'Volume',0,i*.043,0,i%2 ? -.12 : .05)
    const c = [m.art,m.clay,m.canvas,m.umber][i%4]
    box(b,m.linen,0,.021,0,.275,.034,.185)
    box(b,c,0,.021,.095,.284,.042,.009)
    for(const dy of [.002,.041]) box(b,c,0,dy,0,.284,.004,.19)
  }
}
// Wheel-thrown vase and cut branches with leaves folded along their midrib.
export function vase(g, x,y,z, mat=m.bone, s=1, stems=0) {
  const pot=group(g,'Ceramic',x,y,z)
  pot.scale.setScalar(s)
  lathe(pot,mat,0,0,0,[[0,0],[.084,0],[.121,.056],[.127,.148],[.1,.205],
    [.048,.243],[.047,.31],[.034,.31],[.033,.254],[0,.24]],16)
  for(let j=0;j<stems;j++) {
    const a=j*2.4, h=.63+.12*Math.cos(j*1.2)
    const tip = new T.Vector3(Math.cos(a)*.185,h,Math.sin(a)*.185)
    const base = new T.Vector3(0,.265,0)
    beam(pot,m.walnut,base.toArray(),tip.toArray(),.005,.002,5)
    for(let i=0;i<9;i++) {
      const leaf=base.clone().lerp(tip,.25+.09*i)
      const geo = new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute([
        0,0,0, .05,.002,-.021, .046,.014,0, .097,.032,0, .05,.003,.021,
      ],3))
      geo.setIndex([0,2,1, 1,2,3, 0,4,2, 2,4,3])
      geo.computeVertexNormals()
      const o=mesh(pot,(i+j)%3?m.sage:m.olive,geo,...leaf.toArray())
      o.rotation.set(.12*(i%3),a+2.4*i,.14+.36*Math.sin(i))
    }
  }
}
export function artwork(g,x,y,z,w,h,variant=0) {
  const frame = group(g,'Relief print',x,y,z)
  box(frame,m.walnut,0,0,0,w,.999*h,.042,.007)
  box(frame,m.linen,0,0,.024,w-.036,h-.036,.012)
  const sun = cyl(frame,variant?m.clay:m.umber,-w*.12,h*.16,.037,w*.176,.003,w*.176,32)
  sun.rotation.x=pi/2
  for(let i=0;i<3;i++){
    const shape = new T.Shape()
    shape.moveTo(-.41*w,-.42*h)
    for(let k=0;k<=24;k++) {
      const t=k/24
      shape.lineTo((t-.5)*.82*w, h*(.09-.15*i+.092*Math.sin(5*t+i*2.4+variant)))
    }
    shape.lineTo(w*.41,-.42*h)
    shape.closePath()
    const colors=variant?[m.canvas,m.umber,m.art]:[m.clay,m.art,m.moss]
    mesh(frame,colors[i],new T.ShapeGeometry(shape),0,0,.045+i*.007)
  }
}
export function globe(g,x,y,z,r) {
  return mesh(g,m.lamp,new T.SphereGeometry(r,12,8),x,y,z)
}
