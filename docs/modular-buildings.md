# Edificios modulares por composición

Todos los edificios y construcciones del catálogo (`Buildings` y
`Architecture`, 97 GLBs) están modularizados: ningún edificio se distribuye
como un grupo grande ni como elementos soldados. Cada construcción es una
**composición** de piezas atómicas que se ensamblan por colocación
(posición + giro). Cada pieza única se almacena una sola vez en todo el
catálogo; las variantes (shell, furnished, medium, distant, compact…) no
copian geometría, ensamblan las mismas piezas en distinto número.

## Formato

| Pieza | Archivo |
| --- | --- |
| Colocación de un edificio | `public/assets/compositions/<id>.stage-composition.json` (v3) |
| Índice global de piezas | `public/assets/modules.json` |
| Resumen por edificio | `public/assets/compositions.json` |
| Geometría de las piezas | `public/assets/modules/pack-00.bin` … `pack-15.bin` |
| Materiales compartidos | `public/assets/modules/materials.json` |
| Texturas compartidas | `public/assets/modules/textures/<hash>.png` |

Una composición v3 contiene la tabla de módulos que usa el edificio
(`[id, shard, offset, verts, tris, material, flags]`) y una fila por
colocación: `[módulo, x, y, z, yawGrados, asamblea]`. La asamblea es el
grupo nombrado del builder original (`Salon`, `Cubierta`, `Terraces and
tile`…): sirve para filtrar y seleccionar piezas en el editor, pero no es un
grupo en la escena — cada colocación es su propia malla editable.

Una pieza es un componente conexo por aristas del GLB original: el elemento
más pequeño que no está soldado a otro. Dos piezas se consideran la misma
cuando coinciden posición relativa (0,1 mm), normales, UV, color, topología
y material, canonizando los cuatro giros de 90° sobre Y: una pared girada
90° reutiliza el mismo módulo con `yaw: 90`.

Registro binario por pieza (little-endian): `u32 verts, u32 tris, u8 flags`,
posiciones `f32×3v`, normales `f32×3v`, UV `f32×2v` (flag 1), color
`f32×3v|4v` (flags 2/4) e índices `u32×3t`.

## Cifras

- 97 edificios, 355.157 colocaciones, **91.964 piezas únicas** (el 87 % de
  las colocaciones reutiliza una pieza que aparece en otro edificio o
  variante).
- Geometría almacenada: 541.195 triángulos únicos en 31 MB de packs,
  frente a 1.377.399 triángulos y 79 MB en los GLB monolíticos.
- 48 texturas únicas compartidas (los GLB originales incrustaban una copia
  por fichero) y 353 materiales.

## Cargar una composición

En el navegador, con Three.js, desde `src/modular.ts`:

```ts
import { loadComposition } from './modular.js'
const group = await loadComposition('./assets/compositions/costa-villa.stage-composition.json')
// group.children: una malla por colocación, geometría y material compartidos por id de módulo
```

Los packs se descargan por fragmentos bajo demanda y se cachean; las
geometrías y materiales se comparten entre edificios. El ejemplo
[Zoom infinito](zoom.md) anida una composición dentro de sí misma hasta
diez niveles y acerca la cámara en loop sin corte visible. Extraer una pieza
suelta como GLB independiente (con sus texturas incrustadas):

```sh
python3 scripts/costa/modularize.py --extract m-<id> pieza.glb
```

## Regenerar y verificar

```sh
bun run modularize              # o: python3 scripts/costa/modularize.py
python3 scripts/costa/modularize.py --verify
```

`--verify` recompone los 97 edificios desde los packs y los compara con los
GLB fuente pieza a pieza (módulo, origen, giro y vértices restaurados dentro
de 0,25 mm). Tras regenerar los GLB de Costa (`bun run generate`), ejecuta
`bun run modularize`: actualiza packs, composiciones y los campos `modular`
del catálogo.

## Relación con los GLB actuales

Los GLB monolíticos se conservan por compatibilidad (previsualizaciones de
la galería, proyectos guardados y descargas existentes) con el campo
`modular` en `catalog.json` apuntando a su composición. Son la capa legacy:
la fuente de verdad modular es la composición. Los planes por bloque voxel
(`.stage-voxels.json`, campo `composition`) se mantienen tal cual; las
composiciones v3 conviven con ellos.

Limitaciones conocidas: el giro de colocación es de 90° sobre Y (las piezas
giradas en otros ejes son módulos distintos), la deduplicación tolera 0,1 mm
de ruido de floats entre variantes, y las primitivas que no son triángulos
quedan fuera (hoy no hay ninguna en el catálogo de edificios).
