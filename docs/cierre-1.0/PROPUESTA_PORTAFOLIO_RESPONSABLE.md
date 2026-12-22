# Propuesta de portafolio responsable — cierre 1.0

- **Fecha:** 21 de diciembre de 2026
- **Rama:** `release/castroso-1.0-cierre-final`
- **Estado:** **Opción A aplicada en esta rama (21 dic 2026). Pendiente de aprobación humana del PR #8; sin merge ni despliegue.**
- **Alcance:** evitar publicar materiales de clientes sin autorización escrita antes de un despliegue. No modifica cuentas, CRM, base de datos ni respaldos.

## 1. Situación inicial (antes de aplicar la Opción A)

- El build publicaba **7 proyectos**: 5 de cliente y 2 internos.
- Los 5 proyectos de cliente estaban con `published: true` y **no tenían autorización escrita documentada** en el repositorio (ver [auditoría de permisos](AUDITORIA_PERMISOS_PORTAFOLIO.md)).
- La portada mostraba 4 proyectos destacados y **los 4 eran de cliente**: La Pasadita, Grizzlies, Los Requintazos y Zilo — Movilidad eléctrica.
- Los 2 proyectos internos (`identidad-castroso` y `sistema-editorial`) no dependen de permiso de un cliente externo, pero no estaban marcados como destacados.
- El despliegue de la rama sin cambios habría publicado los 5 proyectos de cliente y sus imágenes. Un merge o deploy no debía ocurrir mientras esa decisión siguiera abierta.

> Nota técnica: aunque un proyecto pase a `published: false`, el build copia todo `public/` a `dist/`. Las imágenes de ese proyecto seguirían siendo accesibles por URL si no se retiran también de `public/`. Por eso la Opción A incluyó retirar los medios de clientes de `public/`.

## 2. Opción A aplicada (recomendada): mantener en línea solo los 2 proyectos internos hasta archivar autorización escrita de cada cliente

Es la opción más responsable y permite desplegar el resto del sitio sin publicar material de clientes sin permiso. El portafolio conserva dos casos propios reales (identidad del estudio y sistema editorial) y se van incorporando los proyectos de cliente conforme llegue su autorización.

### Cambios aplicados

1. **`data/projects.json`**
   - Los 5 proyectos de cliente pasaron a `published: false` y `featured: false`:
     - `la-pasadita`
     - `grizzlies`
     - `los-requintazos`
     - `zilo-movilidad-electrica`
     - `la-pasadita-stories`
   - Los 2 proyectos internos quedaron con `published: true` y `featured: true`:
     - `identidad-castroso`
     - `sistema-editorial`
   - No se borraron los datos: se conservan para reactivarlos cuando exista autorización escrita.

2. **Medios de clientes retirados de `public/` y conservados en respaldo privado**
   - Se movieron —no se borraron— a `assets-originals/respaldo-2026-12-21-portafolio-clientes/` (carpeta ignorada por Git):
     - `public/assets/images/proyectos/la-pasadita/` (incluye portadas e imágenes OG)
     - `public/assets/images/proyectos/grizzlies/` (incluye portada e imagen OG)
     - `public/assets/images/proyectos/los-requintazos/` (incluye portada e imagen OG)
     - `public/assets/images/proyectos/zilo-movilidad-electrica/` (incluye portada e imagen OG)
     - `public/assets/images/proyectos/la-pasadita-stories/` (incluye portada e imagen OG)
     - `public/assets/video/la-pasadita-logo-animacion.mp4`
   - **Verificación de integridad:** 330 archivos movidos, 13 MB; 330/330 tienen el mismo SHA-256 que la versión de `HEAD` en Git, sin archivos extra ni faltantes.
   - `public/` conserva los recursos vectoriales de los 2 proyectos internos y exactamente los 7 PNG de `public/assets/images/carrusel/` (la pieza `06_PAQUETES.png` se actualizó el 21 dic 2026; su original está en `assets-originals/carrusel-paquetes/`).

3. **Build y validadores ajustados**
   - `scripts/build.mjs`: la validación de existencia de medios se omite para proyectos en borrador (`published: false` o `draft: true`), pero se mantiene la validación de estructura, rutas seguras, créditos y medios de los proyectos publicados. El build emite un aviso por cada borrador y no genera su ficha ni la incluye en manifiestos, sitemap o páginas.
   - `scripts/check-site.mjs`: exige que los 5 proyectos de cliente sigan en borrador, sin medios en `public/` ni en `dist/`, sin ficha en `dist/proyectos/` y sin referencias en los archivos de texto de `dist/`. Exige que los 2 proyectos internos sigan publicados y destacados. La cantidad de tarjetas destacadas se valida de forma dinámica (`Math.min(4, destacados)`), que con 2 proyectos da 2.
   - Se actualizaron los textos de portada y portafolio para describir la selección como proyectos propios del estudio, sin mencionar clientes.

