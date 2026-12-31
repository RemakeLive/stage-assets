# Patio Sur · guía para Stage 3D

## Para empezar la demostración

Abre **Abrir documento** y elige `costa-patio.stage.json`. El proyecto lleva dentro los modelos, seis luces, la animación del coche y doce planos. Consulta `Patio-Sur.png` para localizar cada cámara y `Planta.png` para explicar la circulación. El kit individual incluye `Indice.html`, un catálogo que funciona sin internet después de descomprimir el ZIP.

Para ensayar en un equipo con pocos recursos, abre primero `costa-patio-lite.stage.json`. Pesa 10,48 MB frente a los 33,83 MB del proyecto completo. Conserva las doce cámaras, las seis luces y el coche en movimiento. Las piezas fijas de la manzana forman un único GLB. Para editar las habitaciones por separado vuelve al proyecto completo.

Si el equipo tiene problemas para mover el proyecto, usa **Añadir objeto → Importar GLB** en una escena vacía con `assets/costa-patio-medium.glb`. Tiene los interiores amueblados. Para manzanas al fondo, elige `costa-patio-distant.glb`. Ambos usan la posición [0, −0.302, 3.5] m en las coordenadas de la escena, sin giro y a escala 1. El modelo detallado ocupa el mismo espacio, así que conviene mostrar un solo nivel a la vez.

## Tres maneras de presentar el barrio

- Abre el proyecto para reproducir el recorrido. Para cambiar los planos conserva juntas las claves de salida de una cámara y las de entrada de la siguiente. Hay 1 ms entre ellas.
- Para editar el conjunto en tu propia escena, usa **Añadir objeto → Importar estructura** con `assets/costa-patio.stage-prefab.json`. Tiene 82 piezas. Puedes abrir el grupo y mover la cocina, los muebles, los árboles o los balcones por separado.
- En la galería elige **Design façades**. Alterna entre **Original**, **Loggias** y **Terracotta** en calidad alta, abre **Balconies** para comparar y guarda el prefab que prefieras antes de cambiar de calidad. El kit individual también incluye las variantes `costa-patio-loggias.stage-prefab.json` y `costa-patio-terracotta.stage-prefab.json`. Cada variante contiene el barrio entero.

## Guion de 30 segundos

| Tiempo | Qué mostrar |
| --- | --- |
| 0–3 s | Las dos alas enmarcan la plaza y el edificio de cinco plantas. |
| 3–6 s | Marea cruza frente a la plaza. El conductor y las cuatro ruedas viajan con la carrocería. |
| 6–8 s | La cubierta solar protege el punto de alquiler y el triciclo de carga. |
| 8–12 s | El acceso al estudio Forma da paso al mostrador de muestras y a la maqueta topográfica. |
| 12–16 s | Los balcones intercambiables y la sala de lectura comparten la misma fachada. |
| 16–22 s | La rosa de los vientos señala el eje del portal. Al fondo aparecen la escalera y el ascensor. |
| 22–27 s | La puerta corredera lleva a la cocina de Nido y al salón con vistas a la plaza. |
| 27–30 s | La última cámara atraviesa la puerta del dormitorio y se detiene frente a la cama. |

## Cómo colocar los módulos

Una unidad equivale a un metro. El suelo terminado está en Y = 0. El frente del edificio mira hacia +Z. La calle sigue el eje X con la calzada a −0,14 m. El paso de peatones mide 5 m de ancho. Dos rampas salvan 14 cm en 2,10 m. El ancho libre de las puertas correderas es de aproximadamente 1,05 m. La vivienda de la planta baja se alcanza sin escalones. Son dimensiones del modelo visual y no acreditan cumplimiento normativo.

| Grupo del proyecto | Contenido |
| --- | --- |
| Plaza | Pavimento, cruce, farolas, fuente, jardineras y seis jacarandás. |
| Forma | Estudio, muestrario, puestos de dibujo, maqueta, marquesina y triciclo. |
| Galerías | Edificio, rellano, azotea, ala oeste y 32 módulos de fachada. |
| Portal | Planta baja, dos accesos, ventanal, buzones, librería, ascensor y escalera. |
| Vivienda | Correderas, ventana, cocina, comedor, sofá, mesas, dormitorio y baño. |
| Marea | Vehículo animado. Para cambiar la trayectoria mueve el grupo y sus dos claves. |
| Entorno | Fondo desmontable con continuación de la avenida. Retíralo para ampliar el barrio. |

Cada fachada se monta sobre una retícula de 4 m de ancho y 3,20 m entre pisos. La base de los paneles de la primera planta está en Y = 4 m. Los otros pisos del bloque central parten de 7,20, 10,40 y 13,60 m. Elige un punto de montaje y suma el desplazamiento del GLB. Cada archivo está centrado en X y Z y apoyado en su mínimo Y.

| Fachada | Centros en metros | Rotación Y |
| --- | --- | ---: |
| Central | X = −10, −6, −2, 2, 6, 10. Z = −2. | 0° |
| Oeste | X = −15. Z = 6, 2, −2, −6. Dos pisos. | 90° |

| Modelo | Sumar a Y | Sumar a Z en el centro o a X en el oeste |
| --- | ---: | ---: |
| `costa-patio-arc.glb` · balcón curvo | −0,208 | +0,2575 |
| `costa-patio-veil.glb` · celosía | −0,208 | +0,222 |
| `costa-patio-niche.glb` · jardinera | −0,2095 | −0,0695 |
| `costa-patio-winter.glb` · galería acristalada | −0,208 | +0,02475 |

Por ejemplo, en el primer piso del ala oeste el balcón curvo de Z = 6 se coloca en X = −14,7425, Y = 3,792 y Z = 6 con giro de 90°. En el bloque central, para montar la celosía del segundo piso sobre X = 2, usa Y = 6,992 y Z = −1,778 sin giro. Para los demás objetos consulta `placement` en `assets/catalog.json` y sus transformaciones en el prefab.

El módulo ocupa 56 × 43 m. Para continuar la avenida usa el GLB distante en X = ±56 m, Y = −0,302 m, Z = 3,5 m. Elimina el fondo del proyecto antes de repetir la manzana. Los comercios del oeste son escaparates y las unidades altas tienen interiores simulados en las ventanas. Se pueden recorrer el estudio de planta baja, la sala de lectura, el vestíbulo, la escalera hasta el primer rellano y la vivienda completa. El ascensor y el agua son estáticos.

Las geometrías y texturas son originales y se ofrecen bajo CC0. El proyecto conserva los créditos del componente de Stage incluido bajo licencia MIT.
