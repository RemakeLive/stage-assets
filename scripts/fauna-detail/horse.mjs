// Bay riding horse • original procedural geometry and materials, CC0.
// Conformation, girth depth, leg alignment and photo references only (no embedded imagery):
// https://extension.umn.edu/agriculture/animals-and-livestock/horse/conformation-of-the-horse
// https://fieldreport.caes.uga.edu/publications/B1400/evaluating-horse-conformation/
// https://www.bloodhorse.com/stallion-register/stallions/171653/echo-town
import * as T from 'three'

const {sin,cos,PI,abs,max,min,exp,hypot,floor} = Math
const tau = PI*2
const V = (...p)=>new T.Vector3(...p)
const C = c=>new T.Color(c)
const clamp = v=>max(0,min(1,v))
const sq = v=>v*v
const bell = (a,b=0)=>exp(-sq(a)-sq(b))
const mix = (a,b,t)=>a+(b-a)*t
const ease = (a,b,t)=>{const x=clamp((t-a)/(b-a)); return x*x*(3-2*x)}
const union = (a,b,k)=>min(a,b)-sq(max(0,k-abs(a-b)))*.25/k

// Cubic station interpolation in anatomical space. Cache profiles on the sampling
// grid so that the cost of fitting the contour is independent of the girth.
function section(rows){
  const cache = new Map()
  return x=>{
    if (cache.has(x)) return cache.get(x)
    const last=rows.length-1
    let k=0
    while(k<last-1 && rows[k+1][0]<x) k++
    const a=rows[max(0,k-1)],b=rows[k],c=rows[k+1],d=rows[min(last,k+2)]
    const span=c[0]-b[0], t=clamp((x-b[0])/span)
    const value=b.slice(1).map((v,i)=>{
      i++
      return mix(v,c[i],t*t*(3-2*t))+span*t*(1-t)*(
        (c[i]-a[i])/(c[0]-a[0])*(1-t) - (d[i]-b[i])/(d[0]-b[0])*t)
    })
    cache.set(x,value)
    return value
  }
}

function geometry(p,index,uv,col){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// Dual surface net. Each mixed cell gets the centroid of its edge crossings.
// The shoulder, croup, neck and upper legs share a single continuous skin.
function skin(step,field,tint){
  const nx=2*Math.ceil(.43/step)+1,ny=Math.ceil(1.68/step),nz=Math.ceil(2.23/step)
  const X=i=>(i-(nx-1)/2)*step, Y=j=>.808+(j+.5-Math.round(.48/step))*step, Z=k=>k*step-.925
  const val=new Float32Array(nx*ny*nz), ids=new Int32Array(val.length)
  const stride=[1,nx,nx*ny], p=[],index=[], col=[], uv=[]
  for(let k=0,n=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)
    val[n++]=field(X(i),Y(j),Z(k))
  const delta=Array.from({length:8},(_,i)=>(i&1)+(i>>1&1)*nx+(i>>2)*nx*ny)
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
    const n=i+nx*(j+ny*k)
    const sign=val[n]<0
    if(!delta.some(m=>(val[n+m]<0)!==sign))continue
    const center=[0,0,0]
    let count=0
    for(let l=0;l<8;l++)for(let d=0;d<3;d++){
      if(l&(1<<d))continue
      const x=val[n+delta[l]], y=val[n+delta[l]+stride[d]]
      if((x<0)===(y<0))continue
      for(let r=0;r<3;r++)center[r]+=r===d?x/(x-y):(l>>r&1)
      count++
    }
    const a=ids[n]=p.length
    p.push(V(X(i),Y(j),Z(k)).addScaledVector(V(...center),step/count))
    for(let d=0;d<3;d++){
      if((val[n+stride[d]]<0)===sign)continue
      const u=stride[(d+1)%3],v=stride[(d+2)%3]
      const b=ids[n-u], c=ids[n-v-u], e=ids[n-v]
      index.push(...(sign?[a,b,c,a,c,e]:[a,e,c,a,c,b]))
    }
  }
  const adj=p.map(()=>new Set())
  for(let i=0;i<index.length;i+=3)for(let j=0;j<3;j++){
    const a=index[i+j], b=index[i+(j+1)%3]
    adj[a].add(b); adj[b].add(a)
  }
  for(let pass=0;pass<3;pass++){
    const next=adj.map((ring,i)=>{
      const sum=V()
      for(const j of ring)sum.add(p[j])
      return p[i].clone().lerp(sum.multiplyScalar(1/ring.size),.43)
    })
    p.splice(0,p.length,...next)
  }
  const pos=[]
  for(const {x,y,z} of p){
    pos.push(x,y,z)
    uv.push(z,y)
    col.push(...tint(x,y,z).toArray())
  }
  // Minimize local stretching where the coat wraps around the chest, dock
  // and neck. Relax projected UVs toward tangent-plane edge lengths without
  // splitting the skin. Both sides share the soft, mirrored hair grain.
  const g=geometry(pos,index,uv,col),normals=g.attributes.normal
  const normal=p.map((_,i)=>V().fromBufferAttribute(normals,i))
  const edges=adj.map((ring,i)=>Array.from(ring,j=>{
    const n=normal[i].clone().add(normal[j]).normalize()
    const dx=(p[j].x-p[i].x)*Math.sign(n.x)/(1+abs(n.x))
    return [j,p[j].z-p[i].z-dx*n.z,p[j].y-p[i].y-dx*n.y]
  }))
  for(let pass=0;pass<22;pass++)for(let i=0;i<p.length;i++){
    let u=.14*p[i].z, v=.14*p[i].y
    for(const [j,du,dv] of edges[i]){
      u+=uv[2*j]-du
      v+=uv[2*j+1]-dv
    }
    uv[2*i]=u/(edges[i].length+.14)
    uv[2*i+1]=v/(edges[i].length+.14)
  }
  for(let i=0;i<p.length;i++)g.attributes.uv.setXY(i,.424+uv[2*i]*.42,.06+(uv[2*i+1]-.35)*.55)
  return g
}