4. **Resultado verificado**
   - `BASE_PATH=/castroso-web/ SITE_URL=https://castroproh.github.io npm run launch:check` en verde:
     - Build: **10 HTML** y **50 archivos**.
     - `check`: **10 HTML**, **7 URLs en sitemap**, **2 proyectos**, **2 destacados**, **8 piezas de galería**, **10 medios**, 520 referencias locales.
     - `check:pages`: **10 HTML**, **7 URLs**, **50 archivos**, **1.9 MB** (con la diapositiva 06 actualizada), sin PHP, `.env`, bases de datos ni secretos.
   - `dist/proyectos/` contiene solo `identidad-castroso` y `sistema-editorial`; `dist/` no contiene `assets/images/proyectos/` ni `assets/video/` ni referencias a los slugs de clientes.
   - Las 5 rutas de proyectos de cliente y los medios de prueba de clientes devuelven **404** en el preview local.
   - Pruebas Playwright en 390 px y 1440 px: la portada muestra **2 tarjetas destacadas** y el collage del hero usa las **2 portadas vectoriales SVG** internas; 0 imágenes rotas, 0 desbordes horizontales y 0 errores de consola.
   - El sitemap, `build-info.json`, el archivo de proyectos y las fichas se generan solo para los 2 proyectos publicados.

## 3. Opción B: autorización por proyecto (para reactivar clientes)

Si el propietario cuenta con permiso escrito de algún cliente, se puede publicar solo ese proyecto:

- Archivar la autorización **fuera del repositorio público** (carpeta privada), indicando: proyecto, piezas/imágenes cubiertas, uso en portafolio web y redes, vigencia, crédito acordado y fecha.
- En una nota privada de control (no en el sitio), registrar `slug`, fecha de autorización y responsable de verificarla.
- Mantener `published: false` por defecto para todo proyecto de cliente sin esa verificación.
- Para reactivar un proyecto autorizado: restaurar sus medios desde `assets-originals/respaldo-2026-12-21-portafolio-clientes/public/assets/...` a `public/assets/...`, cambiar `published: true` (y `featured` si se decide destacar), actualizar los validadores que hoy exigen los 5 slugs en borrador y volver a ejecutar `npm run launch:check`.
- Para Zilo, aclarar además el alcance exacto del trabajo y el permiso de uso de la marca.
- No inventar créditos ni ampliar permisos: si la autorización cubre solo ciertas piezas, publicar solo esas.

## 4. Opción C: publicar todo sin autorización (no recomendada)

Implica asumir el riesgo de uso de marca, imágenes y créditos sin permiso escrito. Si el propietario la elige, debe dejarlo por escrito y asumir la decisión; no es la recomendación de este documento.

## 5. Mensaje para pedir autorización a cada cliente

Enviar por Instagram, personalizado, sin presión:

> Hola, ¿cómo están? Soy de CASTROSO.JPG. Estoy preparando el portafolio del estudio y me gustaría mostrar el proyecto de [nombre del negocio] con algunas imágenes y una descripción breve de lo que se hizo.
>
> ¿Me autorizan por escrito a publicarlo en el sitio del estudio y en sus redes, con el crédito [crédito propuesto]? Si prefieren que no se publique o que se use solo alguna pieza, sin problema; lo respeto y lo dejo así.
>
> Si me dicen que sí, les comparto el texto exacto y las imágenes para que lo revisen antes de publicar. Gracias.

Guardar la respuesta afirmativa (captura o mensaje) en la carpeta privada de autorizaciones. No publicar capturas de conversaciones ni datos personales.

## 6. Siguiente paso

- La Opción A ya está aplicada en la rama actual; el PR #8 queda listo para la aprobación humana final. **No se hizo merge ni despliegue.**
- Antes de cualquier despliegue, confirmar que no exista una autorización escrita no encontrada en el repositorio; si existe, seguir la Opción B en un commit separado y explícito.
- Mantener actualizada la [auditoría de permisos](AUDITORIA_PERMISOS_PORTAFOLIO.md) y `RELEASE_1.0_FINAL.md` con la decisión, la evidencia y el resultado de `npm run launch:check`.
- No se modificaron cuentas, CRM, base de datos ni respaldos.
