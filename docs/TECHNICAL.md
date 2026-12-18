# Documentación técnica
| Archivo | Responsabilidad |
|---|---|
| background.js | Permisos, registro e inyección por dominio |
| engine.js | Temas, partículas, sonido; define selectores por sitio |
| motion.js | Único que escribe transform/filter/opacity en la página |
| fx.js | Capa WebGL a media resolución, 30 FPS |
| audio.js | Web Audio: efectos, ambiente y análisis de medios |
| popup/ | Panel; guarda `dcpiSites[host]` |

Cada motor escucha `chrome.storage` y se apaga solo. Orden de carga: engine, motion, fx, audio.