// Closed cross-section lofts. Average both sides of the split UV boundary.
function loft(N,M,point,flip=false,cap=false){
  const p=[],uv=[],index=[],col=[]
  for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
    const [x,y,z,c]=point(i===N?0:i/N*tau,j/M)
    p.push(x,y,z); col.push(...c.toArray()); uv.push(i/N,j/M)
    if(!j||!i)continue
    const d=j*(N+1)+i,b=d-N-1,a=b-1,e=d-1
    index.push(...(flip?[a,e,b,b,e,d]:[a,b,e,b,d,e]))
  }
  if(cap){
    const top=p.length/3
    for(let i=0;i<N;i++){
      const j=3*(M*(N+1)+i)
      p.push(p[j],p[j+1],p[j+2])
      col.push(col[j],col[j+1],col[j+2])
      uv.push(.5+.006*cos(i*tau/N),.5+.006*sin(i*tau/N))
    }
    for(let i=1;i<N-1;i++)index.push(...(flip?[top,top+i+1,top+i]:[top,top+i,top+i+1]))
  }
  const g=geometry(p,index,uv,col)
  const normals=g.attributes.normal
  for(let j=0;j<=M;j++){
    const i=j*(N+1)
    const n=V().fromBufferAttribute(normals,i).add(V().fromBufferAttribute(normals,i+N)).normalize()
    for(const k of [i,i+N])normals.setXYZ(k,n.x,n.y,n.z)
  }
  return g
}

function coatMaps(size,random){
  const rgb=new Uint8Array(size*size*4), rough=new Uint8Array(rgb.length)
  const fibers=new Float32Array(size*size)
  for(let i=0;i<size*size*.45;i++){
    const x=floor(random()*size), y=floor(random()*size), length=3+floor(random()*size*.009)
    const intensity=(random()-.5)*27
    const slope=sin(y*tau/size)*.33+random()*.37
    for(let j=0;j<length;j++){
      const k=(y+Math.round(j*slope)+size)%size*size+(x+j)%size
      fibers[k]+=intensity*sin(PI*(j+.5)/length)
    }
  }
  for(let i=0;i<fibers.length;i++){
    const v=Math.round(max(196,min(255,239+fibers[i])))
    rgb.set([v,v,v,255],4*i)
    rough.set([255,Math.round(144+(v-230)*1.24),0,255],4*i)
  }
  function map(data,name,srgb){
    const tex=new T.DataTexture(data,size,size)
    tex.name=name
    if(srgb)tex.colorSpace=T.SRGBColorSpace
    tex.wrapS=tex.wrapT=T.RepeatWrapping
    tex.generateMipmaps=true
    tex.minFilter=T.LinearMipmapLinearFilter
    tex.magFilter=T.LinearFilter
    tex.needsUpdate=true
    return tex
  }
  return {map:map(rgb,'Bay guard hairs',true),roughnessMap:map(rough,'Coat sheen',false)}
}

