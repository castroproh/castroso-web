# CASTROSO 1.0 — Documento final de lanzamiento

- **Fecha:** 19 de diciembre de 2026
- **Repositorio:** https://github.com/castroproh/castroso-web
- **Sitio publicado:** https://castroproh.github.io/castroso-web/
- **Commit de implementación verificado:** `8a02ed1288bcbcb9e635366ba4e5f53ceeb532a7` (`release: finalize CASTROSO 1.0 catalog, privacy and Pages checks`)
- **Run de publicación verificado:** [50586039747](https://github.com/castroproh/castroso-web/actions/runs/50586039747) — `build` y `deploy` en `success`.

> **Adenda de cierre 1.0 — 21 de diciembre de 2026.** La rama de revisión `release/castroso-1.0-cierre-final` agrega el cierre de identidad pública, rediseño editorial y auditorías, el cierre comercial y, al final, el **«CIERRE FINAL — PORTAFOLIO RESPONSABLE, PRECIOS CLAROS Y SALIDA A CLIENTES»**, sin merge ni despliegue a producción. El resto de este documento conserva el registro histórico de la publicación 1.0.

---

## IMPLEMENTADO

- **Catálogo comercial:** 4 categorías y 13 servicios activos, con las etiquetas aprobadas: Desarrollo web (3), Diseño gráfico (3), Contenido digital (3) y Soluciones digitales para negocios (4). Se actualizaron `data/services.json`, `data/site.json` y las referencias del generador.
- **Paquetes de lanzamiento:** `data/packages.json` declara 3 paquetes propuestos con `price_confirmed: false`:
  - Inicial — `$1,200 MXN/mes`
  - Profesional — `$2,400 MXN/mes`
  - Integral — `$4,500 MXN/mes`
  Cada paquete incluye propósito, entregables, límites, rondas de revisión y exclusiones. La página Servicios renderiza una sección dedicada (`#paquetes`) con la aclaración visible de tarifa propuesta y precio no confirmado.
- **Límites comerciales:** se declara que los paquetes mensuales incluyen diseño y edición, y que **no** incluyen administración de cuentas/redes sociales ni publicación automática. Todos los servicios conservan `price_confirmed: false`.
- **Portafolio:** se mantienen los 7 proyectos definidos para el lanzamiento en `data/projects.json`, con contexto, entregables, créditos, portada, galería y ruta.
- **Privacidad y contacto:** el aviso vigente describe un sitio estático, enlaza a Instagram como único canal externo, no contiene formularios, no afirma cumplimiento legal y menciona los registros técnicos posibles del alojamiento. Se reforzaron `scripts/check-site.mjs` y `scripts/check-pages-export.mjs` para validar el aviso, las banderas de privacidad, la ausencia de formularios y el catálogo.
- **Retratos personales F01/F02:** se eliminaron del árbol y del build los 21 archivos de `public/assets/images/equipo/` y el script `scripts/process-photos.mjs`. Los originales fuente permanecen fuera del build en `assets-originals/equipo/` (local, ignorado por git).
- **Carrusel de Instagram:** se conservan los 7 PNG del carrusel en `public/assets/images/carrusel/`. En el cierre final del 21 dic 2026 se actualizó únicamente `06_PAQUETES.png` para alinearlo con `data/packages.json`; el original quedó respaldado fuera de Git. Los otros seis PNG no se modificaron:
  1. `01_CASTROSO.png`
  2. `02_QUIENES_SOMOS.png`
  3. `03_DISENO_GRAFICO.png`
  4. `04_DESARROLLO_WEB.png`
  5. `05_CONTENIDO_DIGITAL.png`
  6. `06_PAQUETES.png`
  7. `07_CONTACTO.png`
  Los duplicados locales `* 2.png` se conservaron fuera del repositorio público en `assets-originals/carrusel-duplicados/`. No se añadieron pies ni textos alternativos no definidos y no se publicó nada automáticamente en Instagram.
- **Workflow de publicación:** `.github/workflows/deploy.yml` mantiene `workflow_dispatch` manual, la confirmación `confirm_production_deploy`, la compuerta `RELEASE_APPROVED=true`, la validación previa al deploy y la verificación del SHA tanto en el artefacto como en el sitio publicado. Solo se despliega desde el job `deploy` con permisos de Pages.
- **Material comercial local:** `material-comercial/paquetes-comerciales.md` se alineó con las tarifas propuestas y las exclusiones; permanece como material local no versionado.

---

## VERIFICADO

### Comandos y resultado

| Comprobación | Resultado |
|---|---|
| `npm ci` | Exit 0; 75 paquetes instalados; 0 vulnerabilidades. |
| `BASE_PATH=/castroso-web/ SITE_URL=https://castroproh.github.io npm run build` | Exit 0; 15 páginas HTML y 384 archivos generados; 7 fichas de proyecto. |
| `npm run check` | Exit 0; 15 HTML, 12 URLs en sitemap, 7 proyectos, 1221 referencias locales, 4 destacados, 50 piezas de galería y 58 entradas de medios. |
| `npm run check:integration` | Exit 0; contrato de privacidad válido: sitio estático sin formularios, newsletter ni endpoints. |
| `npm run check:pages` | Exit 0; exportación estática válida (15 HTML, 12 URLs, 384 archivos, 13.9 MB), sin PHP, `.env`, bases de datos ni secretos; captación pública desactivada. |

### Navegador real

- Se comprobaron **90 combinaciones** (15 páginas × 6 anchos: `360`, `390`, `430`, `768`, `1024`, `1440`), con **0 fallos**.
- En cada combinación se comprobó: `innerWidth` y ancho de documento iguales al ancho solicitado, sin scroll horizontal, un solo `h1`, sin formularios/campos, sin imágenes rotas, JavaScript inicializado, `nav-toggle` visible solo en móvil, menú cerrado al cargar, enlaces externos únicamente hacia `https://www.instagram.com/castroso.jpg/` y cero errores de consola.
- Capturas guardadas localmente en `release-evidence/browser/`: 24 capturas full-page (Inicio, Servicios, Portafolio y Contacto en los 6 anchos) más 2 recortes de la sección de paquetes (`360` y `1440`).

### Portafolio verificado

Los 7 proyectos tienen ruta generada, portada y piezas de galería existentes; todas las páginas cargaron sin imágenes rotas durante la prueba de navegador.

| Proyecto | Ruta pública | Galería | Créditos registrados |
|---|---|---:|---|
| La Pasadita | `/proyectos/la-pasadita/` | 11 | proyecto: La Pasadita; estudio: CASTROSO.JPG |
| Grizzlies | `/proyectos/grizzlies/` | 8 | proyecto: Grizzlies; estudio: CASTROSO.JPG |
| Los Requintazos | `/proyectos/los-requintazos/` | 5 | proyecto: Los Requintazos; estudio: CASTROSO.JPG |
| Zilo — Movilidad eléctrica | `/proyectos/zilo-movilidad-electrica/` | 8 | proyecto: Zilo — Movilidad eléctrica; estudio: CASTROSO.JPG |
| La Pasadita — Stories | `/proyectos/la-pasadita-stories/` | 10 | proyecto: La Pasadita — Stories; estudio: CASTROSO.JPG |
| Identidad visual CASTROSO.JPG | `/proyectos/identidad-castroso/` | 5 | dirección de arte/diseño: Mateo; fotografía/producción audiovisual: Santiel |
| Sistema gráfico editorial | `/proyectos/sistema-editorial/` | 3 | dirección de arte/diseño: Mateo |

### CRM Laravel existente (`Castroso.jpg_web-main`)

- Laravel `13.42.0`, PHP `8.5.12`, entorno local; sin construir un CRM nuevo y sin desplegar el CRM.
- `php artisan test --do-not-cache-result` (con SQLite en memoria): **181 pruebas aprobadas, 915 aserciones, 0 fallos**. La suite cubre autenticación, permisos por rol, 2FA, recuperación de acceso, empleados y respaldos.
- El checksum de `database/database.sqlite` y el número de archivos de respaldo no cambiaron durante la suite. No se modificaron archivos versionados del CRM; no se alteró la cuenta de Santiel ni ninguna cuenta.
- La cuenta de Santiel existe, está activa y tiene rol `admin`; la verificación agregada no muestra 2FA confirmada. Hay 2 cuentas admin activas en total y 0 empleados. No se expuso la base de datos ni datos personales.
- `php artisan castroso:backup --verificar`: **10 respaldos verificados, 0 fallidos**. La carpeta local contiene 10 `.sqlite` y 10 `.sha256`. La tabla `backup_runs` está vacía y `BACKUP_EXTRA_PATH` no está configurado.
- Banderas del CRM: `public_leads.enabled=false`, `public_leads.privacy_approved=false`, `public_leads.owner_id` sin configurar. La API interna responde `503` (`Puente no configurado`) al no haber secreto de servicio configurado; no es una API pública.
- Arranque local verificado sobre el servidor ya activo en `127.0.0.1:8000`: `/login` responde `200`; `/dashboard` y `/cuenta/2fa/configurar` redirigen a `/login` (`302`); `/` redirige a `/dashboard`. Comando documentado: `php artisan serve --host=127.0.0.1 --port=8000`.

### Workflow y Pages

- Run previo `50531304229` inspeccionado: `build` y `deploy` exitosos, solo avisos de deprecación de Node 20; el artefacto servía `3ab89b6`, con 15 HTML, 7 proyectos y 58 medios.
- Run final `50586039747` sobre `8a02ed1`: `build` (21 s) y `deploy` (13 s) con conclusión `success`. El log registra `Build commit verificado: 8a02ed1288bcbcb9e635366ba4e5f53ceeb532a7` y `SHA desplegado verificado: 8a02ed1288bcbcb9e635366ba4e5f53ceeb532a7`. Los únicos avisos son deprecaciones de Node 20/punycode emitidas por las acciones de GitHub.

---

## PUBLICADO

- **URL:** https://castroproh.github.io/castroso-web/
- **Commit de implementación verificado en producción:** `8a02ed1288bcbcb9e635366ba4e5f53ceeb532a7` (run `50586039747`).
- Al cierre del run `50586039747`, `https://castroproh.github.io/castroso-web/build-info.json` devolvía ese mismo `commit`, `html_pages: 15`, `projects: 7`, `media_entries: 58`, y las banderas `contact_endpoints_enabled: false`, `privacy_approved_for_build: false` y `newsletter_enabled: false`.
- Las 13 rutas principales y de proyectos del sitio responden `200`, junto con `sitemap.xml`, `robots.txt`, `servicios/`, `contacto/` y `privacidad/`.
- `/servicios/` publicada contiene 13 servicios, los 3 paquetes (`inicial`, `profesional`, `integral`), los precios propuestos `$1,200`, `$2,400` y `$4,500 MXN/mes`, y la leyenda `precio no confirmado`.
- `/privacidad/` publicada tiene 0 marcadores `[PENDIENTE]`, no contiene formularios, menciona el alojamiento y enlaza a `instagram.com/castroso.jpg`.
- Las URLs públicas de retratos de equipo (`/assets/images/equipo/...`) y de duplicados del carrusel (`* 2.png`) devuelven `404`. Los 7 PNG del carrusel devuelven `200`.
- Este documento se añade en un commit posterior de solo documentación y se despliega con el mismo workflow manual; el contenido del sitio no cambia y el `commit` vigente en `build-info.json` corresponde al nuevo commit de `main`.

---

## PENDIENTE

1. **Confirmación comercial de tarifas:** las tarifas de lanzamiento están publicadas como propuestas con `price_confirmed: false`. Se requiere aprobación comercial escrita para marcarlas como confirmadas o modificarlas.
2. **Autorización escrita de clientes:** no consta en el repositorio ni en `docs/ecosistema` autorización individual escrita de clientes para los cinco proyectos de cliente (La Pasadita, Grizzlies, Los Requintazos, Zilo y La Pasadita — Stories). Se mantienen publicados dentro del alcance expreso del propietario para CASTROSO 1.0; no se afirma autorización de clientes. Si el propietario no cuenta con autorización para alguno, debe pasar a borrador (`published: false`), justificarse y volver a desplegar.
3. **2FA en cuentas reales del CRM:** la funcionalidad está implementada y cubierta por pruebas, pero ninguna cuenta admin local tiene 2FA confirmada. Activarla en la cuenta de Santiel o en otras cuentas requiere autorización explícita del propietario.
4. **Respaldo externo del CRM:** los 10 respaldos locales verifican integridad, pero no hay destino externo configurado (`BACKUP_EXTRA_PATH` vacío) y `backup_runs` no tiene registros. Se recomienda configurar respaldo externo y ejecutar el comando oficial con autorización.
5. **Revisión legal externa:** el aviso de privacidad es veraz sobre el sitio estático y no declara cumplimiento legal; si el propietario requiere una revisión legal formal, queda pendiente fuera de este lanzamiento.

---

## BLOQUEADO

- **Publicación automática en Instagram:** bloqueada por alcance; no hay integración, credenciales ni autorización para publicar automáticamente. Los PNG originales solo se conservaron como activos.
- **Captación pública de datos:** formularios, newsletter, endpoints de contacto, prospectos públicos y analítica no autorizada quedan bloqueados por directiva y por las banderas/validadores del build (`CONTACT_ENDPOINTS_ENABLED=false`, `PUBLIC_LEADS_PRIVACY_APPROVED=false`, `public_leads.enabled=false`).
- **Integración del sitio con el CRM o exposición de su base de datos:** bloqueada y no realizada; el sitio sigue siendo estático y el CRM se verificó solo en local.
- **TRAZA, Vue, PACT y material pedagógico:** fuera de alcance; no se tocaron ni integraron.
- **No se identificó ningún bloqueo técnico pendiente para la publicación estática.** La publicación de CASTROSO 1.0 quedó completada y verificada.

---

## CIERRE 1.0 — IDENTIDAD PÚBLICA, REDISEÑO EDITORIAL Y AUDITORÍAS (21 DIC 2026)

### Rama, PR y estado

| Campo | Valor |
|---|---|
| Rama | `release/castroso-1.0-cierre-final` |
| Base (`main`) | `caf1fbab0c35d02ed3c27498b5f8d41987115791` (misma que la producción verificada en el run `50586316656`) |
| Commit de implementación | `6c46324e9859efd95275d2080722c21cf4fc8e71` (`feat(release): cierre 1.0 con identidad editorial y auditorías`) |
| Pull Request | [#8](https://github.com/castroproh/castroso-web/pull/8) — abierto, no draft, `MERGEABLE`; este documento se añade en un commit posterior de solo documentación |
| CI del PR | Run [50753849444](https://github.com/castroproh/castroso-web/actions/runs/50753849444) sobre `6c46324`: job `build` en `success` (11 s); job `deploy` **skipped**; solo avisos de deprecación de Node 20 |
| Producción | **Sin cambios**: no se hizo merge ni deploy; sigue en `caf1fba` (run `50586316656`); workflow `.github/workflows/deploy.yml` sin modificar |

**Alcance de esta rama:** identidad pública sin nombre personal, inicio editorial con proyectos reales, auditoría de permisos del portafolio, documentación operativa de CRM 2FA/respaldo externo y verificación completa. **No se modificaron** las protecciones del workflow, los formularios/captación, la newsletter, la analítica ni la publicación automática de Instagram; `price_confirmed: false` se mantiene.

### Implementado

- **Retiro del nombre personal del sitio público:** se sustituyó en `data/site.json`, `data/projects.json`, `data/packages.json` y `scripts/build.mjs` (páginas, navegación, topbar, SEO/Open Graph, metadatos y JSON-LD). Los créditos del estudio quedaron como `CASTROSO.JPG`; el crédito de **Santiel** en `identidad-castroso` se conservó. La navegación y etiquetas pasan a **Estudio** (la ruta `/estudio/` se mantiene) y se eliminó «Sobre mí». Los originales se respaldaron antes en `assets-originals/respaldo-2026-12-19-identidad/` con `SHA256SUMS.txt` (carpeta local ignorada por git).
- **Validadores reforzados:** `scripts/check-site.mjs` revisa el texto público de `dist/` contra `\bMateo\b|Castro\s+Hernandez` y prohíbe JSON-LD con `"@type":"Person"`; `scripts/check-pages-export.mjs` incluye el nombre personal en sus patrones prohibidos. El JSON-LD emitido es `Organization` + `WebSite`.
- **Inicio editorial CASTROSO:** nueva portada tipo zine/fotocopia/collage/retícula con portadas reales de La Pasadita y Grizzlies en el hero, manifiesto con folio y capitular, hoja de contacto asimétrica de 4 proyectos, índice de servicios tipo impreso, ficha de estudio, proceso y CTA azul. Se añadió `public/assets/css/editorial.css` (cargado después de `stabilization.css`), sin fuentes, assets ni dependencias nuevas. Se conservaron las 4 tarjetas `project-card[data-project-slug]` y los 7 proyectos publicados.
- **PR #7:** inspeccionado (`OPEN`, no draft, `MERGEABLE`, head `64fc87a964ed09653a0bf7c13e969458041f561a`; solo `stabilization.css` y `scripts/build.mjs`). Sus cambios aplicables se adaptaron manualmente sobre `main` actual, sin cherry-pick. El PR #7 permanece abierto.
- **Correcciones de layout/móvil:** ver «Problemas encontrados y corregidos».
- **Auditorías documentadas:**
  - [Auditoría de permisos del portafolio](docs/cierre-1.0/AUDITORIA_PERMISOS_PORTAFOLIO.md)
  - [CRM — 2FA y respaldo externo (operación)](docs/cierre-1.0/CRM_2FA_Y_RESPALDO_EXTERNO.md)

### Problemas encontrados y corregidos

| Problema | Corrección |
|---|---|
| Nombre personal del propietario visible en créditos, navegación, textos, SEO/Open Graph y JSON-LD (`Person`). | Reemplazo por identidad del estudio `CASTROSO.JPG` y `Organization`/`WebSite`; guardas automáticas en `check-site` y `check-pages-export`. Respaldo previo de fuentes. |
| En móvil (≤390 px), `.skip-link` tenía `bottom: 1rem` junto con `top: -100px`, estirando el enlace fijo ~928 px y cubriendo el lado izquierdo de la página (visible en la captura «antes» de 390 px). | Eliminada la regla `bottom` en `public/assets/css/main.css`; el enlace queda oculto (alto 44 px, `top: -100`, `bottom: -56`) y aparece solo al enfocarse. |
| `/estudio/` rompía su maquetación: la regla heredada `.studio-diptych { display:grid; grid-template-columns:repeat(2,...) }` comprimía `.diptych-grid` en una sola columna y partía el texto palabra por palabra. | Override en `public/assets/css/stabilization.css`: `.studio-diptych { display:block; grid-template-columns:none; }`. |
| El título de estudio (`CASTROSO.JPG.`) desbordaba a 390 px (`scrollWidth` 411 frente a 390). | Regla móvil en `stabilization.css` (`font-size: clamp(2rem, 10.4vw, 3rem)`); verificado sin desborde horizontal en 390 px. |
| El collage del hero tapaba parte del wordmark de La Pasadita. | Ajuste de anchos en `editorial.css` a 56 % / 48 % (base) y proporciones móviles equivalentes; capturas y auditoría actualizadas. |
| Capturas previas con imágenes lazy en blanco (falsos positivos). | El script Playwright recorre cada imagen lazy antes de medir/capturar; auditoría final con 0 imágenes rotas. |
| `vendor/` del CRM local con archivos `compressed,dataless` de macOS que bloqueaban PHP/artisan. | La suite CRM se ejecutó en una copia temporal con `composer install` desde `composer.lock` y SQLite en memoria; no se tocó el CRM original, su base ni sus respaldos. |

### Capturas reales antes / después

Evidencia local (no versionada) en `release-evidence/cierre-1.0/`:

- **Antes** (`antes/`): `inicio-1440.png`, `inicio-1440-hero.png`, `inicio-390.png`, `inicio-390-hero.png` — inicio anterior con tarjetas reales, navegación «Sobre mí», sección «Una persona. Varias disciplinas.» y nombre personal en el hero; en 390 px se aprecia el bug del skip-link.
- **Después** (`despues/`): `inicio-360.png`, `inicio-390.png`, `inicio-430.png`, `inicio-768.png`, `inicio-1024.png`, `inicio-1440.png`, `inicio-390-hero.png`, `inicio-1440-hero.png`, `estudio-390.png`, `estudio-1440.png`, `portafolio-390.png`, `portafolio-1440.png`, `servicios-390.png`, `servicios-1440.png`, `contacto-390.png`, `contacto-1440.png`, `privacidad-390.png`, `privacidad-1440.png`, y `despues/secciones/{manifiesto,portafolio,servicios,estudio,proceso,cta}-1440.png`.
- **Reporte de auditoría:** `release-evidence/cierre-1.0/auditoria-visual-despues.json` (generado `2026-12-21T07:42:05Z`) y `release-evidence/cierre-1.0/auditoria-crm.json`.

La comparación visual confirma: el inicio pasó de una portada tipo CV/personal a una retícula editorial con portadas reales; el nombre personal ya no aparece; en móvil desaparece la franja que cubría el contenido; `/estudio/` muestra su diptico en dos columnas en escritorio y una columna legible en móvil.

### Verificación final (21 dic 2026)

| Comprobación | Resultado |
|---|---|
| `npm ci` | Exit 0; 75 paquetes instalados; 0 vulnerabilidades. |
| `npm run launch:check` | Exit 0; build: 15 HTML y 385 archivos; `check`: 15 HTML, 12 URLs en sitemap, 7 proyectos, 1256 referencias locales, 4 destacados, 50 piezas de galería, 58 medios; `check:integration`: contrato de privacidad correcto; `check:pages`: 15 HTML, 12 URLs, 385 archivos, 13.9 MB, captación pública desactivada, sin PHP/`.env`/bases/secretos. |
| Playwright (Chromium real, preview local) | 6 anchos de inicio (360, 390, 430, 768, 1024, 1440) y 26 vistas de página; 0 problemas de consola, 0 peticiones fallidas, 0 páginas con imágenes rotas, 0 enlaces locales rotos (145 enlaces únicos comprobados), 0 coincidencias de nombre personal, 0 desbordes horizontales; 8/8 imágenes del inicio cargadas, 4 tarjetas de proyecto; skip-link de 44 px oculto (`top: -100`, `bottom: -56`). |
| Escaneo de privacidad/nombre en `dist/` | 0 coincidencias de `Mateo`, `Castro Hernandez` o `Sobre mí`; 0 `Person` en JSON-LD; sin formularios, newsletter, endpoints ni analítica no autorizada (validadores del build). |
| CRM PHPUnit | **181 pruebas aprobadas, 915 aserciones, 0 fallos** (5.7 s), en copia temporal con SQLite en memoria. |
| CRM base real y respaldos | SHA-256 de `database/database.sqlite` sin cambios (`40190d7ed13ad3a70ca441319b29297f9cc503264eebd52ef9310c6363d9db64`); 2 admin activas, 0 con 2FA/secreto/códigos; `backup_runs` 0 filas; 10 respaldos locales + 10 `.sha256` con permisos `0600`, SHA-256 e integridad `ok`; `php artisan castroso:backup --verificar` (en copia temporal) 10 ✓, 0 fallidos; `BACKUP_EXTRA_PATH` vacío. |
| CI del PR #8 | Run `50753849444` sobre `6c46324`: `build` en `success` (11 s), `deploy` skipped; workflow intacto y sin despliegue. |

### Decisiones humanas pendientes

1. **Autorización escrita de los 5 proyectos de cliente** (La Pasadita, Grizzlies, Los Requintazos, Zilo — Movilidad eléctrica, La Pasadita — Stories): no consta en el repositorio. Se mantienen publicados en la rama sin afirmar permiso; ver la auditoría y el criterio de cierre en `docs/cierre-1.0/AUDITORIA_PERMISOS_PORTAFOLIO.md`. Confirmar también el alcance del trabajo de Zilo y los créditos de Santiel; la portada/manual de La Pasadita con otro nombre de autor sigue fuera del sitio.
2. **2FA en las 2 cuentas admin reales:** no se activó en ninguna; el procedimiento está en `docs/cierre-1.0/CRM_2FA_Y_RESPALDO_EXTERNO.md`.
3. **Respaldo externo del CRM:** no se configuró `BACKUP_EXTRA_PATH`; preparar el destino, autorizar la prueba y programar una restauración en entorno aislado según el mismo documento.
4. **Tarifas comerciales:** los 3 paquetes mantienen `price_confirmed: false`; requieren aprobación comercial escrita.
5. **Revisión legal externa** del aviso de privacidad, si el propietario la requiere.
6. **Merge y despliegue a producción:** expresamente fuera de esta fase; el PR #8 queda abierto para revisión y aprobación humana.

---

## CIERRE COMERCIAL — LISTO PARA CLIENTES (21 DIC 2026)

### Estado de la rama y del PR

| Campo | Valor |
|---|---|
| Rama | `release/castroso-1.0-cierre-final` |
| Base (`main`) | `caf1fbab0c35d02ed3c27498b5f8d41987115791` |
| Commit de implementación | `e652ff21415f2bf249f7eb4b43cd13f4724ef6f7` (`feat(release): claridad comercial, CTA y plan de primera semana`) |
| Pull Request | [#8](https://github.com/castroproh/castroso-web/pull/8) — abierto, no draft, `MERGEABLE` |
| CI del PR (commit de implementación) | Run [50760203342](https://github.com/castroproh/castroso-web/actions/runs/50760203342): `build` en `success` (10 s); `deploy` **skipped** |
| Producción | **Sin cambios**: sin merge ni deploy; `.github/workflows/deploy.yml` intacto |

**Alcance de esta fase:** revisión del sitio como cliente, claridad de los 13 servicios, CTAs directos a Instagram, limpieza de copy defensivo, mejoras de accesibilidad/contraste, plan comercial interno de primera semana y propuesta responsable de portafolio. Se conservó el diseño editorial; no se añadieron formularios, newsletter, analítica, canales nuevos ni sistemas de captación. Las tarifas siguen con `price_confirmed: false`.

### Implementado

- **Servicios explicados para vender:** los 13 servicios activos de `data/services.json` incorporan `problem`, `for_who` y `delivers`; `/servicios/` los muestra en un bloque `dl.service-brief` («Problema que resuelve», «Para quién es», «Qué entrega»), conserva «Ver entregables completos» y cambia el CTA a «Cotizar por Instagram». Se actualizaron descripciones y ejemplos para lenguaje de cliente.
- **Contacto directo por Instagram:** `@castroso.jpg` aparece como enlace en la topbar, el header («Escríbeme»), el hero («Cotizar por Instagram» + «Respuesta directa por DM»), las fichas de servicio, la ficha de proyecto («Quiero algo así»), el CTA final y el footer. El aviso de privacidad y la página de contacto siguen siendo el canal informativo, sin formularios.
- **Copy comercial sin frases defensivas:** se reescribieron hero, manifiesto, teaser de estudio, proceso, portafolio, servicios, paquetes, estudio, contacto y notas de imagen de proyectos. Se eliminaron frases como «sin métricas inventadas», «no se presentan clientes» y «sin letras chiquitas»; los validadores bloquean su reaparición.
- **Portafolio más claro:** se simplificaron resúmenes y descripciones de los 7 proyectos y se añadió `aria-hidden` a las iniciales decorativas del diptico de estudio. La galería usa el `alt` de cada pieza como nota de respaldo cuando no hay `gallery_notes`.
- **Accesibilidad y contraste:** se añadieron los tonos de texto `--azul-texto: #5B8CFF` y `--rojo-texto: #F0464F` para etiquetas pequeñas sobre fondos oscuros; los acentos de proyecto usan `color-mix` para mantener contraste AA; se corrigió la etiqueta de la tarjeta de Zilo (texto oscuro sobre pastilla oscura) y se reforzaron grises sobre papel en portada y manifiesto. El texto decorativo con trazo transparente quedó marcado como `aria-hidden`.
- **Validadores:** `scripts/check-site.mjs` y `scripts/check-pages-export.mjs` exigen los campos `problem`/`for_who`/`delivers` y sus etiquetas renderizadas (13 veces cada una), Instagram visible en la portada y ausencia de las frases defensivas bloqueadas.
- **Documentos internos nuevos (fuera de `dist/`):**
  - [Plan comercial — primera semana](docs/cierre-1.0/PLAN_COMERCIAL_PRIMERA_SEMANA.md): 3 servicios vendibles (Presencia Básica $1,200, Presencia con Identidad $2,400, Presencia Completa $4,500 MXN/mes, **propuestas no confirmadas**), qué incluye y qué queda fuera, condiciones sugeridas, 4 plantillas naturales para Instagram y método de prospección local de 7 días.
  - [Propuesta de portafolio responsable](docs/cierre-1.0/PROPUESTA_PORTAFOLIO_RESPONSABLE.md): Opción A recomendada (publicar solo los 2 proyectos internos hasta obtener autorización escrita), Opción B por proyecto, mensaje para pedir permiso y pasos técnicos. **No aplicada**; los 5 proyectos de cliente siguen publicados en esta rama.
- **Auditoría de permisos actualizada:** enlace a la propuesta concreta y constancia de que no se cambió la publicación de ningún proyecto.

### Verificación final (21 dic 2026)

| Comprobación | Resultado |
|---|---|
| `BASE_PATH=/castroso-web/ SITE_URL=https://castroproh.github.io npm run launch:check` | Exit 0; build: 15 HTML y 385 archivos; `check`: 15 HTML, 12 URLs en sitemap, 7 proyectos, 1285 referencias locales, 4 destacados, 50 piezas de galería, 58 medios; `check:integration`: contrato de privacidad correcto; `check:pages`: 15 HTML, 12 URLs, 385 archivos, 13.9 MB, captación pública desactivada, sin PHP/`.env`/bases/secretos. |
| Playwright (Chromium real, preview local) | 15 páginas × 2 anchos (390, 1440) = 30 vistas + 13 rutas × 5 anchos adicionales (320, 360, 430, 768, 1024) = 95 vistas; **0** errores de consola, **0** errores de página, **0** peticiones fallidas, **0** imágenes rotas, **0** enlaces locales/activos rotos (62 enlaces internos y 414 referencias de assets comprobadas), **0** desbordes horizontales, **0** problemas de landmarks/encabezados/alt/ids, **0** formularios, **0** rastreadores, **0** coincidencias de nombre personal. Menú móvil y foco del skip-link verificados; Instagram externo responde `200`. |
| Auditoría de contraste | 7 rutas × 2 anchos (390, 1440): **0** fallos de contraste en texto visible; los únicos elementos con trazo transparente son decorativos y están bajo `aria-hidden`. |
| Privacidad y artefacto | `dist/` no contiene los documentos internos; sin formularios, newsletter, endpoints ni analítica; JSON-LD `Organization`/`WebSite`; `price_confirmed: false` en los 3 paquetes. |
| CRM, cuentas, base y respaldos | Sin cambios en esta fase. SHA-256 de `database/database.sqlite` sigue en `40190d7ed13ad3a70ca441319b29297f9cc503264eebd52ef9310c6363d9db64`; 10 respaldos locales con sus 10 `.sha256` (20 archivos) intactos. |
| Workflow | `.github/workflows/deploy.yml` sin cambios; `deploy` skipped. |

### Decisiones humanas pendientes

1. **Portafolio sin autorización escrita:** aprobar o rechazar la Opción A de [PROPUESTA_PORTAFOLIO_RESPONSABLE.md](docs/cierre-1.0/PROPUESTA_PORTAFOLIO_RESPONSABLE.md). Mientras no se apruebe, los 5 proyectos de cliente siguen publicados en la rama y **no debe hacerse merge/deploy** sin asumir esa decisión.
2. **Tarifas definitivas:** los 3 paquetes siguen en `$1,200 / $2,400 / $4,500 MXN/mes` como propuesta (`price_confirmed: false`). Confirmar precio y forma de cobro (mensual o pago único) antes de cotizar.
3. **Revisión legal externa** del aviso de privacidad, si se requiere.
4. **2FA y respaldo externo del CRM:** siguen pendientes según `docs/cierre-1.0/CRM_2FA_Y_RESPALDO_EXTERNO.md`; no se tocaron en esta fase.
5. **Merge y despliegue:** fuera de alcance; el PR #8 queda abierto para revisión humana.

### Cómo empezar a ofrecer CASTROSO esta semana

1. Revisar y aprobar (o ajustar) los 3 servicios y precios propuestos en [PLAN_COMERCIAL_PRIMERA_SEMANA.md](docs/cierre-1.0/PLAN_COMERCIAL_PRIMERA_SEMANA.md).
2. Armar una lista manual de 30 negocios locales de Culiacán y observar 10 perfiles por día; anotar una necesidad concreta de cada uno.
3. Enviar de 5 a 8 mensajes personalizados al día desde `@castroso.jpg` con las plantillas naturales del plan (sin mensajes masivos ni automatización) y registrar respuestas en una hoja simple.
4. Ante cada interesado, hacer las 5 preguntas de alcance y enviar cotización por escrito en menos de 24 horas, dejando claros entregables, límites, revisiones, precio propuesto y condiciones de pago.
5. Pedir autorización escrita de portafolio a cada cliente que acepte y no publicar su trabajo hasta tenerla.

> Este documento se añade en un commit posterior de solo documentación; el CI del PR se ejecutará de nuevo sobre ese commit. El commit de implementación de esta fase es `e652ff21415f2bf249f7eb4b43cd13f4724ef6f7`.

---

## CIERRE FINAL — PORTAFOLIO RESPONSABLE, PRECIOS CLAROS Y SALIDA A CLIENTES (21 DIC 2026)

### Estado de la rama y del PR

| Campo | Valor |
|---|---|
| Rama | `release/castroso-1.0-cierre-final` |
| Base (`main`) | `caf1fbab0c35d02ed3c27498b5f8d41987115791` |
| Commit de implementación | `2e729fe98fa3756ccb6e829b6922003598aab006` (`feat(release): portafolio responsable y precios separados por modalidad`) |
| Pull Request | [#8](https://github.com/castroproh/castroso-web/pull/8) — abierto, no draft, `MERGEABLE` |
| CI del PR (commit de implementación) | Run [50766967094](https://github.com/castroproh/castroso-web/actions/runs/50766967094): `build` en `success` (22 s); `deploy` **skipped** |
| Producción | **Sin cambios**: sin merge ni deploy; producción sigue en `caf1fbab0c35d02ed3c27498b5f8d41987115791`; `.github/workflows/deploy.yml` intacto |

**Alcance de esta fase:** aplicar la Opción A del portafolio responsable, corregir la incoherencia entre precios mensuales y proyectos de pago único, actualizar la oferta inicial y el material de salida a clientes, y verificar el sitio sin merge ni despliegue. No se modificaron CRM, cuentas, base de datos ni respaldos.

### Implementado

- **Portafolio responsable (Opción A aplicada):**
  - `data/projects.json`: los 5 proyectos de cliente (`la-pasadita`, `grizzlies`, `los-requintazos`, `zilo-movilidad-electrica`, `la-pasadita-stories`) quedaron en borrador (`published: false`, `featured: false`); los 2 proyectos internos (`identidad-castroso`, `sistema-editorial`) quedaron publicados y destacados (`published: true`, `featured: true`). Los datos de cliente se conservan para reactivarlos cuando exista autorización escrita.
  - Se retiraron de `public/` los medios de los 5 proyectos de cliente y el video `public/assets/video/la-pasadita-logo-animacion.mp4`: **330 archivos (13 MB)** movidos —no borrados— a `assets-originals/respaldo-2026-12-21-portafolio-clientes/` (ignorado por Git). Verificación SHA-256: **330/330** archivos idénticos a `HEAD`, sin extras ni faltantes. `public/assets/images/proyectos/` y `public/assets/video/` quedaron vacíos; `public/assets/images/carrusel/` conserva exactamente los 7 PNG validados.
  - `scripts/build.mjs` permite borradores sin exigir sus medios presentes (avisa por cada borrador) y mantiene las validaciones de los proyectos publicados. `scripts/check-site.mjs` exige los 5 borradores sin carpetas, fichas ni referencias en `public/`/`dist/`, los 2 internos destacados, la portada dinámica (`min(4, destacados)` = 2 tarjetas) y ausencia de `assets/images/proyectos/` y `assets/video/` en `dist/`.
  - Copy de portada, portafolio y servicios ajustado para describir la selección como proyectos propios del estudio, sin mencionar clientes. Se conservó el crédito de **Santiel** en `identidad-castroso`.

- **Precios claros y separados por modalidad:**
  - `data/packages.json` ahora separa `projects` (3 proyectos de **pago único**: `inicial` $1,200, `profesional` $2,400, `integral` $4,500 MXN, con etiqueta `... · pago único (propuesta)`, `billing: "pago_unico"`, `price_confirmed: false`, entregables, límites, `timeline` y `payment_terms` 50 % de anticipo / 50 % contra entrega) y `monthly_services` (2 servicios **mensuales**: `contenido-mensual` y `mantenimiento-mensual`, `billing: "mensual"`, `price_label: "Tarifa mensual por confirmar"`, `price_confirmed: false`, `monthly_deliverables` con «Cada mes recibes» y límites). No se inventaron tarifas mensuales numéricas.
  - `scripts/build.mjs` renderiza los grupos «Proyectos de pago único» y «Servicios mensuales», el bloque «Cada mes recibes» y `dl.package-terms` («Revisiones», «Plazo propuesto», «Forma de pago propuesta»); `public/assets/css/main.css` añade estilos para los grupos, la grilla mensual de 2 columnas y los términos.
  - `data/services.json`: `soluciones-pyme.price_note` ahora remite a «los proyectos de pago único y los servicios mensuales propuestos».
  - `scripts/check-site.mjs` y `scripts/check-pages-export.mjs` validan la nueva estructura, las etiquetas de pago único, «Tarifa mensual por confirmar», «Cada mes recibes», «Plazo propuesto», «Forma de pago propuesta» y bloquean tarifas `MXN/mes` y la expresión «paquetes mensuales» en `/servicios/`.
  - `public/assets/images/carrusel/06_PAQUETES.png` se actualizó el 21 dic 2026 para coincidir con `data/packages.json`: **3 proyectos de pago único** (Inicial, Profesional, Integral) y **2 servicios mensuales** (contenido para redes y mantenimiento web), en secciones separadas. Las tarifas de los proyectos se muestran como «pago único · propuesta» y los servicios mensuales como «Tarifa mensual / por confirmar»; la nota final dice «Tarifas propuestas, no confirmadas». No se inventaron entregables ni cantidades: cada línea proviene de `data/packages.json`. Se conservaron las dimensiones (1080×1350), la tipografía, la paleta y la composición editorial del carrusel. El PNG original se respaldó en `assets-originals/carrusel-paquetes/06_PAQUETES-original-2026-12-21.png` (fuera de Git; SHA-256 `a7c18051fadbc2575a039331815f2d8443d75ea76ff68699598efba103fe0d56`); el nuevo archivo tiene SHA-256 `2de0be55de773a37c9106a1ad68a2bf32674f8d6c8ce8fd526b1e9dfbd32b845`. Las otras seis diapositivas se revisaron y no contienen tarifas ni modalidades que contradigan los servicios actuales.

- **Salida a clientes y material interno (fuera de `dist/`):**
  - [Plan comercial — primera semana](docs/cierre-1.0/PLAN_COMERCIAL_PRIMERA_SEMANA.md) reescrito: oferta inicial sencilla y acotada usando servicios existentes (página web sencilla → proyecto «Inicial»; menú digital/catálogo sencillo cotizado por escrito; contenido mensual para redes con tarifa por confirmar), separación pago único vs. mensual, qué recibe el cliente cada mes, entregables/revisiones/plazo/forma de pago, límites claros, presentación breve de CASTROSO, 3 ejemplos legítimos (los 2 proyectos internos y el propio sitio/carrusel 01–07, con la pieza 06 ya alineada a la oferta), priorización de negocios locales (menú digital, contenido para redes, página web sencilla), método de 7 días, plantillas naturales de Instagram y checklist antes de cotizar. No se regalan proyectos completos ni se trabaja sin alcance escrito.
  - [Propuesta de portafolio responsable](docs/cierre-1.0/PROPUESTA_PORTAFOLIO_RESPONSABLE.md) y [Auditoría de permisos del portafolio](docs/cierre-1.0/AUDITORIA_PERMISOS_PORTAFOLIO.md) actualizadas con la Opción A ya aplicada, el detalle del respaldo privado y los pasos para reactivar proyectos solo con autorización escrita archivada.
  - Contacto público único: Instagram `@castroso.jpg`; sin WhatsApp, formularios, newsletter ni analítica.

### Verificación final (21 dic 2026)

| Comprobación | Resultado |
|---|---|
| `BASE_PATH=/castroso-web/ SITE_URL=https://castroproh.github.io npm run launch:check` | Exit 0; build: **10 HTML** y **50 archivos** (33 assets copiados, 5 avisos de borradores); `check`: **10 HTML**, **7 URLs en sitemap**, **2 proyectos**, **520 referencias locales**, **2 destacados**, **8 piezas de galería**, **10 medios**; `check:integration`: contrato de privacidad correcto; `check:pages`: **10 HTML**, **7 URLs**, **50 archivos**, **1.9 MB**, captación pública desactivada, sin PHP/`.env`/bases/secretos. |
| Playwright (Chromium real, preview local, `cierre-final-audit.mjs`) | **20 páginas × 2 anchos (390, 1440) = 60 vistas**; **0** errores de consola, **0** errores de página, **0** peticiones fallidas, **0** imágenes rotas, **0** enlaces locales rotos (15 enlaces internos y 207 referencias de assets comprobadas), **0** desbordes horizontales, **0** problemas de accesibilidad/landmarks/alt/ids, **0** coincidencias de nombre personal, **0** formularios, **0** rastreadores/fugas de privacidad, **0** referencias a clientes. Portada con **2 tarjetas** y **2 piezas vectoriales SVG**; `/servicios/` con **5 tarjetas** (3 proyectos de pago único + 2 servicios mensuales); `/proyectos/` con **2 tarjetas**; **5 rutas** de proyectos de cliente y **7 medios** de prueba de clientes devuelven **404**. **14 capturas** en `release-evidence/cierre-final/` (evidencia local no versionada). Reporte: `auditoria-visual-cierre-final.json` con **0 issues**. |
| Auditoría de contraste (`cierre-final-contrast.cjs`) | **8 rutas × 2 anchos (390, 1440) = 16 vistas**: **0 fallos** de contraste; reporte local `auditoria-contraste-cierre-final.json`. |
| Artefacto `dist/` y privacidad | `dist/proyectos/` contiene solo `index.html`, `identidad-castroso/index.html` y `sistema-editorial/index.html`; sin slugs, páginas ni medios de los 5 clientes; sin `assets/images/proyectos/` ni `assets/video/`; `dist/proyectos/identidad-castroso/index.html` conserva «Santiel» (2 menciones); los 7 PNG del carrusel están presentes, con la pieza 06 actualizada (SHA-256 `2de0be55de773a37c9106a1ad68a2bf32674f8d6c8ce8fd526b1e9dfbd32b845`); documentos internos fuera de `dist/`; `price_confirmed: false`; sin tarifas `MXN/mes` ni «paquetes mensuales» en `/servicios/`. |
| CRM, cuentas, base y respaldos | Sin cambios en esta fase. SHA-256 de `database/database.sqlite`: `40190d7ed13ad3a70ca441319b29297f9cc503264eebd52ef9310c6363d9db64`; 10 respaldos locales con sus 10 `.sha256` (20 archivos) intactos. |
| Workflow y CI | `.github/workflows/deploy.yml` sin cambios; run [50766967094](https://github.com/castroproh/castroso-web/actions/runs/50766967094) del commit `2e729fe` y run [50832872081](https://github.com/castroproh/castroso-web/actions/runs/50832872081) del commit `1763c4a`: `build` success, `deploy` skipped en ambos. |

### Decisiones humanas pendientes

1. **Aprobar el PR #8 y autorizar (o no) merge/despliegue:** la Opción A ya está aplicada en la rama; producción sigue en `caf1fba` hasta aprobación humana. No se hizo merge ni deploy.
2. **Tarifas definitivas:** confirmar las tarifas de los 3 proyectos de pago único ($1,200 / $2,400 / $4,500 MXN, hoy propuestas con `price_confirmed: false`) y de los 2 servicios mensuales (hoy «Tarifa mensual por confirmar»). La diapositiva 06 ya está actualizada y puede usarse para presentar la oferta como propuesta; no debe presentarse como precio aprobado hasta confirmar las tarifas.
3. **Revisión legal externa** del aviso de privacidad, si se requiere.
4. **2FA y respaldo externo del CRM:** siguen pendientes según `docs/cierre-1.0/CRM_2FA_Y_RESPALDO_EXTERNO.md`; no se tocaron en esta fase.
5. **Reactivación de proyectos de cliente:** solo con autorización escrita archivada fuera del repositorio; seguir la Opción B de la propuesta.

### Salida a clientes: próximos pasos

1. Aprobar el PR #8 y las tarifas propuestas (o ajustarlas) antes de cotizar.
2. Ofrecer la oferta inicial acotada: página web sencilla (proyecto «Inicial»), menú digital/catálogo sencillo o contenido mensual para redes; explicar siempre modalidad, entregables, límites, revisiones, plazo y forma de pago.
3. Usar solo los 3 ejemplos legítimos (proyectos internos y sitio propio); no mostrar trabajos de clientes sin autorización escrita.
4. Armar una lista manual de 30 negocios locales de Culiacán, priorizar menú digital, contenido para redes y página web sencilla, y enviar 5–8 mensajes personalizados al día desde `@castroso.jpg` con las plantillas naturales del plan.
5. Registrar respuestas, enviar cotización escrita en menos de 24 horas y pedir autorización escrita de portafolio a cada cliente que acepte.

### Actualización de la diapositiva 06 del carrusel (21 dic 2026)

- **Archivo:** `public/assets/images/carrusel/06_PAQUETES.png` reemplazado por una versión de **1080×1350**, PNG sin canal alfa, alineada con `data/packages.json`.
- **Contenido:** **3 proyectos de pago único** (Inicial, Profesional, Integral) en una sección y **2 servicios mensuales** (contenido para redes y mantenimiento web) en otra; no se mezclan modalidades. Los importes de los proyectos llevan «pago único · propuesta» y los mensuales «Tarifa mensual / por confirmar». La nota final dice «Tarifas propuestas, no confirmadas».
- **Trazabilidad:** el PNG original se conserva en `assets-originals/carrusel-paquetes/06_PAQUETES-original-2026-12-21.png` (ignorado por Git), SHA-256 `a7c18051fadbc2575a039331815f2d8443d75ea76ff68699598efba103fe0d56`; el nuevo archivo tiene SHA-256 `2de0be55de773a37c9106a1ad68a2bf32674f8d6c8ce8fd526b1e9dfbd32b845`.
- **Otras diapositivas:** se revisaron las seis restantes (01–05 y 07). No contienen tarifas, modalidades ni afirmaciones que contradigan los servicios actuales; no se modificaron y sus SHA-256 son idénticos a `HEAD`.
- **Verificación:** `npm run launch:check` en verde (10 HTML, 50 archivos, **1.9 MB**); `dist/assets/images/carrusel/06_PAQUETES.png` es idéntico al archivo público (mismo SHA-256); el carrusel conserva exactamente 7 PNG.
- **Commit:** `1763c4a8ec44915c854d458fdf9b663be7c75686` (`fix(assets): actualizar diapositiva 06 con proyectos y servicios`); CI run [50832872081](https://github.com/castroproh/castroso-web/actions/runs/50832872081): `build` success, `deploy` skipped.
- **Alcance:** sin merge ni deploy; producción sigue en `caf1fbab0c35d02ed3c27498b5f8d41987115791`.

> Este documento se añade en un commit posterior de solo documentación; el CI del PR se ejecutará de nuevo sobre ese commit. Los commits de implementación de esta fase son `2e729fe98fa3756ccb6e829b6922003598aab006` (portafolio y precios) y `1763c4a8ec44915c854d458fdf9b663be7c75686` (diapositiva 06 del carrusel).
