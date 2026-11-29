# Estudio local de Daniela

En la carpeta del proyecto, usa Node, Python 3 y Pillow. Ejecuta `npm ci` para instalar las dependencias del sitio.

1. Prepara la web con `npm run build`. Para revisar la opción **Mobile App** en el pie de página móvil, usa `VITE_MOBILE_APP_PREVIEW=1 npm run build`.
2. Arranca la web con `npm run preview -- --host 127.0.0.1 --port 5184 --strictPort`.
3. En otra terminal, ejecuta `python3 editor/server.py`. Abre http://127.0.0.1:5185 en este equipo. La guía **Cómo gestionar una serie** está al pie del editor.
4. Los cambios guardados, las fotos subidas y los originales residen en `.editor-data/`. Haz una copia de esta carpeta con el editor parado para respaldar el trabajo. Las vistas previas privadas utilizan la misma plantilla que Obra. Guardar un borrador no publica cambios en la web.

La colección inicial está en `content/bali.json`. Un lugar vacío indica que aún se puede completar. El editor es una herramienta local de revisión y requiere un servicio autenticado antes de alojarse para acceso remoto.
