import type { Project } from '../schema.mjs'
declare global {
  interface Window {
    paperProject: Project
    drawFrame(time: number): void
  }
}
import { createShow, createWorld } from 'rig-runtime'
const { scenes, background } = window.paperProject
const canvas = document.getElementById('film')
if (!(canvas instanceof HTMLCanvasElement)) throw Error('Missing film canvas')
const world = createWorld(canvas, background)
const show = await createShow(canvas, scenes[0].layers[0].props, world)
world.resize(1280, 720, 1)
window.drawFrame = (t) => show.draw(t * 1000)
