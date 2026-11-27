# Cambios

## 1.4 — 27 de noviembre de 2026

**Las fotos se colocaban más abajo que su marco.** En el lienzo donde se dibuja
la página, la Y crece hacia abajo; en el plano 3D crece hacia arriba. Faltaba
invertir ese signo, así que el recuadro punteado y la foto caían en sitios
distintos. Ahora coinciden.

**El álbum se cortaba en el visor.** Iba un 18% más cerca de lo que cabía. Y
además "respiraba", porque recalculaba el encuadre en cada fotograma mientras
girabas. Ahora la cámara se aleja de golpe si hace falta, para que nunca se
corte, y se acerca despacio cuando sobra sitio: el movimiento quedó suave y el
libro se ve grande, abierto y cerrado.

**Las fotos de la mesa se superponían.** Se repartieron las siete piezas por la
mesa: una foto sobre la mesita de té, otra detrás del álbum y la de blanco y
negro a la derecha, sin que ninguna pise a otra.


## 1.3 — 27 de noviembre de 2026

**Marcos para tus propias fotos.** Al abrir el álbum, la página izquierda lleva
el mensaje y la derecha tres marcos vacíos. Haces clic en uno, se abre el
explorador de archivos y la foto que elijas queda puesta en el marco, recortada
para llenarlo sin deformarse. Las fotos se guardan en el propio navegador
(IndexedDB), así que siguen ahí cuando vuelvas a abrir la página. Nada se sube a
ningún servidor: todo se queda en tu máquina. Si abres la página en otro
computador o en otro navegador, los marcos vuelven a estar vacíos.

**La tapa se abría al revés.** Giraba hacia abajo y atravesaba el libro. Ahora
abre hacia arriba y a la izquierda, sobre el lomo, y el texto de la contratapa
se lee del derecho.

**Los objetos ya no invaden los textos del visor.** El encuadre se calcula sobre
la caja del objeto tal y como está girado, y se reserva un margen arriba y abajo
para el título, el botón y la pista. Afecta a la lámpara, al sakura y al álbum.

**El cordón del principio pasaba por encima del título.** El orden de capas no
coincidía con el de Figma. Ahora es el mismo, de atrás hacia delante, así que el
cordón queda por detrás del papel del hero.

**Pista y créditos, fijos y con fundido.** Ya no suben con el scroll: están
fijos en la composición y se materializan a medida que bajas. La pista cambia a
*Pick up the album* cuando el álbum empieza a llamar.

**La mesa del final, vista de cerca.** Nuevo punto de vista `sobremesa`,
inclinado sobre la mesa como quien se acerca a mirar, en lugar de la vista
lejana anterior.

**El bento ya no pisa el álbum.** Se reacomodaron las siete piezas de la mesa
para que ninguna se superponga con otra.

## 1.2 — 27 de noviembre de 2026

**El mensaje pasó a vivir dentro del álbum.** Se quitó el texto que flotaba
sobre la escena final. La frase quedó grabada en la tapa, en japonés y en inglés.

**El álbum llama al llegar al fondo.** Se levanta un poco y late con un brillo
suave; al hacer clic se levanta al centro, y ahí se gira y se abre.

**El giro dejó de ser automático.** Los tres objetos giran según bajas con el
scroll, con un giro de fondo muy lento al detenerte (`CONFIG.spin`).

**El bento se veía por debajo.** Cada modelo tiene su inclinación inicial
(`CONFIG.MODELS[...].tilt`).

**Sakura y bento mucho más grandes**, con encuadre por caja en vez de por esfera.

**Arrastrar ya no selecciona el texto** de la página mientras giras un objeto.

**Títulos y textos ya no se montan**: menos espaciado entre letras e interlínea
ajustada en los títulos japoneses.

**La página es un 27% más corta**: de 24.371 a 17.900 px de alto.

## 1.1 — 27 de noviembre de 2026

Primera versión: diseño de Figma en HTML, casa 3D de fondo vista desde dentro,
los tres objetos en sus huecos, visor para girarlos y escena final sobre la mesa.
