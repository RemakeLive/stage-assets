// SPDX-License-Identifier: MIT
import {Box3,Color,Vector3} from 'three'
import {masks,proportions} from './anatomy.mjs'
import {makeCoat} from './coat.mjs'

const labels = new Map(Object.entries(masks).map(([name,c])=>
  [new Color(c).toArray().map(v=>Math.round(v*255)).join(),name]))
const round = n=>Math.round(n*1e5)/1e5

// Welded index components have a single normal and a single semantic label.
// Project each component onto the plane that discards its largest normal axis.
function chartsFor(mesh,offset,unit) {
  const g=mesh.geometry, {position,normal,color}=g.attributes
  const parent=Array.from({length:position.count},(_,i)=>i)
  function root(i) {
    while(parent[i]!==i) i=parent[i]=parent[parent[i]]
    return i
  }
  const index=g.index.array
  for(let i=0;i<index.length;i+=3) {
    const p=root(index[i])
    parent[root(index[i+1])]=p
    parent[root(index[i+2])]=p
  }
  const groups=new Map()
  for(let i=0;i<position.count;i++) {
    const k=root(i)
    if (!groups.has(k)) groups.set(k,[])
    groups.get(k).push(i)
  }
  const uv=new Float32Array(position.count*2)
  return [...groups.values()].map(ids=>{
    const i=ids[0]
    const mask=labels.get(color.array.slice(3*i,3*i+3).join())
    if (!mask) throw Error('Missing semantic mask')
    const n=new Vector3().fromBufferAttribute(normal,i).toArray()
    const major=n.map(Math.abs)
    const d=major.indexOf(Math.max(...major)), u=(d+1)%3,v=(d+2)%3
    const points=ids.map(j=>new Vector3().fromBufferAttribute(position,j)
      .applyMatrix4(mesh.matrixWorld).add(offset).divideScalar(unit).toArray().map(round))
    const extent=axis=>[Math.min(...points.map(p=>p[axis])),Math.max(...points.map(p=>p[axis]))]
    const [x,X]=extent(u),[y,Y]=extent(v)
    if (X<=x || Y<=y) throw Error('Degenerate UV island')
    return {mesh,ids,mask,n,d,u,v,points,uv,x,y,X,Y}
  })
}

function pack(charts,size,voxel) {
  // Sorted rows, integer origins and two replicated texels on every edge.
  for (let density=voxel?size/128:size/64;density>=1;density-=voxel?1:.25) {
    for(const c of charts) {
      c.w=Math.max(1,Math.ceil(round((c.X-c.x)*density)))
      c.h=Math.max(1,Math.ceil(round((c.Y-c.y)*density)))
      c.a=voxel?density:c.w/(c.X-c.x)
      c.b=voxel?density:c.h/(c.Y-c.y)
    }
    let x=0,y=0,row=0
    for(const c of [...charts].sort((a,b)=>b.h-a.h || b.w-a.w)) {
      if(x+c.w+4>size) {x=0;y+=row;row=0}
      c.left=x+2;c.top=y+2
      x+=c.w+4
      row=Math.max(row,c.h+4)
    }
    if(y+row<=size) return density
  }
  throw Error('Atlas too small for this anatomy')
}

export function unwrap(model,r) {
  const unit=proportions(r).meters
  // Body is the design origin in XZ. The sculptor grounds feet on Y=0.
  const body=model.getObjectByName('Body').position
  const offset=new Vector3(-body.x,0,-body.z)
  const charts=[]
  model.traverse(o=>{if(o.isMesh) charts.push(...chartsFor(o,offset,unit))})
  const size=r.resolution, voxel=r.style==='voxel'
  const density=pack(charts,size,voxel)
  for(const c of charts) {
    c.points.forEach((p,i)=>{
      c.uv[c.ids[i]*2]=(c.left+(p[c.u]-c.x)*c.a)/size
      c.uv[c.ids[i]*2+1]=(c.top+(p[c.v]-c.y)*c.b)/size
    })
  }
  return {charts,size,density,voxel,dimensions:new Box3().setFromObject(model,true).getSize(new Vector3()).toArray()}
}

// Inverse plane projection. Voxel samples lie at the center of the enclosed cell
// so adjacent exposed faces of that cell have identical color, even at a corner.
export function samplePoint(c,i,j,voxel) {
  const p=[],o=c.points[0],{u,v,d,n}=c
  p[u]=c.x+(i+.5)/c.a
  p[v]=c.y+(j+.5)/c.b
  p[d]=o[d]-((p[u]-o[u])*n[u]+(p[v]-o[v])*n[v])/n[d]
  if(voxel) {
    p[u]=Math.floor(p[u])+.5
    p[v]=Math.floor(p[v])+.5
    p[d]=Math.round(p[d])-.5*Math.sign(n[d])
  }
  return p
}

export function paint({charts,size,voxel},r) {
  const color=makeCoat(r)
  const pixels=new Uint8Array(size*size*3)
  for(const c of charts) {
    for(let j=-2;j<c.h+2;j++) for(let i=-2;i<c.w+2;i++) {
      const k=3*((c.top+j)*size+c.left+i)
      // Continue the analytic coat into the gutter for bilinear filtering.
      // Voxel faces use nearest filtering with replicated boundary cells.
      const point=samplePoint(c,voxel?Math.min(c.w-1,Math.max(i,0)):i,
        voxel?Math.min(c.h-1,Math.max(j,0)):j,voxel)
      const rgb=color(c.mask,...point)
      pixels[k]=rgb>>>16
      pixels[k+1]=rgb>>>8
      pixels[k+2]=rgb
    }
  }
  return pixels
}
