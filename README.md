# Para mi hermosa Fernanda

Un ramo de lirios y rosas, una mariposa azul y una promesa que se escribe en pantalla. El vuelo de la mariposa va formando el ramo píxel a píxel. Las flores se modelan en 3D en el navegador con Three.js y se dibujan con una paleta de 256 colores. Al terminar el ramo, la mariposa sigue revoloteando encima de él. Está inspirada en el video de @halilcolak.dev.

- Arrastra el ramo para girarlo y toca la flecha circular para repetir la animación.
- Al abrir el enlace se intenta reproducir el fragmento de **Lovesong** de Adele que va de 2:32 a 4:47. El MP3 dura 2 minutos y 15 segundos. Si el navegador requiere interacción, toca el ramo o el botón de música.
- Con movimiento reducido se muestra el ramo completo desde el inicio. Si WebGL 2 no está disponible, se muestra una imagen de la misma escena.

## Desarrollo

Usa Node.js 22.12 o posterior. Ejecuta `npm ci` y luego `npm run dev`. Para probar la versión de producción, ejecuta `npm run build` y `npm start`.

## Railway

Railway ejecuta el contenido de esta rama de forma independiente. Sin una fecha fija, el servidor se apaga a las 24 horas de arrancar en Railway. La variable opcional `EXPIRES_AT` acepta una fecha y hora ISO 8601 y tiene prioridad sobre el plazo relativo. Para ver la fecha de cierre en UTC, consulta la cabecera HTTP `X-Expires-At`. El cierre conserva el proyecto y la rama.
