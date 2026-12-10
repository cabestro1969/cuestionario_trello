#!/usr/bin/env bash
# Descarga las imágenes disponibles del proyecto original (ejecútalo en TU ordenador).
# Uso:  bash descargar_imagenes.sh
set -e
cd "$(dirname "$0")"
mkdir -p images media

curl -L -o images/portada.jpg \
  "https://hackster.imgix.net/uploads/attachments/492357/blob_pU8OWuLACS.blob?auto=compress%2Cformat&w=1200&fit=min"
curl -L -o images/esquema.png \
  "https://hackster.imgix.net/uploads/attachments/492377/trash-bot_rN2JhMAxrg.PNG"

echo
echo "Listo: portada.jpg y esquema.png descargados."
echo "Las fotos de los pasos 1, 3 y 4 hay que guardarlas a mano desde la página original"
echo "(clic derecho > Guardar imagen como...) con los nombres indicados en images/LEEME.txt"
