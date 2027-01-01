import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {test,type TestContext} from 'node:test'
import type {Recipe} from '../../sdk/architecture/types.mjs'

function fixture(t:TestContext,name:string){
  const dir=mkdtempSync(join(tmpdir(),'trazo-cli-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const recipe:Recipe=JSON.parse(readFileSync('public/recipes/'+name+'.json','utf8'))
  const file=join(dir,'design.json'),output=join(dir,'output')
  function run(...options:string[]){
    writeFileSync(file,JSON.stringify(recipe))
    return spawnSync(process.execPath,['sdk/architecture/cli.mjs',file,output,...options],{encoding:'utf8'})
  }
  const manifest=():{projects:unknown[];variant?:string}=>JSON.parse(readFileSync(join(output,'manifest.json'),'utf8'))
  return {recipe,output,run,manifest}
}

test('Trazo CLI reports a blocked Alameda door and stops before writing only in strict mode',t=>{
  const {recipe,output,run,manifest}=fixture(t,'alameda')
  const sofa=recipe.rooms.flatMap(r=>r.items).find(i=>i.id==='sofa')
  assert.ok(sofa)
  sofa.at=[0,0,5.39]
  const blocked=/\[placement error\] sofa · Footprint blocks the door in entrance\./
  const strict=run('--strict')
  assert.equal(strict.status,1,strict.stderr)
  assert.match(strict.stderr,blocked)
  assert.ok(!existsSync(output))
  const normal=run()
  assert.equal(normal.status,0,normal.stderr)
  assert.match(normal.stderr,blocked)
  assert.match(normal.stderr,/--strict/)
  assert.equal(manifest().projects.length,2)
})

test('Trazo CLI checks the chosen variant and keeps approximate placement warnings advisory',t=>{
  const {recipe,run,manifest}=fixture(t,'starter')
  recipe.variants=[{id:'edge',name:'At the edge',colors:recipe.colors,move:[{id:'seat',at:[0,0,2.8]}]}]
  const base=run('--strict')
  assert.equal(base.status,0,base.stderr)
  assert.doesNotMatch(base.stderr,/\[placement /)
  const moved=run('--strict','--variant=edge')
  assert.equal(moved.status,0,moved.stderr)
  assert.match(moved.stderr,/\[placement warning\] seat · Approx\. footprint extends past the floor edge\./)
  assert.equal(manifest().variant,'edge')
})
