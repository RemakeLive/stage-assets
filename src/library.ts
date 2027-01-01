// Display policy only. Stage resolves every project by its original ID.
export const engine = 'https://remakelive.github.io/stage-engine/'
export const featured = [
  {
    id: 'hanami-breeze-tour',
    title: 'Hanami',
    image: 'hanami-breeze',
    tone: 'blossom',
    caption: 'A spring walk under flowering cherry trees, across the red bridge and into the gardens.',
  },
  {
    id: 'costa-kiri-tour',
    title: 'Kiri',
    image: 'costa-kiri',
    tone: 'linen',
    caption: 'Trace a courtyard house through sliding screens, timber rooms and a circular garden window.',
  },
  {
    id: 'costa-alto-tour',
    title: 'Alto',
    image: 'costa-alto',
    tone: 'sage',
    caption: 'Watch a hillside villa come together, from its first timber supports to the pitched roof.',
  },
  {
    id: 'costa-sol-tour',
    title: 'Cruce del Sol',
    image: 'costa-sol',
    tone: 'sky',
    caption: 'Follow the coastal avenue past the corner bakery, café terrace and pedestrian crossing.',
  },
]
export const selection = [
  'three-shores',
  'hanami-breeze-tour',
  'paper-flight',
  'costa-kiri-tour',
  'yoru',
  'costa-alto-tour',
  'hanami-pond',
  'costa-sol-tour',
  'nadir',
  'costa-nido-tour',
  'hanami-year-tour',
  'costa-trazo-tour',
  'costa-patio-tour',
  'costa-lumbre-tour',
]
export const archive = [
  {
    label: 'Starter projects',
    reason: 'Single-purpose studies in animation, graphics and overlays.',
    ids: ['engine', 'impact', 'music', 'animation', 'overlay', 'presentation', 'webgl'],
  },
  {
    label: 'Individual scenes',
    reason: 'The three source scenes from Three Shores.',
    ids: ['beach-cove', 'beach-basalt', 'beach-cape'],
  },
  {
    label: 'Earlier cuts',
    reason: 'Alternate cameras and earlier layouts of Costa and Hanami.',
    ids: ['costa', 'costa-tour', 'hanami', 'hanami-camera-tour', 'hanami-voxel-tour'],
  },
  {
    label: 'Studies',
    reason: 'Lightweight rehearsals and material tests.',
    ids: ['costa-patio-lite-tour', 'costa-kiri-lite-tour', 'costa-trazo-lite-tour', 'costa-trazo-clay-tour'],
  },
]
export interface Example {
  id: string
  title: { en: string }
  thumbnail: string
  duration: number
  editor: 'stage-2d' | 'stage-3d'
  format?: string
}
export interface Index {
  projects: Example[]
  sequences?: Example[]
}
export function projects(core: Index, tours: Index) {
  const index = new Map<string, Example & { image: string }>()
  // Shared 3D rows reference the existing v1 thumbnail, never a second copy.
  const shared = new Set(core.projects.filter((row) => row.editor === 'stage-3d').map((row) => row.id))
  for (const row of [...core.projects, ...tours.projects, ...(tours.sequences ?? [])]) {
    const version = shared.has(row.id) ? 'v1' : 'v2'
    if (!index.has(row.id)) index.set(row.id, { ...row, image: version + '/' + row.thumbnail })
  }
  return index
}
// These lists are editorial overrides. The live directory owns discovery.
const arranged = new Set([...selection, ...archive.flatMap((section) => section.ids)])
export function projectGroups(index: ReturnType<typeof projects>, archived: boolean, query = '') {
  const filter = query.trim().toLowerCase()
  const sections = archived
    ? archive
    : [
        { label: '', reason: '', ids: selection },
        { label: 'More projects', reason: '', ids: [...index.keys()].filter((id) => !arranged.has(id)) },
      ]
  return sections
    .map((section) => ({
      label: section.label,
      reason: section.reason,
      rows: section.ids.flatMap((id) => {
        const row = index.get(id)
        return row && (id + ' ' + row.title.en).toLowerCase().includes(filter) ? [row] : []
      }),
    }))
    .filter((section) => section.rows.length)
}
export const picks = [
  'hanami-sakura',
  'costa-savia',
  'animal-detail-duck',
  'hanami-tea',
  'costa-alto-medium',
  'animal-detail-tabby',
  'hanami-bridge',
  'costa-brasa',
  'costa-palm',
  'hanami-oak-autumn',
  'animal-detail-horse',
  'costa-kiri-medium',
  'costa-vela',
  'animal-detail-koi',
  'hanami-lantern',
  'costa-trazo-medium',
]
export function prioritize<T extends { id: string }>(items: T[]) {
  const chosen = new Map(items.map((a) => [a.id, a]))
  const first: T[] = []
  for (const id of picks) {
    const asset = chosen.get(id)
    if (asset) {
      first.push(asset)
      chosen.delete(id)
    }
  }
  return [...first, ...chosen.values()]
}
export const studios = [
  ['Coast Studio', 'coast', 'Shape a coastline and export a GLB.', 'sol-studio.webp'],
  ['Cinematic beaches', 'beaches', 'Frame the three coastal scenes.', 'api/v1/beach-cove.webp'],
  ['Pet Studio', 'pet-studio', 'Customize animal models and markings.', 'assets/animal-detail-tabby.webp'],
  ['Motion Studio', 'motion', 'Pose and animate animals.', 'assets/animal-detail-horse.webp'],
  ['Trazo', 'trazo-editor', 'Edit a floor plan and build a house.', 'assets/costa-trazo.webp'],
  ['Costa at sunrise', 'costa', 'Explore light on the avenue.', 'assets/costa-sol.webp'],
  ['A year in the park', 'year', 'Change the seasons and visit the pond.', 'assets/hanami-year.webp'],
  ['Spring breeze', 'breeze', 'See the animated garden in motion.', 'assets/hanami-breeze.webp'],
  ['Tree nursery', 'hanami', 'Grow and export trees in layers.', 'assets/hanami-oak-autumn.webp'],
] as const

export const collections = [
  ['Costa', 'Architecture and interiors', '#architecture', 'costa-trazo'],
  ['Hanami', 'Seasonal trees, koi and garden tools', '#garden', 'hanami-year'],
  ['Fauna', 'Animated and poseable animals', '?collection=animals#browse', 'animal-detail-koi'],
  [
    'Detailed fauna',
    'Close-up models with compact editions',
    '?collection=detail#browse',
    'animal-detail-horse',
  ],
  ['Village', 'Low-poly buildings and props', '?collection=village#browse', 'structure-cottage-yard'],
  ['Voxel', 'Block builds and construction timelines', '?collection=voxel#browse', 'voxel-cottage'],
] as const
export const collectionStyles: Record<string, string> = {
  animals: 'Animals',
  detail: 'Fauna / Detailed',
  village: 'Village / Low poly',
  voxel: 'Voxel / Block world',
}
