// Architectural profiles, fittings and finishes for the Costa urban models.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const halfPi = Math.PI / 2
function finish(name:string, color:T.ColorRepresentation, roughness:number, metalness = 0, surface?:string|null, extra?:T.MeshStandardMaterialParameters) {
  const m = new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  if (surface) m.userData.surface = surface
  return m
}
const shell = finish('Shell limestone', 0xf1e4cf, .71, 0, 'stone')
const plaster = finish('Ivory render', 0xf6f0e2, .81, 0, 'concrete')
const paving = finish('Sand terrazzo', 0xcdbea6, .78, 0, 'terrazzo')
const shadow = finish('Basalt reveals', 0x484a45, .79, 0, 'concrete')
const bronze = finish('Oil rubbed bronze', 0x3c3833, .36, .48)
const brass = finish('Champagne bronze', 0xc29356, .33, .62)
const timber = finish('Thermal ash', 0xb4794e, .56, 0, 'oak')
const walnut = finish('Smoked walnut', 0x77503a, .5, 0, 'walnut')
const linen = finish('Natural linen', 0xe9d6b9, .92, 0, 'linen')
const clay = finish('Oxide red', 0xb2593c, .78, 0, 'concrete')
const moss = finish('Bay laurel', 0x617858, .8, 0, undefined, {side:T.DoubleSide})
const lime = finish('Agave', 0x99a563, .74, 0, undefined, {side:T.DoubleSide})
const leaf = finish('Ruscus', 0x31554a, .78, 0, undefined, {side:T.DoubleSide})
const dark = finish('Shadow box', 0x223337, .51, .16)
const inside = finish('Fumed glass backing', 0x416068, .34, .25)
const light = finish('Opal diffuser', 0xffefd4, .29, .12, undefined, {emissive:0xffcb85, emissiveIntensity:.95})
const glazing = finish('Sea grey glazing', 0x68999e, .19, .26, undefined,
  {transparent:true, opacity:.28, side:T.DoubleSide, depthWrite:false})
const railGlass = finish('Laminated guard', 0x89a8a3, .14, .2, undefined,
  {transparent:true, opacity:.38, side:T.DoubleSide, depthWrite:false})

function group(parent:T.Object3D, name:string, x = 0, y = 0, z = 0, angle = 0) {
  const g = new T.Group()
  g.name = name
  g.position.set(x,y,z)
  g.rotation.y = angle
  parent.add(g)
  return g
}
function mesh(g:T.Object3D, material:T.Material, geo:T.BufferGeometry, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geo,material)
  o.position.set(x,y,z)
  g.add(o)
  return o
}
function box(g:T.Object3D, m:T.Material, x:number, y:number, z:number, w:number, h:number, d:number, radius = 0) {
  return mesh(g,m,radius ? new RoundedBoxGeometry(w,h,d,1,radius) : new T.BoxGeometry(w,h,d),x,y,z)
}
function post(g:T.Object3D, m:T.Material, x:number, y:number, z:number, r:number, h:number, n = 12, bottom = r) {
  return mesh(g,m,new T.CylinderGeometry(r,bottom,h,n),x,y,z)
}
function bar(g:T.Object3D, m:T.Material, a:number[], b:number[], r:number, sides = 6) {
  const v = new T.Vector3(...a), w = new T.Vector3(...b)
  const o = post(g,m,...v.clone().lerp(w,.5).toArray(),r,v.distanceTo(w),sides)
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),w.sub(v).normalize())
  return o
}
function geometry(g:T.Object3D, m:T.Material, vertices:number[], uv:number[], indices:number[]) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return mesh(g,m,geo)
}

