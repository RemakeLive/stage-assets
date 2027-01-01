// Hanami · continuous bank and pond, stepping stones and wooded ridges.
// The bridge runs along Z with abutments at ±3.85. The water sits 18 cm
// below the walking grade. Terrain and sky use independent removable meshes.
import * as T from 'three'
import {m,seed,finish,mesh,cyl} from '../costa/street-kit.mjs'
import {bakeRooms} from '../costa/bake-rooms.mjs'
const {cos,sin,PI,min,max,abs,exp,hypot}=Math,tau=2*PI
const white=0xffffff
const stone=[0x807d73,0x67675e,0x535953,0x8e8876,0x615d55].map(c=>finish('River stone',c,.82,0,'stone'))
const green=[0x42623c,0x4f743e,0x637939,0x8c9c43,0x547431,0x55725a,0x98a84d].map(c=>finish('Azalea',c,.89,0,'grass'))
const pink=[0xffb8c7,0xff829e,0xffdbdf,0xffc4ce,0xfff4ec].map(c=>finish('Fallen petals',c,.73,0,null,{side:T.DoubleSide}))
const path=[0xbfac8c,0xcec2a0,0xcfc2a7,0xd8c7b2,0xc6baa3].map(c=>finish('Flagstone',c,.83,0,'stone'))
const silver=finish('Ripple glint',0x9dc6bc,.26,.15)
const leaf=finish('Reed',0x6e9334,.7,0,null,{side:T.DoubleSide})
function sample<A>(a:A[],rng:()=>number){return a[Math.floor(rng()*a.length)]}
function blend(a:T.ColorRepresentation,b:T.ColorRepresentation,t:number){return new T.Color(a).lerp(new T.Color(b),max(0,min(1,t)))}

