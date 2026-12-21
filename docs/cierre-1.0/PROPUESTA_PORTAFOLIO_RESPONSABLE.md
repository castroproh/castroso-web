# Propuesta de portafolio responsable — cierre 1.0

- **Fecha:** 21 de diciembre de 2026
- **Rama:** `release/castroso-1.0-cierre-final`
- **Estado:** **Propuesta pendiente de aprobación del propietario. No aplicada en esta rama.**
- **Alcance:** evitar publicar materiales de clientes sin autorización escrita antes de un despliegue. No modifica cuentas, CRM, base de datos ni respaldos.

## 1. Situación actual

- El build publica **7 proyectos**: 5 de cliente y 2 internos.
- Los 5 proyectos de cliente siguen con `published: true` y **no tienen autorización escrita documentada** en el repositorio (ver [auditoría de permisos](AUDITORIA_PERMISOS_PORTAFOLIO.md)).
- La portada muestra 4 proyectos destacados y **los 4 son de cliente**: La Pasadita, Grizzlies, Los Requintazos y Zilo — Movilidad eléctrica.
- Los 2 proyectos internos (`identidad-castroso` y `sistema-editorial`) no dependen de permiso de un cliente externo, pero hoy no están marcados como destacados.
- El despliegue de esta rama sin cambios publicaría los 5 proyectos de cliente y sus imágenes. **Un merge o deploy no debe ocurrir mientras esta decisión siga abierta.**

> Nota técnica: aunque un proyecto pase a `published: false`, el build actual copia todo `public/` a `dist/`. Las imágenes de ese proyecto seguirían siendo accesibles por URL si no se retiran también de `public/`. La propuesta incluye ese paso.

## 2. Recomendación

**Opción A (recomendada): mantener en línea solo los 2 proyectos internos hasta archivar autorización escrita de cada cliente.**

Es la opción más responsable y permite desplegar el resto del sitio sin publicar material de clientes sin permiso. El portafolio conserva dos casos propios reales (identidad del estudio y sistema editorial) y se van incorporando los proyectos de cliente conforme llegue su autorización.

### Cambios concretos de la Opción A (no aplicados)

1. **`data/projects.json`**
   - Pasar a `published: false` y `featured: false` los 5 proyectos de cliente:
     - `la-pasadita`
     - `grizzlies`
     - `los-requintazos`
     - `zilo-movilidad-electrica`
     - `la-pasadita-stories`
   - Marcar como `featured: true` los 2 proyectos internos:
     - `identidad-castroso`
     - `sistema-editorial`
   - No borrar los datos: se conservan para reactivarlos cuando exista autorización.

2. **Retirar medios de clientes de `public/` antes del build**
   - Mover fuera de `public/` (a una carpeta local privada, no versionada) las carpetas de imágenes de los 5 proyectos de cliente y el video de La Pasadita:
     - `public/assets/images/proyectos/la-pasadita/` (incluye portadas e imágenes OG)
     - `public/assets/images/proyectos/grizzlies/` (incluye portada e imagen OG)
     - `public/assets/images/proyectos/los-requintazos/` (incluye portada e imagen OG)
     - `public/assets/images/proyectos/zilo-movilidad-electrica/` (incluye portada e imagen OG)
     - `public/assets/images/proyectos/la-pasadita-stories/` (incluye portada e imagen OG)
     - `public/assets/video/la-pasadita-logo-animacion.mp4`
   - Comprobado: todos los medios de esos 5 proyectos viven en esas carpetas y en ese video; no hay otros archivos de cliente en otras rutas de `public/`.
   - Alternativa más robusta: cambiar `copyDir` del build para copiar solo medios referenciados por proyectos publicados. Es más trabajo y debe probarse con `npm run launch:check`.

3. **Ajustar el validador de portada**
   - `scripts/check-site.mjs` exige hoy exactamente 4 tarjetas destacadas (`homeCards.length === 4`). Con solo 2 proyectos publicados debe validar la cantidad real:
     ```js
     const expectedFeatured = Math.min(4, publishedProjects.filter(p => p.featured).length);
     expect(homeCards.length === expectedFeatured, ...);
     ```
   - Verificar que el sitemap, `build-info.json`, el archivo de proyectos y las fichas se generan solo para los 2 proyectos publicados. Los validadores ya calculan varios conteos de forma dinámica, pero hay que ejecutar `npm run launch:check` y revisar el resultado.

4. **Verificar el artefacto**
   - `npm run launch:check` en verde.
   - Confirmar que `dist/proyectos/` solo contiene `identidad-castroso` y `sistema-editorial`.
   - Confirmar que `dist/` no contiene las carpetas de imágenes de los 5 proyectos de cliente ni HTML que las referencie.
   - Revisar la portada en 390 px y 1440 px: debe mostrar 2 tarjetas destacadas y el collage del hero debe usar los 2 proyectos internos (sus portadas son vectoriales; comprobar que `mediaPicture` las renderiza bien).

### Opción B: autorización por proyecto

Si el propietario ya cuenta con permiso escrito de algún cliente, se puede publicar solo ese proyecto:

- Archivar la autorización **fuera del repositorio público** (carpeta privada), indicando: proyecto, piezas/imágenes cubiertas, uso en portafolio web y redes, vigencia, crédito acordado y fecha.
- En una nota privada de control (no en el sitio), registrar `slug`, fecha de autorización y responsable de verificarla.
- Mantener `published: false` por defecto para todo proyecto de cliente sin esa verificación.
- Para Zilo, aclarar además el alcance exacto del trabajo y el permiso de uso de la marca.
- No inventar créditos ni ampliar permisos: si la autorización cubre solo ciertas piezas, publicar solo esas.

### Opción C: publicar todo sin autorización (no recomendada)

Implica asumir el riesgo de uso de marca, imágenes y créditos sin permiso escrito. Si el propietario la elige, debe dejarlo por escrito y asumir la decisión; no es la recomendación de este documento.

## 3. Mensaje para pedir autorización a cada cliente

Enviar por Instagram, personalizado, sin presión:

> Hola, ¿cómo están? Soy de CASTROSO.JPG. Estoy preparando el portafolio del estudio y me gustaría mostrar el proyecto de [nombre del negocio] con algunas imágenes y una descripción breve de lo que se hizo.
>
> ¿Me autorizan por escrito a publicarlo en el sitio del estudio y en sus redes, con el crédito [crédito propuesto]? Si prefieren que no se publique o que se use solo alguna pieza, sin problema; lo respeto y lo dejo así.
>
> Si me dicen que sí, les comparto el texto exacto y las imágenes para que lo revisen antes de publicar. Gracias.

Guardar la respuesta afirmativa (captura o mensaje) en la carpeta privada de autorizaciones. No publicar capturas de conversaciones ni datos personales.

## 4. Separación y siguiente paso

- **Este cambio no se aplicó en la rama actual** para no mezclar una decisión de permisos con las mejoras de copy y conversión de esta fase.
- Si el propietario aprueba la Opción A o B, aplicarla en un commit separado y explícito (por ejemplo `release: retirar proyectos de cliente sin autorización`) después de revisar esta propuesta.
- Antes de ese commit, confirmar si existe alguna autorización escrita no encontrada en el repositorio.
- Después de aplicar el cambio, actualizar [auditoría de permisos](AUDITORIA_PERMISOS_PORTAFOLIO.md) y `RELEASE_1.0_FINAL.md` con la decisión, la evidencia y el resultado de `npm run launch:check`.
- El merge y el despliegue siguen requiriendo aprobación humana y no forman parte de esta propuesta.
