# El Niño en Simple

Explica en lenguaje sencillo el Comunicado Oficial del ENFEN: semáforo de alerta, mapas por departamento, pronóstico mes a mes y medidas de prevención. Elaborado por DRPERU International.

- `src/boletin.json`: datos del comunicado vigente.
- `src/app.js`, `src/app.css`: la página.
- `python3 -I tools/build.py`: genera `docs/index.html` (sitio público en GitHub Pages) y `dist/` (versión para Claude).

Para publicar un nuevo comunicado: actualiza `src/boletin.json`, ejecuta el build y sube los cambios. GitHub Pages publica la carpeta `docs/`.

Esta página no reemplaza al comunicado oficial del ENFEN ni a las indicaciones de las autoridades.
