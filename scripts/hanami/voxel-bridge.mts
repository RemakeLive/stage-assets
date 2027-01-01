// CC0 · block joinery for the Hanami park. Same soil and deck datums as
// the garden set. Uses the pixel-tree atlas and the botanical exporter.
import * as T from 'three'

function finish(name:string,color:T.ColorRepresentation,roughness:number,tile?:string|null,options?:T.MeshStandardMaterialParameters){
  const mat=new T.MeshStandardMaterial({color,roughness,...options})
  mat.name=name
  if(tile)mat.userData.tile='hanami-pixel-'+tile
  return mat
}
const vermilion=finish('Red lacquer',0xe43a29,.37)
const deep=finish('Lacquer shade',0x872629,.52)
const iron=finish('Blackened iron',0x253038,.44,null,{metalness:.36})
const brass=finish('Engraved brass',0xfab951,.32,null,{metalness:.42})
const granite=finish('Cut granite',0xb8bdad,.93,'stone')
const limestone=finish('Lichen stone',0xeae1bd,.86,'stone')
const cedar=finish('Red cedar',0xca9369,.68,'bark')
const heart=finish('Cedar heartwood',0xeeb583,.66,'bark')
const roof=finish('Indigo tile',0x516176,.73,'stone')
const lamp=finish('Firefly',0xffdb9f,.43,null,{emissive:0xffb348,emissiveIntensity:.73})

function block(g:T.Group,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number){
  const geo=new T.BoxGeometry(w,h,d)
  if(m.userData.tile){
    const {position:p,normal:n,uv}=geo.attributes
    // Tile in object metres so the end slabs and small battens share
    // a consistent pixel size. Timber grain follows the longer edge.
    for(let i=0;i<p.count;i++){
      const side=Math.abs(n.getX(i))>.9,top=Math.abs(n.getY(i))>.9
      const u=side?p.getZ(i):p.getX(i),v=top?p.getZ(i):p.getY(i)
      const rotate=m.userData.tile.endsWith('bark')&&(side?d:w)>(top?d:h)
      uv.setXY(i,(rotate?v:u)*1.8,(rotate?u:v)*1.8)
    }
  }
  const mesh=new T.Mesh(geo,m)
  mesh.position.set(x,y,z)
  g.add(mesh)
}

export function pixelBridge(g:T.Group){
  // 25 level treads, 13 mirrored riser heights, 7.70 m overall.
  const d=7.7/25
  const deck=(i:number)=>Math.round((.035+.795*(1-(i/12)**2))/.04)*.04
  for(let i=-12;i<=12;i++){
    const z=i*d,y=deck(i)
    block(g,i%3?cedar:heart,0,y-.07,z,1.95,.14,d-.006)
    block(g,deep,0,y-.188,z,2.08,.096,d)
    if(i%3===0)block(g,iron,0,y-.261,z,2.18,.05,.161)
    for(const s of [-1,1]){
      const x=s*.997
      block(g,vermilion,x,y-.092,z,.182,.306,d)
      block(g,iron,x,y+.077,z,.187,.034,d)
      for(const h of [.42,.76,.925]){
        const thick=h===.925?.14:.088
        const bridge=Math.max(0,y-deck(Math.abs(i)+1))
        // Step faces at the boundaries prevent gaps on the steeper lower runs.
        block(g,vermilion,x,y+h,z,thick,thick,d)
        if(bridge>.07&&Math.abs(i)<12)
          block(g,deep,x,y+h-.5*(bridge+thick),z+Math.sign(i)*(d/2-.031),thick-.004,bridge,.062)
      }
      block(g,iron,x,y+1.011,z,.153,.032,d)
      if(i%3===0){
        block(g,vermilion,x,y+.491,z,.171,1.10,.17)
        block(g,iron,x,y+.16,z,.191,.127,.19)
        block(g,brass,x,y+.245,z,.184,.043,.182)
        block(g,iron,x,y+1.056,z,.198,.059,.198)
        block(g,brass,x,y+1.107,z,.14,.044,.14)
        block(g,iron,x,y+1.149,z,.087,.04,.087)
        block(g,brass,x-s*.091,y+.596,z,.018,.065,.065)
      }else block(g,vermilion,x,y+.415,z,.056,.68,.067)
    }
  }
  for(const s of [-1,1]){
    const z=3.69*s
    for(let i=-2;i<=2;i++)block(g,i%2?granite:limestone,.44*i,-.235,z,.437,.31,.318)
    for(const x of [-.76,.76]){
      block(g,granite,x,-.315,s*3.1,.48,.39,.48)
      block(g,limestone,x,-.08,s*3.1,.353,.08,.353)
      block(g,deep,x,.055,s*3.1,.19,.21,.19)
    }
  }
}

export function pixelBench(g:T.Group){
  for(const x of [-.745,.745]){
    for(const z of [-.168,.168]){
      block(g,granite,x,.04,z,.18,.08,.18)
      block(g,iron,x,.208,z,.103,.258,.103)
    }
    block(g,iron,x,.358,0,.148,.071,.54)
    block(g,iron,x,.595,-.235,.08,.57,.08)
    block(g,iron,x,.567,.177,.062,.24,.062)
    block(g,heart,x,.692,0,.121,.046,.538)
    block(g,brass,x,.72,.174,.038,.01,.038)
  }
  for(let i=-2;i<=2;i++)block(g,i%2?heart:cedar,0,.424,i*.106,1.86,.056,.097)
  for(let i=0;i<3;i++){
    const h=.566+.126*i
    block(g,i%2?heart:cedar,0,h,-.163,1.86,.116,.062)
    for(const x of [-.745,.745])block(g,brass,x,h,-.126,.036,.036,.012)
  }
}

export function pixelLantern(g:T.Group){
  let y=0
  function layer(material:T.Material,w:number,h:number){
    block(g,material,0,y+h/2,0,w,h,w)
    y+=h
  }
  layer(granite,.588,.11)
  layer(limestone,.482,.078)
  layer(granite,.35,.081)
  layer(limestone,.226,.363)
  layer(granite,.324,.07)
  layer(limestone,.424,.063)
  layer(granite,.587,.077)
  layer(limestone,.515,.063)
  const window=y+.145
  layer(lamp,.327,.29)
  for(const x of [-.182,.182])for(const z of [-.182,.182])
    block(g,iron,x,window,z,.052,.29,.052)
  for(const s of [-1,1]){
    for(const offset of [-.064,.064]){
      block(g,deep,offset,window,s*.176,.016,.29,.016)
      block(g,deep,s*.176,window,offset,.016,.29,.016)
    }
    block(g,iron,0,window+.072,s*.19,.355,.018,.018)
    block(g,iron,s*.19,window+.072,0,.018,.018,.355)
  }
  layer(iron,.85,.049)
  layer(roof,.69,.065)
  layer(roof,.53,.065)
  layer(roof,.36,.065)
  layer(iron,.25,.042)
  layer(brass,.124,.063)
  layer(iron,.072,.116)
  for(const x of [-.39,.39])for(const z of [-.39,.39])
    block(g,brass,x,1.278,z,.07,.068,.07)
}
