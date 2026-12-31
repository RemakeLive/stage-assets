# Alto · villa en ladera

## Para mostrar la construcción

Descomprime el paquete. En Stage 3D elige **Abrir documento** y selecciona `costa-alto.stage.json`. El proyecto trae los modelos, el paisaje de fondo, seis luces y las nueve tomas del recorrido. A los 9,42 s todas las capas están en su sitio. La animación continúa hasta los 24 s.

Usa `Montaje.png` para explicar el despiece de abajo hacia arriba. `Alto.png` contiene capturas del proyecto. `Indice.html` permite buscar por imagen, comparar medidas y abrir los archivos de cada pieza en la carpeta `assets`.

## Reconstruir la secuencia

La ladera queda fija. Cada fila de la tabla corresponde a un grupo del proyecto. Los modelos del grupo conservan su posición local, con el piso terminado en Y = 0 m y la piscina hacia +Z. Para cambiar la caída de una capa, edita los fotogramas clave del grupo. Mueve los hijos solo para cambiar la distribución.

| Grupo | Piezas | Elevación inicial | Comienza a bajar | Llega a Y = 0 |
| --- | ---: | ---: | ---: | ---: |
| 01 Ladera | 2 | 0 m | Fija | 0 s |
| 02 Cimientos | 2 | 1,35 m | 0,70 s | 1,90 s |
| 03 Forjado | 3 | 3,85 m | 1,85 s | 3,17 s |
| 04 Pórticos | 1 | 5,82 m | 2,79 s | 4,62 s |
| 05 Equipamiento | 19 | 12,37 m | 3,94 s | 6,08 s |
| 06 Cerramientos | 10 | 16,13 m | 5,04 s | 7,52 s |
| 07 Cubierta | 2 | 22,48 m | 6,01 s | 9,42 s |

La primera clave conserva la elevación hasta el comienzo del descenso. La segunda usa interpolación suave hasta el nivel final. La tercera mantiene la posición. El montaje ilustra cómo encajan las piezas. El equipamiento entra antes que los cerramientos para que se vea la distribución interior. Las separaciones y el orden de entrada están pensados para la cámara. La lámina y los modelos carecen de cálculo estructural o hidráulico.

Para la presentación, muestra el despiece a los 0 s, el entramado a los 3,5 s, la distribución a los 6,5 s y la llegada de la cubierta a los 8,32 s. Luego se ve la piscina a los 10 s, el canalón a los 12,5 s, la cocina a los 14,5 s, el hogar a los 17 s, el dormitorio a los 19 s y el conjunto a los 21 s.

## Montar una escena propia

En una escena vacía usa **Añadir objeto → Importar estructura** y elige una de estas dos variantes de 39 piezas. Ambas incluyen el terreno y la vegetación. El valle lejano se añade por separado en el proyecto animado y queda fuera del recuento de piezas.

- `assets/costa-alto.stage-prefab.json` contiene la villa terminada.
- `assets/costa-alto-stack.stage-prefab.json` contiene el mismo conjunto desplegado.

Las estructuras son estáticas. Para conservar los grupos animados, abre el documento original. Los muebles de Nido, el comedor de Mirador, la piscina y la cocina exterior se pueden mover o reemplazar individualmente. El documento incluye el cielo y el valle para conservar la profundidad del fondo en los movimientos de cámara.

## En un equipo de menor potencia

Usa **Añadir objeto → Importar GLB** para abrir una versión compacta. Ambos archivos tienen la base centrada en el terreno y la planta a 6,45 m del origen del modelo. Para alinearlos con las estructuras, coloca cada GLB en X = 0, Y = −6,45 m y Z = 0. Muestra una sola versión a la vez.

- `costa-alto-medium.glb` mantiene los muebles y las circulaciones. Es adecuado para ensayar las cámaras y enseñar el interior.
- `costa-alto-distant.glb` conserva la envolvente, la piscina y el mobiliario exterior. Omite la mayoría de las piezas interiores y se recomienda para tomas generales.

Para primeros planos utiliza la estructura editable. El agua tiene relieve y color fijos. La chimenea representa un hogar eléctrico. Los reflejos de los espejos y vidrios se aproximan con acabados PBR. Los modelos y las texturas son originales y se entregan bajo CC0. La licencia del componente de Stage se conserva dentro del proyecto.
