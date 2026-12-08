# Laboratorio Digital · IES Comuneros de Castilla

Laboratorio virtual de electrónica digital para 4.º ESO (Departamento de Tecnología).
Web estática (HTML + CSS + JavaScript), sin build ni dependencias de servidor.

## Contenido
- **Teoría**: señales, álgebra de Boole, puertas, tablas de verdad, formas canónicas, circuitos integrados y mapas de Karnaugh.
- **Laboratorio**: simulador de circuitos en español y diseñador desde tabla de verdad con **mapa de Karnaugh, función simplificada** y generación automática del circuito.
- **Prácticas** de Tinkercad: iluminación del jardín y alarma de la vivienda.
- **Ejercicios** autocorregibles con enunciados e imágenes incluidos.
- **Solucionario del profesor** (código `1235`).
- **Evaluación** (código `02000`): 20 preguntas, PDF con nota y número de intento.

## Estructura
```
index.html
css/styles.css
js/logic.js        lógica pura (evaluación, simplificación, K-map, examen)
js/app.js          interfaz
js/vendor/         jsPDF 2.5.1
assets/            imágenes y favicon
tests/logic.test.js
vercel.json
```

## Probar en local
```
npx serve .
npm test
```

## Publicar en GitHub y Vercel
1. Crea un repositorio y sube el contenido de esta carpeta (`git init`, `git add .`, `git commit`, `git push`).
2. En Vercel: *Add New → Project → Import* del repositorio.
3. Framework Preset: **Other**. Build Command: vacío. Output Directory: `.` → *Deploy*.

## Notas
- Los códigos de acceso están en el JavaScript del cliente: sirven para uso en clase, no son seguridad real.
- El contador de intentos se guarda en el navegador de cada dispositivo (por nombre, nombre 2 y grupo).
- Las fuentes se cargan desde Google Fonts (necesita internet; hay fuentes de respaldo).
