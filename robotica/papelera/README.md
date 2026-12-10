# Trash-Bot Arduino · Cubo de basura automático

**IES Comuneros de Castilla (Burgos) · Departamento de Tecnología Control y Robótica · 3.º ESO**

Adaptación en castellano, con estilo propio, del proyecto
[Arduino Trash-Bot (Auto-Open/Close Trash Bin)](https://www.hackster.io/ashraf_minhaj/arduino-trash-bot-auto-open-close-trash-bin-fef238)
de **ashraf_minhaj** (licencia LGPL). Contenido, imágenes y código © su autor original.

## Estructura

```
trashbot/
├── index.html              Página completa (CSS y JS incluidos)
├── vercel.json             Configuración de despliegue
├── descargar_imagenes.sh   Descarga portada y esquema (ejecutar en tu equipo)
├── arduino/trash_bot.ino   Sketch listo para el IDE de Arduino
├── images/                 Imágenes de la web (ver images/LEEME.txt)
└── media/                  Vídeo (trash-bot.mp4)
```

## Puesta en marcha

1. `bash descargar_imagenes.sh` y guarda a mano las fotos de los pasos (ver `images/LEEME.txt`).
2. Añade `media/trash-bot.mp4` o activa YouTube en `index.html`.
3. Sube la carpeta a un repositorio de GitHub.
4. En Vercel: **Add New → Project**, importa el repo, *Framework Preset: Other*, sin build command. Deploy.

Probar en local: `python3 -m http.server 8000` y abre http://localhost:8000
