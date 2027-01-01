import {must} from '../../sdk/shared/types.mjs'
import * as T from 'three'
import {animals,swimming} from '../animals/fish.mjs'
import {school,swim} from './school.mjs'

// Let light reach the fish and close the previously opaque pond underneath.
// Use the existing shoreline for the floor, leaving the garden datum intact.
export function bed(root:T.Group){
  let surface:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>|undefined
  root.traverse(o=>{if(o instanceof T.Mesh && o.material?.name==='Jade pond')surface=o})
  if(!surface)throw Error('Missing pond surface')
  surface.material.transparent=true
  surface.material.opacity=.28
  surface.material.depthWrite=false
  const g=surface.geometry.clone()
  const p=g.attributes.position,c=g.attributes.color
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i)
    const v=.8+.15*Math.sin(8*x+2*z)*Math.cos(11*z)+.13*Math.sin(x+z*4)
    p.setY(i,-.735+.03*Math.sin(x*1.7+z))
    c.setXYZ(i,.024*v,.155*v,.143*v)
  }
  // Extend the floor past the water footprint so oblique rays never see
  // the background through the lower edge of the bank.
  const floor=new T.Mesh(new T.CircleGeometry(15,48),new T.MeshStandardMaterial({name:'Deep teal',color:0x164343}))
  floor.rotation.x=-Math.PI/2
  floor.position.y=-.79
  root.add(floor)
  g.computeVertexNormals()
  root.add(new T.Mesh(g,new T.MeshStandardMaterial({name:'Pool floor',vertexColors:true,roughness:1})))
}

export function shoal(scene:T.Scene,wakes?:T.Vector3[]){
  const clock={value:0},sets:T.Mesh[][]=[]
  const models=new Map<string,T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>>()
  for(const voxel of [false,true]){
    const fish=school.map(([species,k],i)=>{
      const key=species+voxel
      if(!models.has(key)){
        const root=must(animals.find(a=>a.id===species),species).build(voxel)
        swimming(root,species,voxel)
        const m=root.children[0]
        if(!(m instanceof T.Mesh)||!(m.material instanceof T.MeshStandardMaterial))throw Error('Missing fish mesh')
        m.castShadow=m.receiveShadow=true
        m.material.onBeforeCompile=s=>{
          s.uniforms.waterTime=clock
          s.vertexShader='varying vec3 waterPoint;\n'+s.vertexShader.replace('#include <project_vertex>',
            '#include <project_vertex>\nwaterPoint=(modelMatrix*vec4(transformed,1.)).xyz;')
          s.fragmentShader='uniform float waterTime; varying vec3 waterPoint;\n'+s.fragmentShader
            .replace('#include <roughnessmap_fragment>',`
              #include <roughnessmap_fragment>
              vec2 q=waterPoint.xz;
              float gleam=sin(q.x*28.+waterTime+1.4*sin(12.*q.y+waterTime))+
                sin(dot(q,vec2(-13.,21.))-waterTime);
              diffuseColor.rgb*=.85+.4*smoothstep(1.1,2.,gleam);
              diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.091,.09),clamp(-waterPoint.y-.24,0.,.3));
            `)
        }
        models.set(key,m)
      }
      const m=must(models.get(key),key).clone()
      m.name='School-'+i
      m.scale.setScalar(k)
      scene.add(m)
      return m
    })
    sets.push(fish)
  }
  return (cycle:number,voxel:boolean)=>{
    clock.value=cycle*2*Math.PI*8
    for(const [j,fish] of sets.entries())for(const [i,m] of fish.entries()){
      m.visible=j===Number(voxel)
      if(!m.visible)continue
      const {phase,position,yaw}=swim(i,cycle)
      if(wakes){
        const [x,y,z]=position
        const lift=T.MathUtils.smoothstep(y,-.48,-.315)
        wakes[i].set(x-.11*Math.sin(yaw),z-.11*Math.cos(yaw),.008+.043*lift)
      }
      m.position.fromArray(position)
      m.rotation.y=yaw
      if(!m.morphTargetInfluences)throw Error('Missing swimming pose')
      m.morphTargetInfluences[0]=Math.sin(phase)
      m.morphTargetInfluences[1]=Math.cos(phase)
    }
  }
}
