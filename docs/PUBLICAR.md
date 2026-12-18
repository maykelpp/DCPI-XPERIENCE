# Publicar y actualizar DCPI XPERIENCE sin servidor propio

Todo se hace desde el navegador con GitHub (gratis). No necesitas ordenador con Node ni servidor.

## 1. Preparar (una sola vez)
1. Crea un repositorio en github.com y sube todo el contenido de esta carpeta (Add file → Upload files). Debe ser público para usar Pages gratis.
2. **Settings → Pages → Source: GitHub Actions.**
3. **Actions → "Crear clave (una sola vez)" → Run workflow.** Al terminar, descarga el artefacto `clave-privada`, abre `key.pem`, copia todo el texto y bórralo.
4. **Settings → Secrets and variables → Actions → New repository secret**: nombre `EXT_KEY`, valor el texto copiado. Esa clave fija el ID de tu extensión: guárdala en un gestor de contraseñas; si la pierdes, el ID cambia.

## 2. Lanzar una versión nueva
1. Sube a `manifest.json` un número mayor (por ejemplo 1.4.1) y tus cambios.
2. **Releases → Draft a new release →** etiqueta `v1.4.1 → Publish.**
3. El flujo "Publicar versión" crea en `https://USUARIO.github.io/REPO/`: `dcpi-xperience-X.zip`, `.crx`, `update.xml` y `latest.json`. El ID sale en el registro del flujo.

## 3. Cómo se actualiza cada persona
- **Descomprimida, con un clic (recomendado para uso propio):** instala por primera vez el ZIP que publica tu flujo (`https://USUARIO.github.io/REPO/`), no la carpeta de desarrollo: lleva tu clave pública. La extensión revisa `latest.json` cada 12 h y muestra «NEW» en el panel. Al pulsar el aviso se abre la pantalla de actualización: la primera vez eliges la carpeta de la extensión (Chrome pide permiso de escritura, y vuelve a pedirlo tras reiniciar el navegador); la extensión descarga el ZIP, **comprueba su firma con tu clave**, rechaza versiones más viejas o alteradas, reescribe sus archivos y se recarga sola. Chrome no permite hacerlo sin ese clic.
- **Seguridad:** quien controle tu clave privada (`EXT_KEY`) puede publicar código que se instalará en todos tus equipos. Protégela y activa la verificación en dos pasos de GitHub.
- **No sirve para la tienda:** Chrome Web Store no admite extensiones que se reescriben solas. Para la tienda compila con `STORE=1 BASE_URL=... node tools/build.mjs`, que quita el actualizador.
- **Automática con CRX:** Chrome solo instala y actualiza un CRX de fuera de la tienda por política (`ExtensionInstallForcelist` = `ID;https://USUARIO.github.io/REPO/update.xml`). En Windows y Mac eso solo se acepta en equipos administrados (dominio o gestión de Chrome); en un PC personal Chrome lo bloquea.
- **Actualización automática para todo el mundo:** Chrome Web Store (visibilidad «No listada» si no quieres que sea pública). Ahí no hace falta `update.xml`.

## Antes de publicar en la tienda
Política de privacidad, justificación de permisos, capturas 1280×800 y revisar el módulo de WhatsApp (ver README). El ZIP de `site/` ya sale sin pruebas ni herramientas.
