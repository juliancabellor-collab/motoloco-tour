# MOTOLOCO TOUR

Juego arcade original de motocross en pixel art, con inclinación del teléfono y tabla mundial.

- `public/index.html`: el juego completo, sin dependencias.
- `public/manifest.webmanifest`, `public/sw.js`, `public/moto-*.png`: instalación en el teléfono y juego sin conexión. Si cambian los íconos, sube el número de `C` en `sw.js`.
- `api/tabla.js`: `GET /api/tabla?i=3` lee los 20 mejores tiempos de una pista; `POST /api/tabla` publica uno.
- `lib/tabla.js`: reglas y validación. `lib/blob.js`: guardado en Vercel Blob (almacén privado).

## Probar

    npm install
    npm test
    npm run dev   # http://localhost:3000, con la tabla en memoria

## Publicar

Necesita un almacén de Vercel Blob **privado** conectado al proyecto. Con el repositorio conectado a Vercel, cada push a la rama principal se publica; mientras no lo esté, hay que publicar cada versión a mano.

## Moderar

Los tiempos están en `tabla/<pista>.json` del almacén. Borrar un archivo reinicia esa pista.
El servidor rechaza recorridos imposibles, pero no es un sistema antitrampas completo.

## Licencias

La fuente Jersey 15 va incluida en `index.html` bajo SIL OFL 1.1 (`OFL.txt`).

## Rally Chile

Ruta por semilla de San Pedro de Atacama a Torres del Paine (2:30 a 3 minutos), con ciclo de día y noche, clima por tramos y gasolina.

- `ruta(sem)` arma terreno, controles y clima; `probar(t)` la recorre con un piloto automático y se descarta si no se puede terminar.
- No forma parte de `tracks`: no tiene fantasma, reto ni tabla en línea. El récord personal se guarda en `save.ral`.
- `TANQUE`, `CARGA` y `SED` ajustan la dificultad de la gasolina.

## Superpoderes

La barra de estilo llena enciende el botón Poder (tecla E). Cada piloto tiene el suyo en `PODER`: Meganane, Bios hack, Headcrash, Armatoste, Arcángel y Big Boom (`p6()`, hongo en `hongo()`). `usarPoder()` lo activa y `podPaso()` lo lleva hasta que termina. El Meganane de quien juega suma un impulso de 1,3 s, turbo lleno y protección (`CALMA`). 

## Rivales

Los rivales son los otros cinco pilotos (`riders[1..5]`, armados por `dress()`), cada uno con su color de moto, velocidad y trucos favoritos en `RIVAL`. Llenan su barra de estilo con trucos y, al completarla, `rivalPoder()` avisa 1,1 s antes y lanza el poder con `lanzar(b)`. Dura un 30 % menos que el de quien juega, salvo el Arcángel, que tiene su propia duración (`dr`) porque el de quien juega se acortó para emparejarlo. El Meganane, el Headcrash (que bota a quien alcanza por delante, ver `cabezazo()`) el Armatoste y el Big Boom se esquivan en el aire, y después de cada golpe hay unos segundos de calma (`b.prot`). `pique()` hace que aprieten si quien juega se escapa y aflojen un poco si queda muy atrás. Al usarlo, `acercar()` hace un zoom de 1,25× con cámara lenta de menos de un segundo (se omite si el teléfono pide menos movimiento).

## Obstáculos

`OBS` define los diez y `DELUGAR` cuál le toca a cada lugar; neumáticos y fardos salen en todos. `ponerObs(t)` los ubica sin azar en suelo parejo, lejos de barro, bencina y controles, y quita los que un piloto automático no pueda saltar. En las etapas quedan siempre igual; en el rally dependen de la semilla.

Cambian los tiempos, así que `REGLAS` (en `index.html` y `lib/tabla.js`) separa los récords: la tabla nueva parte de cero en `tabla/r1/` y los datos anteriores no se borran.

## Trajes

`TRAJES` guarda colores y piezas de cada traje, y `trajesL` los puntos que lo desbloquean. Las piezas se dibujan sobre los ejes del torso, así que sirven para todas las poses. La cara siempre queda a la vista.

## Retos
Al retar, `copyDare` envía la vuelta a `/api/reto` (reglas en `lib/reto.js`, las mismas validaciones de la tabla) y recibe un código de seis caracteres. El mensaje lleva solo el enlace `/?reto=CÓDIGO`. El mismo reto da siempre el mismo código. Quien lo abre ve la pantalla `#reto`; en la app instalada se pega el mensaje o el código en Tabla. Los códigos largos `MLT2.` todavía se leen, y solo se generan donde no hay servidor.

`public/portada.jpg` es la imagen que muestran los chats junto al enlace.
