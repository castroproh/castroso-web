# Auditoría de permisos del portafolio — cierre 1.0

- **Fecha:** 21 de diciembre de 2026
- **Rama:** `release/castroso-1.0-cierre-final` (base `main` en `caf1fbab0c35d02ed3c27498b5f8d41987115791`)
- **Alcance:** revisión documental de `castroso-web` (`data/projects.json`, `docs/` y notas locales de portafolio) y búsqueda de archivos de autorización/consentimiento en el árbol de trabajo local. No sustituye una revisión legal ni verifica contratos, correos o mensajes que no estén en el repositorio.

## Resultado ejecutivo

- El build publica **7 proyectos**: **5 de cliente** y **2 internos**.
- **No se encontró autorización escrita de publicación de los 5 proyectos de cliente** en el repositorio, en `docs/` ni en los archivos locales revisados. Tampoco hay una autorización individual documentada para los créditos.
- Los 5 proyectos de cliente **siguen publicados** (`published: true`) en esta rama. No se despublicó ninguno automáticamente, no se inventó permiso y no se modificaron créditos de clientes en esta fase.
- Los 2 proyectos internos no dependen de permiso de un cliente externo, pero sus créditos deben conservar atribuciones veraces. El crédito de fotografía/producción audiovisual de **Santiel** en `identidad-castroso` se conservó sin cambios.
- **Decisión humana requerida:** confirmar por escrito la autorización de cada proyecto de cliente o decidir su retiro/borrador con justificación. Hasta entonces, el portafolio se mantiene tal como está en el build de esta rama, sin merge ni despliegue a producción.

## Evidencia documental revisada

| Fuente | Hallazgo |
|---|---|
| `docs/ecosistema/README.md` | «No consta autorización de publicación de proyectos de clientes ni de créditos individuales.» |
| `docs/ecosistema/IMPLEMENTATION_ROADMAP.md` | P0: hay 7 proyectos publicados sin autorización individual documentada; el criterio de aceptación pide autorización por proyecto y por crédito. |
| `docs/ecosistema/SECURITY_BOUNDARIES.md` | Riesgo abierto: «Autorización de publicación de proyectos». |
| `data/projects.json` | Los 7 proyectos están `published: true`; los 5 de cliente tienen créditos `proyecto` + `estudio: CASTROSO.JPG`. |
| `INFORME_PORTAFOLIO.md` (nota local de portafolio) | Ya advertía que Zilo requería confirmar el alcance del trabajo y el permiso para mostrar la marca del cliente; también que la portada/manual de La Pasadita traía otro nombre de autor y no se publicó. |
| Búsqueda de archivos `*autoriz*`, `*permiso*`, `*consentimiento*`, `*release*` | Sin documentos de autorización de clientes; solo aparecen documentos operativos del CRM y el documento de release del sitio. |

## Inventario y estado de permisos

| Proyecto (`slug`) | Tipo | Estado en build | Galería | Créditos actuales | Evidencia de autorización | Decisión humana necesaria |
|---|---|---|---:|---|---|---|
| La Pasadita (`la-pasadita`) | Cliente | `published: true`; tarjeta en inicio | 11 | proyecto: La Pasadita; estudio: CASTROSO.JPG | Sin evidencia escrita en el repositorio | Confirmar autorización de publicación de marca, imágenes y créditos con el cliente/propietario |
| Grizzlies (`grizzlies`) | Cliente | `published: true`; tarjeta en inicio | 8 | proyecto: Grizzlies; estudio: CASTROSO.JPG | Sin evidencia escrita en el repositorio | Confirmar autorización de publicación de marca, imágenes y créditos |
| Los Requintazos (`los-requintazos`) | Cliente | `published: true`; tarjeta en inicio | 5 | proyecto: Los Requintazos; estudio: CASTROSO.JPG | Sin evidencia escrita en el repositorio | Confirmar autorización de publicación de marca, imágenes y créditos |
| Zilo — Movilidad eléctrica (`zilo-movilidad-electrica`) | Cliente | `published: true`; tarjeta en inicio | 8 | proyecto: Zilo — Movilidad eléctrica; estudio: CASTROSO.JPG | Sin evidencia escrita; además se debe precisar el alcance del trabajo (fotografía/recorte/retoque) y el permiso de uso de marca | Confirmar autorización y el rol exacto atribuido; si no se confirma, pasar a borrador con justificación |
| La Pasadita — Stories (`la-pasadita-stories`) | Cliente | `published: true`; ficha publicada | 10 | proyecto: La Pasadita — Stories; estudio: CASTROSO.JPG | Sin evidencia escrita en el repositorio | Confirmar autorización de las piezas 9:16, ilustraciones/mockups y créditos |
| Identidad visual CASTROSO.JPG (`identidad-castroso`) | Interno | `published: true`; ficha publicada | 5 | dirección de arte: CASTROSO.JPG; diseño gráfico: CASTROSO.JPG; fotografía: Santiel; producción audiovisual: Santiel | Proyecto propio; créditos de Santiel conservados sin cambios | Verificar que los créditos de Santiel sigan siendo exactos; no se alteraron en esta fase |
| Sistema gráfico editorial (`sistema-editorial`) | Interno | `published: true`; ficha publicada | 3 | dirección de arte: CASTROSO.JPG; diseño gráfico: CASTROSO.JPG | Proyecto propio | Confirmar que la atribución al estudio es la deseada |

> Cada proyecto tiene además su propia imagen de portada. En la página de inicio se muestran 4 tarjetas de proyecto (La Pasadita, Grizzlies, Los Requintazos y Zilo — Movilidad eléctrica); las 7 fichas están publicadas.

## Créditos y nombre del propietario

- En esta fase se retiró el nombre personal del propietario de los créditos y metadatos públicos del sitio; los créditos del estudio quedaron como `CASTROSO.JPG`.
- **Santiel** se mantiene como crédito de `fotografia` y `produccion_audiovisual` en `identidad-castroso`; no se cambió ni se inventó ningún otro autor, colaborador o testimonio.
- No se alteraron los créditos de los proyectos de cliente más allá del reemplazo del nombre personal por el nombre del estudio en los campos que lo contenían.
- La portada/manual de La Pasadita con otro nombre de autor sigue fuera del sitio; si el propietario decide incorporarla, deberá resolverse antes la exactitud de ese crédito.

## Criterio de cierre propuesto

1. Obtener y archivar, en un lugar privado fuera del repositorio público, una autorización escrita por cada uno de los 5 proyectos de cliente, indicando: proyecto, piezas/imágenes cubiertas, uso en portafolio web y redes, vigencia y crédito acordado.
2. Para Zilo, aclarar por escrito el alcance del trabajo y el permiso de uso de la marca del cliente.
3. Si algún proyecto no cuenta con autorización, el propietario debe decidir si pasa a `published: false` en `data/projects.json`; cualquier cambio de ese tipo debe justificarse, validarse con `npm run launch:check` y desplegarse solo con aprobación humana.
4. No modificar créditos ni retirar proyectos de forma automática sin esa decisión.

## Propuesta concreta de cierre

- La propuesta lista para revisar y aprobar está en [PROPUESTA_PORTAFOLIO_RESPONSABLE.md](PROPUESTA_PORTAFOLIO_RESPONSABLE.md) (21 dic 2026).
- **No se aplicó ningún cambio de publicación en esta rama:** los 5 proyectos de cliente siguen `published: true` y los 2 internos siguen publicados; los destacados de portada no se alteraron.
- Cualquier retiro de proyectos o medios debe ir en un commit separado y explícito, solo después de la aprobación del propietario.
