import * as T from 'three'
import {generateAsset} from '../costa/export.mjs'

export function random(seed:number){
  let state=seed>>>0
  return ()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)
}
export const round=(v:number)=>+v.toFixed(6)
export const duration=22000

// Folded, notched petals. Each trail is a small editable local-space mesh.
// Strands start out of phase and loop only after passing through the ground.
export async function trail(voxel:boolean,index:number){
  const rng=random(615+index)
  const {entry,glb}=await generateAsset(['hanami-drift-'+index,'Hanafubuki '+(index+1),'Particles',(root:T.Group)=>{
    const pos=[],colors=[],ix=[],uv=[]
    const outline=voxel?[[-.72,-.94],[.72,-.94],[.72,.94],[-.72,.94]]:
      [[0,-1],[-.55,-.27],[-.71,.47],[-.41,.97],[0,.67],[.35,1],[.69,.56],[.53,-.28]]
    for(let i=0;i<15;i++){
      const center=new T.Vector3((rng()-.5)*3.14,rng()*1.41,(rng()-.5)*2.24)
      const tilt=new T.Euler(rng()*3,rng()*6,rng()*6)
      const scale=(.017+rng()**2*.028)*(voxel?1.45:1)
      const base=pos.length/3
      const tint=new T.Color([0xffe0ea,0xf78bad,0xfffcf6,0xe95f93,0xffc3df][i%5])
      for(const [x,y] of [[0,0],...outline]){
        const z=voxel?0:Math.abs(x)*.45+y*y*.18
        pos.push(...new T.Vector3(x,y,z).multiplyScalar(scale).applyEuler(tilt).add(center).toArray())
        colors.push(...tint.clone().lerp(new T.Color(0xffffff),Math.max(0,y)*.65).toArray())
        uv.push(.5+x*.5,.5+y*.5)
      }
      for(let n=0;n<outline.length;n++)ix.push(base,base+1+n,base+1+(n+1)%outline.length)
    }
    const g=new T.BufferGeometry()
    for(const [key,data,count] of [['position',pos,3],['color',colors,3],['uv',uv,2]] as const)
      g.setAttribute(key,new T.Float32BufferAttribute(data,count))
    g.setIndex(ix)
    g.computeVertexNormals()
    root.add(new T.Mesh(g,new T.MeshStandardMaterial({name:'Petal silk',side:T.DoubleSide,
      vertexColors:true,roughness:.79,emissive:0x592230,emissiveIntensity:.38})))
  },{height:0}])
  return {entry,glb:Buffer.from(glb)}
}

export function flurry(count=32){
  const rng=random(7323),trails=[]
  const zones=[[0,7],[.1,10],[.45,4.9],[-1,-4],[2.4,-6],[4.8,-3.6],[-4.8,4],[0,12.9],[0,1],[1.6,-8],[3.6,1]]
  for(let i=0;i<count;i++){
    const [cx,cz]=zones[i%zones.length]
    const x=cx+rng()*3-1.5,z=cz+rng()*2-1
    const period=Math.round(6250+rng()*3250),phase=Math.floor(period*rng())
    const angle=rng()*6.28,keys=[]
    const timestamps=new Set([0,duration])
    for(let t=0;t<=duration;t+=340)timestamps.add(t)
    for(let t=period-phase;t<=duration;t+=period){
      timestamps.add(t-1)
      timestamps.add(t)
    }
    for(const at of [...timestamps].sort((a,b)=>a-b)){
      const t=at/1000,u=((at+phase)%period)/period
      const size=round(Math.min(1,.02+u*6))
      keys.push({at,position:[x+u*1.92-.96+Math.sin(t*1.65+angle)*.38,5.36-7.25*u,
        z+Math.cos(t*2.31+angle)*.24].map(round),
      rotation:[round(6*Math.cos(2*t+angle)),round((angle+t*(i%2?-.91:.87))*57.296),round(8*Math.sin(1.85*t+angle))],
      scale:[size,size,size],interpolation:((at+1+phase)%period===0)?'hold':'linear'})
    }
    trails.push({kind:'model',id:'flurry-'+i,name:'Drift '+(i+1),parent:'petals',
      position:keys[0].position,rotation:keys[0].rotation,scale:keys[0].scale,keys})
  }
  return trails
}