// Each section point is [x, z, outward x, outward z]. The last two components
// include the miter at square corners. A positive offset expands the footprint.
function curve(r:number, steps = 12) {
  return Array.from({length:steps+1},(_,i) => {
    const a = halfPi*i/steps, s = Math.sin(a), c = Math.cos(a)
    return [5.2+r*s,2.95+r*c,s,c]
  })
}
function footprint(left:number, back:number, r:number) {
  return [[left,2.95+r,-1,1], ...curve(r), [5.2+r,back,1,-1], [left,back,-1,-1]]
}
function offset(path:number[][], d:number) {
  return path.map(([x,z,nx,nz]) => [x+nx*d,z+nz*d,nx,nz])
}
// Sweep a hard-edged molding along a smoothly turning path, with metre UVs.
function sweep(g:T.Object3D,m:T.Material,path:number[][],profile:number[][],closed = false) {
  const points = closed ? [...path,path[0]] : path
  const vertices:number[] = [], uv:number[] = [], indices:number[] = []
  for (let j=1; j<profile.length; j++) {
    const [a,b] = profile[j-1], [c,d] = profile[j]
    let u = 0
    points.forEach(([x,z,nx,nz],i) => {
      const k = vertices.length/3
      if (i) {
        u += Math.hypot(x-points[i-1][0],z-points[i-1][1])
        indices.push(k-2,k,k+1,k-2,k+1,k-1)
      }
      vertices.push(x+nx*a,b,z+nz*a,x+nx*c,d,z+nz*c)
      uv.push(u,b,u,b+Math.hypot(c-a,d-b))
      // Keep square miters and the pleats of drapes sharp; blend the quarter circle.
      if (i && i<points.length-1) {
        const [ax,az] = points[i-1], [bx,bz] = points[i+1]
        const dot = (x-ax)*(bx-x)+(z-az)*(bz-z)
        if (dot<.8*Math.hypot(x-ax,z-az)*Math.hypot(bx-x,bz-z)) {
          vertices.push(x+nx*a,b,z+nz*a,x+nx*c,d,z+nz*c)
          uv.push(u,b,u,b+Math.hypot(c-a,d-b))
        }
      }
    })
  }
  geometry(g,m,vertices,uv,indices)
}
function cap(g:T.Object3D,m:T.Material,path:number[][],y:number,up:boolean) {
  const vertices:number[] = [], uv:number[] = [], indices:number[] = []
  for (const [x,z] of path) {
    vertices.push(x,y,z)
    uv.push(x,z)
  }
  for (let i=1;i<path.length-1;i++) indices.push(0,up ? i : i+1,up ? i+1 : i)
  geometry(g,m,vertices,uv,indices)
}
function band(g:T.Object3D,m:T.Material,p:number[][],y:number,w:number,h:number,closed = false) {
  const x = w/2, a = y-h/2, b = y+h/2
  sweep(g,m,p,[[-x,a],[x,a],[x,b],[-x,b],[-x,a]],closed)
  if (!closed) {
    for (const [px,pz,nx,nz] of [p[0],p[p.length-1]]) {
      box(g,m,px,y,pz,.012,h,w).rotation.y = Math.atan2(nx,nz)
    }
  }
}
const rim = footprint(-8.5,-6.25,3.3)
function slab(g:T.Object3D,path:number[][],y:number,t:number) {
  sweep(g,shell,path,[[-.035,y-t],[0,y-t+.035],[0,y-.018],[-.018,y]],true)
  cap(g,paving,offset(path,-.018),y,true)
  cap(g,plaster,offset(path,-.035),y-t,false)
}
function curtainWall(g:T.Object3D,path:number[][],y:number,h:number,panes?:number) {
  sweep(g,glazing,path,[[0,y],[0,y+h]])
  for (const v of [y+.04,y+h-.04]) band(g,bronze,path,v,.12,.08)
  for (const [x,z,nx,nz] of path) {
    box(g,bronze,x,y+h/2,z,.064,h,.125).rotation.y = Math.atan2(nx,nz)
  }
  if (panes) band(g,bronze,path,y+panes,.096,.052)
}

function garden(g:T.Object3D,x:number,y:number,z:number,w:number,seed = 0) {
  const p = group(g,'Coastal grasses',x,y,z)
  box(p,seed%2 ? clay : shell,0,.215,0,w,.43,.45,.035)
  box(p,walnut,0,.431,0,w-.07,.016,.38)
  for (let i=0;i<3;i++) {
    const vertices:number[] = [], uv:number[] = [], indices:number[] = []
    for (let j=0;j<Math.round(10*w);j++) {
      const a = (i+j*3+seed)*2.4, s = Math.sin(a), c = Math.cos(a)
      const base = w*.435*Math.sin(8*a), h = .34+.12*Math.cos(11*a)
      const k = vertices.length/3
      vertices.push(base,.43,s*.1,
        base+.14*c-.057*s,.43+h*.75,.21*s+.057*c,
        base+.14*c+.057*s,.43+h*.75,.21*s-.057*c,
        base+.33*c,.43+h,.38*s)
      uv.push(.5,0,0,.5,1,.5,.5,1)
      indices.push(k,k+1,k+2,k+1,k+3,k+2)
    }
    geometry(p,[moss,leaf,lime][i],vertices,uv,indices)
  }
}