function surface(root:T.Group,n:number,rings:number,mat:T.Material,point:(ring:number,angle:number,index:number)=>[number,number,number,T.Color]){
  const positions=[],colors=[],indices=[]
  for(let j=0;j<rings;j++)for(let i=0;i<n;i++){
    const [x,y,z,color]=point(j,tau*i/n,i)
    positions.push(x,y,z);colors.push(...color.toArray())
    if(!j)continue
    const u=n*j+i,v=n*j+(i+1)%n
    indices.push(u-n,v-n,u,u,v-n,v)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  mesh(root,mat,geo)
}
export function bank(a:number){
  const wave=1+.094*sin(3*a)+.068*cos(5*a)+.047*sin(8*a)+.037*cos(11*a)
  const x=8.18*cos(a)*wave+.69*cos(a)**2
  const z=3.31*sin(a)*(1+(wave-1)*min(1,abs(x)*.37))+.097*cos(a*8)
  return [x,z]
}
const fade=(a:number,b:number,t:number)=>a*(1-t)+b*t
function island(root:T.Group){
  const ground=finish('Moss lawn',white,.99,0,'grass',{vertexColors:true})
  surface(root,160,14,ground,(j,a)=>{
    const [u,v]=bank(a),len=hypot(u,v)
    const k=j<3?[.93,.972,1][j]:1+((18/len)-1)*(j-2)/11
    const x=k*u,z=k*v
    const shade=.84+.094*sin(3.1*x-1.4*z)+.066*sin(.6*x+2.35*z)+.14*cos(x*.91+z*.37)
    const color=blend(0x4a6735,0xa1b454,.45+.26*sin(a*7+j*.71)+.19*sin(x*z*.16))
    return [x,j<3?[-.39,-.156,0][j]:0,z,j<2?new T.Color(0x615640):color.multiplyScalar(shade)]
  })
  // Dark under the bridge, jade at the bank, sky- and blossom-coloured
  // bands elsewhere. This reflection tint works without a reflection pass.
  const water=finish('Jade pond',white,.22,.14,'water',{vertexColors:true})
  surface(root,112,19,water,(j,a)=>{
    const k=.007+.977*j/18,[u,v]=bank(a),x=k*u,z=k*v
    const edge=exp(-(((1-k)*7)**2))
    const pool=blend(0x316768,0x81bbb3,.38+.3*cos(x*.973-z*1.283)+.13*sin(z*9+x))
    pool.lerp(new T.Color(0x475e44),.61*edge)
    const fleck=.6+.4*sin(z*31+sin(x*2))
    pool.lerp(new T.Color(0xf6bac9),.49*fleck*exp(-((abs(x)-4)**2+(abs(z)-2.3)**2)*.7))
    pool.multiplyScalar(1-.49*exp(-x*x*.6))
    return [x,-.18+.003*sin(x*7+z*13),z,pool]
  })
  cyl(root,finish('Bridge shade',0x264f51),0,-.199,0,.083,.038,.083)
}

export function skyline(root:T.Group){
  const ridge=finish('Pine ridges',white,.91,0,'canopy',{vertexColors:true})
  const rs=[17.971,18,19,21,24,27,32,36,41,48,53,60,69,75,88]
  surface(root,160,rs.length,ridge,(j,a,i)=>{
    const r=rs[j]
    // Follow the lawn's actual polar orientation to keep the seam closed.
    const [x,z]=bank(a),len=hypot(x,z)
    const h=1+.34*sin(a*7+r*.092)+.156*cos(a*21-r*.031)+.084*sin(a*31)+.045*cos(i*77)
    const t=min(1,(r-18)/14)
    const y=j===0?-.18:t*(3.88+1.66*sin(r*.52))*h+max(0,r-33)*h*.13
    const color=blend(0x798a4b,0x1f4a42,t).lerp(new T.Color(0x627f84),max(0,(r-39)/47))
    return [r*x/len,y,r*z/len,color.multiplyScalar(.91+.18*cos(a*13-j*.24))]
  })
  // The skyline is static. Each uneven whorl has a dark hub, pairs of
  // shorter internodes and bright drooping shoots. Weld the sub-canopy
  // together with the inner brush to keep the tree line one submission.
  const rng=seed(35503),pos:number[]=[],indices:number[]=[],colors:number[]=[]
  function vertex(x:number,y:number,z:number,color:T.Color,intensity:number){
    pos.push(x,y,z)
    colors.push(...color.toArray().map(q=>max(0,min(255,Math.round(255*q*intensity)))))
    return pos.length/3-1
  }
  const palette=[0x32544d,0x446447,0x486953,0x354f45,0x526949]
  const bark=new T.Color(0x564b3d)
  for(let i=0;i<135;i++){
    const a=tau*(i+.46*rng())/135,r=18.75+6*rng()
    const x=r*cos(a),z=r*sin(a),h=2.68+rng()*5.5
    const tint=new T.Color(sample(palette,rng))
    const tiers=8+Math.floor(4*rng())
    const dx=(rng()-.5)*.134*h,dz=(rng()-.5)*.134*h
    const radius=.17+.2*rng()
    const apex=vertex(x+dx,h,z+dz,new T.Color(0x615847),1)
    for(let k=0;k<5;k++){
      const q=k*tau/5
      vertex(x+h*.019*cos(q),-.067,z+h*.019*sin(q),bark,.76+.34*rng())
      indices.push(apex,apex+1+(k+1)%5,apex+k+1)
    }
    for(let level=0;level<tiers;level++){
      const t=level/tiers,az=rng()*tau,arms=6
      const scale=radius*h*(1-.816*t)*(.84+.29*rng())
      const height=h*(.26+t*.74),u=x+dx*(height/h),v=z+dz*(height/h)
      const hub=vertex(u,min(height+h*.062,h*1.006),v,tint,.74+t*.48)
      for(let k=0;k<arms*2;k++){
        const phi=az+tau*(k+rng()*.261)/(arms*2)
        const d=(k%2?.448:.845)*scale*(.72+.63*rng())
        const y=height+h*(rng()-.56)*.073-d*(.119+.166*rng())
        vertex(u+d*cos(phi),y,v+d*sin(phi),tint,(k%2?.62:1.18)+t*.46+.29*rng())
        indices.push(hub,hub+1+(k+1)%(arms*2),hub+k+1)
      }
    }
  }
  const bush=new T.BufferGeometry()
  bush.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  bush.setAttribute('color',new T.Uint8BufferAttribute(colors,3,true))
  bush.setIndex(indices)
  bush.computeVertexNormals()
  mesh(root,finish('Far cedars',white,.92,0,'canopy',{vertexColors:true,side:T.DoubleSide}),bush)
}

function walkX(z:number){
  if(z>0)return 1.1*sin((z-3.85)*.4)
  const t=min(1,max(0,(-z-3.85)/4.57))
  return 3.9*t*t*(3-2*t)
}
function walkWidth(z:number){
  return 1.089+(z<0?.66*sin(PI*min(1,max(0,(-z-3.85)/4.57)))**2:0)
}

function promenade(g:T.Group,rng:()=>number){
  for(const [s,n,end] of [[1,27,17.92],[-1,11,8.46]]){
    const width=(end-3.85)/n
    for(let i=0;i<n;i++){
      const z0=s*(3.85+width*i+.006),z1=s*(3.85+width*(i+1)-.006)
      const cuts=i%3===0?[-1,-.845,.845,1]:[-1,-.845,(rng()-.5)*.48,.845,1]
      for(let j=0;j<cuts.length-1;j++){
        const geom=new T.BoxGeometry(1,.073,1)
        const p=geom.attributes.position
        for(let k=0;k<p.count;k++){
          const z=fade(z0,z1,.5+s*p.getZ(k))
          const u=p.getX(k)>0?cuts[j+1]-.005:cuts[j]+.005
          p.setXYZ(k,walkX(z)+walkWidth(z)*u,p.getY(k),z)
        }
        geom.computeVertexNormals()
        mesh(g,j===0||j===cuts.length-2?stone[0]:sample(path,rng),geom,0,-.007,0)
      }
    }
  }
}

function weathered(g:T.Group,rng:()=>number,x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material,detail=0){
  const geo=new T.IcosahedronGeometry(1,detail)
  const p=geo.attributes.position
  const phase=rng()*tau
  for(let i=0;i<p.count;i++){
    const a=p.getX(i),b=p.getY(i),c=p.getZ(i)
    const s=1+.109*sin(3.13*a+5*b+4*c+phase)
    p.setXYZ(i,w*a*s,h*b*s,d*c*s)
  }
  geo.computeVertexNormals()
  return mesh(g,mat,geo,x,y,z)
}

function tuft(g:T.Group,rng:()=>number,x:number,z:number,rise=.17,reeds=false){
  const points=[]
  for(let j=0;j<7;j++){
    const theta=tau*rng(),u=cos(theta),v=sin(theta),w=.009+.019*rng(),l=rng()*.069
    const h=rise*(.38+.94*rng())
    const dx=x+l*u,dz=z+l*v,y=reeds?-.193:-.001
    points.push(dx+w*v,y,dz-w*u,dx+h*.45*u,y+h,dz+h*.45*v,dx-w*v,y,dz+w*u)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.computeVertexNormals()
  mesh(g,leaf,geo)
}

function shrub(g:T.Group,rng:()=>number,x:number,z:number,height:number){
  for(let i=0;i<5;i++){
    const a=i*2.4,w=height*(.47+.46*rng()),r=i?height*(.5+.62*rng()):0
    weathered(g,rng,x+r*cos(a),.098*height,z+r*sin(a),w,1.04*height/(1+.23*i),w*.814,
      sample(green,rng),i?0:1)
  }
}
function shore(g:T.Group,rng:()=>number){
  const n=94
  for(let i=0;i<n;i++){
    const a=i*tau/n,[x,z]=bank(a)
    if(abs(x)<1.41)continue
    const w=.143+rng()*.44,h=w*(.352+rng()*.82)
    weathered(g,rng,x,-.1,z,w,h,w*.82,sample(stone,rng),i%5?0:1)
    if(i%3===0)weathered(g,rng,x-.074,h*.588-.06,z,w*.78,h*.281,w*.63,green[1])
    if(i%2===0)tuft(g,rng,x*1.074,z*1.085,.23)
    if(i%5===0)tuft(g,rng,x*.9,z*.9,.375,true)
  }
  const beds=[
    [4.87,3.85,.59],[-4.79,3.67,.481],[7.61,.57,.34],[6.56,4,.32],
    [5.09,-4.16,.572],[-2.31,-6.64,.626],[-5.47,-3.36,.38],
    [1.9,6.31,.36],[-1.66,8.62,.51],[-2.55,11.92,.32],[3.21,13.86,.68],
    [6.99,-9.14,.47],[.86,-9.92,.43],[-6.32,-7.24,.52],
  ]
  for(const [x,z,h] of beds)shrub(g,rng,x,z,h)
  for(let i=0;i<84;i++){
    const angle=tau*rng(),r=8.3+rng()*9,x=cos(angle)*r,z=sin(angle)*r
    if(z>0&&abs(x-walkX(z))<4.75)continue
    if(z<0&&abs(x-3.9)<4&&z> -14.9)continue
    const s=(.42+rng()*.68)*(x>5&&x<10&&z<5&&z>0?.23:1)
    shrub(g,rng,x,z,s)
    if(i%3===0)weathered(g,rng,x+.727,.045,z,s*.96,s*.81,s*.78,sample(stone,rng),1)
  }
  for(let i=0;i<147;i++){
    const z=(i%3?1:-1)*(4.29+rng()*(i%3?12:3.5))
    const x=walkX(z)+(walkWidth(z)+.052+rng()*.387)*(rng()<.5?1:-1)
    tuft(g,rng,x,z,.184)
  }
}


function pond(g:T.Group,rng:()=>number){
  for(const [x,z,count] of [[3.68,1.796,13],[-4.775,-1.53,11],[2.383,-2.11,8],[-3.91,1.59,9]]){
    for(let i=0;i<count;i++){
      const theta=i*2.41,u=x+.21*Math.sqrt(i)*cos(theta),v=z+.184*Math.sqrt(i)*sin(theta)
      const r=.075+.087*rng(),y=-.174+.004*(i%4)
      const disk=new T.CircleGeometry(r,11,.14,5.93)
      disk.rotateX(-PI/2)
      const pad=mesh(g,sample(green,rng),disk,u,y,v)
      pad.rotation.y=theta
      pad.scale.z=.841
      if(i%9!==0)continue
      for(let j=0;j<8;j++){
        const a=tau*j/8,k=sin(a),l=cos(a)
        const blossom=mesh(g,pink[j%5],new T.OctahedronGeometry(.033),u+.041*k,y+.041,v+.041*l)
        blossom.scale.set(.745,.648,1.883)
        blossom.rotation.order='YXZ'
        blossom.rotation.y=a
        blossom.rotation.x=-.689
      }
      cyl(g,m.brass,u,y+.048,v,.026,.05,.026,8)
    }
  }
  for(let i=0;i<117;i++){
    const x=(rng()-.5)*12,z=(rng()-.5)*3.18
    if(abs(x)<1.5)continue
    const a=rng()*PI
    const radius=.059+rng()*.419
    const geometry=new T.RingGeometry(radius,radius+.009,9,1,a,1.73+rng())
    geometry.rotateX(-PI/2)
    mesh(g,silver,geometry,x,-.172,z).scale.z=.32
  }
}

function petals(g:T.Group,rng:()=>number){
  // The scatter sits on the path and pond. A small V-fold catches light
  // under the trees without needing transparent textures or alpha sorting.
  const shared=new T.BufferGeometry()
  shared.setAttribute('position',new T.Float32BufferAttribute([
    -.42,.055,-.32, 0,0,.76, .42,.07,-.31, .211,.15,-.7, 0,.05,-.594,-.216,.09,-.718,
  ],3))
  shared.setIndex([0,1,4,4,1,2,4,2,3,4,5,0])
  shared.computeVertexNormals()
  for(let i=0;i<1120;i++){
    let y,x,z
    if(i<280){
      const a=rng()*tau,k=.57+.359*rng(),[u,v]=bank(a)
      if(abs(u)<1.6)continue
      x=u*k;z=v*k;y=-.17
    }else{
      z=(i%4?1:-1)*(3.91+rng()*(i%4?11.6:4.35))
      const offset=(rng()<.5?1:-1)*Math.pow(rng(),.517)*1.67
      x=walkX(z)+offset
      y=abs(offset)<walkWidth(z)+.062?.031:.002
    }
    const o=mesh(g,sample(pink,rng),shared,x,y+rng()*.003,z)
    o.rotation.y=rng()*tau
    o.scale.setScalar(.023+.038*rng())
  }
}

export function landscape(root:T.Group,includePetals=true){
  island(root)
  const scatter=(g:T.Group)=>{
    const rng=seed(687537)
    promenade(g,rng)
    shore(g,rng)
    pond(g,rng)
    if(includePetals!==false)petals(g,rng)
  }
  bakeRooms(root,new Map([['garden',scatter]]),[['garden',0,0,0]],()=> 'Walking garden')
}
