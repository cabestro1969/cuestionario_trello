# NeumaLab · Neumática e hidráulica (4º ESO)

**IES Comuneros de Castilla · Departamento de Tecnología**

Aplicación web estática (HTML, CSS y JavaScript, sin dependencias ni compilación).

## Contenido
- **Teoría**: unidad didáctica completa y ampliaciones de las presentaciones.
- **Simulaciones**: presión, gases, Pascal, vasos comunicantes, continuidad, cilindros, compresor, válvulas y circuito oleohidráulico.
- **Laboratorio virtual**: montaje de circuitos, ejemplos resueltos y retos con corrección automática. Los montajes se pueden guardar y abrir como `.json`.
- **Repaso**: actividades 1-11, problemas aleatorios, test, parejas, ordenar y tarjetas.

## Probar en local
Abre `index.html` en el navegador.

## Publicar en GitHub y Vercel
1. Crea un repositorio en GitHub.
2. Sube **el contenido** de esta carpeta (`index.html` debe quedar en la raíz): *Add file → Upload files* y arrastra archivos y carpetas.
3. En Vercel: *Add New → Project*, importa el repositorio, *Framework Preset*: **Other**, sin comando de compilación, y *Deploy*.

Cada cambio que subas a GitHub se publica automáticamente.

## Estructura
`js/motor.js` simulación · `js/simbolos.js` símbolos SVG · `js/circuitos.js` ejemplos y retos · `js/laboratorio.js` editor · `js/teoria.js` contenidos · `js/simulaciones.js` · `js/actividades.js` · `js/app.js` navegación · `img/` figuras.

## Créditos y derechos
Contenidos basados en la unidad didáctica «Neumática e hidráulica» de **Antonio Bueno Juan** (las imágenes de `img/` proceden de ella; algunas fotografías muestran equipos Festo y Atlas Copco) y en las presentaciones Prezi de **Pedro Landín**. Antes de publicar el sitio o el repositorio en abierto, comprueba la licencia o pide permiso a los autores.
