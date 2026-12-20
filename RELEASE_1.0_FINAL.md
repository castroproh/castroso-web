# CASTROSO 1.0 — Documento final de lanzamiento

- **Fecha:** 19 de diciembre de 2026
- **Repositorio:** https://github.com/castroproh/castroso-web
- **Sitio publicado:** https://castroproh.github.io/castroso-web/
- **Commit de implementación verificado:** `8a02ed1288bcbcb9e635366ba4e5f53ceeb532a7` (`release: finalize CASTROSO 1.0 catalog, privacy and Pages checks`)
- **Run de publicación verificado:** [50586039747](https://github.com/castroproh/castroso-web/actions/runs/50586039747) — `build` y `deploy` en `success`.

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
- **Carrusel de Instagram:** se conservan intactos exactamente los 7 PNG originales en `public/assets/images/carrusel/`, sin modificar sus archivos:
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
- Las URLs públicas de retratos de equipo (`/assets/images/equipo/...`) y de duplicados del carrusel (`* 2.png`) devuelven `404`. Los 7 PNG originales del carrusel devuelven `200`.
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