// Longitudinal keratin striations follow cylindrical UVs on hair and hoof.
// The eye and nostril use concentric UVs, with glossier edges at the rim.
function grainMaps(size,random,radial){
  const data=new Uint8Array(size*size*4)
  const ridges=Array.from({length:size},()=>random()-.5)
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const v=j/size, u=i*tau/size
    const fiber=ridges[i]+.19*sin(u*39+v*4)+.19*random()
    const value=radial?224+21*v+16*fiber:201+62*fiber
    data.set([255,Math.round(min(255,value)),0,255],4*(j*size+i))
  }
  const tex=new T.DataTexture(data,size,size)
  tex.name=radial?'Rim gloss':'Keratin striations'
  tex.wrapS=T.RepeatWrapping
  tex.generateMipmaps=true
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.magFilter=T.LinearFilter
  tex.needsUpdate=true
  return {roughnessMap:tex}
}

// +Z forward, +Y up. Girth changes torso half-width (0.91–1.09).
// Seed controls coat grain, crest, forelock and tail. The white blaze is optional.
// The continuous skin above the carpi and hocks requires skinning for a gait.
export function build({seed=17,lod='hero',coat='#91472a',girth=1,blaze=true}={}){
  const full=lod!=='compact', res=(a,b)=>full?a:b
  let state=seed>>>0
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
  const body=new T.Group()
  body.name='Bay riding horse'
  const base=C(coat), dark=C('#251e20'), points=C('#302629'), white=C('#f9eacf')
  const material=(name,roughness,opts={})=>new T.MeshStandardMaterial({name,vertexColors:true,roughness,...opts})
  const hair=material('Chestnut bay · fine coat',.74,coatMaps(res(1024,256),random))
  const grain=grainMaps(res(128,64),random,false), radial=grainMaps(64,random,true)
  state=(seed^0x40bd41)>>>0
  const horn=material('Keratin',.77,grain)
  const silk=material('Mane and tail',.56,grain)
  const soft=material('Lashes and vibrissae',.86,grain)
  const cavity=material('Nasal cavity',1,radial)
  const eye=material('Brown glassy eyes',.18,radial)
  const group=(parent,name,...origin)=>{
    const g=new T.Group()
    g.name=name
    g.position.copy(V(...origin).sub(parent.getWorldPosition(V())))
    parent.add(g)
    return g
  }
  const mesh=(joint,name,mat,...parts)=>{
    // Concatenate small disconnected details on the same pivot and material.
    const p=[],n=[],uv=[],c=[],index=[]
    for(const g of parts){
      const k=p.length/3
      for(const i of g.index.array)index.push(i+k)
      for(const [array,key] of [[p,'position'],[n,'normal'],[uv,'uv'],[c,'color']])
        // Highlights can push saturated custom coats above the glTF RGB limit.
        for(const v of g.attributes[key].array)array.push(key==='color'?clamp(v):v)
    }
    const geom=geometry(p,index,uv,c)
    geom.setAttribute('normal',new T.Float32BufferAttribute(n,3))
    const origin=joint.getWorldPosition(V())
    geom.translate(-origin.x,-origin.y,-origin.z)
    const m=new T.Mesh(geom,mat)
    m.name=name
    joint.add(m)
  }
  const barrel=section([ // Z, lower contour, topline, half width
    [-.87,1.23,1.24,.01],[-.830,1.055,1.391,.152],[-.749,.967,1.49,.239],
    [-.62,.912,1.555,.285],[-.49,.902,1.579,.307],[-.365,.939,1.565,.30],
    [-.245,.918,1.53,.277],[-.10,.852,1.49,.291],[.12,.811,1.485,.312],
    [.29,.800,1.539,.303],[.414,.804,1.601,.277],[.57,.82,1.625,.254],
    [.695,.85,1.665,.235],[.79,.984,1.715,.197],[.837,1.193,1.74,.174],
    [.946,1.364,1.80,.145],[1.044,1.456,1.845,.125],[1.137,1.497,1.866,.108],
    [1.202,1.535,1.81,.088],[1.24,1.663,1.685,.01]
  ])
  const legs=[]
  for(const side of [-1,1])for(const front of [true,false]){
    const x=side*(front?.136:.154)
    const offset=side*(front?.04:-.068)
    const rows=front?[
      [.43,.545,.022,.022],[.49,.544,.052,.058],[.552,.54,.050,.058],
      [.64,.542,.057,.073],[.775,.55,.079,.118],[.856,.532,.10,.144],
      [.94,.518,.126,.165],[1.06,.537,.155,.207],[1.185,.58,.122,.17],
      [1.325,.524,.086,.109],[1.457,.386,.034,.042]
    ]:[
      [.416,-.722,.020,.026],[.49,-.717,.05,.06],[.566,-.697,.062,.09],
      [.641,-.639,.064,.097],[.756,-.582,.083,.133],[.86,-.536,.109,.183],
      [.986,-.523,.138,.25],[1.116,-.559,.158,.286],[1.264,-.556,.152,.292],
      [1.397,-.532,.137,.232],[1.509,-.502,.093,.105],[1.553,-.499,.028,.033]
    ]
    legs.push({x,side,front,offset,profile:section(rows)})
  }
  function flesh(x,y,z){
    let d=.5
    if(z>-.87&&z<1.24&&y>.75){
      const [lo,hi,rx]=barrel(z),ry=(hi-lo)/2, h=(y-lo)/ry-1
      const flank=bell((z+.243)/.104,(y-1.204)/.194)
      const shoulder=bell((z-.526+(y-1.212)*.88)/.107,(y-1.295)/.244)
      const neck=bell((z-.893-(y-1.44)*1.02)/.11,(y-1.48)/.2)
      const width=rx*(1-h*.11-.185*flank+.156*shoulder+.15*neck)*max(.91,min(1.09,girth))
      const pec=(.028*bell(x/.049)-.027*bell((abs(x)-.097)/.069))*bell((y-1.019)/.186,(z-.785)/.125)
      const croup=.012*bell(x/.082,(y-1.52)/.11)*ease(-.18,-.42,z)
      d=(hypot(x/max(.01,width),h)-1)*min(ry,rx)+pec+croup
    }
    if(y<1.56&&z<.83&&abs(z)>.16)for(const leg of legs){
      if(leg.front!==(z>0)||leg.side*x<-.07||y>(leg.front?1.45:1.55))continue
      const [cz,rx,rz]=leg.profile(y)
      const h=(z-cz-leg.offset*ease(1.04,.53,y))/rz
      const ridge=leg.front?.083*bell((h+.37)/.24,(y-.754)/.162):
        .095*bell((h+.61)/.33,(y-1.064)/.248)
      const a=(hypot((x-leg.x)/(rx*(1+ridge)),h)-1)*rx
      d=union(d,max(a,.431-y),.021+.056*ease(.74,1,y))
    }
    return d
  }
  function tint(x,y,z){
    const flank=bell((z+.28)/.135,(y-1.015)/.13)
    const leg=ease(.89,.56,y)*ease(.25,.446,abs(z))
    const under=bell((y-.81)/.139,(z-.15)/.46)
    const line=bell((z-.447+(y-1.254)*.79)/.086,(y-1.279)/.223)
    const dapples=sin(z*81+sin(y*61))*cos(y*96+sin(z*55))
    return base.clone().lerp(C('#cc8250'),.41*flank+.31*under)
      .multiplyScalar(.96+.065*dapples+.059*sin(z*21+y*13)-.32*ease(.59,1.15,z)
        -.25*line-.26*bell((y-.941)/.041,(z-.498)/.172)-.32*bell((y-.87)/.168,(z+.56)/.199)
        -.26*bell((y-1.04)/.187,x/.05)*ease(.633,.816,z))
      .lerp(points,leg)
  }
  // Match shading across overlapping rigid pivots in the neutral stance.
  function jointNormals(g){
    const {position:p,normal:n}=g.attributes
    for(let i=0;i<p.count;i++){
      const y=p.getY(i)
      if(y>.62)continue
      const x=p.getX(i),z=p.getZ(i), s=Math.sign(x),front=z>0
      const knee=bell((y-.518)/.046),fetlock=bell((y-.177)/.021)
      const dx=x-s*(front?.136:.154)
      const dz=z-(front?.545+s*.04:-.72-s*.068)-fetlock*.44*(.177-y)
      const radial=V(dx,.44*dz*fetlock,dz*.706).normalize()
      const normal=V().fromBufferAttribute(n,i).lerp(radial,max(knee,fetlock)).normalize()
      n.setXYZ(i,normal.x,normal.y,normal.z)
    }
    return g
  }
  mesh(body,'Withers · chest · barrel · croup',hair,jointNormals(skin(res(.021,.032),flesh,tint)))
  for(const {x,side,front,offset} of legs){
    const z=(front?.545:-.72)+offset
    const label=(front?'Fore ':'Hind ')+(side===1?'left':'right')
    const sock=front?side===-1:side===1
    const knee=group(body,label+(front?' carpus':' hock'),x,.49,z)
    const ankle=group(knee,label+' fetlock',x,.19,z)
    const foot=group(ankle,label+' coronet',x,.085,z+.063)
    const shank=section([
      [.152,.01,.031,.044],[.177,-.001,.045,.056],[.20,-.004,.046,.054],
      [.244,-.002,.036,.043],[.31,.002,.033,.04],[.39,.002,.034,.043],
      [.438,.001,.046,.053],[.486,-.002,.054,.063],[.525,front?-.003:-.012,.05,front?.055:.082],
      [.58,front?-.002:-.011,.02,front?.027:.058],[.62,0,.002,.003]
    ])
    const ankleShape=section([
      [.058,.057,.042,.054],[.085,.052,.052,.061],[.116,.035,.043,.053],
      [.145,.017,.039,.05],[.178,.003,.046,.054],[.195,0,.042,.045],[.218,0,.022,.026]
    ])
    const shade=(y,a)=>points.clone().multiplyScalar(.96+.055*sin(a*3))
      .lerp(white,sock?ease(.011,-.009,y-(front?.167:.302)-.012*sin(4*a)-.005*cos(a*7)):0)
    function legShape(shape,y0,y1,N){
      return jointNormals(loft(res(18,12),N,(a,t)=>{
        const y=mix(y0,y1,t), [dz,rx,rz]=shape(y)
        const tendon=1-.128*bell((cos(a)+.417)/.238,(y-.34)/.109)
        return [x+rx*sin(a)*tendon,y,z+dz+rz*cos(a),shade(y,a)]
      }))
    }
    mesh(knee,label+' cannon and tendons',hair,legShape(shank,.152,.602,res(26,15)))
    mesh(ankle,label+' pastern',hair,legShape(ankleShape,.058,.218,res(12,7)))
    const hoofRows=[[0,.074,.001,.001],[0,.071,.058,.074],[.004,.071,.066,.082],
      [.013,.070,.065,.081],[.031,.066,.064,.079],[.067,.056,.059,.067],
      [.079,.053,.056,.064],[.086,.053,.055,.062],[.093,.05,.043,.048]]
    const hoof=loft(res(28,14),hoofRows.length-1,(a,t)=>{
      const [y,dz,rx,rz]=hoofRows[Math.round(t*(hoofRows.length-1))]
      const tone=C(sock?'#a98765':'#504744').multiplyScalar((.89+.07*sin(7*a)+.06*cos(11*a))*(t<.3?.52:t>.72?.75:1))
      return [x+rx*sin(a),y*(1+.15*cos(a)),z+dz+rz*cos(a),tone]
    })
    mesh(foot,label+' hoof wall and sole',horn,hoof)
  }
  // Local coordinates d down the nasal bone, h towards the face, x lateral.
  const head=group(body,'Poll',0,1.766,1.108)
  const cranial=section([
    [-.031,-.014,-.009,.002],[-.009,-.088,.059,.075],[.039,-.143,.112,.104],
    [.116,-.185,.145,.121],[.192,-.225,.149,.13],[.258,-.215,.138,.121],
    [.31,-.161,.127,.102],[.386,-.091,.118,.077],[.48,-.074,.117,.078],
    [.531,-.084,.122,.091],[.573,-.081,.114,.085],[.60,-.067,.098,.072],
    [.62,-.042,.084,.05],[.628,.015,.06,.023],[.632,.048,.051,.002]
  ])
  const face=(x,d,h,c)=>[x,1.858-.8*d+.6*h,1.122+.6*d+.8*h,c]
  function muzzle(a,d,depth=0){
    const [low,high,width]=cranial(d)
    const h=mix(low,high,.5+.5*cos(a))
    const eyeWell=bell((d-.181)/.046,(h-.068)/.054)
    const brow=bell((d-.138)/.042,(h-.068)/.065)
    const cheek=bell((d-.234)/.076,(h+.085)/.072)
    const arch=bell((d-.268)/.086,(h-.04+(d-.27)*.45)/.024)
    const s=abs(a)-1.034+(d-.535)*3.85
    const nostril=hypot((d-.541)/.041,s/(.315+1.9*(d-.541)))
    const lip=d-.601+max(0,-h-.002)*1.62
    const groove=bell(lip/.0068)*ease(.021,-.018,h)
    const x=sin(a)*(width+.014*brow-.001*eyeWell+.023*cheek+.016*arch-
      .018*bell(nostril/.72)+.01*bell((nostril-1)/.24)-.006*groove)
    const color=base.clone().multiplyScalar(.88+.2*arch+.14*brow-.53*eyeWell)
      .lerp(C('#4a3836'),ease(.422,.567,d))
      .lerp(C('#10090b'),max(ease(1,.73,nostril),groove))
    if(blaze&&cos(a)>.68){
      const b=.011+.028*bell((d-.145)/.058)+.014*bell((d-.521)/.063)
      color.lerp(white,ease(.089,.116,d)*ease(.627,.568,d)*ease(b+.005,b-.005,abs(x+.005*sin(d*36)+.002*sin(d*117))))
    }
    return face(x+sin(a)*depth,d,h+cos(a)*depth,color)
  }
  mesh(head,'Forehead · cheek · nasal bridge · lips',hair,loft(res(74,36),res(78,34),
    (a,t)=>muzzle((a-PI)*(1-.54*bell((a-PI)/.41)),mix(-.031,.632,t)),true,true))

  for(const side of [-1,1]){
    const label=side===1?'Left':'Right'
    const ear=group(head,label+' ear',side*.066,1.856,1.144)
    const pinna=section([[0,.032,.038],[.27,.04,.037],[.6,.038,.025],[.89,.018,.011],[1,.001,.001]])
    mesh(ear,label+' ear helix and concha',hair,loft(res(22,12),res(15,8),(a,t)=>{
      const [rx,rz]=pinna(t)
      const cup=ease(.05,.35,t)*ease(1,.82,t)*ease(.27,1,cos(a))
      const x=sin(a)*rx,z=cos(a)*rz-rz*1.19*cup
      const c=base.clone().lerp(dark,.32+.65*ease(.39,1,t))
        .lerp(C('#d2aa88'),ease(.04,.33,cup)).lerp(points,ease(.41,.96,cup))
      return [side*(.065+.037*t)+x*.934+side*z*.35,
        1.813+.197*t,1.133+.041*t+z*.934-side*x*.35,c]
    },false,true))
    // Almond aperture on the curved cheek. The pupil is transverse in a horse.
    const angleAt=(d,h)=>{
      const [lo,hi]=cranial(d)
      const a=Math.acos(min(1,max(-1,2*(h-lo)/(hi-lo)-1)))
      return side*a
    }
    const globe=group(head,label+' eye',...face(side*.104,.18,.069).slice(0,3))
    const d0=.181,h0=.071
    function lid(a,r,offset,c){
      const u=cos(a)*r,v=sin(a)*r*(.451+.549*abs(sin(a)))
      const d=d0+u*.025-v*.013,h=h0+u*.023+v*.014
      return face(muzzle(angleAt(d,h),d)[0]+side*offset,d,h,c)
    }
    const rims=[[1.95,-.003],[1.57,.0013],[1.205,.007],[1.075,.009],[.991,.0084],[.94,.0058]]
    const lidSteps=res(28,14)
    const rim=loft(lidSteps,rims.length-1,(a,t)=>{
      const [r,height]=rims[Math.round(t*(rims.length-1))]
      return lid(a,r,height,base.clone().multiplyScalar(.85).lerp(dark,ease(.08,.56,t)))
    },side>0)
    // Continue coat colors and normals from the cheek, avoiding a dark
    // boundary between the separate lid and skull.
    for(let i=0;i<=lidSteps*2+1;i++){
      const p=V().fromBufferAttribute(rim.attributes.position,i)
      const h=.6*(p.y-1.858)+.8*(p.z-1.122), d=.6*(p.z-1.122)-.8*(p.y-1.858)
      const a=angleAt(d,h)
      const sample=(u,v)=>V(...muzzle(u,v).slice(0,3))
      const n=sample(a,d+.001).sub(sample(a,d-.001))
        .cross(sample(a+.001,d).sub(sample(a-.001,d))).normalize()
      const weight=i<=lidSteps?1:.71
      const normal=V().fromBufferAttribute(rim.attributes.normal,i).lerp(n,weight).normalize()
      rim.attributes.normal.setXYZ(i,normal.x,normal.y,normal.z)
      const color=C().fromBufferAttribute(rim.attributes.color,i).lerp(muzzle(a,d)[3],weight)
      rim.attributes.color.setXYZ(i,color.r,color.g,color.b)
    }
    mesh(head,label+' raised eyelid',hair,rim)
    mesh(globe,label+' amber iris · horizontal pupil',eye,loft(res(42,16),res(16,6),(a,t)=>{
      const r=1.021-t*1.02
      const pupil=hypot(r*cos(a)/.67,r*sin(a)/.48)
      const c=C('#582c18').multiplyScalar(.79+.2*sin(a*17)-.29*sin(a))
        .lerp(C('#0f0a0b'),max(ease(.621,.94,r),ease(1.12,.91,pupil)))
        .lerp(C('#e6f5ff'),.9*bell((r*cos(a)+.24)/.12,(r*sin(a)-.52)/.13))
      return lid(a,r,.0064+.0063*(1-r*r),c)
    },side>0))
    const whiskers=[]
    for(let j=0;j<res(9,4);j++){
      const a=.33+j*(PI-.59)/res(9,4)
      const at=V(...lid(a,1.05,.008).slice(0,3))
      const tip=V(side*.012,-.003,.003+.004*cos(a))
      whiskers.push(lock(t=>at.clone().addScaledVector(tip,t).add(V(0,.001*sin(PI*t),0)),
        V(0,1,0),t=>[.0011*(1-.94*t),.00078*(1-.94*t)],dark,4,3))
    }
    for(let j=0;j<res(11,4);j++){
      const a=side*(1.06+1.36*(j%6)/5+.117*cos(j*1.25))
      const d=.573+(j%3)*.009
      const at=V(...muzzle(a,d,-.003).slice(0,3))
      const tip=V(side*(.016+.008*sin(j)), -.011+.007*cos(j*3),.013*cos(a))
      whiskers.push(lock(t=>at.clone().addScaledVector(tip,t).add(V(0,-.011*t*t,0)),
        V(0,0,1),t=>[.00061*(1-.9*t),.00049*(1-.9*t)],C('#4d3830'),4,3))
    }
    mesh(head,label+' lashes and whiskers',soft,...whiskers)
    mesh(head,label+' nostril',cavity,loft(res(20,12),res(8,5),(a,t)=>{
      const r=(1-.993*t)*.79,d=.541+.041*cos(a)*r
      const angle=side*(1.034-(d-.535)*3.85+(.315+1.9*(d-.541))*sin(a)*r)
      return [...muzzle(angle,d,.0035).slice(0,3),C('#160e12').lerp(C('#563e38'),.68*ease(.31,0,t))]
    },side<0))
  }
  // Curved, flattened, tapered locks. Use a transported frame rather than
  // Frenet normals to avoid 180-degree twists at inflection points.
  function lock(path,axis,size,tone,N,M){
    let u=axis.clone()
    const sections=[]
    for(let j=0;j<=M;j++){
      const t=j/M, tangent=path(min(1,t+.12)).sub(path(max(0,t-.12))).normalize()
      const v=V().crossVectors(tangent,u).normalize()
      u=V().crossVectors(v,tangent)
      const [w,h]=size(t)
      sections.push([path(t),u.clone().multiplyScalar(w),v.multiplyScalar(h)])
    }
    return loft(N,M,(a,t)=>{
      const [p,u,v]=sections[Math.round(t*M)]
      const color=tone.clone().multiplyScalar(.93+.24*sin(3*a)+.17*sin(8*a)+.13*cos(a*5+t*3))
      return [...p.clone().addScaledVector(u,cos(a)).addScaledVector(v,sin(a)).toArray(),color]
    })
  }
  const mane=group(body,'Crest',0,1.739,.829)
  const maneParts=[]
  const colors=['#2d2526','#261f21','#1d191e','#372b2a','#241d1f']
  const jet=()=>C(colors[floor(random()*colors.length)])
  const count=res(78,29)
  for(let i=0;i<count;i++){
    const z0=mix(1.109,.504,i/count)
    const side=i%4===2?-1:1
    const length=(side===1?.155:.077)*(.79+.47*random())*(1-.51*ease(.85,.48,z0))
    const root=barrel(z0)[1]
    const shift=.039+.072*random(), offset=(random()-.5)*.018
    const spread=(side===1?1:.69)*(i%3===1?.42:1)*res(.029,.047)
    const path=t=>{
      const z=z0-shift*t**1.7+.007*sin(5*t)
      const y=root+.057*sin(t*PI)-.022-length*t**1.55
      const [lo,hi,width]=barrel(z)
      const out=width*Math.sqrt(max(.005,1-sq(2*(y-lo)/(hi-lo)-1)))
      const x=max(.077*sin(t*2.1),out+.008)*ease(0,.46,t)
      return V(side*(x+offset+.01*sin(t*3)),y,z)
    }
    maneParts.push(lock(path,V(0,0,1),t=>[spread*(1-.98*t*t)*(.3+.7*ease(0,.49,t)),.010*(1-.99*t*t)],jet(),res(7,5),res(13,9)))
  }
  mesh(mane,'Crest locks',silk,...maneParts)
  const fringe=[]
  const forelock=group(head,'Forelock',0,1.859,1.173)
  for(let i=0;i<res(16,9);i++){
    const x0=(random()-.5)*.085, length=.169+random()*.083
    const sweep=.021+.042*random()
    const path=t=>{
      const x=x0*(1-.44*t)+sweep*t*t
      const d=-.004+t**1.28*length
      const [lo,hi,rx]=cranial(d)
      const h=hi-(hi-lo)*.25*(x/rx)**2+.009*sin(t*PI)+.001-.025*ease(.29,0,t)
      return V(...face(x,d,h).slice(0,3))
    }
    fringe.push(lock(path,V(1,0,0),t=>[.013*(1-.99*t*t),.008*(1-.99*t*t)],jet(),res(6,5),res(11,8)))
  }
  mesh(forelock,'Swept forelock',silk,...fringe)
  const tail=group(body,'Tail dock',0,1.443,-.761)
  const train=[]
  const center=t=>V(.012*sin(6*t)-.046*t*t,
    1.434-1.241*(t*.73+t*t*.27),-.701-.252*(1-exp(-7*t))+.021*sin(5.51*t))
  const fullness=t=>.71+.32*sin(t*PI)-.12*t**3
  train.push(lock(center,V(1,0,0),t=>[.081*fullness(t)*(1-.996*t**6),.086*fullness(t)*(1-.996*t**6)],dark,16,18))
  const nTail=res(41,19)
  for(let i=0;i<nTail;i++){
    const a=tau*i/nTail,drape=.831+.227*random(), turn=random()*1.2-.65
    const radius=.054+.038*random()
    const path=t=>{
      const u=t*drape, r=radius*fullness(u)
      const phase=a+t*turn
      return center(u).add(V(r*sin(phase)+.009*sin(a+t*8),.003*cos(a),
          r*cos(phase)+.014*cos(t*11+a)*t))
    }
    const w=(.014+.013*random())*res(1,1.58)
    train.push(lock(path,V(1,0,0),t=>[w*(1-.991*t**3),w*.77*(1-.991*t**3)],jet(),res(6,5),res(16,11)))
  }
  mesh(tail,'Dock and switch',silk,...train)
  return body
}
