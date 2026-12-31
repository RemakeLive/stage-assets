import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import {captureComposition} from './voxel-composition.mjs'

// All full blocks are 1 × 1 × 1. Fractions are deliberate stairs/slabs,
// panes, shutters, furniture or fences. The architecture is authored here,
// not extracted from any game file.
const palette={stone:'#929691',moss:'#75836a',oak:'#c6a36f',log:'#89633f',roof:'#a16f42',roofEdge:'#795035',glass:'#7fbec7',door:'#81532d',iron:'#6e7275',cloth:'#ce6454',hay:'#d7b44d',soil:'#836347',leaf:'#578b49',water:'#4a95c0',white:'#ded5c3',dark:'#504538',gold:'#d3a954',coal:'#4c5352'}
const mat=new Map(),geo=new T.BoxGeometry(1,1,1)
const material=key=>{
 if(!mat.has(key)){const m=new T.MeshStandardMaterial({name:'stage-pixel-'+key,color:palette[key],roughness:.94,flatShading:true});mat.set(key,m)}
 return mat.get(key)
}
function box(g,key,x,y,z,w=1,h=1,d=1){const m=new T.Mesh(geo,material(key));m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m)}
const cell=(g,key,x,y,z)=>box(g,key,x+.5,y+.5,z+.5)
function wall(g,key,x,y,z,w,h,d){box(g,key,x+w/2,y+h/2,z+d/2,w,h,d)}
function stairs(g,key,x,y,z,east){wall(g,key,x,y,z,1,.5,1);wall(g,key,x+(east?.5:0),y+.5,z,.5,.5,1)}
function doorway(g,x,z,y=1){box(g,'door',x+.5,y+.97,z+.13,.88,1.94,.20);box(g,'dark',x+.20,y+1,z+.245,.075,1.86,.025);box(g,'gold',x+.77,y+1,z+.26,.13,.12,.05)}
function window(g,x,y,z,axis='z'){if(axis==='z'){box(g,'glass',x+.5,y+.5,z+.5,.82,.82,.12);box(g,'log',x+.5,y+.5,z+.5,.07,.84,.14);box(g,'log',x+.5,y+.5,z+.5,.84,.07,.14)}else{box(g,'glass',x+.5,y+.5,z+.5,.12,.82,.82);box(g,'log',x+.5,y+.5,z+.5,.14,.84,.07);box(g,'log',x+.5,y+.5,z+.5,.14,.07,.84)}}
function torch(g,x,y,z){box(g,'log',x,y,z,.13,.6,.13);box(g,'gold',x,y+.32,z,.18,.22,.18)}
function bed(g,x,y,z){wall(g,'log',x,y,z,1,.25,2);wall(g,'cloth',x,y+.25,z,1,.28,1.35);wall(g,'white',x,y+.25,z+1.35,1,.28,.65)}
function buildHouse(g,{w=5,d=5,wallHeight=3,chimney=false,workshop=false,twoFloor=false}={}){
 const wallTop=1+wallHeight,doorX=Math.floor(w/2)
 for(let x=0;x<w;x++)for(let z=0;z<d;z++)cell(g,(x+z)%7===0?'moss':'stone',x,0,z)
 for(let y=1;y<wallTop;y++)for(let x=0;x<w;x++)for(let z=0;z<d;z++){
   const front=z===d-1,back=z===0,left=x===0,right=x===w-1;if(!front&&!back&&!left&&!right)continue
   const corner=(front||back)&&(left||right)
   if(front&&x===doorX&&y<=2)continue
   if(y===2&&!corner&&((front&&Math.abs(x-doorX)>=2)||(back&&x===doorX)||((left||right)&&z===Math.floor(d/2)))){window(g,x,y,z,front||back?'z':'x');continue}
   if(twoFloor&&y===5&&!corner&&((front||back)&&x===doorX||(left||right)&&z===Math.floor(d/2))){window(g,x,y,z,front||back?'z':'x');continue}
   cell(g,corner?'log':y===1&&((x+z)%3===0)?'stone':'oak',x,y,z)
 }
 doorway(g,doorX,d-1,1)
 // Front steps meet the one-block foundation. Full eaves extend one block out.
 wall(g,'stone',doorX,0,d,1,.5,1);wall(g,'stone',doorX,.5,d,1,.5,.5)
 const center=(w-1)/2
 for(let x=-1;x<=w;x++){
   const ridge=Math.max(0,Math.floor(center+1-Math.abs(x-center)))
   for(let z=-1;z<=d;z++){
     if(Math.abs(x-center)<.51)wall(g,'roof',x,wallTop+ridge,z,1,.5,1)
     else stairs(g,z===-1||z===d?'roofEdge':'roof',x,wallTop+ridge,z,x<center)
   }
   if(x>=0&&x<w)for(let y=wallTop;y<wallTop+ridge;y++){cell(g,'oak',x,y,0);cell(g,'oak',x,y,d-1)}
 }
 if(chimney){for(let y=1;y<=wallTop+3;y++)cell(g,y%5===0?'moss':'stone',w-2,y,1);wall(g,'stone',w-2.15,wallTop+4,.85,1.3,.5,1.3)}
 if(twoFloor){for(let x=1;x<w-1;x++)for(let z=1;z<d-1;z++)if(!(x===1&&z===1))wall(g,'oak',x,3.85,z,1,.2,1);for(let i=0;i<6;i++)wall(g,'oak',1,1+i*.5,1+i*.4,1,.25,.5)}
 if(workshop){wall(g,'stone',1,1,1,1,1,1);wall(g,'iron',1,2,1,1,.25,1);wall(g,'dark',w-2,1,1,1,1,1);wall(g,'iron',w-2,2,1,1,.25,1)}
 else {bed(g,1,1,1);wall(g,'log',w-2,1,1,1,.8,1)}
 torch(g,doorX-.15,3,d-.35);torch(g,doorX+1.15,3,d-.35)
}
function tower(g){
 const w=5,d=5
 for(let x=0;x<w;x++)for(let z=0;z<d;z++)cell(g,'stone',x,0,z)
 for(let y=1;y<9;y++)for(let x=0;x<w;x++)for(let z=0;z<d;z++){
  if(x!==0&&x!==w-1&&z!==0&&z!==d-1)continue
  if(z===d-1&&x===2&&y<3)continue
  if((y===3||y===6)&&((x===2&&(z===0||z===d-1))||(z===2&&(x===0||x===w-1)))){window(g,x,y,z,x===2?'z':'x');continue}
  cell(g,(x+y+z)%9===0?'moss':'stone',x,y,z)
 }
 doorway(g,2,4);for(let x=-1;x<=w;x++)for(let z=-1;z<=d;z++)if(x===-1||x===w||z===-1||z===d){cell(g,'stone',x,9,z);if((x+z)%2===0)cell(g,'stone',x,10,z)}
 for(let x=0;x<w;x++)for(let z=0;z<d;z++)cell(g,'oak',x,9,z)
}
function farm(g){
 for(let x=0;x<9;x++)for(let z=0;z<7;z++){
  if(x===0||x===8||z===0||z===6)cell(g,'log',x,0,z)
  else if(x===4){wall(g,'water',x,0,z,1,.83,1)}
  else {wall(g,'soil',x,0,z,1,.9,1);for(const dx of [.27,.72]){box(g,'leaf',x+dx,1.12,z+.28,.075,.48,.075);box(g,'hay',x+dx,1.47,z+.28,.13,.28,.13);box(g,'leaf',x+dx,1.12,z+.72,.075,.48,.075);box(g,'hay',x+dx,1.47,z+.72,.13,.28,.13)}}
 }
}
function meeting(g){
 for(let x=0;x<7;x++)for(let z=0;z<7;z++){if(x===0||x===6||z===0||z===6||x===3||z===3)wall(g,'stone',x,0,z,1,.25,1)}
 for(const [x,z] of [[1,1],[5,1],[1,5],[5,5]]){wall(g,'stone',x,0,z,1,.75,1);box(g,'log',x+.5,1.75,z+.5,.25,2.5,.25);box(g,'gold',x+.5,3,z+.5,.5,.5,.5)}
 for(const x of [2,4])wall(g,'log',x,0,3,1,3,1)
 wall(g,'oak',2,3,3,3,.5,1);box(g,'gold',3.5,2.45,3.5,.75,.85,.75)
}
function market(g){
 for(const x of [0,4])for(const z of [0,3])box(g,'log',x+.5,1.75,z+.5,.35,3.5,.35)
 wall(g,'oak',0,0,0,5,.25,4);wall(g,'oak',0,1,2,5,.6,1)
 for(let x=0;x<5;x++)wall(g,x%2===0?'cloth':'white',x,3.25,-.25,1,.25,4.5)
 for(let x=0;x<5;x++)box(g,x%2?'gold':'leaf',x+.5,1.8,2.5,.43,.4,.43)
}
function well(g){for(let x=0;x<5;x++)for(let z=0;z<5;z++){if(x===0||x===4||z===0||z===4)cell(g,'stone',x,0,z);else wall(g,'water',x,0,z,1,.55,1)}for(const x of [0,4])for(const z of [0,4])box(g,'log',x+.5,2,z+.5,.35,2,.35);wall(g,'roof',-.5,3, -.5,6,.5,6);wall(g,'roof',.5,3.5,.5,4,.5,4);wall(g,'roof',1.5,4,1.5,2,.5,2)}
function tree(g,pine=false){const h=pine?5:4;for(let y=0;y<h;y++)cell(g,'log',0,y,0);for(let y=h-2;y<=h+1;y++){const r=pine?Math.max(0,h-y):y===h+1?1:2;for(let x=-r;x<=r;x++)for(let z=-r;z<=r;z++)if(!(x===0&&z===0&&y<h)&&Math.abs(x)+Math.abs(z)<=r*1.6)cell(g,'leaf',x,y,z)}}
// Original tutorial-ready layouts. Geometry only: no claim of live game mechanics.
function animalPen(g){
 for(let x=0;x<9;x++)for(let z=0;z<7;z++)wall(g,'soil',x,0,z,1,.25,1)
 for(let x=0;x<9;x++)for(const z of [0,6]){if(z===6&&x===4)continue;wall(g,'log',x+.35,.25,z+.35,.3,1.3,.3);for(const y of [.55,1.1])wall(g,'oak',x,.25+y,z+.4,1,.15,.2)}
 for(let z=1;z<6;z++)for(const x of [0,8]){wall(g,'log',x+.35,.25,z+.35,.3,1.3,.3);for(const y of [.55,1.1])wall(g,'oak',x+.4,.25+y,z,.2,.15,1)}
 wall(g,'hay',1,.25,1,2,1,1);wall(g,'water',6,.25,1,2,.25,1);wall(g,'oak',6,.5,1,2,.1,.15)
}
function caneFarm(g){
 for(let x=0;x<11;x++)for(let z=0;z<7;z++){if(z===3){wall(g,'water',x,0,z,1,.85,1);continue}cell(g,'soil',x,0,z);if(z===2||z===4){for(let y=0;y<3;y++)wall(g,'leaf',x+.25,1+y,z+.25,.5,1,.5)}}
 for(let x=0;x<11;x++)wall(g,'stone',x,0,7,1,.4,1)
}
function greenhouse(g){
 for(let x=0;x<9;x++)for(let z=0;z<7;z++){cell(g,'stone',x,0,z);if(x>0&&x<8&&z>0&&z<6&&x!==4){wall(g,'soil',x,1,z,1,.3,1);wall(g,'leaf',x+.25,1.3,z+.25,.5,.45,.5)}}
 for(let x=0;x<9;x++)for(let z=0;z<7;z++){if(x!==0&&x!==8&&z!==0&&z!==6)continue;if(x===4&&z===6)continue;for(let y=1;y<4;y++){if((x%4===0&&z%3===0)||y===3)cell(g,'log',x,y,z);else wall(g,'glass',x+.1,y,z+.1,.8,1,.8)}}
 doorway(g,4,6);for(let x=0;x<9;x++)for(let z=0;z<7;z++){const y=4+Math.min(x,8-x)*.5;wall(g,x%4===0?'log':'glass',x,y,z,1,.4,1)}
}
function merge(g){
 const byMaterial=new Map();g.updateMatrixWorld(true)
 for(const o of g.children){const geometry=o.geometry.clone();geometry.applyMatrix4(o.matrix);const arr=byMaterial.get(o.material)??[];arr.push(geometry);byMaterial.set(o.material,arr)}
 g.clear();for(const [m,geos] of byMaterial){const merged=mergeGeometries(geos);geos.forEach(x=>x.dispose());g.add(new T.Mesh(merged,m))}
}
export function architecturePack(onComposition=()=>{}){
 const p=(id,name,category,fn)=>['voxel-'+id,name,category,g=>{fn(g);onComposition(captureComposition(g,'voxel-'+id,name));merge(g)},'Voxel / Block world']
 return [
  p('cottage','Plains cottage','Buildings',g=>buildHouse(g)),p('lodge','Plains lodge','Buildings',g=>buildHouse(g,{w:7,d:6,wallHeight:5,twoFloor:true,chimney:true})),
  p('tower','Stone watchtower','Buildings',tower),p('market','Market stall','Buildings',market),p('well','Village well','Village',well),
  p('oak','Block oak','Nature',g=>tree(g)),p('pine','Block spruce','Nature',g=>tree(g,true)),
  p('smithy','Blacksmith workshop','Buildings',g=>buildHouse(g,{w:7,d:5,chimney:true,workshop:true})),
  p('farm','Irrigated wheat farm','Terrain',farm),p('meeting','Bell meeting point','Village',meeting),
  p('library','Village library','Buildings',g=>{buildHouse(g,{w:7,d:7});for(let y=1;y<4;y++)for(let z=2;z<5;z++){wall(g,'log',1,y,z,1,.15,1);for(let i=0;i<4;i++)box(g,['cloth','leaf','gold','glass'][i],1.5,y+.48,z+.14+i*.22,.68,.65,.16)}}),
  p('animal-pen','Animal enclosure','Farms',animalPen),p('cane-farm','Irrigated cane rows','Farms',caneFarm),p('greenhouse','Glass greenhouse','Farms',greenhouse),p('chapel','Stone chapel','Buildings',g=>{buildHouse(g,{w:5,d:7,wallHeight:4});for(let x=1;x<4;x++)for(let z=1;z<4;z++)if(x===1||x===3||z===1||z===3)for(let y=6;y<10;y++)cell(g,'stone',x,y,z);wall(g,'stone',.5,10,.5,4,.5,4);wall(g,'roof',1,10.5,1,3,.5,3);wall(g,'roof',1.5,11,1.5,2,.5,2);wall(g,'roof',2,11.5,2,1,.5,1)})
 ]
}
