# Nido · guía de montaje

Abre `Indice.html` para buscar piezas por imagen y consultar sus medidas en metros. El índice funciona sin conexión después de descomprimir la carpeta. Los archivos de los modelos están en `assets`.

## Recorrido de 22 segundos

En Stage 3D, elige **Abrir documento** y selecciona `costa-nido.stage.json`. El apartamento, las seis luces, la bahía y los ocho movimientos de cámara ya están colocados. Usa `Nido.png` como referencia de encuadres.

| Inicio | Plano |
| --- | --- |
| 0 s | Sala y ventanales |
| 3 s | Comedor y cocina |
| 6 s | Grifería, tabla de trabajo y placa |
| 8,5 s | Puerta y dormitorio |
| 11,5 s | Vestidor abierto |
| 13,5 s | Ducha y lavabo |
| 16,5 s | Encimera del baño |
| 18,5 s | Salida a la terraza |

## Estructuras editables

En una escena vacía elige **Añadir objeto → Importar estructura**. Cada estructura lleva una copia de sus modelos. No hace falta importar los GLB por separado.

- `costa-nido.stage-prefab.json` coloca 33 piezas del apartamento en un único grupo. El mar y la iluminación del recorrido se pueden añadir por separado.
- `costa-nido-cook.stage-prefab.json` coloca cuatro módulos alineados en 4,65 m. Sus anchos son 0,90, 1,80, 1,20 y 0,75 m, con la encimera a 0,91 m y los muebles altos a 2,52 m.
- `costa-nido-wash.stage-prefab.json` coloca el lavabo, el inodoro, la ducha y el toallero en dos paredes perpendiculares. La ducha mide 1,40 × 1,15 m en planta.

## Piezas sueltas

Usa **Añadir objeto → Importar GLB**. Para ensayar encuadres en un equipo modesto, empieza por `costa-nido-flat.glb`, la versión estática de 59.785 triángulos. Para filmar detalles, ocúltala y coloca la estructura completa en el mismo sistema de referencia. Si el origen de la estructura es [0, 0, 0], sitúa el GLB compacto en [0.00775, -0.293, 1.030098].

El eje Y apunta hacia arriba. La sala y el dormitorio dan a la terraza en +Z. Cada GLB se centra en la base de su geometría. El catálogo registra el desplazamiento de montaje en `placement`. Para mantener el hueco inferior, eleva el inodoro 0,113 m y el toallero 0,1325 m sobre el piso terminado. El suelo del baño está 6 mm por encima del suelo de madera.

La galería del repositorio permite probar puertas y herrajes en modelos individuales. En Stage, el recorrido anima la cámara. Las bisagras son nodos locales del GLB y requieren un editor compatible para modificar su giro. El espejo utiliza un material metalizado y su aspecto depende de la iluminación del visor.

Los modelos, texturas, planos y capturas originales se ofrecen bajo CC0 1.0. El componente de Stage conserva su licencia MIT en los créditos del proyecto.
