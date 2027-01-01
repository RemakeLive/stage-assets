import type { AnimalRow } from './generate.mjs'
import { must, type XYZ } from '../../sdk/shared/types.mjs'
import {
  AnimationMixer,
  Mesh,
  ShadowMaterial,
  type Group,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { createMotion } from '../../sdk/motion/index.mjs'
import { clipEnvelope } from '../../src/motion-framing.js'
import { studio, fit, release } from '../../src/studio.js'
interface Shot {
  number: number
  total: number
  title: string
  models: AnimalRow[]
}
interface Panel {
  row: AnimalRow
  id: string
  model: Group
  light: ReturnType<typeof studio>
  scene: Scene
  camera: PerspectiveCamera
  mixer: AnimationMixer
  width: number
  height: number
}
declare global {
  interface Window {
    loadShot: (input: Shot) => Promise<void>
    motionFrame: (time: number) => string
  }
}

const canvas = document.createElement('canvas')
canvas.width = 1280
canvas.height = 720
const ctx = must(canvas.getContext('2d'), '2D canvas context')
const renderer = new WebGLRenderer({ antialias: true, alpha: true })
const loader = new GLTFLoader()
let models: Panel[] = [],
  shot: Shot

function label(text: string, x: number, y: number, size: number, color: string, weight = 600) {
  ctx.fillStyle = color
  ctx.font = weight + ' ' + size + 'px Arial, sans-serif'
  ctx.fillText(text, x, y)
}

window.loadShot = async (input) => {
  for (const { model, light } of models) {
    release(model)
    light.dispose()
  }
  models = []
  shot = input
  const single = shot.models.length === 1
  const width = single ? 1240 : 404,
    height = single ? 612 : 298
  renderer.setSize(width, height)
  for (const row of shot.models) {
    const bytes = new Uint8Array(await (await fetch('/dist/assets/' + row.model)).arrayBuffer())
    const motion = createMotion(bytes, row.species)
    const glb = await loader.parseAsync(motion.exportGLB().buffer, '')
    const model = glb.scene,
      scene = new Scene(),
      camera = new PerspectiveCamera(32, width / height)
    const light = studio(renderer, scene, single ? 1024 : 384)
    scene.add(model)
    light.light(model)
    const floor = must(
      scene.children.find((o) => o instanceof Mesh && o.material instanceof ShadowMaterial),
      'shadow plane',
    )
    const ground = floor.position.y
    const priority = ['horse', 'fox', 'wolf', 'deer', 'lion', 'zebra', 'rabbit'].includes(row.species)
      ? ['run', 'hop', 'walk']
      : ['swim', 'fly', 'walk', 'run']
    const id = priority.find((key) => motion.clips.some((c) => c.id === key)) ?? 'idle'
    const mixer = new AnimationMixer(model)
    const action = mixer
      .clipAction(
        must(
          glb.animations.find((clip) => clip.name === id),
          id,
        ),
      )
      .play()
    const envelope = clipEnvelope(model, mixer, action)
    const { center, span } = light.light(envelope)
    floor.visible = !['swim', 'fly', 'glide'].includes(id)
    floor.position.y = ground
    const direction: XYZ | undefined =
      row.category === 'Insects' ? row.direction : [1.15, row.category === 'Fish' ? 0.68 : 0.32, 0.76]
    fit(camera, envelope, center, span, direction, single ? 1.1 : 1.26)
    release(envelope)
    models.push({ row, id, model, light, scene, camera, mixer, width, height })
  }
  renderer.setClearAlpha(0)
}

window.motionFrame = (time) => {
  ctx.fillStyle = '#153d35'
  ctx.fillRect(0, 0, 1280, 720)
  label('STAGE ASSETS     /     MOTION STUDIO', 28, 28, 14, '#b5dacc')
  label(shot.title, 27, 65, 30, '#f8f7ec')
  label(String(shot.number).padStart(2, '0') + '   /   ' + shot.total, 1164, 54, 19, '#fcf6e9')
  for (const [i, { row, id, scene, camera, mixer, width, height }] of models.entries()) {
    const x = 20 + (i % 3) * (width + 14),
      y = 87 + Math.floor(i / 3) * (height + 14)
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(x, y, width, height, 14)
    ctx.clip()
    const glow = ctx.createRadialGradient(
      x + width * 0.52,
      y + height * 0.32,
      0,
      x + width * 0.5,
      y + height * 0.5,
      width * 0.74,
    )
    glow.addColorStop(0, '#fffcf4')
    glow.addColorStop(1, '#ced9d2')
    ctx.fillStyle = glow
    ctx.fillRect(x, y, width, height)
    mixer.setTime(time)
    renderer.shadowMap.needsUpdate = true
    renderer.render(scene, camera)
    ctx.drawImage(renderer.domElement, x, y)
    const name = row.name.split(' · ')[0]
    label(
      (models.length === 1 ? 'High detail' : name) + '   /   ' + id,
      x + 18,
      y + height - 18,
      18,
      '#24443c',
    )
    ctx.restore()
  }
  return canvas.toDataURL('image/jpeg', 0.95).split(',')[1]
}
