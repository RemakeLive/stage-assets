import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFile} from 'node:fs/promises'
import {school,swim} from './school.mjs'
import {animals,swimming} from '../animals/fish.mjs'
import {bank} from './park-land.mjs'
import {addSchool} from './pond-keys.mjs'

const shoreline=Array.from({length:112},(_,i)=>bank(i*Math.PI/56).map(n=>n*.93))
function within(x,z,r){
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

test('both styles remain submerged, inside the bank and apart across the looping year',()=>{
  // Conservative swept radii include both shape deltas at maximum weight.
  const dims=school.map(([id,k])=>{
    let r=0,h=0
    for(const voxel of [true,false]){
      const root=animals.find(a=>a.id===id).build(voxel)
      swimming(root,id,voxel)
      const g=root.children[0].geometry,p=g.attributes.position
      const [a,b]=g.morphAttributes.position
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
  const props=JSON.parse(await readFile('dist/assets/hanami-year.stage.json')).scenes[0].layers[0].props
  const rows=[]
  await addSchool(rows,30000)
  assert.deepEqual(rows,props.objects.slice(-rows.length))
  for(const [i] of school.entries()){
    const carrier=rows.find(o=>o.id==='swimmer-'+i)
    const [body,tail]=rows.filter(o=>o.parent===carrier.id)
    assert.equal(carrier.kind,'group')
    assert.equal(body.kind,'model')
    assert.ok(tail.position[2]<0&&tail.keys.some(k=>k.rotation[1]>15))
    for(const {keys} of [carrier,tail]){
      assert.deepEqual({...keys[0],at:30000},keys.at(-1))
      assert.equal(keys.at(-2).interpolation,'hold')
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
