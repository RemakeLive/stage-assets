# Kiri · guía de montaje y grabación

Descomprime el kit y abre **Indice.html**. Encontrarás las fichas de 35 GLB, cuatro estructuras y dos proyectos. Los archivos de escena contienen sus modelos y se pueden abrir sin conexión en Stage 3D. La planta representa una propuesta visual y carece de especificaciones técnicas para construir una vivienda.

## Primer ensayo

1. En **Abrir documento** carga `costa-kiri-lite.stage.json` y pulsa reproducir. Dura 26 s y ocupa 6,03 MB. Cada grupo fijo reúne varias mallas para reducir el trabajo del visor.
2. Pausa a los 6,708 s. Las hojas ya dejan ver el arce. Entra en el grupo **06 · Cerramientos** para probar las dos hojas móviles. Cada una recorre 955 mm de manera independiente.
3. Para cambiar un mueble, vuelve a **Abrir documento** y carga `costa-kiri.stage.json` (20,87 MB). Tiene las mismas diez cámaras y seis luces. Guarda otra copia después de editar.
4. Si presentas la casa en un entorno diferente, quita **Colinas**. Este modelo ambienta el recorrido y queda fuera de las estructuras.

## Montar la casa en otra escena

En una escena vacía elige **Añadir objeto → Importar estructura**. Selecciona una sola opción de la carpeta `assets`. Todas comparten el mismo origen.

| Archivo | Qué permite enseñar |
| --- | --- |
| `costa-kiri.stage-prefab.json` | 37 piezas editables y acceso abierto |
| `costa-kiri-cutaway.stage-prefab.json` | 34 piezas sin la cubierta, el jardín superior ni las cadenas |
| `costa-kiri-empty.stage-prefab.json` | 19 piezas para diseñar otra distribución de muebles |
| `costa-kiri-closed.stage-prefab.json` | 37 piezas con las dos hojas centrales juntas |

En la galería también puedes escoger **Edit layers**, seleccionar **Roof off**, **Unfurnished** o **Shut screens** y descargar la variante. Cambiar la calidad restablece la configuración amueblada. **Ground plan** corta las mallas a 1,50 m para revisar los pasos.

Para colocar un solo GLB elige `costa-kiri-medium.glb` con mobiliario o `costa-kiri-distant.glb` para exteriores de fondo. Usa la posición [0, −0.608, 0] m, rotación cero y escala 1. El nivel distante prescinde de los muebles y simplifica el vidrio y la vegetación. Evita superponer versiones.

## Coordenadas y grupos

El origen se encuentra en el eje del patio al nivel del pavimento acabado. Y apunta hacia arriba, la calle queda al sur (+Z) y el baño al noreste (+X, −Z). Los GLB independientes tienen el pivote en el centro de la base. Para pasar del punto de diseño al pivote de un GLB, gira el vector `placement` del catálogo alrededor de Y según el ángulo del objeto y súmalo a su posición. La estructura ya aplica ese cálculo.

| Grupo | Contenido y edición |
| --- | --- |
| 01 Jardines | Arce, suelo del patio, pila, camino y pinos. La grava queda por debajo de la galería. |
| 02 Pavimento | Base anular de 15 × 11 m. El vacío mide 4 × 4 m. |
| 03 Sala y cocina | Comedor Mirador, muebles Nido, hornacina, lámpara y cocina de 4,65 m. |
| 04 Baño | Ducha, lavabo e inodoro Nido. La tina y los enseres comparten el anclaje [6.59, 0, −3.416] y giro de −90°. |
| 05 Dormitorio | Cama, armario y dos mesillas con lámparas. |
| 06 Cerramientos | Fachadas, forros, divisiones, vidrio, ventana, carril y hojas. El grupo desciende de 0,375 a 2,375 s. |
| 07 Cubierta y cadenas | Alero, jardín extensivo y cadenas de cobre. El conjunto desciende de 1,225 a 4,175 s. |
| 08 y 09 Hojas | Dentro del grupo 06. Se abren entre 4,700 y 6,920 s y dejan un vano de 1,91 m. |

La cubierta vegetal se observa desde arriba. No tiene acceso peatonal. El agua, las hojas y las cadenas no se simulan. Las trayectorias del montaje son ilustrativas. La revisión geométrica comprueba el paso y la cámara para la demostración.

## Guion de cámara

| Tiempo | Acción |
| --- | --- |
| 0–4,5 s | Mostrar la vista despiezada, los cerramientos y el descenso de la cubierta. |
| 4,5–8 s | Avanzar entre las dos hojas hacia la ventana circular. |
| 8–10 s | Observar la pila y el tronco del arce desde el umbral del patio. |
| 10–14,5 s | Recorrer la sala y el comedor. |
| 14,5–16,5 s | Mostrar el cabecero y el tríptico. |
| 16,5–21,5 s | Pasar de una vista general del baño al detalle del caño y los frutos flotantes. |
| 21,5–26 s | Subir por las cadenas de cobre y terminar sobre el jardín de cubierta. |

## Regenerar desde el código

Los modelos y las capturas ya están listos para usar. Para cambiar la geometría, instala Node 24 y Bun, entra en `source` y ejecuta `bun install` y `bun run build`. La instalación inicial descarga Three.js 0.184.0 si no está en caché. Después la generación funciona localmente. Prueba primero la versión original y compara los SHA-256 de `output/manifest.json` con los de `assets/catalog.json`. Los resultados van a `source/output`. El proceso conserva los archivos suministrados.

- Cambia los puntos de colocación y tiempos en `scripts/costa/kiri-plan.mjs`.
- Ajusta las diez cámaras en `src/kiri-views.js`. Los tiempos de salida preceden en 1 ms al corte siguiente.
- Modifica el entramado y los bastidores en `scripts/costa/kiri-joinery.mjs`, o los acabados en `scripts/costa/surfaces.mjs`.
- Las imágenes del índice son las de la versión entregada. El generador portátil produce geometría y proyectos. La captura del editor se documenta en el repositorio.

Modelos, texturas, diseños y capturas originales CC0 1.0. Código y adaptador de Stage bajo MIT. Las licencias acompañan el kit.
