// CC0 pond fish. The model faces +Z. Length units here are fractions of
// total length, with the snout at +.5. Each fish uses a single PBR draw.
import * as T from 'three'

const tau=Math.PI*2
const breeds={
  koi:['Kohaku koi',.59,0xfff4dd,0xe73813,0xf6dbb5],
  carp:['Common carp',.52,0xc78b44,0x67503a,0xda964b],
  goldfish:['Fantail goldfish',.295,0xff8512,0xe8430a,0xffbc49]
}
const noise=(a,b)=>((a*149+b*53+143)%23)/23
function pigment(id,x,y,z,i,j){
  const [,,p,q]=breeds[id]
  const n=noise(i,j),h=y+.024*n
  if(id==='carp')return h>.035+.012*Math.cos(z*22)?q:h<-.05?0xffdfa4:p
  if(id==='goldfish')return h<-.057||z>.41&&y<.02?0xfff4cc:h>.051?q:p
  const red=Math.min(...[[.35,.075,.015],[.13,.096,-.04],[-.056,.084,.038],[-.226,.046,0]]
    .map(([a,r,b])=>((z-a)/r)**2+((x-b)/.103)**2))
  return red<1+n*.39&&h>-.004-.035*Math.sin(22*z)?q:p
}

function model(id,voxel=false){
  const gold=id==='goldfish',carp=id==='carp'
  const [,len,,accent,fin]=breeds[id]
  const positions=[],colors=[]
  function face(a,b,c,color,k=1){
    const tint=new T.Color(color).multiplyScalar(k)
    for(const p of [a,b,c]){
      positions.push(...p.map(v=>v*len))
      colors.push(...tint.toArray().map(c=>Math.min(255,Math.round(c*255))))
    }
  }
  function quad(a,b,c,d,col,k){
    face(a,b,d,col,k);face(b,c,d,col,k)
  }
  // Profile through the caudal peduncle, shoulder, cheeks and muzzle.
  const sections=gold?
    [[-.19,.025,.043,0],[-.105,.067,.085,0],[0,.113,.14,0],[.125,.143,.181,.01],[.23,.144,.176,.014],[.32,.131,.146,0],[.414,.099,.098,0],[.465,.064,.054,-.01],[.5,.019,.015,-.025]]:
    [[-.31,.018,.028,0],[-.24,.027,.037,0],[-.155,.046,.061,.004],[-.04,.066,.084,.008],[.105,.083,.102,.01],[.21,.084,.102,.01],[.29,.075,.086,0],[.38,.062,.068,0],[.46,.043,.039,-.012],[.5,.017,.013,-.022]]
  function profile(z){
    const i=Math.max(1,sections.findIndex(p=>p[0]>=z))
    const a=sections[i-1],b=sections[i]
    return b.map((v,j)=>T.MathUtils.lerp(a[j],v,(z-a[0])/(b[0]-a[0])))
  }
  const start=sections[0][0]
  if(voxel){
    const grid=gold?24:32,s=1/grid,cells=new Map()
    function put(x,y,z,c){cells.set([x,y,z].join(),[x,y,z,c])}
    for(let iz=-grid/2;iz<grid/2;iz++){
      const z=(iz+.5)*s
      if(z<start){
        const t=(start-z)/(start+.5)
        for(let j=-6;j<=6;j++){
          if(Math.abs(j)>1+t*(gold?5:3)||t>.71+.3*Math.abs(j)/4)continue
          for(const side of [-1,1])put(gold?side*Math.round(t*2):0,j,iz,j%3?fin:accent)
        }
        continue
      }
      const [,w,h,y0]=profile(z)
      for(let i=-4;i<=4;i++)for(let j=-5;j<=5;j++){
        const x=i*s,y=j*s
        if((x/w)**2+((y-y0)/h)**2>1.07)continue
        put(i,j,iz,pigment(id,x,y,z,i+6,iz+16))
      }
      if(z>-.12&&z<.18)for(let j=0;j<(gold?3:2);j++)
        put(0,Math.round((h+y0)/s)+j,iz,j?fin:accent)
      for(const sign of [-1,1]){
        if(z>.055&&z<.22){
          const k=Math.round((.22-z)*grid*.55)
          for(let x=2;x<=k+2;x++)put(sign*x,-1-Math.round(k/2),iz,fin)
        }
        if(iz===Math.floor(grid*.38))put(sign*(gold?3:2),1,iz,0x181729)
      }
    }
    for(const [x,y,z,col] of cells.values())for(let a=0;a<3;a++)for(const d of [-1,1]){
      const v=[x,y,z];v[a]+=d
      if(cells.has(v.join()))continue
      const point=(b,c)=>{
        const u=[x,y,z+.5];u[a]+=.5*d;u[(a+1)%3]+=.5*b*d;u[(a+2)%3]+=.5*c
        return u.map(n=>n*s)
      }
      quad(point(-1,-1),point(1,-1),point(1,1),point(-1,1),col,.88+.18*noise(z+17,x+y+12))
    }
  }else{
    const count=gold?17:24
    let prev
    for(let i=0;i<=count;i++){
      const z=start+(.5-start)*i/count,[,w,h,y0]=profile(z)
      const ring=Array.from({length:16},(_,j)=>[w*Math.cos(j*tau/16),y0+h*Math.sin(j*tau/16),z])
      for(let j=0;j<16;j++){
        const k=(j+1)%16,a=ring[j],b=ring[k]
        if(prev){
          const x=(a[0]+b[0])*.5,y=(a[1]+b[1])*.5
          quad(prev[j],prev[k],b,a,pigment(id,x,y,z-.015,i,j),.89+noise(i,j)*(carp?.34:.17))
        }
        if(i===0||i===count)face(i?a:b,i?b:a,[0,y0,z],i?0xde814d:fin)
      }
      prev=ring
    }
    // Pleated membranes with lighter edges and split, swept tail lobes.
    function fan(base,end,n=12){
      const row=i=>{
        const t=i/n,a=base(t),b=end(t),m=a.map((v,j)=>T.MathUtils.lerp(v,b[j],.78))
        m[0]+=.004*(i%2)
        return [a,m,b]
      }
      for(let i=0;i<n;i++){
        const [a,b,c]=row(i),[d,e,f]=row(i+1)
        quad(a,d,e,b,i%3?fin:accent,.94)
        quad(b,e,f,c,fin,1.14)
      }
    }
    for(const side of gold?[-1,1]:[0])
      fan(t=>[0,.054*(t-.5),start+.018],t=>{
        const u=2*t-1
        return [side*(.106-.048*u*u),u*(gold?.186:.121),-.5+(gold?.105:.066)*(1-Math.abs(u))+.013*Math.sin(u*Math.PI)]
      })
    fan(t=>[0,profile(.17-.29*t)[2]*.9,.17-.29*t],
      t=>[.009*Math.sin(t*5),(gold?.197:.123)+.059*Math.sin(Math.PI*(.23+t*.94)),.12-.31*t])
    function bead(p,scale,color){
      const g=new T.SphereGeometry(1,9,6).toNonIndexed()
      g.scale(...scale);g.translate(...p)
      const a=g.attributes.position.array
      for(let j=0;j<a.length;j+=9)face(a.slice(j,j+3),a.slice(j+3,j+6),a.slice(j+6,j+9),color)
      g.dispose()
    }
    for(const sign of [-1,1]){
      for(const z of [.234,-.006]){
        const [,w,h]=profile(z),k=z>0?1:.61
        fan(t=>[sign*w*.74,-h*.48,z-.057*t],t=>[sign*(w+k*(.104-.043*t)),-h*.7-.035*Math.sin(t*2),z-k*(.052+.14*t)],8)
      }
      const x=gold?.107:.059,r=gold?.036:.018
      bead([sign*x,.018,.385],[r,r,r],0xf5bc53)
      bead([sign*(x+.41*r),.023,.385+.36*r],[r*.83,r*.81,r*.82],0x151426)
      bead([sign*(x+.85*r),.023+.41*r,.385+.83*r],[r*.215,r*.215,r*.215],0xffffff)
      if(!gold)fan(t=>[sign*.023,-.024,.48-.006*t],t=>[sign*.054,-.062-.006*t,.473],2)
    }
    bead([0,-.023,.497],[.022,.008,.005],0x813828)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Uint8BufferAttribute(colors,3,true))
  g.computeVertexNormals()
  const mat=new T.MeshStandardMaterial({roughness:.48,metalness:.035,vertexColors:true,side:T.DoubleSide})
  mat.name='Scales and rays'
  const fish=new T.Mesh(g,mat)
  fish.name='Swimmer'
  const root=new T.Group()
  root.add(fish)
  return root
}

