# Zoom infinito · una construcción dentro de sí misma

Ejemplo en vivo: [Infinite zoom](../recipes/zoom.html) (`recipes/zoom.html`, visor en `scripts/costa/zoom.mts`).

La misma construcción se anida dentro de sí misma: la composición modular de
Nido se instancia una vez y se clona a escalas `×0.34, ×0.34², …` sobre su
pivote (suelo libre de la sala principal), hasta 10 niveles. La cámara se
acerca al pivote exactamente un factor `×0.34` por ciclo de 7 s, así que el
final de cada ciclo es el mismo encuadre que el principio, un nivel más
profundo: el loop es infinito y sin corte visible. Solo se dibujan los
niveles cercanos al tamaño aparente actual.

![Inicio del ciclo: el apartamento anidado se ve entero dentro de la sala](zoom/zoom-02.png)

![Ciclo al 35 %](zoom/zoom-35.png)

![Ciclo al 70 %](zoom/zoom-70.png)

![Final del ciclo: la copia anidada llena el encuadre como el edificio al empezar](zoom/zoom-98.png)

Detalles:

- El techo se oculta por defecto (corte tipo casa de muñecas) para que la
  copia anidada sea visible desde arriba; `?roof=show` conserva el edificio
  completo.
- Otro edificio: selector en la página o `?building=costa-alto-frame|cottage|costa-villa-shell`.
  Pivote y cámara por defecto para Nido; `?pivot=x,y,z&az=&el=` los sobrescribe.
- Arrastrar orbita, la barra y Play/Pause controlan el ciclo, y «Save PNG»
  descarga la vista.
- Estado determinista para capturas: `?p=0.35` pausa en esa fase.

Recapturar las cuatro fases (servidor de desarrollo en marcha):

```sh
bun run dev -- --host 127.0.0.1 --port 4190
PREVIEW_URL=http://127.0.0.1:4190 node scripts/costa/zoom-shots.mjs
```

El loader instanciado (`loadCompositionInstanced` en `src/modular.ts`) es lo
que hace viable el anidado: una malla instanciada por módulo compartido en
vez de una malla por colocación en cada nivel.
