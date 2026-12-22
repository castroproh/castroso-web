# Auditoría de permisos del portafolio — cierre 1.0

- **Fecha:** 21 de diciembre de 2026
- **Rama:** `release/castroso-1.0-cierre-final` (base `main` en `caf1fbab0c35d02ed3c27498b5f8d41987115791`)
- **Alcance:** revisión documental de `castroso-web` (`data/projects.json`, `docs/` y notas locales de portafolio) y búsqueda de archivos de autorización/consentimiento en el árbol de trabajo local. No sustituye una revisión legal ni verifica contratos, correos o mensajes que no estén en el repositorio.

## Actualización — Opción A aplicada (21 dic 2026)

- Se aplicó la **Opción A** de [PROPUESTA_PORTAFOLIO_RESPONSABLE.md](PROPUESTA_PORTAFOLIO_RESPONSABLE.md) en esta rama, con aprobación expresa del propietario para esta ronda.
- El build publica ahora **2 proyectos internos** (`identidad-castroso` y `sistema-editorial`), ambos `published: true` y `featured: true`.
- Los **5 proyectos de cliente** están en **borrador** (`published: false`, `featured: false`). Sus datos se conservan en `data/projects.json`, pero no se genera su ficha, no aparecen en la portada, el archivo ni el sitemap, y sus medios ya no están en `public/` ni en `dist/`.
- Los medios de los 5 proyectos de cliente y el video de La Pasadita se movieron —no se borraron— a `assets-originals/respaldo-2026-12-21-portafolio-clientes/` (carpeta ignorada por Git): **330 archivos, 13 MB**, con **330/330 hashes SHA-256 idénticos** a la versión de `HEAD`.
- No se encontró autorización escrita de publicación de los 5 proyectos de cliente en el repositorio, en `docs/` ni en los archivos locales revisados. No se inventó permiso ni se afirmó autorización de clientes.
- Los 2 proyectos internos no dependen de permiso de un cliente externo. El crédito de fotografía/producción audiovisual de **Santiel** en `identidad-castroso` se conservó sin cambios.
- `BASE_PATH=/castroso-web/ SITE_URL=https://castroproh.github.io npm run launch:check` quedó en verde con **10 HTML**, **7 URLs en sitemap**, **2 proyectos**, **2 destacados**, **50 archivos** y **1.9 MB** (incluye la diapositiva 06 actualizada). El preview local devuelve **404** para las 5 rutas de clientes y para los medios de prueba de clientes.
- **Sin merge ni despliegue:** producción sigue en la versión anterior. El PR #8 queda abierto para la aprobación humana final.

## Resultado ejecutivo (estado actual)

- **Publicados y destacados:** `identidad-castroso` y `sistema-editorial` (proyectos propios).
- **En borrador, sin medios públicos:** `la-pasadita`, `grizzlies`, `los-requintazos`, `zilo-movilidad-electrica` y `la-pasadita-stories`.
- **Autorización de clientes:** sin evidencia escrita en el repositorio para ninguno de los 5 proyectos. Para volver a publicar cualquiera de ellos se requiere autorización escrita archivada en una carpeta privada fuera del repositorio público.
- **Pendiente de verificación al reactivar:** exactitud de los créditos de Santiel en `identidad-castroso`; alcance del trabajo y permiso de marca de Zilo; piezas 9:16, ilustraciones/mockups y créditos de La Pasadita — Stories.
- **Decisión humana:** el propietario debe aprobar el PR #8 y el despliegue. Si obtiene autorización escrita de algún cliente, reactivarlo con la Opción B de la propuesta.

## Evidencia documental revisada

| Fuente | Hallazgo |
|---|---|
| `docs/ecosistema/README.md` | «No consta autorización de publicación de proyectos de clientes ni de créditos individuales.» |
| `docs/ecosistema/IMPLEMENTATION_ROADMAP.md` | P0: había 7 proyectos publicados sin autorización individual documentada; el criterio de aceptación pide autorización por proyecto y por crédito. |
| `docs/ecosistema/SECURITY_BOUNDARIES.md` | Riesgo abierto: «Autorización de publicación de proyectos». |
| `data/projects.json` | Los 5 proyectos de cliente están `published: false` y `featured: false`; los 2 internos están `published: true` y `featured: true`. Los créditos de clientes se conservan en los datos para cuando exista autorización. |
| `INFORME_PORTAFOLIO.md` (nota local de portafolio) | Ya advertía que Zilo requería confirmar el alcance del trabajo y el permiso para mostrar la marca del cliente; también que la portada/manual de La Pasadita traía otro nombre de autor y no se publicó. |
| Búsqueda de archivos `*autoriz*`, `*permiso*`, `*consentimiento*`, `*release*` | Sin documentos de autorización de clientes; solo aparecen documentos operativos del CRM y el documento de release del sitio. |

## Inventario y estado actual de permisos

