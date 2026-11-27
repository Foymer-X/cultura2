# Kazoku · 家族

Página web crítica sobre el valor de las tradiciones familiares japonesas
frente a la vida simulada del Japón de 2050.

## Cómo abrirla

El modelo 3D se carga como archivo aparte, así que la página **necesita un
servidor local**. Con doble clic se queda en la pantalla de carga.

- **VS Code:** instala la extensión *Live Server*, clic derecho sobre
  `index.html` → *Open with Live Server*.
- **Cualquier terminal con Python:** `python -m http.server` dentro de esta
  carpeta y abre `http://localhost:8000`.

## Qué hay en cada archivo

```
index.html          la página: el diseño de Figma trasladado a HTML
assets/style.css    todos los estilos
assets/app.js       escena 3D, objetos interactivos, visor y escena final
assets/img/         imágenes y vectores exportados de Figma (WebP y SVG)
assets/models/      los cuatro modelos 3D, comprimidos para web
```

## Cómo funciona

**El diseño escala solo.** El Figma mide 1920 px de ancho. En el CSS,
`--u` vale `100vw / 1920`, así que `--u` es "un píxel del diseño". Todas las
medidas se escriben como `calc(817 * var(--u))`. La página se adapta a
cualquier ancho de pantalla sin tocar una sola coordenada.

**Tres capas superpuestas.** Al fondo, la casa 3D (`#house-canvas`, z-index 0).
Encima, la página (`.stage`, z-index 10). Donde el diseño está en blanco, se ve
la casa; donde hay fondos fotográficos a sangre, la casa queda tapada. Por
encima de todo, los objetos 3D (`#obj-canvas`, z-index 30).

**Los objetos se dibujan dentro de sus huecos.** Cada `.slot` del HTML es un div
transparente que marca el rectángulo. En cada fotograma se mide ese rectángulo y
el objeto se dibuja justo ahí, recortado a esa zona. El div solo recoge el clic.

**La escena final se apoya sola.** Las piezas no tienen altura fija: se lanza un
rayo hacia abajo y cada una se posa sobre lo que encuentre, sea la plataforma o
la mesita de té. Si cambias el modelo de la casa, siguen cayendo bien.

## Qué puedes ajustar sin tocar el resto

Todo está arriba de `assets/app.js`, en `CONFIG`:

- **`SEATS`** — los puntos de vista dentro de la casa (ojo, objetivo y ángulo).
- **`SECTIONS`** — qué asiento corresponde a cada tramo del scroll, en píxeles
  del diseño.
- **`VISIBLE_RANGES`** — en qué tramos se dibuja la casa. Fuera de ellos no se
  renderiza, para no gastar batería.
- **`look`** y **`smoothing`** — cuánto se mueve la mirada con el mouse y con
  qué suavidad.
- **`TABLE`** — dónde se posa cada pieza en la escena final. `t` es la distancia
  hacia delante desde el asiento y `side` el desplazamiento lateral, ambos en
  unidades del modelo (unas 2 unidades por metro).

En la consola del navegador, `__kz()` dice en qué asiento está la cámara y dónde
va el scroll. Es una ayuda de depuración; se puede borrar la última línea de
`assets/app.js`.

## El álbum del final

Al llegar al fondo de la página, el álbum sobre la mesa se levanta y late. Al
hacerle clic se acerca; desde ahí se gira arrastrando y se abre con el botón.

Dentro, la página derecha tiene tres marcos vacíos. Un clic en cualquiera abre el
explorador de archivos y la foto elegida queda puesta en el marco. Las fotos se
guardan en el navegador con IndexedDB, de modo que siguen ahí al volver. **No se
sube nada a ningún servidor**: las fotos no salen del computador. Por lo mismo,
son de ese navegador y ese equipo; en otro, los marcos aparecen vacíos.

Para vaciar un marco basta con poner otra foto encima. Para borrarlas todas,
limpia los datos del sitio desde las herramientas de desarrollo del navegador.

## Pendiente

- **Móvil.** Ahora mismo la página escala el diseño de 1920 px al ancho de la
  pantalla, así que en un teléfono el texto queda diminuto. Hace falta una
  maquetación aparte para pantallas estrechas.
- **Pétalos de sakura** cayendo sobre la página.
- **Más páginas en el álbum**, para pasar de una a otra.

## Créditos

- Trazos del kanji 家: [KanjiVG](https://kanjivg.tagaini.net) © Ulrich Apel,
  licencia CC BY-SA 3.0.
- Interior japonés: modelo de *dasy444* (Sketchfab), licencia Sketchfab Standard.
- Sakura, comida y farol: modelos aportados por el autor del proyecto.
- Three.js r170.
