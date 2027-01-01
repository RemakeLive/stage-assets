// SPDX-License-Identifier: MIT
// Keep browser lookups checked at the boundary, including the SVG drawing surface.
export function element<E extends Element>(selector: string, kind: new () => E) {
  const node = document.querySelector(selector)
  if (!(node instanceof kind)) throw Error('Missing Coast control ' + selector)
  return node
}
export const control = (id: string) => element('#' + id, HTMLElement)
export const input = (id: string) => element('#' + id, HTMLInputElement)
export const menu = (id: string) => element('#' + id, HTMLSelectElement)
