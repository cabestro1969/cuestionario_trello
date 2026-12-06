# Electrónica analógica · 4.º ESO
IES Comuneros de Castilla - Departamento de Tecnología

Sitio web estático (sin compilación): HTML + CSS + JavaScript.

| Archivo | Contenido |
|---|---|
| `index.html` | Portal de entrada |
| `practicas.html` | 13 prácticas (Crocodile / Tinkercad), tutoriales, actividades pautadas y soluciones |
| `laboratorio.html` | Laboratorio virtual (simulador, polímetro, osciloscopio, cuaderno, calculadoras) |
| `evaluacion.html` | Evaluación online en **un único archivo** (HTML+CSS+JS) con código de acceso y PDF final |
| `css/`, `js/`, `img/` | Estilos, motor de simulación y esquemas, imágenes |

## Publicar
1. Crea un repositorio en GitHub y sube **todo el contenido de esta carpeta** (la raíz del repo debe contener `index.html`).
2. En Vercel: *Add New → Project →* importa el repositorio. *Framework Preset:* **Other**; sin comando de build; directorio de salida: raíz. *Deploy*.
3. Cada `git push` vuelve a publicar automáticamente.

## Evaluación: código y ajustes
- Código de acceso actual: **`2000`**.
- Abre `evaluacion.html#docente`, escribe el código nuevo y copia el hash que aparece dentro de `codigos: [...]` al inicio del `<script>` (puedes tener varios códigos activos).
- Ajustes en `CONFIG`: `intentosMax` (3), `numPreguntas` (15).
- Los códigos se guardan como hash, pero **el control de intentos y de código se hace en el navegador del alumno** (localStorage): sirve para clase, no es seguro frente a quien lo quiera saltar (modo incógnito, borrar datos). El PDF incluye un código de verificación y el número de intento para que puedas comprobar la entrega.
- Para añadir preguntas, edita el array `BANK` del mismo archivo.

## Revisar antes de usar
- Los nombres de menús de Crocodile y Tinkercad están escritos de memoria; las versiones cambian.
- Valores de componentes supuestos en P08, P09 y P13 (p. ej. Rb = 1 kΩ, Rc = 220 Ω en P13).
- En tus apuntes (EAN3): 1k8 · 150 µF = 0,27 s, no 1,35 s.

## Soluciones (solo docente)
Las soluciones de `practicas.html` están **cifradas** (AES-GCM) y solo se abren con la contraseña del profesorado (`1235` ahora). No están en el HTML publicado.
Para cambiar la contraseña o editar soluciones usa la carpeta privada `privado-docente/` (NO la subas a GitHub): edita `practicas_FUENTE_con_soluciones.html` y ejecuta
`python3 cifrar_soluciones.py practicas_FUENTE_con_soluciones.html ../laboratorio-analogica/practicas.html NUEVA_CONTRASEÑA`.
Funciona en https (Vercel) y en localhost / archivo local. Una contraseña de 4 dígitos es fácil de adivinar por fuerza bruta: usa una más larga en producción.

## Evaluación: códigos
En `codigos: [...]` puedes escribir el código tal cual (`'1235'`) o su hash. Ahora vale solo `2000`.
