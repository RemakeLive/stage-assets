import type { Group, MeshStandardMaterial as Mat } from 'three'
import type { Detail } from '../shared/types.mjs'
import type { Palette, Stair, Rail } from './types.mjs'
// Trazo • CC0-1.0 assets • straight flight and level balustrades (metres). Local +X runs
// uphill in the sections below. The completed stair faces world +Z.
import * as T from 'three'
import {group,mesh,box,cyl} from '../shared/geometry.mjs'

const quarterTurn=Math.PI/2

function dimension(value:number,minimum:number,name:string){
  if(!Number.isFinite(value)||value<minimum)throw new RangeError(name+' must be at least '+minimum+' m')
}

// A closed section in the X/Y plane with square cuts at both ends.
// Straight extrusions avoid mitre gaps between stringer, cap and landing.
function section(g:Group,material:Mat,points:number[][],z:number,depth:number){
  const outline=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
  outline.closePath()
  return mesh(g,material,new T.ExtrudeGeometry(outline,{bevelEnabled:false,depth}),0,0,z-depth/2)
}

// For a raked balustrade, shear both ends by the same slope. The posts
// remain plumb, the underside sits on the stringer and the cap never
// projects beyond the end planes. X spans [0, length].
function balustrade(g:Group,length:number,height:number,style:Rail['style'],p:Palette,lite:Detail,slope=0){
  const far=lite==='distant',glass=style==='glass'
  const shear=new T.Matrix4().makeShear(slope,0,0,0,0,0)
  function place(o:T.Mesh){
    o.position.y+=slope*o.position.x
    if(slope)o.geometry.applyMatrix4(shear)
    return o
  }
  const member=(material:Mat,x:number,y:number,z:number,w:number,h:number,d:number)=>place(box(g,material,x,y,z,w,h,d))
  const span=(material:Mat,y:number,h:number,d:number)=>member(material,length/2,y,0,length,h,d)
  if(lite){
    span(p.timber,height-.024,.048,.061)
  }else{
    // Rounded oak with a flat underside, narrow shadow line and a brass
    // fillet supporting the grip. Cross section is 58 × 45 mm.
    const cap=section(g,p.timber,[
      [-.019,-.045],[.019,-.045],[.025,-.043],[.029,-.037],[.029,-.015],
      [.027,-.009],[.022,-.004],[.013,-.001],[0,0],
      [-.013,-.001],[-.022,-.004],[-.027,-.009],[-.029,-.015],
      [-.029,-.037],[-.025,-.043],
    ],length/2,length)
    cap.geometry.translate(0,0,-length/2).rotateY(quarterTurn)
    cap.position.set(length/2,height,0)
    place(cap)
    span(p.trim,height-.048,.006,.044)
    span(p.metal,height-.06,.018,.035)
  }
  const ceiling=height-(lite?.048:.069)
  const sill=far?.04:.053
  span(p.metal,sill/2,sill,.066)
  if(!lite){
    span(p.trim,sill+.002,.004,.058)
    span(p.shade,sill+.007,.006,.041)
  }
  const bays=Math.ceil(length/(far?1.85:1.13))
  const end=.042,dx=(length-2*end)/bays
  const tall=ceiling-sill
  // Long gallery runs use visible through-pins and square section stock.
  // Short railings and close-up flights have chamfered uprights and recessed
  // hex sockets on both sides of the cast foot.
  const gallery=bays>6
  function upright(x:number,w:number,d:number){
    if(lite||gallery)return member(p.metal,x,sill+tall/2,0,w,tall,d)
    const u=w/2,v=d/2,c=w*.135
    const post=section(g,p.metal,[
      [-u+c,-v],[u-c,-v],[u,-v+c],[u,v-c],
      [u-c,v],[-u+c,v],[-u,v-c],[-u,-v+c],
    ],tall/2,tall)
    post.geometry.rotateX(-quarterTurn)
    post.position.set(x,sill,0)
    place(post)
  }
  for(let i=0;i<=bays;i++){
    const x=end+i*dx
    upright(x,.036,.037)
    if(lite)continue
    // Shoes and pressed bronze collars. Fasteners are normal to the
    // cheek plates instead of following the slope of the rail.
    member(p.metal,x,sill+.048,0,.055,.079,.054)
    member(p.trim,x,sill+.091,0,.056,.008,.055)
    member(p.trim,x,ceiling-.013,0,.047,.026,.047)
    const y=slope*x+sill+.048
    if(gallery){
      cyl(g,p.trim,x,y,0,.009,.065,.009,6).rotation.x=quarterTurn
      continue
    }
    for(const s of [-1,1]){
      cyl(g,p.trim,x,y,s*.029,.009,.005,.009,10).rotation.x=quarterTurn
      cyl(g,p.metal,x,y,s*.032,.004,.003,.004,6).rotation.x=quarterTurn
    }
  }
  if(far){
    if(glass)span(p.glass,sill+tall/2,tall,.012)
    else span(p.metal,sill+tall*.51,.021,.022)
    return
  }
  for(let i=0;i<bays;i++){
    const x=end+i*dx
    if(glass){
      const w=dx-.049
      member(p.glass,x+dx/2,sill+tall/2+.005,0,w,tall-.016,.014)
      if(lite)continue
      // Rubber-lined bronze clips hold the 14 mm glass clear of the posts.
      for(const s of [-1,1]){
        const edge=x+dx/2+s*w/2
        member(p.shade,edge+s*.003,sill+tall/2,0,.005,tall-.02,.017)
        for(const t of [.154,.846]){
          const y=sill+tall*t
          member(p.metal,edge-s*.011,y,0,.043,.045,.027)
          const u=edge-s*.014
          if(gallery)cyl(g,p.trim,u,y+u*slope,0,.006,.034,.006,6).rotation.x=quarterTurn
          else for(const face of [-1,1]){
            cyl(g,p.trim,u,y+u*slope,face*.015,.006,.004,.006,8).rotation.x=quarterTurn
          }
        }
      }
    }else{
      // Narrow dark pickets with a rhythm of paired brass ties.
      const gaps=Math.ceil(dx/(lite?.19:.103))
      for(let j=1;j<gaps;j++){
        const u=x+dx*j/gaps
        upright(u,.013,.025)
        if(!lite&&(j===1||j===gaps-1)){
          for(const f of [.16,.84])member(p.trim,u,sill+tall*f,0,.019,.055,.03)
        }
      }
    }
  }
}

