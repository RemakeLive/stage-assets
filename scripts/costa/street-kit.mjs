import {finish} from '../../sdk/shared/geometry.mjs'
export {finish,group,mesh,box,cyl,beam,seed} from '../../sdk/shared/geometry.mjs'

export const m={
  iron:finish('Cast iron',0x474843,.58,.51,'concrete'),
  brass:finish('Brushed bronze',0xba8247,.38,.67),
  steel:finish('Bead blasted stainless',0xb5b4ad,.35,.66),
  dark:finish('Graphite powder coat',0x262f30,.42,.33),
  wood:finish('Iroko',0xb37643,.51,0,'oak'),
  end:finish('Oiled heartwood',0x8f5932,.46,0,'walnut'),
  diffuser:finish('Frosted lamp',0xffefc7,.38,0,null,{emissive:0xffd896}),
  road:finish('Bitumen and grey aggregate',0x5d6063,.86,0,'asphalt'),
  stripe:finish('Reflective white',0xfaf8e9,.5,0,'concrete'),
  yellow:finish('Ochre safety tactile',0xe3ad4f,.7,0,'stone'),
  stone:finish('Cement',0xbebbb1,.82,0,'concrete'),
  edge:finish('Cut granite',0xdbd6ce,.7,0,'stone'),
  sand:finish('Honed sand',0xdacdb7,.7,0,'stone'),
  grout:finish('Basalt grout',0x67615a),
  rust:finish('Weathering steel',0xa25134,.69,.18,'concrete'),
  grass:finish('Coastal meadow',0x82904b,.97,0,'grass'),
  earth:finish('Shredded bark',0x594033,.95,0,'asphalt'),
}
