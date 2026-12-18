# DCPI XPERIENCE

**Universal Web Experience Engine** — Chrome Extension, Manifest V3.

## Estado: 1.5.0 (ver FEATURES.md e INSTALL.md)
8 temas, partículas, sonidos de clic y X-MOTION: entrada cinematográfica, parallax, profundidad, inclinación de cámara, flotación y desenfoque de movimiento.
Selectores de sitios **sin probar en los sitios reales**.

## Uso
1. Abre una web HTTP/HTTPS.
2. Pulsa el icono de DCPI XPERIENCE.
3. Elige un perfil y pulsa **Activar en este sitio**.
4. Acepta el permiso para ese dominio.

## Informe de continuidad
- 1.5.0: `src/update/`. Núcleo probado con una carpeta simulada; falta probar el selector de carpeta real en Chrome.
- 1.4.0: `tools/build.mjs`, `.github/workflows/`, `src/clean.js`. Build y CRX probados en el entorno de desarrollo; falta probar GitHub Actions y el aviso de actualización en Chrome real.
- 1.3.0: visualizador y plantillas. Avee Player no publica su método de detección: no se copió.
- No implementado de Avee: exportar video, ecualizador, capas de imagen/GIF, biblioteca de música.
- 1.2.0: `dcpiSites[host] = {enabled:false}` pausa una web. Efectos de ritmo probados en página simulada.
- 1.1.0: sin visualizador ni letras (ya no se usa lrclib.net). Ritmo probado con audio de 120 BPM; falta YouTube real.
- 1.0.0: `src/panel/`. Se eliminaron las funciones por web y los ajustes por sitio.
- Sin verificar en Chrome real: panel lateral, permisos globales, letras y ritmo.
- WhatsApp mantiene las notas de su sección anterior.

## Privacidad y compatibilidad
No recopila historial, contraseñas ni contenido de formularios. Los permisos se solicitan por dominio. No puede modificar páginas internas de Chrome, Chrome Web Store ni ciertos documentos protegidos. Los sitios pueden cambiar su estructura y requerir adaptadores actualizados.

## Pruebas del actualizador
Tras `node tools/build.mjs`: `python3 tests/update.py site/ dist/ext/src/update/key.js`.
