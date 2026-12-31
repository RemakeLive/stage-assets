# Costa · guía para grabar en Stage 3D

## Trazo · Casa Senda

Abre `costa-trazo-lite.stage.json` para ensayar el montaje de 47 piezas con el jardín fijo. Compara la fachada con `costa-trazo-clay.stage.json` en el segundo 39. Usa `Trazo.html` para editar la receta y consulta `Trazo.md` para las instrucciones del kit independiente.

## Kiri

Para ensayar el montaje, abre `costa-kiri-lite.stage.json`. El proyecto `costa-kiri.stage.json` separa las 37 piezas de la casa. Consulta `Kiri.md`, `Kiri.png` y `Kiri-Planta.png`.

## Patio Sur

Abre `costa-patio-lite.stage.json` para ensayar el recorrido del barrio. Elige `costa-patio.stage.json` si quieres mover los muebles y cambiar la fachada. Consulta el plano `Planta.png`, las capturas `Patio-Sur.png` y la guía de colocación `Patio-Sur.md`.

## Alto

Abre `costa-alto.stage.json` para mostrar cómo encajan la cimentación, el piso, los pórticos, los muebles, los cerramientos y la cubierta. Las seis capas móviles se asientan sobre la ladera en 9,42 s. El recorrido termina a los 24 s. Consulta `Montaje.png` para identificar los grupos y `Alto.md` para modificar los fotogramas clave.

## Nido

Abre `costa-nido.stage.json` para recorrer el apartamento de la bahía. La guía `Nido.md` incluye las alturas de montaje y los tiempos de los ocho planos. En `assets` están las estructuras independientes del apartamento, de la cocina y del baño.

## Cruce del Sol

Elige **Abrir documento** y selecciona `costa-sol.stage.json`. El recorrido dura 18 segundos. Empieza con una vista aérea del cruce y sigue al familiar Marea. A los 6,5 s aparece el descapotable Savia, a los 8,5 s la parada y a los 10,75 s la entrada de MIGA. La hoja `Cruce-del-Sol.png` contiene ocho capturas de los siete planos.

Para mover el coche completo, selecciona el grupo Marea. El conductor se puede ocultar. Las cuatro ruedas tienen sus propias claves de giro. Si cambias el recorrido, ajusta los grados de cada rueda según la distancia en metros multiplicada por 180 y dividida entre π × 0,341.

En equipos modestos, empieza por `assets/costa-sol-distant.glb` o `assets/costa-sol-medium.glb`. Las versiones ligeras son estáticas. Para primeros planos del café, importa solo la estructura MIGA.

## Casa Lumbre

En **Abrir documento** selecciona `costa-lumbre.stage.json`. El recorrido dura 34 segundos y las diez tomas se filman sobre la misma casa. La hoja `Casa-Lumbre.png` identifica el comienzo de cada toma. El dormitorio y el baño están a 3,24 m sobre la planta baja. El acceso sube suavemente desde la acera hasta la puerta.

Para aligerar el trabajo, empieza una escena vacía con **Añadir objeto → Importar GLB** y selecciona `assets/costa-lumbre-home.glb`. Es una versión simplificada con los acabados agrupados por estancia. Para los primeros planos utiliza el proyecto completo o la estructura editable. Guarda una copia del documento antes de modificar las cámaras.

## Recorrido por el barrio

En Stage 3D elige **Abrir documento** y selecciona `costa-tour.stage.json` en la raíz del paquete. Pulsa reproducir o desplaza el cursor de tiempo. El proyecto incluye la avenida a los 0 s, el salón de Mirador a los 4 s, la cocina a los 8 s, el ático de Ola a los 12 s y su dormitorio a los 16 s. Dura 20 s y no lleva audio. Todos los modelos viajan dentro del proyecto. Si otra versión del editor solicita actualizar el componente para exportar, entra en **Mundo → Reemplazar por Characters actual**.

Para trabajar con menos carga usa un GLB por plano. Elige `costa-paseo-medium.glb` para la calle o `costa-paseo-distant.glb` para vistas lejanas. En primeros planos usa el modelo individual. Las variantes de la calle están agrupadas por material. La estructura completa permite mover los vehículos y edificios.

## Montar una escena

Abre una escena vacía y elige **Añadir objeto → Importar estructura**. Los archivos están en la carpeta `assets`.

- **costa-sol.stage-prefab.json** permite recolocar 24 elementos en el cruce, con ambos coches estacionarios.
- **costa-miga-corner.stage-prefab.json** contiene la envolvente del café, su mobiliario y dos juegos de terraza.
- **costa-lumbre.stage-prefab.json** agrupa la envolvente, la escalera y cuatro conjuntos de mobiliario independientes.
- **costa-lumbre-lot.stage-prefab.json** suma la parcela con piscina y pérgola, la calle, el coche, la vegetación, una farola y la bahía.
- **costa-paseo.stage-prefab.json** carga la avenida, los edificios, el jardín y los vehículos. Selecciona el grupo para mover el conjunto o edita sus 30 componentes por separado.
- **costa-parada.stage-prefab.json** carga la parada de autobús, la bicicleta, el cargador, el cruce y el edificio Ola con su ático amueblado.
- **costa-mirador.stage-prefab.json** carga únicamente la casa, con seis grupos de mobiliario independientes y la estructura del edificio. Es una buena elección para las tomas interiores.
- Para colocar una pieza por separado, utiliza **Añadir objeto → Importar GLB**. `costa-villa.glb` ya contiene el mobiliario. `costa-villa-shell.glb` es la versión vacía.

Todas las medidas se expresan en metros. El eje Y apunta hacia arriba y la fachada principal hacia +Z. Las texturas viajan dentro del GLB.

## Lista de planos

La carpeta `1080p` contiene trece imágenes WebP de 1920 × 1080. Puedes usar las siguientes cámaras como punto de partida. Estas coordenadas suponen que Stage ha colocado el grupo de la estructura en [0, 0, 4]. Si mueves el grupo, aplica el mismo desplazamiento a la cámara y al objetivo.

| Estructura | Plano | Cámara X, Y, Z | Objetivo X, Y, Z | Campo vertical |
| --- | --- | --- | --- | --- |
| Paseo | Fachada y calle | −10, 4.6, 16 | 0, 1.95, −6 | 37° |
| Mirador | Entrada | 0.7, 1.99, 9.64 | 0.7, 1.71, 2 | 62° |
| Mirador | Salón | −1.04, 1.85, 7.15 | −4.42, 1.6, 2.35 | 63° |
| Mirador | Cocina | −2.237, 1.797, 3.446 | −4.597, 1.493, 0.13 | 54° |

La iluminación de las imágenes utiliza un cielo y sombras de contacto en el visor de captura. El resultado en Stage depende de la iluminación configurada en el proyecto. Usa `costa-ola-residence.glb` para el ático independiente o `costa-ola-furnished.glb` para todo el edificio. Los demás pisos residenciales muestran fachadas y balcones. La planta baja tiene una cafetería amueblada y la azotea incluye una terraza.

Los modelos, materiales, estructuras e imágenes se distribuyen bajo CC0 1.0. El componente de Stage incluido en el recorrido usa la licencia MIT y conserva el aviso en los créditos. Generadores y pruebas en [RemakeLive/stage-assets, PR 2](https://github.com/RemakeLive/stage-assets/pull/2).
