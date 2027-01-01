import type { ModelEntry as CostaModelEntry } from '../../sdk/shared/types.mjs'
import { writeTrazoTour } from './trazo.mjs'
import { writeKiriTour } from './kiri-project.mjs'
import { writePatioTour } from './patio-project.mjs'
import { writeAltoTour } from './alto-project.mjs'
import { writeScenes } from './scenes.mjs'
import { writeHarbor } from './harbor/project.mjs'
import { writeTour } from './tour.mjs'
import { writeHouseTour } from './lumbre-project.mjs'
import { writeStreetTour } from './sol-project.mjs'

// Catalog updates and release builds use the same writers and selector order.
export async function writeCosta(dir: URL, rows: CostaModelEntry[]) {
  const scenes = await writeScenes(dir, rows)
  const projects = [
    await writeTour(dir, rows),
    await writeHouseTour(dir, rows),
    await writeStreetTour(dir, rows),
    await writeHouseTour(dir, rows, true),
    await writeAltoTour(dir, rows),
    await writePatioTour(dir, rows),
    await writePatioTour(dir, rows, true),
    await writeKiriTour(dir, rows),
    await writeKiriTour(dir, rows, true),
    await writeTrazoTour(dir, rows),
    await writeTrazoTour(dir, rows, true),
    await writeTrazoTour(dir, rows, true, 'clay'),
  ]
  await writeHarbor(dir)
  return { scenes, projects }
}
