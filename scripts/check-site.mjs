#!/usr/bin/env node
/**
 * CASTROSO.JPG — Verificación del artefacto estático.
 *
 * Comprueba datos, medios raster/vector, variantes AVIF/WebP, galerías,
 * créditos, páginas generadas, manifiestos de build y referencias locales.
 * No publica nada.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const publicDir = path.join(root, 'public');
const customDomain = String(process.env.CUSTOM_DOMAIN || '').trim().toLowerCase();
const basePath = (process.env.BASE_PATH ?? (customDomain ? '/' : '/castroso-web/')).replace(/\/+$/, '');
const siteUrl = (process.env.SITE_URL ?? (customDomain ? `https://${customDomain}` : 'https://castroproh.github.io')).replace(/\/+$/, '');
const buildBasePath = basePath ? `${basePath}/` : '/';
const expectedHome = `${siteUrl}${basePath}/`;
const errors = [];
const htmlFiles = [];
const urlReferences = [];
const validFits = new Set(['bleed', 'contain']);
const validMediaTypes = new Set(['raster', 'vector']);
const allowedImageExtensions = new Set(['.avif', '.webp', '.jpg', '.jpeg', '.png', '.svg']);

function expect(condition, message) {
    if (!condition) errors.push(message);
}

function relativeToDist(file) {
    return path.relative(dist, file).split(path.sep).join('/');
}

function stripBasePath(urlPath) {
    let clean = String(urlPath || '');
    if (basePath && (clean === basePath || clean.startsWith(`${basePath}/`))) {
        clean = clean.slice(basePath.length);
    }
    return clean.replace(/^\/+/, '');
}

function publicFile(urlPath) {
    return path.join(publicDir, stripBasePath(urlPath));
}

function distFile(urlPath) {
    return path.join(dist, stripBasePath(urlPath));
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function walk(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const file = path.join(directory, entry.name);
        if (entry.isDirectory()) walk(file);
        else {
            if (file.endsWith('.html')) htmlFiles.push(file);
            if (file.endsWith('.css')) {
                const css = fs.readFileSync(file, 'utf8');
                for (const match of css.matchAll(/url\((?:["']?)([^"')]+)(?:["']?)\)/g)) {
                    if (!match[1].startsWith('data:')) urlReferences.push({ source: file, url: match[1] });
                }
            }
        }
    }
}

function readPrefix(file, bytes = 32) {
    const descriptor = fs.openSync(file, 'r');
    try {
        const buffer = Buffer.alloc(bytes);
        const read = fs.readSync(descriptor, buffer, 0, bytes, 0);
        return buffer.subarray(0, read);
    } finally {
        fs.closeSync(descriptor);
    }
}

function checkRasterFile(file, label) {
    if (!fs.existsSync(file)) {
        errors.push(`${label}: falta ${path.relative(root, file)}.`);
        return false;
    }
    const extension = path.extname(file).toLowerCase();
    if (!allowedImageExtensions.has(extension) || extension === '.svg') {
        errors.push(`${label}: extensión raster no permitida (${extension}).`);
        return false;
    }
    const prefix = readPrefix(file, 32);
    let valid = false;
    if (extension === '.avif') {
        valid = prefix.subarray(4, 8).toString('ascii') === 'ftyp'
            && ['avif', 'avis'].includes(prefix.subarray(8, 12).toString('ascii'));
    } else if (extension === '.webp') {
        valid = prefix.subarray(0, 4).toString('ascii') === 'RIFF'
            && prefix.subarray(8, 12).toString('ascii') === 'WEBP';
    } else if (extension === '.jpg' || extension === '.jpeg') {
        valid = prefix[0] === 0xff && prefix[1] === 0xd8 && prefix[2] === 0xff;
    } else if (extension === '.png') {
        valid = prefix.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    }
    expect(valid, `${label}: la firma del archivo no corresponde a ${extension} (${path.relative(root, file)}).`);
    return valid;
}

function checkVectorFile(file, label) {
    if (!fs.existsSync(file)) {
        errors.push(`${label}: falta ${path.relative(root, file)}.`);
        return false;
    }
    if (path.extname(file).toLowerCase() !== '.svg') {
        errors.push(`${label}: se esperaba un SVG y se encontró ${path.extname(file)}.`);
        return false;
    }
    const prefix = readPrefix(file, 4096).toString('utf8');
    const valid = /<svg[\s>]/i.test(prefix);
    expect(valid, `${label}: el SVG no contiene un elemento <svg> (${path.relative(root, file)}).`);
    return valid;
}

function checkImageFile(file, format, label) {
    if (format === 'vector') return checkVectorFile(file, label);
    if (format === 'raster') return checkRasterFile(file, label);
    errors.push(`${label}: formato de imagen no reconocido.`);
    return false;
}

function mediaFormat(src = '') {
    if (/\.svg$/i.test(src)) return 'vector';
    if (/\.(avif|webp|jpe?g|png)$/i.test(src)) return 'raster';
    return 'unknown';
}

function normalizeMedia(item, fallbackAlt = '') {
    if (!item) return null;
    if (typeof item === 'string') {
        return { src: item, alt: fallbackAlt, format: mediaFormat(item), fit: 'contain' };
    }
    if (item.base) {
        const widths = [...new Set((item.widths && item.widths.length ? item.widths : [480, 960, 1600])
            .map(Number)
            .filter(width => Number.isInteger(width) && width > 0))]
            .sort((a, b) => a - b);
        return {
            ...item,
            widths,
            alt: item.alt || fallbackAlt,
            format: 'raster',
            fit: item.fit || 'contain'
        };
    }
    return {
        ...item,
        alt: item.alt || fallbackAlt,
        format: mediaFormat(item.src || ''),
        fit: item.fit || 'contain'
    };
}

function projectCoverMedia(project) {
    if (project.cover_base) {
        return normalizeMedia({
            base: project.cover_base,
            widths: project.cover_widths,
            width: project.cover_width,
            height: project.cover_height,
            alt: project.cover_alt,
            fit: project.cover_fit || project.fit || 'contain'
        });
    }
    return normalizeMedia({
        src: project.cover,
        width: project.cover_width,
        height: project.cover_height,
        alt: project.cover_alt,
        fit: project.cover_fit || project.fit || 'contain'
    });
}

function mediaHref(media) {
    if (!media) return '';
    if (media.base) {
        const widths = (media.widths && media.widths.length ? media.widths : [480, 960, 1600])
            .slice()
            .sort((a, b) => a - b);
        return `${basePath}/${media.base.replace(/^\/+/, '')}-${widths[widths.length - 1]}.webp`
            .replace(/\/+/g, '/');
    }
    return `${basePath}/${String(media.src || '').replace(/^\/+/, '')}`.replace(/\/+/g, '/');
}

function checkMedia(media, label) {
    if (!media) {
        errors.push(`${label}: medio vacío.`);
        return;
    }
    expect(validFits.has(media.fit || 'contain'), `${label}: fit inválido '${media.fit}'.`);
    if (media.base) {
        expect(Array.isArray(media.widths) && media.widths.length >= 2,
            `${label}: una pieza raster debe tener al menos dos anchos.`);
        expect(Number.isFinite(Number(media.width)) && Number(media.width) > 0
            && Number.isFinite(Number(media.height)) && Number(media.height) > 0,
            `${label}: faltan dimensiones raster válidas.`);
        for (const width of media.widths || []) {
            for (const extension of ['avif', 'webp']) {
                checkRasterFile(publicFile(`${media.base}-${width}.${extension}`), `${label} ${width}.${extension}`);
            }
        }
        checkRasterFile(publicFile(mediaHref(media)), `${label} (versión completa)`);
    } else if (media.src) {
        expect(allowedImageExtensions.has(path.extname(media.src).toLowerCase()),
            `${label}: extensión no permitida '${path.extname(media.src)}'.`);
        checkImageFile(publicFile(media.src), media.format, label);
        expect(Number.isFinite(Number(media.width)) || media.format === 'vector',
            `${label}: falta el ancho de la imagen.`);
        expect(Number.isFinite(Number(media.height)) || media.format === 'vector',
            `${label}: falta el alto de la imagen.`);
    } else {
        errors.push(`${label}: no tiene base ni src.`);
    }
    if (media.format !== 'vector') {
        expect(typeof media.alt === 'string' && media.alt.trim().length > 0,
            `${label}: falta el texto alternativo.`);
    }
}

function checkReference(sourceFile, rawUrl) {
    if (!rawUrl || rawUrl.startsWith('#')) return;
    if (/^(?:mailto:|tel:|data:|javascript:)/i.test(rawUrl)) return;

    let url;
    try {
        const sourcePath = `${basePath}/${relativeToDist(sourceFile)}`.replace(/\/+/g, '/');
        const sourceUrl = new URL(sourcePath, 'https://site.invalid');
        url = new URL(rawUrl, sourceUrl);
    } catch {
        errors.push(`${relativeToDist(sourceFile)}: URL inválida '${rawUrl}'.`);
        return;
    }

    if (url.origin !== 'https://site.invalid') return;

    let outputPath = decodeURIComponent(url.pathname);
    if (basePath) {
        if (outputPath !== basePath && !outputPath.startsWith(`${basePath}/`)) {
            errors.push(`${relativeToDist(sourceFile)}: falta BASE_PATH en '${rawUrl}'.`);
            return;
        }
        outputPath = outputPath.slice(basePath.length);
    }

    outputPath = outputPath.replace(/^\/+/, '');
    if (!outputPath || outputPath.endsWith('/')) outputPath += 'index.html';
    const target = path.resolve(dist, outputPath);
    if (!target.startsWith(`${dist}${path.sep}`) || !fs.existsSync(target)) {
        errors.push(`${relativeToDist(sourceFile)}: destino local ausente '${rawUrl}'.`);
    }
}

if (!fs.existsSync(dist) || !fs.statSync(dist).isDirectory()) {
    console.error('No existe dist/. Ejecuta npm run build antes de npm run check.');
    process.exit(1);
}

const projectData = JSON.parse(fs.readFileSync(path.join(root, 'data/projects.json'), 'utf8'));
const servicesData = JSON.parse(fs.readFileSync(path.join(root, 'data/services.json'), 'utf8'));
const packagesData = JSON.parse(fs.readFileSync(path.join(root, 'data/packages.json'), 'utf8'));
const publishedProjects = projectData.projects.filter(project => project.published !== false && project.draft !== true);
const publishedSlugs = new Set(publishedProjects.map(project => project.slug));
const expectedHtml = 8 + publishedProjects.length;

// Estado seguro del portafolio: los 5 proyectos de cliente sin autorización
// escrita verificable permanecen en borrador y sus medios viven fuera de public/.
const draftClientSlugs = ['la-pasadita', 'grizzlies', 'los-requintazos', 'zilo-movilidad-electrica', 'la-pasadita-stories'];
const internalProjectSlugs = ['identidad-castroso', 'sistema-editorial'];
for (const slug of draftClientSlugs) {
    const project = projectData.projects.find(item => item.slug === slug);
    expect(Boolean(project), `projects.json: falta el proyecto en borrador '${slug}'.`);
    if (project) {
        expect(project.published === false, `projects.json: '${slug}' debe permanecer en borrador sin autorización escrita.`);
        expect(project.featured === false, `projects.json: '${slug}' no debe estar destacado mientras esté en borrador.`);
    }
    expect(!publishedSlugs.has(slug), `El proyecto de cliente '${slug}' no debe publicarse sin autorización escrita.`);
    expect(!fs.existsSync(path.join(publicDir, 'assets/images/proyectos', slug)),
        `public/: retirar los medios del proyecto de cliente '${slug}'.`);
    expect(!fs.existsSync(path.join(dist, 'proyectos', slug)),
        `dist/proyectos/: no debe existir la ficha del proyecto de cliente '${slug}'.`);
    expect(!fs.existsSync(path.join(dist, 'assets/images/proyectos', slug)),
        `dist/: no deben publicarse imágenes del proyecto de cliente '${slug}'.`);
}
for (const slug of internalProjectSlugs) {
    const project = projectData.projects.find(item => item.slug === slug);
    expect(Boolean(project) && project.published !== false && project.draft !== true,
        `projects.json: el proyecto interno '${slug}' debe seguir publicado.`);
    expect(Boolean(project) && project.featured === true,
        `projects.json: el proyecto interno '${slug}' debe estar destacado.`);
}
expect(!fs.existsSync(path.join(publicDir, 'assets/video/la-pasadita-logo-animacion.mp4')),
    'public/: retirar el video de La Pasadita.');
expect(!fs.existsSync(path.join(dist, 'assets/video/la-pasadita-logo-animacion.mp4')),
    'dist/: no debe publicarse el video de La Pasadita.');

// macOS puede crear .DS_Store incluso dentro de dist/. No es contenido del
// sitio: se retira antes de validar para que el chequeo sea reproducible.
function removeOSMetadata(directory) {
    if (!fs.existsSync(directory)) return;
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const file = path.join(directory, entry.name);
        if (entry.isDirectory()) removeOSMetadata(file);
        else if (entry.name === '.DS_Store') fs.rmSync(file, { force: true });
    }
}
removeOSMetadata(dist);

walk(dist);

for (const requiredFile of ['404.html', '500.html', 'manifest.json', 'robots.txt', 'sitemap.xml', '.nojekyll', 'assets/js/config.js', 'media-manifest.json', 'build-info.json']) {
    expect(fs.existsSync(path.join(dist, requiredFile)), `Falta dist/${requiredFile}.`);
}
expect(!fs.existsSync(path.join(dist, '.env')), 'No se debe publicar dist/.env.');
expect(!fs.existsSync(path.join(dist, '.DS_Store')), 'No se debe publicar dist/.DS_Store.');

expect(htmlFiles.length === expectedHtml,
    `Se esperaban ${expectedHtml} HTML; se encontraron ${htmlFiles.length}.`);

const seenSlugs = new Set();
for (const project of publishedProjects) {
    const label = project.slug || project.id || 'sin-slug';
    expect(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.slug || ''), `${label}: slug inválido.`);
    expect(!seenSlugs.has(project.slug), `${label}: slug duplicado.`);
    seenSlugs.add(project.slug);
    expect(Number.isInteger(project.year) && project.year >= 2020 && project.year <= new Date().getFullYear() + 1,
        `${label}: año inválido.`);
    if (project.year_label) {
        expect(/^\d{4}(?:—\d{4})?$/.test(project.year_label), `${label}: year_label inválido.`);
    }
    expect(validMediaTypes.has(project.media_type), `${label}: media_type inválido.`);
    expect(validFits.has(project.cover_fit || project.fit || 'contain'), `${label}: fit de portada inválido.`);
    expect(typeof project.context === 'string' && project.context.trim().length >= 40,
        `${label}: contexto ausente o demasiado corto.`);
    expect(Array.isArray(project.deliverables) && project.deliverables.length >= 2,
        `${label}: entregables insuficientes.`);
    expect(project.credits && typeof project.credits === 'object' && Object.keys(project.credits).length > 0,
        `${label}: faltan créditos.`);
    expect(project.credits?.estudio !== 'CASTROSO.JPG'
        || Object.keys(project.credits).every(role => ['proyecto', 'estudio'].includes(role)),
        `${label}: créditos individuales no documentados; usar solo proyecto y estudio.`);
    expect(project.image_label && project.image_note, `${label}: faltan image_label o image_note.`);
    expect(project.meta?.seo_title && project.meta?.seo_description, `${label}: faltan metadatos SEO.`);

    const cover = projectCoverMedia(project);
    checkMedia(cover, `${label} portada`);
    expect(cover?.fit === (project.cover_fit || project.fit || 'contain'),
        `${label}: el fit de la portada no coincide con los datos.`);
    expect(project.media_type === 'vector' ? cover?.format === 'vector' : cover?.format === 'raster',
        `${label}: la portada no coincide con media_type '${project.media_type}'.`);

    if (project.meta?.og_image) {
        expect(fs.existsSync(publicFile(project.meta.og_image)), `${label}: falta la imagen social ${project.meta.og_image}.`);
        checkRasterFile(publicFile(project.meta.og_image), `${label} imagen social`);
    } else {
        errors.push(`${label}: falta meta.og_image.`);
    }

    expect(Array.isArray(project.gallery) && project.gallery.length > 0, `${label}: galería vacía.`);
    if (project.gallery_notes) {
        expect(project.gallery_notes.length === project.gallery.length,
            `${label}: gallery_notes no coincide con la galería.`);
    }
    for (const [index, item] of (project.gallery || []).entries()) {
        const fallback = (project.gallery_notes || [])[index] || `${project.image_label || 'Pieza'} ${index + 1}`;
        const media = normalizeMedia(item, fallback);
        checkMedia(media, `${label} pieza ${index + 1}`);
        expect(project.media_type === 'vector' ? media?.format === 'vector' : media?.format === 'raster',
            `${label} pieza ${index + 1}: el formato no coincide con media_type '${project.media_type}'.`);
    }

    if (project.video) {
        expect(project.video.src?.endsWith('.mp4'), `${label}: el video debe ser MP4.`);
        expect(fs.existsSync(publicFile(project.video.src)), `${label}: falta el video ${project.video.src}.`);
        const prefix = fs.existsSync(publicFile(project.video.src)) ? readPrefix(publicFile(project.video.src), 16) : Buffer.alloc(0);
        expect(prefix.subarray(4, 8).toString('ascii') === 'ftyp', `${label}: la firma del video no es MP4.`);
        expect(fs.existsSync(publicFile(project.video.poster)), `${label}: falta el póster del video.`);
        checkRasterFile(publicFile(project.video.poster), `${label} póster de video`);
        expect(project.video.width > 0 && project.video.height > 0, `${label}: el video no declara dimensiones.`);
        expect(project.video.label && project.video.label.trim().length > 0, `${label}: el video no tiene etiqueta.`);
    }
}

for (const htmlFile of htmlFiles) {
    const html = fs.readFileSync(htmlFile, 'utf8');
    for (const match of html.matchAll(/\b(?:href|src|poster|data-full)=["']([^"']+)["']/g)) {
        urlReferences.push({ source: htmlFile, url: match[1] });
    }
    for (const match of html.matchAll(/\bsrcset=["']([^"']+)["']/g)) {
        for (const candidate of match[1].split(',')) {
            const url = candidate.trim().split(/\s+/)[0];
            if (url) urlReferences.push({ source: htmlFile, url });
        }
    }
}

for (const reference of urlReferences) checkReference(reference.source, reference.url);

const sitemap = fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf8');
const sitemapLocations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
expect(sitemapLocations.length === 5 + publishedProjects.length,
    `El sitemap debe contener ${5 + publishedProjects.length} URLs; contiene ${sitemapLocations.length}.`);
for (const location of sitemapLocations) {
    const url = new URL(location);
    expect(url.origin === new URL(siteUrl).origin, `Origen incorrecto en sitemap: ${location}`);
    expect(!basePath || url.pathname === basePath || url.pathname.startsWith(`${basePath}/`),
        `Falta BASE_PATH en sitemap: ${location}`);
    expect(!url.pathname.endsWith('/privacidad/'),
        `La página /privacidad/ es noindex y no debe aparecer en el sitemap: ${location}`);
    const outputPath = (basePath && url.pathname.startsWith(basePath) ? url.pathname.slice(basePath.length) : url.pathname)
        .replace(/^\/+/, '') || 'index.html';
    expect(fs.existsSync(distFile(outputPath.endsWith('/') ? `${outputPath}index.html` : outputPath)),
        `El sitemap anuncia una URL sin archivo estático: ${location}`);
}

const homeHtml = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const homeCards = [...homeHtml.matchAll(/data-project-slug="([^"]+)"/g)].map(match => match[1]);
const featuredProjects = publishedProjects.filter(project => project.featured).slice(0, 4);
const expectedHomeCards = Math.min(4, publishedProjects.filter(project => project.featured).length);
expect(homeCards.length === expectedHomeCards,
    `La portada debe mostrar ${expectedHomeCards} proyectos destacados; muestra ${homeCards.length}.`);
for (const project of featuredProjects) {
    expect(homeCards.includes(project.slug), `La portada no incluye el destacado '${project.slug}'.`);
}
for (const project of publishedProjects) {
    expect(!homeHtml.includes(`href="${basePath}/proyectos/${project.slug}/"`) || homeCards.includes(project.slug),
        `La portada enlaza un proyecto no destacado '${project.slug}'.`);
}

const archiveHtml = fs.readFileSync(path.join(dist, 'proyectos', 'index.html'), 'utf8');
const archiveCards = [...archiveHtml.matchAll(/data-project-slug="([^"]+)"/g)].map(match => match[1]);
expect(archiveCards.length === publishedProjects.length,
    `El archivo debe mostrar ${publishedProjects.length} proyectos; muestra ${archiveCards.length}.`);
for (const project of publishedProjects) {
    expect(archiveCards.includes(project.slug), `El archivo no incluye '${project.slug}'.`);
}

for (const project of publishedProjects) {
    const html = fs.readFileSync(path.join(dist, 'proyectos', project.slug, 'index.html'), 'utf8');
    const label = project.slug;
    expect(html.includes(`<h1 class="project-title">${escapeHtml(project.title)}</h1>`), `${label}: falta el título.`);
    expect(html.includes(`project-cover--${project.cover_fit || project.fit || 'contain'}`), `${label}: falta la clase de fit de portada.`);
    expect(html.includes(`project-cover--${project.media_type}`), `${label}: falta la clase de tipo de portada.`);
    expect(html.includes('id="contexto"'), `${label}: falta el bloque de contexto.`);
    expect(html.includes(escapeHtml(project.context.slice(0, 40))), `${label}: el contexto no aparece en el HTML.`);
    if (project.deliverables?.length) {
        expect(html.includes('id="entregables"'), `${label}: falta el bloque de entregables.`);
        for (const deliverable of project.deliverables) {
            expect(html.includes(escapeHtml(deliverable)), `${label}: falta el entregable '${deliverable}'.`);
        }
    }
    const galleryCount = (html.match(/class="gallery-item /g) || []).length;
    expect(galleryCount === project.gallery.length,
        `${label}: el HTML muestra ${galleryCount} piezas de ${project.gallery.length}.`);
    const lightboxCount = (html.match(new RegExp(`data-lightbox="${project.slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`, 'g')) || []).length;
    expect(lightboxCount === project.gallery.length, `${label}: faltan enlaces de lightbox.`);
    if (project.media_type === 'raster') {
        expect(html.includes('type="image/avif"'), `${label}: la galería no ofrece AVIF.`);
        expect(html.includes('type="image/webp"') || html.includes('.webp'), `${label}: la galería no ofrece WebP.`);
    } else {
        expect(html.includes('project-cover-badge">Vector<'), `${label}: falta la marca de vector.`);
    }
    for (const [, value] of Object.entries(project.credits)) {
        expect(html.includes(escapeHtml(value)), `${label}: falta el crédito '${value}'.`);
    }
    if (project.video) {
        expect(html.includes('class="case-video"'), `${label}: falta el bloque de video.`);
        expect(html.includes(project.video.src), `${label}: falta la fuente del video.`);
        expect(html.includes(`poster="${basePath}/${project.video.poster.replace(/^\/+/, '')}"`), `${label}: falta el póster del video.`);
    }
    expect(!/\[object Object\]|(?:src|href)="(?:undefined|null)"/.test(html), `${label}: el HTML contiene valores inválidos.`);
}

const runtimeConfigSource = fs.readFileSync(path.join(dist, 'assets/js/config.js'), 'utf8');
const runtimeConfigMatch = runtimeConfigSource.match(/window\.CASTROSO_CONFIG\s*=\s*(\{[\s\S]*\});\s*$/);
expect(Boolean(runtimeConfigMatch), 'assets/js/config.js no contiene una configuración JSON válida.');
if (runtimeConfigMatch) {
    try {
        const runtimeConfig = JSON.parse(runtimeConfigMatch[1]);
        const endpointsAllowed = process.env.PUBLIC_LEADS_PRIVACY_APPROVED === 'true'
            && process.env.CONTACT_ENDPOINTS_ENABLED === 'true';
        expect(runtimeConfig.contactEndpointsEnabled === endpointsAllowed,
            'La bandera de endpoints del bundle no coincide con las dos compuertas del build.');
        expect(runtimeConfig.privacyApprovedForBuild === (process.env.PUBLIC_LEADS_PRIVACY_APPROVED === 'true'),
            'La bandera de privacidad del bundle no coincide con el entorno.');
        if (!endpointsAllowed) {
            expect(!runtimeConfig.formspreeEndpoint && !runtimeConfig.mainLeadsEndpoint,
                'El bundle contiene un endpoint de contacto sin ambas aprobaciones.');
        }
        expect(runtimeConfig.newsletterEnabled === false && runtimeConfig.newsletterEndpoint === '',
            'El newsletter debe permanecer desactivado hasta tener consentimiento secundario independiente.');
    } catch (error) {
        errors.push(`assets/js/config.js no es JSON válido: ${error.message}`);
    }
}

const mediaManifest = JSON.parse(fs.readFileSync(path.join(dist, 'media-manifest.json'), 'utf8'));
expect(mediaManifest.schema === 1, 'media-manifest.json: esquema desconocido.');
expect(Array.isArray(mediaManifest.media), 'media-manifest.json: falta el arreglo media.');
expect(mediaManifest.site_url === siteUrl, 'media-manifest.json: site_url no coincide.');
expect(mediaManifest.base_path === buildBasePath, 'media-manifest.json: base_path no coincide.');
const coverEntries = (mediaManifest.media || []).filter(entry => entry.role === 'cover');
const galleryEntries = (mediaManifest.media || []).filter(entry => entry.role === 'gallery');
const videoEntries = (mediaManifest.media || []).filter(entry => entry.role === 'video');
expect(coverEntries.length === publishedProjects.length, 'media-manifest.json: faltan portadas.');
expect(galleryEntries.length === publishedProjects.reduce((total, project) => total + project.gallery.length, 0),
    'media-manifest.json: el número de piezas de galería no coincide.');
expect(videoEntries.length === publishedProjects.filter(project => project.video).length,
    'media-manifest.json: el número de videos no coincide.');
for (const entry of mediaManifest.media || []) {
    expect(publishedSlugs.has(entry.project), `media-manifest.json: proyecto desconocido '${entry.project}'.`);
    expect(Number(entry.bytes) > 0, `media-manifest.json: '${entry.project}/${entry.role}' no declara bytes.`);
    if (entry.role === 'video') {
        expect(fs.existsSync(publicFile(entry.src)), `media-manifest.json: falta el video ${entry.src}.`);
        expect(fs.existsSync(publicFile(entry.poster)), `media-manifest.json: falta el póster ${entry.poster}.`);
        checkRasterFile(publicFile(entry.poster), `media-manifest ${entry.project} póster`);
    } else if (entry.base) {
        expect(Array.isArray(entry.widths) && entry.widths.length >= 2,
            `media-manifest.json: '${entry.project}/${entry.role}' no declara anchos.`);
        for (const file of entry.files || []) {
            checkRasterFile(publicFile(file), `media-manifest ${entry.project}/${entry.role}`);
        }
        checkReference(path.join(dist, 'media-manifest.json'), entry.full);
    } else if (entry.src) {
        checkImageFile(publicFile(entry.src), entry.format, `media-manifest ${entry.project}/${entry.role}`);
        checkReference(path.join(dist, 'media-manifest.json'), entry.full);
    } else {
        errors.push(`media-manifest.json: '${entry.project}/${entry.role}' no tiene base ni src.`);
    }
}

const buildInfo = JSON.parse(fs.readFileSync(path.join(dist, 'build-info.json'), 'utf8'));
expect(buildInfo.schema === 1, 'build-info.json: esquema desconocido.');
expect(buildInfo.site_url === siteUrl, 'build-info.json: site_url no coincide.');
expect(buildInfo.base_path === buildBasePath, 'build-info.json: base_path no coincide.');
expect(buildInfo.counts?.html_pages === expectedHtml, 'build-info.json: número de páginas incorrecto.');
expect(buildInfo.counts?.projects === publishedProjects.length, 'build-info.json: número de proyectos incorrecto.');
expect(buildInfo.counts?.media_entries === mediaManifest.media.length, 'build-info.json: número de medios incorrecto.');
expect(buildInfo.privacy?.contact_endpoints_enabled === (process.env.PUBLIC_LEADS_PRIVACY_APPROVED === 'true' && process.env.CONTACT_ENDPOINTS_ENABLED === 'true'),
    'build-info.json: la bandera de endpoints no coincide.');
expect(buildInfo.privacy?.privacy_approved_for_build === (process.env.PUBLIC_LEADS_PRIVACY_APPROVED === 'true'),
    'build-info.json: la bandera de privacidad no coincide.');
expect(buildInfo.privacy?.newsletter_enabled === false, 'build-info.json: el newsletter debe estar desactivado.');
expect(Array.isArray(buildInfo.project_slugs) && buildInfo.project_slugs.length === publishedProjects.length,
    'build-info.json: faltan slugs de proyectos.');
expect(!Number.isNaN(Date.parse(buildInfo.generated_at)), 'build-info.json: generated_at inválido.');

const robots = fs.readFileSync(path.join(dist, 'robots.txt'), 'utf8');
const expectedRootPath = basePath ? `${basePath}/` : '/';
expect(robots.includes(`Allow: ${expectedRootPath}`), `robots.txt debe permitir la raíz '${expectedRootPath}'.`);
expect(robots.includes(`${siteUrl}${basePath}/sitemap.xml`), 'robots.txt no apunta al sitemap configurado.');
expect(robots.includes(`Disallow: ${expectedRootPath}privacidad/`), 'robots.txt no excluye la ruta de privacidad.');

// 10. Catálogo comercial: 4 categorías, 13 servicios y 3 paquetes propuestos.
const approvedCategories = ['Desarrollo web', 'Diseño gráfico', 'Contenido digital', 'Soluciones digitales para negocios'];
const activeServices = (servicesData.categories || []).flatMap(category =>
    (category.services || []).filter(service => service.active !== false));
expect((servicesData.categories || []).length === 4,
    `services.json: se esperaban 4 categorías; hay ${(servicesData.categories || []).length}.`);
for (const name of approvedCategories) {
    expect((servicesData.categories || []).some(category => category.name === name),
        `services.json: falta la categoría aprobada '${name}'.`);
}
expect(activeServices.length === 13, `services.json: se esperaban 13 servicios activos; hay ${activeServices.length}.`);
const servicesHtml = fs.readFileSync(path.join(dist, 'servicios/index.html'), 'utf8');
expect((servicesHtml.match(/class="service-chapter"/g) || []).length === 4,
    'servicios/index.html: deben aparecer las 4 categorías.');
const serviceCards = [...servicesHtml.matchAll(/data-service="([^"]+)"/g)].map(match => match[1]);
expect(serviceCards.length === 13, `servicios/index.html: deben aparecer 13 servicios; hay ${serviceCards.length}.`);
for (const service of activeServices) {
    expect(serviceCards.includes(service.id), `servicios/index.html: falta el servicio '${service.id}'.`);
    for (const field of ['problem', 'for_who', 'delivers']) {
        expect(typeof service[field] === 'string' && service[field].trim().length > 0,
            `services.json: '${service.id}' no declara '${field}'.`);
        if (service[field]) {
            expect(servicesHtml.includes(escapeHtml(service[field])),
                `servicios/index.html: falta '${field}' del servicio '${service.id}'.`);
        }
    }
}
expect((servicesHtml.match(/Problema que resuelve/g) || []).length === 13,
    'servicios/index.html: cada servicio debe explicar qué problema resuelve.');
expect((servicesHtml.match(/Para quién es/g) || []).length === 13,
    'servicios/index.html: cada servicio debe indicar para quién es.');
expect((servicesHtml.match(/Qué entrega/g) || []).length === 13,
    'servicios/index.html: cada servicio debe indicar qué entrega.');
expect(homeHtml.includes('instagram.com/castroso.jpg'),
    'index.html: el contacto por Instagram debe ser visible desde la portada.');
const publicHtmlText = htmlFiles.map(file => fs.readFileSync(file, 'utf8')).join('\n');
for (const phrase of [/sin métricas inventadas/i, /no se presentan clientes/i, /sin letras chiquitas/i]) {
    expect(!phrase.test(publicHtmlText), `El sitio publica copy defensivo o genérico: ${phrase}`);
}
expect(packagesData.price_confirmed === false, 'packages.json: price_confirmed debe ser false.');
const projectPackages = packagesData.projects || [];
const monthlyServices = packagesData.monthly_services || [];
expect(projectPackages.length === 3, 'packages.json: deben existir 3 proyectos de pago único.');
expect(monthlyServices.length >= 1, 'packages.json: debe existir al menos un servicio mensual.');
const expectedProjectPrices = {
    inicial: '$1,200 MXN · pago único (propuesta)',
    profesional: '$2,400 MXN · pago único (propuesta)',
    integral: '$4,500 MXN · pago único (propuesta)'
};
expect(servicesHtml.includes('id="paquetes"'), 'servicios/index.html: falta la sección de proyectos y servicios.');
const packageCards = [...servicesHtml.matchAll(/data-package="([^"]+)"/g)].map(match => match[1]);
expect(packageCards.length === 3 + monthlyServices.length,
    `servicios/index.html: deben aparecer ${3 + monthlyServices.length} proyectos/servicios; hay ${packageCards.length}.`);
for (const [id, priceLabel] of Object.entries(expectedProjectPrices)) {
    const pack = projectPackages.find(item => item.id === id);
    expect(Boolean(pack), `packages.json: falta el proyecto '${id}'.`);
    expect(packageCards.includes(id), `servicios/index.html: falta el proyecto '${id}'.`);
    expect(servicesHtml.includes(priceLabel), `servicios/index.html: falta el precio propuesto '${priceLabel}'.`);
    if (pack) {
        expect(pack.billing === 'pago_unico', `packages.json: '${id}' debe declararse de pago único.`);
        expect(pack.price_confirmed === false, `packages.json: '${id}' debe mantener price_confirmed: false.`);
        for (const field of ['purpose', 'revisions', 'timeline', 'payment_terms']) {
            expect(typeof pack[field] === 'string' && pack[field].trim().length > 0,
                `packages.json: '${id}' no declara '${field}'.`);
            if (pack[field]) {
                expect(servicesHtml.includes(escapeHtml(pack[field])),
                    `servicios/index.html: falta '${field}' del proyecto '${id}'.`);
            }
        }
        for (const field of ['deliverables', 'limits', 'exclusions']) {
            for (const item of pack[field] || []) {
                expect(servicesHtml.includes(escapeHtml(item)),
                    `servicios/index.html: falta '${field}' del proyecto '${id}': ${item}`);
            }
        }
    }
}
for (const service of monthlyServices) {
    const label = service.id || 'sin-id';
    expect(packageCards.includes(label), `servicios/index.html: falta el servicio mensual '${label}'.`);
    expect(service.billing === 'mensual', `packages.json: '${label}' debe declararse mensual.`);
    expect(service.price_confirmed === false, `packages.json: '${label}' debe mantener price_confirmed: false.`);
    expect(servicesHtml.includes(escapeHtml(service.price_label)),
        `servicios/index.html: falta la tarifa pendiente de '${label}'.`);
    for (const field of ['purpose', 'revisions', 'timeline', 'payment_terms']) {
        expect(typeof service[field] === 'string' && service[field].trim().length > 0,
            `packages.json: '${label}' no declara '${field}'.`);
        if (service[field]) {
            expect(servicesHtml.includes(escapeHtml(service[field])),
                `servicios/index.html: falta '${field}' del servicio mensual '${label}'.`);
        }
    }
    for (const field of ['monthly_deliverables', 'limits', 'exclusions']) {
        for (const item of service[field] || []) {
            expect(servicesHtml.includes(escapeHtml(item)),
                `servicios/index.html: falta '${field}' del servicio mensual '${label}': ${item}`);
        }
    }
}
expect(/Cada mes recibes/i.test(servicesHtml), 'servicios/index.html: falta aclarar qué recibe el cliente cada mes.');
expect(/Plazo propuesto/i.test(servicesHtml), 'servicios/index.html: falta el plazo propuesto de los proyectos.');
expect(/Forma de pago propuesta/i.test(servicesHtml), 'servicios/index.html: falta la forma de pago propuesta.');
expect(/precio no confirmado/i.test(servicesHtml), 'servicios/index.html: falta la aclaración de precio no confirmado.');
expect(/incluyen diseño y edición/i.test(servicesHtml), 'servicios/index.html: falta aclarar que incluyen diseño y edición.');
expect(/no incluyen administración de cuentas ni publicación automática/i.test(servicesHtml),
    'servicios/index.html: falta aclarar que no incluyen administración de cuentas ni publicación automática.');
expect(!/paquetes mensuales/i.test(servicesHtml),
    'servicios/index.html: no debe presentar proyectos de una sola vez como paquetes mensuales.');
expect(!/\$\d[\d,.]*\s*MXN\/mes/i.test(servicesHtml),
    'servicios/index.html: no debe publicar tarifas mensuales numéricas sin aprobación.');

// 11. Privacidad y contacto: aviso veraz, sin retratos personales ni duplicados del carrusel.
const privacyHtml = fs.readFileSync(path.join(dist, 'privacidad/index.html'), 'utf8');
expect(/no recopila datos personales/i.test(privacyHtml), 'privacidad/index.html: falta la declaración de no recopilación.');
expect(/alojamiento/i.test(privacyHtml) && /registros t[eé]cnicos/i.test(privacyHtml),
    'privacidad/index.html: debe describir el alojamiento y los posibles registros técnicos.');
expect(/instagram\.com\/castroso\.jpg/i.test(privacyHtml), 'privacidad/index.html: falta el canal oficial de Instagram.');
expect(!/wa\.me|api\.whatsapp\.com/i.test(htmlFiles.map(file => fs.readFileSync(file, 'utf8')).join('\n')),
    'El sitio publicado contiene un enlace de WhatsApp no autorizado.');
const publicTextFiles = [
    ...htmlFiles,
    path.join(dist, 'assets/js/config.js'),
    path.join(dist, 'manifest.json'),
    path.join(dist, 'media-manifest.json'),
    path.join(dist, 'build-info.json'),
    path.join(dist, 'sitemap.xml'),
    path.join(dist, 'robots.txt')
].filter(file => fs.existsSync(file));
const publicText = publicTextFiles.map(file => fs.readFileSync(file, 'utf8')).join('\n');
expect(!/\bMateo\b|Castro\s+Hernandez/i.test(publicText),
    'El sitio publicado todavía contiene el nombre personal del propietario.');
expect(!/"@type"\s*:\s*"Person"/.test(publicText),
    'El sitio publicado no debe declarar a una persona como autor u organización.');
expect(!fs.existsSync(path.join(dist, 'assets/images/equipo')),
    'dist/ no debe incluir retratos personales (assets/images/equipo).');
const distFiles = [];
(function collect(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const full = path.join(directory, entry.name);
        if (entry.isDirectory()) collect(full);
        else distFiles.push(path.relative(dist, full).split(path.sep).join('/'));
    }
})(dist);
expect(!distFiles.some(file => /(^|\/)equipo\//.test(file) || /\s2\.(png|jpe?g|webp|avif|mp4)$/i.test(file)),
    'dist/ contiene retratos personales o archivos duplicados con sufijo " 2".');
expect(!distFiles.some(file => file.startsWith('assets/images/proyectos/') || file.startsWith('assets/video/')),
    'dist/ no debe contener medios de los proyectos de cliente en borrador.');
const draftSlugPattern = new RegExp(
    draftClientSlugs.map(slug => slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'),
    'i'
);
for (const file of distFiles) {
    if (!/\.(html|css|js|json|xml|txt|webmanifest|svg)$/i.test(file)) continue;
    const text = fs.readFileSync(path.join(dist, file), 'utf8');
    expect(!draftSlugPattern.test(text),
        `dist/${file}: contiene una referencia a un proyecto de cliente en borrador.`);
}
const carouselDir = path.join(dist, 'assets/images/carrusel');
const expectedCarousel = [
    '01_CASTROSO.png', '02_QUIENES_SOMOS.png', '03_DISENO_GRAFICO.png', '04_DESARROLLO_WEB.png',
    '05_CONTENIDO_DIGITAL.png', '06_PAQUETES.png', '07_CONTACTO.png'
];
expect(fs.existsSync(carouselDir), 'dist/assets/images/carrusel: falta el directorio del carrusel.');
if (fs.existsSync(carouselDir)) {
    const actualCarousel = fs.readdirSync(carouselDir).filter(name => !name.startsWith('.')).sort();
    expect(actualCarousel.length === 7 && expectedCarousel.every(name => actualCarousel.includes(name)),
        `dist/assets/images/carrusel: se esperaban exactamente los 7 PNG originales; hay ${actualCarousel.join(', ')}.`);
}

if (customDomain) {
    const cnamePath = path.join(dist, 'CNAME');
    expect(fs.existsSync(cnamePath), 'Falta dist/CNAME para el dominio personalizado.');
    if (fs.existsSync(cnamePath)) {
        expect(fs.readFileSync(cnamePath, 'utf8').trim() === customDomain, 'El contenido de dist/CNAME no coincide con CUSTOM_DOMAIN.');
    }
} else {
    expect(!fs.existsSync(path.join(dist, 'CNAME')), 'No debe generarse CNAME cuando CUSTOM_DOMAIN está vacío.');
}

if (errors.length) {
    console.error(`Fallaron ${errors.length} verificaciones:`);
    errors.forEach(error => console.error(`- ${error}`));
    process.exit(1);
}

console.log(`Verificación correcta: ${htmlFiles.length} HTML, ${sitemapLocations.length} URLs en sitemap, ${publishedProjects.length} proyectos y ${urlReferences.length} referencias locales.`);
console.log(`Portada: ${homeCards.length} destacados · Galería: ${galleryEntries.length} piezas · Medios: ${mediaManifest.media.length} entradas.`);
