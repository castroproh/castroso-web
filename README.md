# CASTROSO.JPG

Sitio estático del proyecto creativo independiente CASTROSO.JPG. Un generador Node.js crea páginas HTML desde datos JSON y copia los recursos de `public/`; GitHub Pages publica el directorio `dist/`.

## Requisitos

- Node.js 22 o superior.
- npm.

## Instalación, build y preview

```sh
npm ci
BASE_PATH= SITE_URL=http://localhost:3000 npm run build
npm run check
npm run preview
```

Abre `http://localhost:3000/`. Para GitHub Pages como sitio de proyecto:

```sh
npm run build:prod
npm run check
```

El build de producción configura `BASE_PATH=/castroso-web/` y `SITE_URL=https://castroproh.github.io`. `npm run dev` compila y sirve el sitio local; `npm run preview` sirve el `dist/` ya generado.

## Arquitectura

```text
data/
  site.json                 Datos del proyecto, navegación y SEO
  projects.json             Siete proyectos publicados y sus metadatos
  services.json             Catálogo de once servicios activos
scripts/
  build.mjs                 Generador del sitio estático
  check-site.mjs            Comprueba salida, rutas y recursos
  export-instagram-carousel.mjs  Exporta el carrusel a JPEG
public/
  assets/css/main.css
  assets/js/main.js
  assets/fonts/              Sora y JetBrains Mono
  assets/icons/
  assets/images/
  assets/logos/
social/
  carrusel-servicios/        Seis piezas fuente SVG 4:5
  INSTAGRAM_LANZAMIENTO.md   Bio, destacadas, captions y plan de salida
  exports/                   Exportaciones locales, excluidas de Git
.github/workflows/deploy.yml Build y publicación de GitHub Pages
dist/                        Salida generada, ignorada por Git
```

## Proyectos y servicios

El portafolio incluye siete proyectos: identidad CASTROSO.JPG, sistema gráfico editorial, La Pasadita, Grizzlies, Los Requintazos, TRAZA y el sitio CASTROSO.JPG. Los medios y notas de cada ficha describen qué es una pieza original y qué es una portada editorial; no se deben presentar portadas como fotografías o mockups reales.

El catálogo se organiza en tres líneas: desarrollo web, diseño gráfico y edición de contenido. Los importes se cotizan según el alcance; no se publican precios fijos, testimonios ni métricas que no estén aprobados y respaldados.

## Contacto y privacidad

El sitio utiliza contacto directo mediante Instagram: [@castroso.jpg](https://www.instagram.com/castroso.jpg/). No incorpora actualmente formularios de contacto, newsletter, endpoints de captación ni analítica propia. La configuración pública del sitio no debe contener endpoints ni credenciales de esos servicios.

El aviso de privacidad conserva campos pendientes relativos a la identidad y domicilio del responsable, medios de contacto y revisión legal. No considerar el lanzamiento comercial completo ni fusionar el PR a `main` hasta completar esa revisión con información real. No inventar domicilios, correos, responsables, precios ni condiciones comerciales.

## Exportar el carrusel de Instagram

```sh
npm run social:export
```

Genera seis JPEG de 1080 × 1350 px en `social/exports/instagram/`. Revisa visualmente los archivos antes de subirlos. La exportación no publica nada en Instagram.

Consulta [social/INSTAGRAM_LANZAMIENTO.md](social/INSTAGRAM_LANZAMIENTO.md) para la bio sugerida, textos, destacadas, plan de contenidos y respuestas a consultas.

## GitHub Pages y dominio propio

El workflow ejecuta `npm ci`, `npm run build` y `npm run check`. En pull requests a `main` solo valida; el deploy ocurre al actualizar `main` o iniciar el workflow manualmente.

El dominio `castroso.jpg` es opcional. No configures DNS ni una variable `CUSTOM_DOMAIN` hasta registrar el dominio, preparar DNS y configurar GitHub Pages. Sigue [GUIA_DOMINIO_CASTROSO_JPG.md](GUIA_DOMINIO_CASTROSO_JPG.md). No guardes contraseñas, tokens ni datos personales en archivos versionados.
