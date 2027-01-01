import assert from 'node:assert/strict'

// Browser and Node versions can use different math implementations.
// Require byte equality outside explicitly identified float UV accessors.
type Compared={scenes:{layers:{props:{objects:{id:string;glb?:string}[]}}[]}[]}
interface UVData {
  meshes:{primitives:{attributes:{TEXCOORD_0:number}}[]}[]
  accessors:{bufferView:number;byteOffset?:number;componentType:number;type:string;count:number}[]
  bufferViews:{byteOffset?:number;byteStride?:number}[]
}
export function compareProjects(browser:Buffer,cli:Buffer){
  const [actual,expected]=[browser,cli].map((file):Compared=>JSON.parse(file.toString()))
  const objects=(document:Compared)=>document.scenes[0].layers[0].props.objects
  const stats:{max:number;components:number;models:string[]}={max:0,components:0,models:[]}
  for(const [i,o] of objects(actual).entries()){
    const reference=objects(expected)[i]
    if(o.glb===reference.glb)continue
    assert.ok(o.glb&&reference.glb)
    const a=Buffer.from(o.glb,'base64'),b=Buffer.from(reference.glb,'base64')
    assert.equal(a.length,b.length)
    const length=b.readUInt32LE(12)
    const json:UVData=JSON.parse(b.subarray(20,20+length).toString())
    for(const mesh of json.meshes)for(const p of mesh.primitives){
      const acc=json.accessors[p.attributes.TEXCOORD_0]
      if(!acc)continue
      const view=json.bufferViews[acc.bufferView]
      assert.equal(acc.componentType,5126)
      assert.equal(acc.type,'VEC2')
      for(let j=0;j<acc.count;j++)for(const offset of [0,4]){
        const k=28+length+(view.byteOffset??0)+(acc.byteOffset??0)+j*(view.byteStride??8)+offset
        if(a.readUInt32LE(k)===b.readUInt32LE(k))continue
        const delta=Math.abs(a.readFloatLE(k)-b.readFloatLE(k))
        assert.ok(delta<1e-7,o.id+' UV discrepancy '+delta)
        stats.max=Math.max(stats.max,delta)
        stats.components++
        a.writeUInt32LE(b.readUInt32LE(k),k)
      }
    }
    assert.ok(a.equals(b),o.id+' has changes outside UVs')
    stats.models.push(o.id)
    o.glb=reference.glb
  }
  assert.ok(JSON.stringify(actual)===JSON.stringify(expected),'Stage document changed')
  return stats
}