// Two phase-shifted shape deltas form a travelling wave. Weight tracks
// stay periodic and can also be driven exactly from a scrubbed scene clock.
export function swimming(root,id,voxel){
  const m=root.getObjectByName('Swimmer'),g=m.geometry,len=breeds[id][1]
  const points=g.attributes.position.array
  g.morphTargetsRelative=true
  g.morphAttributes.position=[0,Math.PI/2].map(phase=>{
    const delta=new Float32Array(points.length)
    for(let i=0;i<points.length;i+=3){
      const u=.5-points[i+2]/len
      const t=voxel?Math.floor(u*8+.01)/8:u
      const angle=phase-4.7*t
      delta[i]=len*(.005+.098*t**3)*Math.cos(angle)
      delta[i+2]=points[i]*.26*t**2*Math.sin(angle)
    }
    return new T.BufferAttribute(delta,3)
  })
  m.updateMorphTargets()
  const times=Array.from({length:33},(_,i)=>i/32)
  const values=times.flatMap(t=>[Math.sin(t*tau),Math.cos(t*tau)])
  return new T.AnimationClip('Swim',1,[new T.NumberKeyframeTrack('Swimmer.morphTargetInfluences',times,values)])
}
export const animals=Object.entries(breeds).map(([id,[name]])=>({
  id,name,group:'Fish',build:voxel=>model(id,voxel),clip:swimming,direction:[1.2,.74,.63]
}))
