import type {Definition as CostaDefinition} from '../../sdk/shared/types.mjs'
import type {Group as CostaGroup} from 'three'
// The complete top floor can also be imported independently for interior shots.
import {group, rim, slab} from './urban-kit.mjs'
import {lobby, cafe, shellLevel, roof, firstFloor, floorHeight, floors} from './urban.mjs'
import {buildFlat, floor} from './urban-flat.mjs'
import {living, kitchen, lights} from './urban-day.mjs'
import {bedroom, bathroom, laundry, entry} from './urban-private.mjs'

function residence(g:CostaGroup,standalone:boolean) {
  const y = standalone ? 0 : firstFloor+(floors-1)*floorHeight
  buildFlat(group(g,'Ola 4 • slab and partitions',0,y))
  const part = (name:string) => group(g,name,0,y+floor)
  living(part('Living room'))
  kitchen(part('Kitchen and dining'))
  bedroom(part('Primary suite'))
  const service = part('Bath, utility and lift hall')
  bathroom(service)
  laundry(service)
  entry(service)
  const ceiling = part(standalone ? 'Roof and lighting' : 'Apartment lighting')
  lights(ceiling)
  if (standalone) slab(ceiling,rim,floorHeight-floor,.32)
}

function building(g:CostaGroup) {
  lobby(g)
  cafe(g,false)
  const lower = group(g,'Lower residences')
  for (let i=0;i<floors-1;i++) shellLevel(lower,i)
  residence(g,false)
  roof(g)
}

export const apartment:CostaDefinition[] = [
  ['costa-ola-residence','Ola top-floor residence','Buildings',g=>residence(g,true)],
  ['costa-ola-furnished','Ola with furnished residence','Buildings',building]
]
