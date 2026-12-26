# MOTOLOCO TOUR

Juego arcade original de motocross en pixel art, con inclinación del teléfono y tabla mundial.

- `public/index.html`: el juego completo, sin dependencias.
- `public/manifest.webmanifest`, `public/sw.js`, `public/icono-*.png`: instalación en el teléfono y juego sin conexión. Si cambian los íconos, sube el número de `C` en `sw.js`.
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
