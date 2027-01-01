import {must} from '../../sdk/shared/types.mjs'
import {Mesh,InstancedMesh,type BufferGeometry} from 'three'
import type {ObjectRow,CameraDocument} from './types.mjs'
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFile} from 'node:fs/promises'
import {school,swim} from './school.mjs'
import {animals,swimming} from '../animals/fish.mjs'
import {Box3,Group,Matrix4,Plane,Triangle,Vector3} from 'three'
import {bank,landscape} from './park-land.mjs'
import {bed} from './pond.mjs'
import {pondBed} from './pond-bed.mjs'
import {addSchool} from './pond-keys.mjs'

const shoreline=Array.from({length:112},(_,i)=>bank(i*Math.PI/56).map(n=>n*.93))
function within(x:number,z:number,r:number){
  let inside=false
  for(const [i,[a,b]] of shoreline.entries()){
    const [c,d]=shoreline[(i+1)%shoreline.length]
    const u=c-a,v=d-b
    const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)))
    if((x-a-t*u)**2+(z-b-t*v)**2<r*r)return false
    if((b>z)!==(d>z)&&x<a+u*(z-b)/v)inside=!inside
  }
  return inside
}

function checkShallows(){
  const root=new Group()
  landscape(root,false)
  bed(root)
  pondBed(root)
  const rocks=root.getObjectByName('Submerged cobbles')
  assert.ok(rocks instanceof InstancedMesh)
  const matrix=new Matrix4()
  rocks.geometry.computeBoundingBox()
  const boxes=Array.from({length:rocks.count},(_,i)=>{
    rocks.getMatrixAt(i,matrix)
    return must(rocks.geometry.boundingBox,'cobble bounds').clone().applyMatrix4(matrix)
  })
  const floor=root.children.find(m=>m instanceof Mesh&&m.material?.name==='Pool floor')
  assert.ok(floor instanceof Mesh)
  const {index,attributes}:BufferGeometry=floor.geometry
  assert.ok(index)
  const faces:{tri:Triangle;plane:Plane;box:Box3;gradient:number}[]=[]
  for(let j=0;j<index.count;j+=3){
    const tri=new Triangle().setFromAttributeAndIndices(attributes.position,index.getX(j),index.getX(j+1),index.getX(j+2))
    const plane=tri.getPlane(new Plane()),n=plane.normal
    if(n.y<0)plane.negate()
    const box=new Box3().setFromPoints([tri.a,tri.b,tri.c])
    tri.a.y=tri.b.y=tri.c.y=0
    faces.push({tri,plane,box,gradient:Math.hypot(n.x,n.z)})
  }
  const center=new Vector3(),foot=new Vector3(),near=new Vector3()
  return (x:number,y:number,z:number,r:number,h:number)=>{
    center.set(x,0,z)
    foot.set(x,y-h,z)
    for(const box of boxes){
      near.set(x,y,z).clamp(box.min,box.max)
      assert.ok((near.x-x)**2+(near.z-z)**2>r*r,'Cobble inside swept radius')
    }
    // For each overlapping face, the entire bottom disk must be above
    // either its highest vertex or the inclined plane containing it.
    for(const {tri,plane,box:{min,max},gradient} of faces){
      if(max.y<foot.y||max.x<x-r||min.x>x+r||max.z<z-r||min.z>z+r)continue
      if(tri.closestPointToPoint(center,near).distanceToSquared(center)>r*r)continue
      assert.ok(plane.distanceToPoint(foot)>r*gradient,'Raised bed inside swept envelope')
    }
  }
}

test('both styles remain submerged, above the shallows, inside the bank and apart across the looping year',()=>{
  const clear=checkShallows()
  // Conservative swept radii include both shape deltas at maximum weight.
  const dims=school.map(([id,k])=>{
    let r=0,h=0
    for(const voxel of [true,false]){
      const root=must(animals.find(a=>a.id===id),id).build(voxel)
      swimming(root,id,voxel)
      const mesh=root.children[0]
      assert.ok(mesh instanceof Mesh)
      const g:BufferGeometry=mesh.geometry,p=g.attributes.position
      const [a,b]=must(g.morphAttributes.position,'swim targets')
      for(let j=0;j<p.count;j++){
        const x=Math.abs(p.getX(j))+Math.hypot(a.getX(j),b.getX(j))
        const z=Math.abs(p.getZ(j))+Math.hypot(a.getZ(j),b.getZ(j))
        r=Math.max(r,k*Math.hypot(x,z))
        h=Math.max(h,k*Math.abs(p.getY(j)))
      }
    }
    return {r,h}
  })
  let minimum=Infinity
  for(let step=0;step<=3600;step++){
    const now=school.map((_,i)=>swim(i,step/3600).position)
    for(const [i,[x,y,z]] of now.entries()){
      const {r,h}=dims[i]
      // Maximum centre speed <39 m/cycle. The nearest of 3,600 samples
      // is within 6 mm, covered by the extra centimetre on each axis.
      clear(x,y,z,r+.01,h+.01)
      assert.ok(Math.abs(x)-r>1.5&&within(x,z,r+.1))
      assert.ok(y+h<-.19&&y-h>-.7,JSON.stringify({i,y,h,step}))
      for(let j=0;j<i;j++)minimum=Math.min(minimum,Math.hypot(now[j][0]-x,now[j][2]-z)-r-dims[j].r)
    }
  }
  assert.ok(minimum>.08,'Minimum edge gap '+minimum)
  for(const [i] of school.entries()){
    assert.deepEqual(swim(i,1),swim(i,0))
    assert.deepEqual(swim(i,-.25),swim(i,.75))
  }
})

test('native paths, tail pivots and yaw stay continuous through reverse seeks and loop wrap',async()=>{
  const doc:CameraDocument=JSON.parse(await readFile('dist/assets/hanami-year.stage.json','utf8'))
  const props=doc.scenes[0].layers[0].props
  const rows:ObjectRow[]=[]
  await addSchool(rows,30000)
  assert.deepEqual(rows,props.objects.slice(-rows.length))
  for(const [i] of school.entries()){
    const carrier=must(rows.find(o=>o.id==='swimmer-'+i),'carrier')
    assert.ok(carrier.keys)
    const [body,tail]=rows.filter(o=>o.parent===carrier.id)
    assert.equal(carrier.kind,'group')
    assert.equal(body.kind,'model')
    assert.ok(tail.position[2]<0&&tail.keys?.some(k=>k.rotation[1]>15))
    for(const {keys} of [carrier,tail]){
      assert.ok(keys)
      assert.deepEqual({...keys[0],at:30000},keys.at(-1))
      assert.equal(keys.at(-2)?.interpolation,'hold')
      for(const [j,k] of keys.slice(1,-1).entries())
        assert.ok(Math.abs(k.rotation[1]-keys[j].rotation[1])<25)
    }
    for(const [j,k] of carrier.keys.slice(1,-1).entries()){
      const a=carrier.keys[j],t=(k.at+a.at)/60000
      const truth=swim(i,t).position
      assert.ok(Math.hypot(...truth.map((v,m)=>v-(a.position[m]+k.position[m])/2))<.002)
    }
  }
})
