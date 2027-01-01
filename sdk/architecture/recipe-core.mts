import type {Part,Recipe,Resolved} from './types.mjs'
import type {XYZ} from '../shared/types.mjs'

// The closed subset of JSON Schema used in recipe.schema.json.
interface Rule {
  type?:string; enum?:unknown[]; const?:unknown; oneOf?:Rule[]
  required?:string[];properties?:Record<string,Rule|undefined>;propertyNames?:Rule;additionalProperties?:boolean|Rule
  minProperties?:number; maxProperties?:number
  minItems?:number;maxItems?:number;items?:Rule
  minimum?:number;maximum?:number;pattern?:string;minLength?:number;maxLength?:number
}
// A pure data validator shared by the CLI and the offline plan editor.
export function createValidator(schema:Rule){
  const requireValue=(condition:unknown,path:string,message:string)=>{if(!condition)throw new TypeError(path+' · '+message)}

  // Interpret the subset used in the bundled, closed JSON schema. Read the
  // schema from this package only. Recipes contain data, never module paths.
  function validate(rule:Rule,v:unknown,path:string):void{
    function check(ok:unknown,message:string):asserts ok{requireValue(ok,path,message)}
    if(rule.oneOf){
      const name=v&&typeof v==='object'&&'type' in v?v.type:undefined
      const selected=rule.oneOf.find(r=>r.properties?.type?.const===name)
      check(selected,'unknown part type')
      return validate(selected,v,path)
    }
    if(rule.enum)return check(rule.enum.includes(v),'expected '+rule.enum.join(' or '))
    if('const' in rule)return check(v===rule.const,'expected '+rule.const)
    switch(rule.type){
      case 'array':
        check(Array.isArray(v)&&v.length>=(rule.minItems??0)&&v.length<=(rule.maxItems??Infinity),'invalid list length')
        if(!rule.items)throw Error('Missing item rule')
        for(let i=0;i<v.length;i++)validate(rule.items,v[i],path+'['+i+']')
        break
      case 'object':
        check(v!==null&&typeof v==='object'&&!Array.isArray(v),'expected object')
        for(const k of rule.required??[])check(Object.hasOwn(v,k),'missing '+k)
        if(rule.propertyNames)check(Object.keys(v).length>=(rule.minProperties??0)&&Object.keys(v).length<=(rule.maxProperties??Infinity),'part count')
        for(const [k,value] of Object.entries(v)){
          if(rule.propertyNames)validate(rule.propertyNames,k,path+' key')
          const child=rule.propertyNames?rule.additionalProperties:rule.properties&&Object.hasOwn(rule.properties,k)&&rule.properties[k]
          check(child&&typeof child==='object','unexpected field '+k)
          validate(child,value,path+'.'+k)
        }
        break
      case 'string':
        check(typeof v==='string'&&(rule.pattern?new RegExp(rule.pattern).test(v):v.length>=(rule.minLength??0)&&v.length<=(rule.maxLength??Infinity)),'invalid string')
        break
      case 'integer':
      case 'number':
        check(typeof v==='number'&&Number.isFinite(v)&&v>=(rule.minimum??-Infinity)&&v<=(rule.maximum??Infinity)&&(rule.type!=='integer'||Number.isInteger(v)),
          'expected '+rule.type+' between '+rule.minimum+' and '+rule.maximum)
        break
      case 'boolean':check(typeof v==='boolean','expected boolean');break
      default:throw Error('Unsupported schema rule')
    }
  }
  function validatePart(id:string,s:Part){
    const check=(ok:unknown,message:string)=>requireValue(ok,'parts.'+id,message)
    if(s.type==='wall'){
      let edge=-s.width/2
      for(const a of [...s.openings].sort((a,b)=>a.x-b.x)){
        check(a.x-a.width/2>=edge+.049999&&a.x+a.width/2<=s.width/2-.049999,'openings need 50 mm between edges')
        check(a.height+a.sill<=s.height-.049999,'opening exceeds head')
        if(a.kind!=='window')check(a.sill===0&&a.height>=2.1,'entry needs sill 0 and height ≥ 2.1 m')
        if(a.kind==='slider')check(a.width>=1.98,'slider needs a wider bay')
        if(a.kind==='door')check(a.width>=1.04,'door needs a wider bay')
        edge=a.x+a.width/2
      }
    }
    if(s.type==='floor'&&s.void){
      const cut=s.void
      check(Math.abs(cut.x)+cut.width/2<=s.width/2-.1&&Math.abs(cut.z)+cut.depth/2<=s.depth/2-.1,'floor void must leave a 100 mm border')
    }
    if(s.type==='stair'){
      const riser=s.rise/s.steps,tread=s.run/(s.steps-1)
      check(riser>=.14&&riser<=.19&&tread>=.25&&tread<=.35,'expected riser 140–190 mm and tread 250–350 mm')
    }
  }
  function rotate([x,y,z]:XYZ,yaw=0):XYZ{
    const a=yaw*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
    return [c*x+s*z,y,c*z-s*x]
  }
  const add=(a:XYZ,b:XYZ):XYZ=>{
    const sum=(i:number)=>+(a[i]+b[i]).toFixed(6)
    return [sum(0),sum(1),sum(2)]
  }

  // Initial validation also checks every named alternative, including ones
  // that are not selected for this export.
  function checkRecipe(input:unknown):asserts input is Recipe{validate(schema,input,'recipe')}
  function resolveRecipe(input:unknown,available:ReadonlySet<string>,variant?:string):Resolved{
    checkRecipe(input)
    const recipe=structuredClone(input)
    const {parts,rooms,assembly,shots}=recipe
    const unique=(list:string[],path:string)=>requireValue(list.length===new Set(list).size,path,'duplicate ID')
    const ids=rooms.flatMap(r=>r.items.map(i=>i.id))
    unique(ids,'placements')
    unique(rooms.map(r=>r.id),'rooms')
    unique(assembly.order,'assembly.order')
    requireValue(ids.length<=160,'placements','maximum 160')
    for(const id of assembly.order)requireValue(ids.includes(id),'assembly.order','unknown '+id)
    const duration=shots.reduce((s,a)=>s+a.ms,0)
    requireValue(assembly.start+assembly.step*assembly.order.length<duration&&duration<=120000,'assembly','check shot duration and last step')
    for(const shot of shots){
      const a=shot.from.map((v,i)=>v-shot.to[i]),b=shot.end.map((v,i)=>v-(shot.focus??shot.to)[i])
      const d=b.map((v,i)=>v-a[i]),dot=(p:number[],q:number[])=>p.reduce((s,n,i)=>s+n*q[i],0)
      const t=Math.min(1,Math.max(0,-dot(a,d)/(dot(d,d)||1)))
      requireValue(Math.hypot(...a.map((v,i)=>v+t*d[i]))>.1,shot.name,'camera crosses target')
    }
    for(const [id,s] of Object.entries(parts)){
      requireValue(!id.startsWith('costa-'),'parts','costa- prefix reserved for assets')
      validatePart(id,s)
    }
    const variants=recipe.variants??[]
    unique(variants.map(v=>v.id),'variants')
    for(const v of variants){
      unique(v.move.map(m=>m.id),v.id)
      for(const m of v.move)requireValue(ids.includes(m.id),v.id,'unknown placement '+m.id)
    }
    const option=variants.find(v=>v.id===variant)
    if(variant!==undefined)requireValue(option,'variants','unknown '+variant)
    if(option){
      recipe.name=option.name
      Object.assign(recipe.colors,option.colors)
      if(option.roof)for(const p of Object.values(parts))if(p.type==='roof')p.style=option.roof
    }
    const items=rooms.flatMap(r=>r.items.map(base=>{
      const item={...base,...option?.move.find(m=>m.id===base.id)}
      requireValue(Object.hasOwn(parts,item.ref)||available.has(item.ref),item.id,'unknown reference '+item.ref)
      return {...item,room:r.id,at:add(r.origin,rotate(item.at,r.yaw)),yaw:(r.yaw??0)+(item.yaw??0)}
    }))
    return {recipe,items,duration}
  }
  return {resolveRecipe,rotate,add}
}
