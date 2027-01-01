// SPDX-License-Identifier: MIT

// Integer lattice and trilinear interpolation in neutral-pose design space.
// One field spans all charts and moving parts. No per-face random state.
export function hash(x,y,z,seed) {
  let n = Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791)^seed
  n = Math.imul(n^(n>>>16),0x7feb352d)
  n = Math.imul(n^(n>>>15),0x846ca68b)
  return ((n^(n>>>16))>>>0)/4294967296
}
const fade = x=>x*x*(3-2*x)
const mix = (a,b,t)=>a+(b-a)*t
export function noise(x,y,z,seed) {
  const i=Math.floor(x), j=Math.floor(y), k=Math.floor(z)
  const a=fade(x-i), b=fade(y-j), c=fade(z-k)
  const row=(v,w)=>mix(hash(i,v,w,seed),hash(i+1,v,w,seed),a)
  return mix(mix(row(j,k),row(j+1,k),b),mix(row(j,k+1),row(j+1,k+1),b),c)
}