| Proyecto (`slug`) | Tipo | Estado actual en build | Galería (datos) | Medios | Créditos actuales | Evidencia de autorización | Acción / pendiente |
|---|---|---|---:|---|---|---|---|
| La Pasadita (`la-pasadita`) | Cliente | Borrador (`published: false`, `featured: false`); no publicado | 11 | Retirados a respaldo privado | proyecto: La Pasadita; estudio: CASTROSO.JPG | Sin evidencia escrita en el repositorio | Para reactivar: autorización escrita de marca, imágenes y créditos |
| Grizzlies (`grizzlies`) | Cliente | Borrador; no publicado | 8 | Retirados a respaldo privado | proyecto: Grizzlies; estudio: CASTROSO.JPG | Sin evidencia escrita en el repositorio | Para reactivar: autorización escrita de marca, imágenes y créditos |
| Los Requintazos (`los-requintazos`) | Cliente | Borrador; no publicado | 5 | Retirados a respaldo privado | proyecto: Los Requintazos; estudio: CASTROSO.JPG | Sin evidencia escrita en el repositorio | Para reactivar: autorización escrita de marca, imágenes y créditos |
| Zilo — Movilidad eléctrica (`zilo-movilidad-electrica`) | Cliente | Borrador; no publicado | 8 | Retirados a respaldo privado | proyecto: Zilo — Movilidad eléctrica; estudio: CASTROSO.JPG | Sin evidencia escrita; además se debe precisar el alcance del trabajo (fotografía/recorte/retoque) y el permiso de uso de marca | Para reactivar: autorización escrita y rol exacto atribuido |
| La Pasadita — Stories (`la-pasadita-stories`) | Cliente | Borrador; no publicado | 10 | Retirados a respaldo privado | proyecto: La Pasadita — Stories; estudio: CASTROSO.JPG | Sin evidencia escrita en el repositorio | Para reactivar: autorización de las piezas 9:16, ilustraciones/mockups y créditos |
| Identidad visual CASTROSO.JPG (`identidad-castroso`) | Interno | **Publicado y destacado** | 5 | Vectoriales propios en `public/` | dirección de arte: CASTROSO.JPG; diseño gráfico: CASTROSO.JPG; fotografía: Santiel; producción audiovisual: Santiel | Proyecto propio; créditos de Santiel conservados sin cambios | Verificar que los créditos de Santiel sigan siendo exactos; no se alteraron en esta fase |
| Sistema gráfico editorial (`sistema-editorial`) | Interno | **Publicado y destacado** | 3 | Vectoriales propios en `public/` | dirección de arte: CASTROSO.JPG; diseño gráfico: CASTROSO.JPG | Proyecto propio | Confirmar que la atribución al estudio es la deseada |

> La portada muestra 2 tarjetas destacadas (`identidad-castroso` y `sistema-editorial`); el collage del hero usa sus 2 portadas vectoriales SVG. Las 5 fichas de cliente ya no se generan en `dist/`. En `public/` se conservan los recursos vectoriales internos y exactamente los 7 PNG de `public/assets/images/carrusel/` (no enlazados desde el sitio; la pieza `06_PAQUETES.png` se actualizó el 21 dic 2026 para coincidir con `data/packages.json` y su original está en `assets-originals/carrusel-paquetes/`).

## Respaldo privado de medios de clientes

- **Ruta:** `assets-originals/respaldo-2026-12-21-portafolio-clientes/` (ignorada por Git).
- **Contenido:** 330 archivos (13 MB) que replican las rutas originales:
  - `public/assets/images/proyectos/la-pasadita/`
  - `public/assets/images/proyectos/grizzlies/`
  - `public/assets/images/proyectos/los-requintazos/`
  - `public/assets/images/proyectos/zilo-movilidad-electrica/`
  - `public/assets/images/proyectos/la-pasadita-stories/`
  - `public/assets/video/la-pasadita-logo-animacion.mp4`
- **Integridad:** 330/330 archivos comparados contra `HEAD` con SHA-256, sin diferencias, sin archivos extra y sin archivos faltantes. No se borró ningún original.

## Créditos y nombre del propietario

- El nombre personal del propietario fue retirado de los créditos y metadatos públicos del sitio en una fase anterior; los créditos del estudio quedan como `CASTROSO.JPG`.
- **Santiel** se mantiene como crédito de `fotografia` y `produccion_audiovisual` en `identidad-castroso`; no se cambió ni se inventó ningún otro autor, colaborador o testimonio.
- Los créditos de los proyectos de cliente se conservan en `data/projects.json` para cuando exista autorización; no se publican mientras estén en borrador.
- La portada/manual de La Pasadita con otro nombre de autor sigue fuera del sitio; si el propietario decide incorporarla, deberá resolverse antes la exactitud de ese crédito.

## Criterio de cierre propuesto

1. Obtener y archivar, en un lugar privado fuera del repositorio público, una autorización escrita por cada proyecto de cliente que se quiera publicar, indicando: proyecto, piezas/imágenes cubiertas, uso en portafolio web y redes, vigencia y crédito acordado.
2. Para Zilo, aclarar por escrito el alcance del trabajo y el permiso de uso de la marca del cliente.
3. Para reactivar un proyecto autorizado: restaurar sus medios desde el respaldo privado a `public/`, cambiar `published: true` (y `featured` si se decide destacar), actualizar los validadores que hoy exigen los 5 slugs en borrador, ejecutar `npm run launch:check` y desplegar solo con aprobación humana.
4. No modificar créditos ni publicar proyectos de cliente sin evidencia escrita; no inventar permisos.

## Estado de la propuesta

- [PROPUESTA_PORTAFOLIO_RESPONSABLE.md](PROPUESTA_PORTAFOLIO_RESPONSABLE.md) contiene la Opción A aplicada, la Opción B para reactivar clientes con autorización y la Opción C (no recomendada).
- **La Opción A ya está aplicada en esta rama.** El PR #8 queda listo para la aprobación humana final, sin merge ni despliegue.