function chair(g:T.Object3D,x:number,z:number,angle:number,seat:T.Material = timber) {
  const c = group(g,'Café armchair',x,0,z,angle)
  for (const s of [-1,1]) {
    for (const v of [-1,1]) bar(c,bronze,[.218*s,.015,.218*v],[.182*s,.44,.17*v],.019)
    bar(c,bronze,[s*.191,.44,-.17],[s*.191,.78,-.24],.017)
    box(c,bronze,s*.215,.642,-.017,.034,.026,.366)
    box(c,bronze,s*.215,.54,.155,.03,.205,.03)
  }
  box(c,seat,0,.451,0,.455,.062,.44,.028)
  box(c,seat,0,.738,-.226,.46,.17,.046,.021).rotation.x = -.19
}
function bistro(g:T.Object3D,x:number,y:number,z:number,angle:number,seat?:T.Material) {
  const p = group(g,'Bistro table',x,y,z,angle)
  post(p,bronze,0,.029,0,.244,.055,16,.286)
  post(p,bronze,0,.38,0,.042,.7)
  post(p,brass,0,.697,0,.33,.021,20)
  post(p,paving,0,.728,0,.349,.042,20)
  post(p,clay,.06,.81,.03,.067,.129,10,.05)
  post(p,moss,.06,.898,.03,.027,.087,8,.06)
  for (const s of [-1,1]) chair(p,s*.594,0,-s*halfPi,seat)
}

function pendant(g:T.Object3D,x:number,y:number,z:number,drop:number) {
  post(g,bronze,x,y-drop/2,z,.008,drop,6)
  post(g,brass,x,y-drop,z,.11,.175,12,.251)
  mesh(g,light,new T.SphereGeometry(.126,10,6),x,y-drop-.087,z)
}

// A custom geometric wordmark, drawn from strokes without fonts or decals.
function sign(g:T.Object3D,x:number,y:number,z:number,scale:number) {
  const p = group(g,'OLA lettering',x,y,z)
  p.scale.setScalar(scale)
  mesh(p,brass,new T.TorusGeometry(.41,.059,6,32),-1.02)
  box(p,brass,-.347,0,0,.117,.906,.09)
  box(p,brass,-.057,-.397,0,.578,.114,.09)
  for (const s of [-1,1]) box(p,brass,.875+s*.194,.011,0,.116,.985,.09).rotation.z = s*.42
  box(p,brass,.875,-.137,0,.48,.107,.09)
}

function doorHardware(g:T.Object3D,x:number,y:number,z:number) {
  for (const s of [-1,1]) {
    const dx = x+s*.128
    box(g,bronze,x+s*.044,y+1.16,z,.048,2.32,.12)
    for (const side of [-1,1]) {
      post(g,brass,dx,y+1.12,z+side*.115,.019,.92,8)
      for (const a of [.756,1.476]) box(g,brass,dx,y+a,z+.064*side,.026,.026,.102)
    }
  }
}

function verticalGarden(g:T.Object3D,x:number,y:number,z:number,seed:number) {
  const p = group(g,'Bird of paradise',x,y,z)
  post(p,seed%2 ? clay : paving,0,.289,0,.361,.568,18,.235)
  post(p,walnut,0,.576,0,.325,.021,18)
  post(p,bronze,0,.042,0,.238,.084,18)
  for (let i=0;i<11;i++) {
    const a = i*2.4+seed
    const stalk = group(p,'Leaf',0,.579,0,a)
    const h = .431+.48*(Math.cos(3.1*a)+1)/2
    const r = .178+.109*Math.sin(4*a)
    bar(stalk,moss,[0,0,.079],[0,h,r],.014,5)
    // Cupped blade with a centre vein and a drooping tip.
    const vertices = [], indices = [], uv = []
    for (let j=0;j<=7;j++) {
      const t = j/7, w = .011+Math.pow(Math.sin(t*Math.PI),.63)*.139
      const u = r+.43*t, v = h+.414*Math.sin(2*t)
      const k = vertices.length/3
      vertices.push(-w,v+.3*w,u,0,v,u,w,v+.3*w,u)
      uv.push(0,t,.5,t,1,t)
      if (j) indices.push(k-3,k-2,k,k-2,k+1,k,k-2,k-1,k+1,k-1,k+2,k+1)
    }
    geometry(stalk,[leaf,moss,lime][i%3],vertices,uv,indices)
  }
}

export {
  halfPi, finish, shell, plaster, paving, shadow, bronze, brass, timber,
  walnut, linen, clay, moss, lime, leaf, dark, inside, light,
  glazing, railGlass, group, mesh, box, post, bar, geometry, curve,
  footprint, offset, sweep, cap, band, rim, slab, curtainWall, garden,
  chair, bistro, pendant, sign, doorHardware, verticalGarden
}
