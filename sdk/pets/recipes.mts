// SPDX-License-Identifier: MIT
import type { Patterns } from '../fauna/types.mjs'
// Palette order is base, marking, accent, bib. Facial features have their own masks.
export const coats: Record<string, Patterns> = {
  cat: {
    tabby: ['#e58b3b', '#793d28', '#b05c28', '#fff1d9'],
    siamese: ['#f3deba', '#493337', '#926349', '#ffeccc'],
    calico: ['#fff4dc', '#333139', '#df7933', '#fff4e3'],
    tortoiseshell: ['#362732', '#db722b', '#a04a27', '#ffbd5e'],
    tuxedo: ['#302d3a', '#171726', '#555162', '#fff8e8'],
    white: ['#fff8ed', '#fff8ed', '#fff8ed', '#fff8ed'],
    black: ['#302f38', '#302f38', '#302f38', '#302f38'],
    grey: ['#92939b', '#92939b', '#92939b', '#92939b'],
  },
  dog: {
    spots: ['#fff9ea', '#24232b', '#504343', '#fff9ea'],
    merle: ['#969eae', '#333440', '#da9861', '#fff6e5'],
    saddle: ['#cd8044', '#392d2e', '#875035', '#f9e0c0'],
    tricolor: ['#fff9ec', '#312930', '#c87934', '#fff9ec'],
    bicolor: ['#b66732', '#773524', '#df9040', '#fff7e6'],
    solid: ['#d5964d', '#d5964d', '#d5964d', '#d5964d'],
  },
}
export const shapes: Record<string, Patterns> = {
  cat: {
    classic: ['pointed', 'regular', 'raised', 'short', 'standard'],
    plush: ['round', 'short', 'plume', 'long', 'stocky'],
    oriental: ['large', 'long', 'raised', 'short', 'slender'],
    bobtail: ['folded', 'regular', 'bob', 'long', 'standard'],
  },
  dog: {
    hound: ['floppy', 'regular', 'raised', 'short', 'standard'],
    spitz: ['pointed', 'regular', 'curl', 'long', 'stocky'],
    shepherd: ['large', 'long', 'plume', 'long', 'standard'],
    terrier: ['folded', 'short', 'bob', 'short', 'stocky'],
    runner: ['round', 'long', 'swept', 'short', 'slender'],
  },
}
export const options = {
  ears: ['pointed', 'large', 'round', 'folded', 'floppy'],
  muzzle: ['short', 'regular', 'long'],
  tail: ['raised', 'bob', 'plume', 'curl', 'swept'],
  fur: ['short', 'long'],
  build: ['standard', 'slender', 'stocky'],
}
export const presets = Object.entries(coats).flatMap(([species, patterns]) =>
  Object.keys(patterns).map((pattern, i) => ({
    species,
    pattern,
    seed: [16, 18, 47, 118, 37, 64, 5, 9][i],
    shape: (species === 'cat'
      ? ['classic', 'oriental', 'plush', 'classic', 'bobtail', 'plush', 'classic', 'oriental']
      : ['hound', 'shepherd', 'shepherd', 'hound', 'terrier', 'spitz'])[i],
  })),
)
