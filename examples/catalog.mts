// These entries are reviewed alongside their local TypeScript and Vue sources.
// Order in this file sets the order of the gallery.
const labels = (en: string, es: string) => ({ en, es })
const scene = labels('3D scene', 'Escena 3D')
const overlay = labels('Overlay', 'Overlay')

export const projects = [
  {
    id: 'engine',
    category: scene,
    tags: [{ id: 'topic-mechanics', ...labels('Mechanics', 'Mecánica') }],
    description: labels(
      'Assemble a motor and adjust its parts and camera.',
      'Monta un motor y ajusta sus piezas y la cámara.',
    ),
  },
  {
    id: 'impact',
    category: labels('3D physics', 'Física 3D'),
    description: labels(
      'Listen to bouncing spheres play three instruments.',
      'Escucha cómo las esferas tocan tres instrumentos al rebotar.',
    ),
  },
  {
    id: 'music',
    category: labels('Audiovisual', 'Audiovisual'),
    description: labels(
      'Explore a record sleeve in motion with two audio tracks.',
      'Explora una portada de disco en movimiento con dos pistas de audio.',
    ),
  },
  {
    id: 'animation',
    category: labels('Animation', 'Animación'),
    description: labels(
      'Tune in to a radio ident in three scenes.',
      'Sintoniza la presentación de una radio en tres escenas.',
    ),
  },
  {
    id: 'overlay',
    category: overlay,
    description: labels(
      'Trigger alerts and goals over a live scoreboard.',
      'Activa avisos y goles sobre un marcador en directo.',
    ),
  },
  {
    id: 'presentation',
    category: labels('Presentation', 'Presentación'),
    description: labels(
      'Advance through a transit proposal one step at a time.',
      'Avanza paso a paso por una propuesta de transporte.',
    ),
  },
  {
    id: 'webgl',
    category: scene,
    description: labels(
      'Explore a volcano and trigger a seismic alert.',
      'Explora un volcán y activa una alerta sísmica.',
    ),
  },
  {
    id: 'yoru',
    category: scene,
    tags: [{ id: 'topic-festival', ...labels('Festival', 'Festival') }],
    description: labels(
      'Build a night festival with lanterns, petals and type.',
      'Crea un festival nocturno con faroles, pétalos y tipografía.',
    ),
  },
  {
    id: 'nadir',
    category: overlay,
    description: labels(
      'Send gifts during a deep-sea expedition.',
      'Envía regalos durante una expedición submarina.',
    ),
  },
]

// The Spanish title, signal and example data travel with each block.
export const blockTitles: Record<string, string> = {
  alert: 'Alert',
  gift: 'Gift',
  chat: 'Comment',
  stinger: 'Transition',
  lowerThird: 'Lower third',
  headline: 'Headline',
  score: 'Scoreboard',
  goal: 'Goal',
  ticker: 'Ticker',
  ranking: 'Ranking',
  chart: 'Chart',
  countdown: 'Countdown',
  vinyl: 'Vinyl',
  pulse: 'BPM pulse',
  backdrop: 'Backdrop',
}
