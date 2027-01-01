import { createShow, createWorld } from 'rig-runtime'
const { scenes, background } = window.paperProject
const canvas = document.getElementById('film')
const world = createWorld(canvas, background)
const show = await createShow(canvas, scenes[0].layers[0].props, world)
world.resize(1280, 720, 1)
window.drawFrame = (t) => show.draw(t * 1000)
