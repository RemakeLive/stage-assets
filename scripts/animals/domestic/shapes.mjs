// SPDX-License-Identifier: MIT
import * as T from 'three'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'

// A section is [height, center X, center Z, width, depth] in design cells.
// Flat facets use chamfered rings. The voxel skin samples the same loft on
// integer layers. Later fills replace earlier ones inside a rigid part.
const corners = [[-.5,-.22],[-.22,-.5],[.22,-.5],[.5,-.22],
                 [.5,.22],[.22,.5],[-.22,.5],[-.5,.22]]

function facets(face, color, sections) {
  const rings = sections.map(([y,x,z,w,d]) => corners.map(([u,v]) => [x+u*w,y,z+v*d]))
  face(color, rings[0])
  for (let i=1; i<rings.length; i++) {
    const a = rings[i-1], b = rings[i]
    for (let j=0; j<8; j++) {
      const k = (j+1)%8
      face(color, [a[j],b[j],b[k],a[k]])
    }
  }
  face(color, rings.at(-1).slice().reverse())
}

const snap = n => Math.sign(n) * Math.floor(Math.abs(n)+.5)
function fill(grid, color, sections) {
  const first = snap(sections[0][0])
  const end = Math.max(first+1,snap(sections.at(-1)[0]))
  for (let y=first; y<end; y++) {
    let i = 1
    while (i<sections.length-1 && sections[i][0]<y+.5) i++
    const a = sections[i-1], b = sections[i]
    const t = T.MathUtils.clamp((y+.5-a[0])/(b[0]-a[0]),0,1)
    const [,cx,cz,w,d] = a.map((v,j)=>v+(b[j]-v)*t)
    const startX = snap(cx-w/2), startZ = snap(cz-d/2)
    for (let x=startX; x<Math.max(startX+1,snap(cx+w/2)); x++)
      for (let z=startZ; z<Math.max(startZ+1,snap(cz+d/2)); z++)
        grid.set([x,y,z].join(), {p:[x,y,z], color})
  }
}

// Merge equal exposed cells into rectangles, retaining closed joint surfaces
// so that rotating a leg or wing doesn't expose holes in the neighboring part.
function voxelFaces(face, grid) {
  for (let axis=0; axis<3; axis++) for (const sign of [-1,1]) {
    const u = (axis+1)%3, v = (axis+2)%3
    const cells = new Map()
    for (const [id,{p,color}] of grid) {
      const neighbor = p.slice()
      neighbor[axis] += sign
      if (!grid.has(neighbor.join())) cells.set(id,color)
    }
    for (const [id,color] of cells) {
      const p = grid.get(id).p
      function point(i,j) {
        const q = p.slice()
        q[u] += i
        q[v] += j
        return q
      }
      const same = (i,j) => cells.get(point(i,j).join()) === color
      let w = 1, h = 1
      while (same(w,0)) w++
      next: while (true) {
        for (let i=0; i<w; i++) if (!same(i,h)) break next
        h++
      }
      for (let i=0; i<w; i++) for (let j=0; j<h; j++) cells.delete(point(i,j).join())
      const quad = [point(0,0),point(w,0),point(w,h),point(0,h)]
      if (sign>0) for (const q of quad) q[axis]++
      else quad.reverse()
      face(color,quad)
    }
  }
}

export function sculpt(recipe, voxel, meters) {
  const material = new T.MeshStandardMaterial({name:'Coat',vertexColors:true,roughness:.92})
  const root = new T.Group()
  const colors = new Map()
  const occupied = new Map()
  function part(name, pivot, draw, parent = root, parentPivot = [0,0,0]) {
    const positions = [], rgb = [], grid = new Map()
    const geometry = new T.BufferGeometry()
    const mesh = new T.Mesh(geometry,material)
    mesh.name = name
    mesh.position.fromArray(pivot.map((n,i)=>(n-parentPivot[i])*meters))
    parent.add(mesh)
    function face(color, vertices) {
      if (!colors.has(color)) colors.set(color,new T.Color(color).toArray().map(v=>Math.round(v*255)))
      for (let i=2; i<vertices.length; i++) {
        for (const p of [vertices[0],vertices[i-1],vertices[i]]) {
          for (let j=0; j<3; j++) positions.push((p[j]-pivot[j])*meters)
          rgb.push(...colors.get(color))
        }
      }
    }
    function loft(color,...sections) {
      if (voxel) fill(grid,color,sections)
      else facets(face,color,sections)
    }
    function oval(color,x,y,z,w,h,d) {
      // Hold the full width for more of the height on the block models.
      const k = voxel ? .34 : .21
      loft(color, [y-h*.5,x,z,w*.58,d*.58],[y-h*k,x,z,w,d],
        [y+h*k,x,z,w,d],[y+h*.5,x,z,w*.58,d*.58])
    }
    function slab(color,x,y,z,w,h,d) {
      loft(color,[y-h*.5,x,z,w,d],[y+h*.5,x,z,w,d])
    }
    draw({loft,oval,slab,voxel,child:(id,p,f)=>part(id,p,f,mesh,pivot)})
    if (voxel) {
      // Where two rigid pieces meet, share the coat color to avoid flicker
      // from touching faces without breaking either closed voxel volume.
      for (const [key,cell] of grid) {
        if (occupied.has(key)) cell.color = occupied.get(key)
        else occupied.set(key,cell.color)
      }
      voxelFaces(face,grid)
    }
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geometry.setAttribute('color',new T.Uint8BufferAttribute(rgb,3,true))
    geometry.computeVertexNormals()
    mesh.geometry = mergeVertices(geometry,1e-6)
    geometry.dispose()
  }
  recipe(part)
  const bounds = new T.Box3().setFromObject(root,true)
  const center = bounds.getCenter(new T.Vector3())
  // Leave the root transform at identity. Offset only its immediate children.
  center.y = bounds.min.y
  for (const child of root.children) child.position.sub(center)
  root.updateMatrixWorld()
  return root
}
