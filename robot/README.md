# Control y Robótica · IES Comuneros de Castilla

Web estática del Departamento de Tecnología (3.º ESO). No necesita instalación ni compilación.

## Contenido
- `index.html` — página única: teoría, diapositivas con zoom, vídeos, simuladores 2D y 3D, actividades, prueba de evaluación y enlaces.
- `css/styles.css` · `js/app.js` (menú, pestañas, visor con zoom) · `js/quiz.js` (test de práctica y completar conceptos).
- `js/simulador.js` — simulador 2D. `js/simulador3d.js` — simulador 3D ya empaquetado con Three.js (funciona con doble clic y en Vercel, sin CDN). Su código fuente legible está en `src/simulador3d.src.js`.
- `js/evaluacion.js` + `js/evaluacion-datos.js` — prueba de evaluación (las preguntas solo se cargan tras el código).
- `docs/` — PDFs de los apuntes. `img/slides/` — diapositivas en JPG.

## Publicar
1. Sube la carpeta a un repositorio de GitHub (`git init`, `git add .`, `git commit`, `git push`).
2. En Vercel: *Add New → Project*, importa el repositorio. Framework: **Other**. Sin build command; directorio de salida: la raíz (`./`).
3. También funciona en local abriendo `index.html` con doble clic.

## Prueba de evaluación
- Código de acceso actual: **02001**.
- Preguntas, minutos (25) y si se muestran las soluciones al final: `js/evaluacion-datos.js` (`CONFIG` y `QUESTIONS`).
- Para cambiar el código: en la consola del navegador, calcula el hash de `comuneros|NUEVOCÓDIGO` con la función `hash` de `js/evaluacion.js` y sustituye `CODE_HASH`.
- **Limitación importante:** al ser una web estática, la comprobación se hace en el navegador. Impide entrar por curiosidad, pero un alumno con conocimientos puede saltársela, y la nota no queda registrada en ningún servidor (el alumno la imprime o guarda en PDF y se la enseña al profesor). Para un examen con garantías hace falta un servidor (por ejemplo, una función de Vercel que valide el código y guarde los resultados).

## Registro de intentos
- Cada vez que un alumno empieza la prueba se registra un intento (nombre + grupo, sin distinguir mayúsculas, tildes ni puntos: «3.º A» = «3A»). Se muestra en la cabecera, en el resultado y en el resumen impreso, junto con las notas de intentos anteriores.
- Límite de intentos: `maxAttempts` en `js/evaluacion-datos.js` (0 = sin límite).
- Registro del profesorado: en la pantalla del código, enlace «Profesorado: ver registro de intentos». Código por defecto: **profe3eso**. Permite ver la tabla, descargar CSV (abre en Excel) y borrar el registro. Para cambiarlo, calcula el hash de `comuneros|NUEVO` con la función `hash` de `js/evaluacion.js` y sustituye `TEACHER_HASH`.
- **Limitación:** el registro se guarda en el navegador de cada ordenador. Si el alumno borra los datos del navegador, usa otro equipo o abre una ventana privada, el contador empieza de cero. Para un registro único de toda la clase, rellena `endpoint` en `js/evaluacion-datos.js` con la URL de una hoja de cálculo de Google (Apps Script, publicado como aplicación web con acceso «Cualquier usuario»); la web enviará cada inicio y cada entrega con `{event, name, group, attempt, mark, points, byTime, start, end}`. Ejemplo mínimo de script:
  `function doPost(e){const d=JSON.parse(e.postData.contents);SpreadsheetApp.getActiveSheet().appendRow([new Date(),d.event,d.name,d.group,d.attempt,d.mark,d.points,d.byTime]);return ContentService.createTextOutput('ok');}`

## Editar
- Brazos del simulador 2D: objeto `PRESETS` en `js/simulador.js`. Brazos del 3D: `PRESETS` en `src/simulador3d.src.js`; después hay que volver a empaquetar (`npx esbuild src/simulador3d.src.js --bundle --format=iife --minify --outfile=js/simulador3d.js`) (`R` = rotativa, `P` = prismática, con eje, posición y límites).
- Vídeos: sustituye el identificador en las URL `youtube-nocookie.com/embed/…` de `index.html`.