/** Straight guard, centred on X, base Y=0. Height includes the grip. */
export function rail(root:Group,{width,height,style='pickets'}:Omit<Rail,'type'>,palette:Palette,lite:Detail=false){
  dimension(width,.18,'width')
  dimension(height,.4,'height')
  if(!['glass','pickets'].includes(style))throw new RangeError('Rail style must be glass or pickets')
  const g=group(root,style==='glass'?'Glazed guard':'Picket guard',-width/2)
  balustrade(g,width,height,style,palette,lite)
}

// Use a side panel per going instead of triangulating the entire sawtooth.
// Collinear nosings otherwise produce zero-area faces at some step counts.
function waist(g:Group,material:Mat,w:number,run:number,n:number,r:number,d:number,t:number,lip:number,b:number){
  const points:number[]=[],z=w/2
  function strip([x,y]:number[],[u,v]:number[]){
    points.push(x,y,-z, x,y,z, u,v,z, x,y,-z, u,v,z, u,v,-z)
  }
  function panel(a:number[],b:number[],c:number[]){
    points.push(...a,z,...b,z,...c,z, ...c,-z,...b,-z,...a,-z)
  }
  for(let i=0;i<n;i++){
    const x=i*d+lip,X=i===n-1?run:(i+1)*d+lip
    const y=(i+1)*r-t
    const front=[x,i?i*r-t:0],top=[x,y],back=[X,y]
    const lower=[X,X*r/d-b],start=i?[x,x*r/d-b]:[b*d/r,0]
    strip(front,top)
    strip(top,back)
    if(i===n-1)strip(back,lower)
    strip(lower,start)
    if(!i)strip(start,front)
    panel(top,front,lower)
    panel(front,start,lower)
    panel(lower,back,top)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.computeVertexNormals()
  mesh(g,material,geo)
}

function support(g:Group,p:Palette,lite:Detail,w:number,run:number,n:number,r:number,d:number){
  // The inclined soffit meets the lower floor before the second riser.
  // Stop the substrate under the last tread. The landing belongs to the
  // floor above, so only a 1 mm vertical facing closes the final rise.
  const far=lite==='distant',b=Math.min(.15,.82*r)
  const lip=far?0:.014,t=far?0:.046
  waist(g,p.plaster,w,run,n,r,d,t,lip,b)
  box(g,p.stone,run-.0005,(n+.5)*r,0,.001,r,w)
  if(far)return
  for(let i=0;i<n;i++){
    const x=i*d,y=(i+1)*r
    const back=i===n-1?d:d+lip
    if(lite){
      box(g,p.timber,x+back/2,y-t/2,0,back,t,w)
      continue
    }
    // Rolled return on a 46 mm oak tread, with two flush anti-slip inlays.
    const tread=section(g,p.timber,[
      [back,0],[.006,0],[.002,-.001],[0,-.005],[0,-t+.005],
      [.002,-t+.001],[.006,-t],[back,-t],
    ],0,w)
    tread.position.set(x,y,-w/2)
    for(const a of [.032,.05])box(g,p.trim,x+a,y-.00125,0,.007,.003,w-.071)
    box(g,p.shade,x+lip-.002,y-t-.012,0,.004,.024,w-.004)
    box(g,p.glow,x+lip-.0045,y-t-.008,0,.002,.008,w-.103)
    // Split the face into warm limestone slips with narrow recessed joints.
    const count=Math.max(2,Math.ceil(w/.485)),tile=w/count
    for(let j=0;j<count;j++){
      box(g,p.stone,x+lip-.0025,y-(r+t+.024)/2,(j-(count-1)/2)*tile,.005,r-t-.026,tile-.003)
    }
  }
}

function stringers(g:Group,p:Palette,lite:Detail,w:number,run:number,r:number,d:number){
  const far=lite==='distant',slope=r/d,top=run*slope+r
  const skirt=Math.min(.15,.82*r)+.014
  for(const s of [-1,1]){
    const z=s*(w/2+.038)
    if(far){
      section(g,p.accent,[[0,0],[0,r],[run,top],[run,top-r-skirt],[skirt/slope,0]],z+s*.004,.084)
      continue
    }
    // Lower shadow joint and inset oxide fascia keep the visual weight
    // of the stringer off the exposed pale concrete soffit.
    section(g,p.metal,[[0,0],[0,r],[run,top],[run,top-r-skirt],[skirt/slope,0]],z,.076)
    section(g,p.accent,[[.009,.005],[.009,r-.019],[run-.009,top-.019-.009*slope],
      [run-.009,top-r-skirt+.022-.009*slope],[(skirt-.017)/slope,.005]],z+s*(lite?.042:.04),lite?.008:.004)
    if(lite)continue
    section(g,p.trim,[[.023,r-.039+.023*slope],[.023,r-.034+.023*slope],
      [run-.023,top-.034-.023*slope],[run-.023,top-.039-.023*slope]],z+s*.0425,.001)
    // Hairline cover joints between the enamelled cheek plates.
    const panels=Math.ceil(run/1.24)
    for(let i=1;i<panels;i++){
      const x=run*i/panels
      box(g,p.metal,x,x*slope+(r-skirt)/2,z+s*.0423,.003,r+skirt-.049,.001)
    }
    for(let x=d*.49;x<run;x+=d*2){
      const y=x*slope+r-.078
      cyl(g,p.trim,x,y,z+s*.043,.011,.003,.011,10).rotation.x=quarterTurn
      cyl(g,p.metal,x,y,z+s*.045,.004,.002,.004,6).rotation.x=quarterTurn
    }
  }
}

/**
 * Width and run are outside dimensions. Steps counts rises, so the top
 * landing starts at -run/2 after exactly steps-1 goings. Finished levels
 * are 0 and rise. Both grips are 950 mm above the line of the nosings.
 */
export function stair(root:Group,{width,run,rise,steps}:Omit<Stair,'type'>,palette:Palette,lite:Detail=false){
  if(!Number.isSafeInteger(steps)||steps<2)throw new RangeError('steps must count at least two risers')
  dimension(width,.6,'width')
  const n=steps-1,r=rise/steps,d=run/n
  dimension(d,.12,'going')
  dimension(r,.1,'riser')
  const body=group(root,'Folded stair and nosings',0,0,run/2,quarterTurn)
  const w=width-.168
  support(body,palette,lite,w,run,n,r,d)
  stringers(body,palette,lite,w,run,r,d)
  for(const s of [-1,1]){
    const guard=group(root,s<0?'Left guard':'Right guard',s*(w/2+.038),r,run/2,quarterTurn)
    balustrade(guard,run,.95,'pickets',palette,lite,r/d)
  }
}
