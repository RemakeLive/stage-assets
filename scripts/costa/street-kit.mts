import { finish } from '../../sdk/shared/geometry.mjs'
export { finish, group, mesh, box, cyl, beam, seed } from '../../sdk/shared/geometry.mjs'

export const m = {
  iron: finish('Cast iron', 0x474843, 0.58, 0.51, 'concrete'),
  brass: finish('Brushed bronze', 0xba8247, 0.38, 0.67),
  steel: finish('Bead blasted stainless', 0xb5b4ad, 0.35, 0.66),
  dark: finish('Graphite powder coat', 0x262f30, 0.42, 0.33),
  wood: finish('Iroko', 0xb37643, 0.51, 0, 'oak'),
  end: finish('Oiled heartwood', 0x8f5932, 0.46, 0, 'walnut'),
  diffuser: finish('Frosted lamp', 0xffefc7, 0.38, 0, null, { emissive: 0xffd896 }),
  road: finish('Bitumen and grey aggregate', 0x5d6063, 0.86, 0, 'asphalt'),
  stripe: finish('Reflective white', 0xfaf8e9, 0.5, 0, 'concrete'),
  yellow: finish('Ochre safety tactile', 0xe3ad4f, 0.7, 0, 'stone'),
  stone: finish('Cement', 0xbebbb1, 0.82, 0, 'concrete'),
  edge: finish('Cut granite', 0xdbd6ce, 0.7, 0, 'stone'),
  sand: finish('Honed sand', 0xdacdb7, 0.7, 0, 'stone'),
  grout: finish('Basalt grout', 0x67615a),
  rust: finish('Weathering steel', 0xa25134, 0.69, 0.18, 'concrete'),
  grass: finish('Coastal meadow', 0x82904b, 0.97, 0, 'grass'),
  earth: finish('Shredded bark', 0x594033, 0.95, 0, 'asphalt'),
}
