// Original animal sculptures and textures, CC0-1.0. Generator code MIT.
import {build as cat} from './cat.mjs'
import {build as horse} from './horse.mjs'
import {build as duck} from './duck.mjs'
import {build as koi} from './koi.mjs'
import {encode} from './encode.mjs'

const species={cat,horse,duck,koi}
const options={
  cat:['coat','palette','iris','size','build'],
  horse:['coat','girth','blaze'],
  duck:['girth','headColor','breastColor'],
  koi:['vermilion','thickness']
}
const feline={species:'cat',category:'Pets',direction:[.56,.14,1],
  closeup:{target:[0,.28,.204],direction:[.44,.14,1],distance:.49}}
export const specimens=[
  {...feline,key:'tabby',name:'Mackerel tabby',coat:'tabby'},
  {key:'horse',species:'horse',category:'Farm',name:'Bay horse',direction:[1,.12,.64],
    closeup:{target:[.048,1.68,1.025],direction:[1,.07,.77],distance:1.77}},
  {key:'duck',species:'duck',category:'Birds',name:'Mallard drake',direction:[1,.21,.78],
    closeup:{target:[.011,.264,.155],direction:[1,.18,.34],distance:.34}},
  {key:'koi',species:'koi',category:'Fish',name:'Kohaku koi',direction:[1,.54,.57],
    closeup:{target:[.013,.072,.215],direction:[1,.37,.72],distance:.34}},
  {...feline,key:'tuxedo',name:'Tuxedo cat',coat:'tuxedo'}
]

export async function generate(input){
  const recipe={seed:17,lod:'hero',...input}
  if(typeof recipe.species!=='string'||!Object.hasOwn(species,recipe.species))throw Error('Unknown detailed species')
  if(!['hero','compact'].includes(recipe.lod))throw Error('Invalid detail level')
  if(!Number.isSafeInteger(recipe.seed)||recipe.seed<0||recipe.seed>4294967295)throw Error('Invalid seed')
  const allowed=['species','seed','lod',...options[recipe.species]]
  for(const [key,value] of Object.entries(recipe)){
    if(!allowed.includes(key))throw Error('Unknown '+recipe.species+' control: '+key)
    if(['headColor','breastColor','vermilion'].includes(key)||(recipe.species==='horse'&&key==='coat')){
      if(typeof value!=='string'||!/^#[0-9a-f]{6}$/i.test(value))throw Error('Expected #rrggbb for '+key)
    }
    if(key==='girth'&&!(Number.isFinite(value)&&value>=.91&&value<=1.09))throw Error('Invalid girth')
    if(key==='thickness'&&!Number.isFinite(value))throw Error('Invalid thickness')
    if(key==='blaze'&&typeof value!=='boolean')throw Error('Expected boolean blaze')
  }
  const root=species[recipe.species](recipe)
  const {glb,triangles,draws,texels,sha256,size}=await encode(root,recipe)
  return {glb,entry:{recipe,size,bytes:glb.length,triangles,draws,texels,sha256}}
}

export async function renderAsset(specimen,lod){
  const {key,name,category,species:kind,coat,direction,closeup}=specimen
  const id='animal-detail-'+key
  const {glb,entry}=await generate({species:kind,lod,...(coat?{coat}:{})})
  const model=id+(lod==='hero'?'':'-compact')+'.glb'
  if(lod==='compact')return {glb,entry:{model,...entry}}
  return {glb,entry:{id,name,category,species:kind,style:'Fauna / Detailed',
    license:'CC0-1.0',model,preview:id+'.webp',unit:'meter',metersPerUnit:1,direction,closeup,...entry}}
}
