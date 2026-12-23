#!/usr/bin/env node
/**
 * CASTROSO.JPG — Static Site Generator
 * Genera sitio estático compatible con GitHub Pages
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC = path.join(ROOT, 'public');
const DATA = path.join(ROOT, 'data');
const DIST = path.join(ROOT, 'dist');

function normalizeCustomDomain(rawValue) {
    const value = String(rawValue || '').trim().toLowerCase();
    if (!value) return '';
    if (value.includes('://') || value.includes('/') || value.includes(':') || value.includes('?') || value.includes('#')) {
        throw new Error('CUSTOM_DOMAIN debe contener únicamente un hostname, sin protocolo, ruta ni puerto.');
    }
    const url = new URL(`https://${value}`);
    const hostnamePattern = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
    if (url.hostname !== value || !hostnamePattern.test(value)) {
        throw new Error('CUSTOM_DOMAIN no es un hostname válido.');
    }
    return value;
}

function normalizeBasePath(rawValue) {
    const value = String(rawValue ?? '').trim();
    if (value === '') return '';
    if (value.includes('..') || value.includes('?') || value.includes('#')) {
        throw new Error('BASE_PATH contiene segmentos o caracteres no permitidos.');
    }
    const leading = value.startsWith('/') ? value : `/${value}`;
    return `${leading.replace(/\/+$/, '')}/`;
}

function normalizeSiteUrl(rawValue) {
    const parsed = new URL(String(rawValue || ''));
    const isLocalHttp = process.env.NODE_ENV !== 'production' && parsed.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(parsed.hostname);
    if (parsed.protocol !== 'https:' && !isLocalHttp) {
        throw new Error('SITE_URL debe usar HTTPS (HTTP solo está permitido en localhost durante desarrollo).');
    }
    if (parsed.username || parsed.password || parsed.pathname !== '/' || parsed.search || parsed.hash) {
        throw new Error('SITE_URL debe ser un origen HTTPS, sin credenciales, ruta, query ni fragmento.');
    }
    return parsed.origin;
}

function securePublicEndpoint(rawValue, label) {
    const value = String(rawValue || '').trim();
    if (!value) return '';
    const parsed = new URL(value);
    const isLocalHttp = process.env.NODE_ENV !== 'production' && parsed.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(parsed.hostname);
    if (parsed.protocol !== 'https:' && !isLocalHttp) {
        throw new Error(`${label} debe usar HTTPS (HTTP solo está permitido en localhost durante desarrollo).`);
    }
    if (parsed.username || parsed.password || parsed.hash || parsed.search) {
        throw new Error(`${label} no puede contener credenciales, query strings ni fragmentos URL.`);
    }
    return parsed.toString();
}

const CUSTOM_DOMAIN = normalizeCustomDomain(process.env.CUSTOM_DOMAIN);
const BASE_PATH = normalizeBasePath(process.env.BASE_PATH ?? (CUSTOM_DOMAIN ? '/' : '/castroso-web/'));
const SITE_URL = normalizeSiteUrl(process.env.SITE_URL ?? (CUSTOM_DOMAIN ? `https://${CUSTOM_DOMAIN}` : 'https://castroproh.github.io'));

// Los endpoints que transmiten datos personales permanecen desactivados por defecto.
// Para habilitarlos en un build de producción se requieren DOS banderas explícitas:
// consentimiento/revisión legal registrada y activación operacional aprobada.
const privacyApprovedForBuild = process.env.PUBLIC_LEADS_PRIVACY_APPROVED === 'true';
const contactEndpointsEnabled = privacyApprovedForBuild && process.env.CONTACT_ENDPOINTS_ENABLED === 'true';
const formspreeEndpoint = contactEndpointsEnabled
    ? securePublicEndpoint(process.env.FORMSPREE_ENDPOINT, 'FORMSPREE_ENDPOINT')
    : '';
const mainLeadsEndpoint = contactEndpointsEnabled
    ? securePublicEndpoint(process.env.MAIN_LEADS_ENDPOINT, 'MAIN_LEADS_ENDPOINT')
    : '';
// El newsletter implica una finalidad secundaria y no tiene todavía un consentimiento
// independiente en la interfaz: no se inyecta endpoint hasta implementar ese consentimiento.
const newsletterEndpoint = '';

function readJSON(file) {
    return JSON.parse(fs.readFileSync(path.join(DATA, file), 'utf-8'));
}

function writeFile(file, content) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
}

let copiedFileCount = 0;

function copyDir(src, dest) {
    if (!fs.existsSync(src)) return;
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
        if (entry.name === '.DS_Store') continue;
        const srcPath = path.join(src, entry.name);
        const destPath = path.join(dest, entry.name);
        if (entry.isDirectory()) {
            copyDir(srcPath, destPath);
        } else if (entry.isFile()) {
            // copyfile() puede quedarse esperando metadatos extendidos en macOS.
            fs.writeFileSync(destPath, fs.readFileSync(srcPath));
            copiedFileCount += 1;
            if (copiedFileCount % 100 === 0) console.log(`   … ${copiedFileCount} archivos copiados`);
        }
    }
}

function removeOSMetadata(dir) {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const entryPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            removeOSMetadata(entryPath);
        } else if (entry.name === '.DS_Store') {
            fs.rmSync(entryPath, { force: true });
        }
    }
}

function asset(p) {
    const base = BASE_PATH.endsWith('/') ? BASE_PATH.slice(0, -1) : BASE_PATH;
    const clean = p.startsWith('/') ? p : '/' + p;
    return base + clean;
}

function e(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function slugify(str) {
    return String(str)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/[\s_-]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

function pad(num) {
    return String(num).padStart(2, '0');
}

const siteConfig = readJSON('site.json');
const projectsData = readJSON('projects.json');
const servicesData = readJSON('services.json');
const packagesData = readJSON('packages.json');

function isNonEmptyString(value) {
    return typeof value === 'string' && value.trim().length > 0;
}

function isSafePublicPath(value) {
    return isNonEmptyString(value) && value.startsWith('/') && !value.includes('..') && !value.includes('\\');
}

function validateData() {
    const errors = [];
    const warnings = [];
    const requiredProject = ['id', 'slug', 'title', 'category', 'year'];
    const validFits = new Set(['bleed', 'contain']);
    const validMediaTypes = new Set(['raster', 'vector']);

    if (!siteConfig.studio?.name) errors.push('site.json: studio.name falta');
    if (!siteConfig.seo?.title) errors.push('site.json: seo.title falta');
    if (!Array.isArray(projectsData.projects)) errors.push('projects.json: projects no es un array');

    // Team photographs retired per directive: no photo validation performed.

    for (const project of projectsData.projects || []) {
        const label = project.slug || project.id || 'sin-slug';
        const isDraft = project.published === false || project.draft === true;
        for (const field of requiredProject) {
            if (project[field] === undefined || project[field] === '' || project[field] === null) {
                errors.push(`projects.json: '${label}' le falta '${field}'`);
            }
        }
        if (!isNonEmptyString(project.description) && !isNonEmptyString(project.summary)) {
            errors.push(`projects.json: '${label}' no tiene descripción`);
        }
        if (!isNonEmptyString(project.context)) errors.push(`projects.json: '${label}' no tiene contexto`);
        if (!Array.isArray(project.deliverables) || project.deliverables.length === 0) {
            errors.push(`projects.json: '${label}' no tiene entregables`);
        }
        if (!project.credits || typeof project.credits !== 'object' || Object.keys(project.credits).length === 0) {
            errors.push(`projects.json: '${label}' no tiene créditos`);
        }
        if (!validMediaTypes.has(project.media_type)) {
            errors.push(`projects.json: '${label}' declara media_type inválido '${project.media_type}'`);
        }
        const projectFit = project.cover_fit || project.fit || 'contain';
        if (!validFits.has(projectFit)) {
            errors.push(`projects.json: '${label}' usa fit inválido '${projectFit}'`);
        }
        if (!project.cover && !project.cover_base) {
            errors.push(`projects.json: '${label}' no tiene portada`);
        }
        if (!Array.isArray(project.gallery) || project.gallery.length === 0) {
            errors.push(`projects.json: '${label}' no tiene galería`);
        }
        if (project.gallery_notes && project.gallery_notes.length !== (project.gallery || []).length) {
            errors.push(`projects.json: '${label}' gallery_notes no coincide con gallery`);
        }
        if (project.meta?.og_image && !isDraft && !fs.existsSync(path.join(PUBLIC, project.meta.og_image))) {
            errors.push(`projects.json: '${label}' no tiene imagen social: ${project.meta.og_image}`);
        }

        const cover = projectCoverMedia(project);
        const gallery = (project.gallery || []).map((item, index) =>
            normalizeMedia(item, (project.gallery_notes || [])[index] || `${project.image_label || 'Pieza'} ${index + 1}`)
        );
        const mediaItems = [{ role: 'portada', media: cover }, ...gallery.map((media, index) => ({ role: `galería ${index + 1}`, media }))];

        for (const { role, media } of mediaItems) {
            if (!media) {
                errors.push(`projects.json: '${label}' ${role} vacía`);
                continue;
            }
            if (!validFits.has(media.fit || 'contain')) {
                errors.push(`projects.json: '${label}' ${role} usa fit inválido '${media.fit}'`);
            }
            if (media.base) {
                if (!isSafePublicPath(media.base)) {
                    errors.push(`projects.json: '${label}' ${role} tiene una ruta no permitida: ${media.base}`);
                    continue;
                }
                if (!Array.isArray(media.widths) || media.widths.length === 0) {
                    errors.push(`projects.json: '${label}' ${role} no declara widths`);
                }
                if (!isDraft) {
                    for (const width of media.widths || []) {
                        for (const ext of ['avif', 'webp']) {
                            if (!fs.existsSync(path.join(PUBLIC, `${media.base}-${width}.${ext}`))) {
                                errors.push(`projects.json: falta ${media.base}-${width}.${ext}`);
                            }
                        }
                    }
                }
                if (!media.width || !media.height) errors.push(`projects.json: '${label}' ${role} no declara dimensiones`);
            } else if (media.src) {
                if (!isSafePublicPath(media.src)) {
                    errors.push(`projects.json: '${label}' ${role} tiene una ruta no permitida: ${media.src}`);
                } else if (!isDraft && !fs.existsSync(path.join(PUBLIC, media.src))) {
                    errors.push(`projects.json: '${label}' ${role} no existe: ${media.src}`);
                }
            } else {
                errors.push(`projects.json: '${label}' ${role} no tiene base ni src`);
            }
            if (!isNonEmptyString(media.alt) && media.format !== 'vector') {
                warnings.push(`projects.json: '${label}' ${role} no tiene texto alternativo`);
            }
            if (project.media_type === 'vector' && media.format !== 'vector') {
                errors.push(`projects.json: '${label}' ${role} se declara vectorial pero usa un recurso raster`);
            }
            if (project.media_type === 'raster' && media.format === 'vector') {
                errors.push(`projects.json: '${label}' ${role} se declara raster pero usa un SVG`);
            }
        }

        if (project.video) {
            if (!isSafePublicPath(project.video.src)) {
                errors.push(`projects.json: '${label}' video con ruta no permitida: ${project.video.src}`);
            } else if (!isDraft && !fs.existsSync(path.join(PUBLIC, project.video.src))) {
                errors.push(`projects.json: '${label}' video no encontrado: ${project.video.src}`);
            }
            if (!isSafePublicPath(project.video.poster)) {
                errors.push(`projects.json: '${label}' póster de video con ruta no permitida: ${project.video.poster}`);
            } else if (!isDraft && !fs.existsSync(path.join(PUBLIC, project.video.poster))) {
                errors.push(`projects.json: '${label}' póster de video no encontrado: ${project.video.poster}`);
            }
            if (!project.video.width || !project.video.height) errors.push(`projects.json: '${label}' video sin dimensiones`);
            if (!isNonEmptyString(project.video.label)) errors.push(`projects.json: '${label}' video sin etiqueta`);
        }

        if (isDraft) {
            warnings.push(`projects.json: '${label}' marcado como borrador (no se publicará; medios fuera de public/)`);
        }
    }

    const expectedCategories = ['Desarrollo web', 'Diseño gráfico', 'Contenido digital', 'Soluciones digitales para negocios'];
    const categoryNames = (servicesData.categories || []).map(category => category.name);
    if (categoryNames.length !== expectedCategories.length) {
        errors.push(`services.json: se esperaban ${expectedCategories.length} categorías; hay ${categoryNames.length}`);
    }
    for (const expected of expectedCategories) {
        if (!categoryNames.includes(expected)) errors.push(`services.json: falta la categoría aprobada '${expected}'`);
    }

    let serviceCount = 0;
    for (const cat of servicesData.categories || []) {
        if (!cat.id || !cat.name || !cat.description) {
            errors.push(`services.json: categoría '${cat.id || 'sin-id'}' incompleta`);
        }
        const activeServices = (cat.services || []).filter(svc => svc.active !== false);
        if (activeServices.length === 0) {
            errors.push(`services.json: categoría '${cat.id || 'sin-id'}' no tiene servicios activos`);
        }
        for (const svc of activeServices) {
            serviceCount++;
            if (!svc.id || !svc.name || !svc.description) {
                errors.push(`services.json: servicio '${svc.id || 'sin-id'}' le falta nombre o descripción`);
            }
            if (!Array.isArray(svc.includes) || svc.includes.length === 0) {
                errors.push(`services.json: servicio '${svc.id || 'sin-id'}' no declara qué incluye`);
            }
            for (const field of ['problem', 'for_who', 'delivers']) {
                if (!isNonEmptyString(svc[field])) {
                    errors.push(`services.json: servicio '${svc.id || 'sin-id'}' no declara '${field}'`);
                }
            }
            if (!isNonEmptyString(svc.cta_text)) {
                errors.push(`services.json: servicio '${svc.id || 'sin-id'}' no tiene CTA`);
            }
            if (svc.price_confirmed !== false) {
                errors.push(`services.json: servicio '${svc.id || 'sin-id'}' debe mantener price_confirmed: false`);
            }
        }
    }
    if (serviceCount !== 13) errors.push(`services.json: se esperaban 13 servicios activos; hay ${serviceCount}`);

    if (packagesData.price_confirmed !== false) {
        errors.push('packages.json: price_confirmed debe permanecer en false');
    }
    const expectedProjectPrices = { inicial: 1200, profesional: 2400, integral: 4500 };
    const projectPackages = Array.isArray(packagesData.projects) ? packagesData.projects : [];
    const monthlyServices = Array.isArray(packagesData.monthly_services) ? packagesData.monthly_services : [];
    if (projectPackages.length !== 3) errors.push(`packages.json: se esperaban 3 proyectos de pago único; hay ${projectPackages.length}`);
    if (monthlyServices.length === 0) errors.push('packages.json: falta al menos un servicio mensual');
    if (!isNonEmptyString(packagesData.status_note)) errors.push('packages.json: falta status_note');
    for (const [id, price] of Object.entries(expectedProjectPrices)) {
        const pack = projectPackages.find(item => item.id === id);
        if (!pack) {
            errors.push(`packages.json: falta el proyecto '${id}'`);
            continue;
        }
        if (pack.price !== price || pack.price_confirmed !== false || pack.billing !== 'pago_unico') {
            errors.push(`packages.json: '${id}' debe declarar ${price} MXN de pago único con price_confirmed: false`);
        }
        if (!isNonEmptyString(pack.price_label) || !pack.price_label.includes('pago único')) {
            errors.push(`packages.json: '${id}' debe indicar que el cobro es de pago único`);
        }
        for (const field of ['name', 'subtitle', 'price_label', 'purpose', 'revisions', 'timeline', 'payment_terms']) {
            if (!isNonEmptyString(pack[field])) errors.push(`packages.json: '${id}' no declara ${field}`);
        }
        for (const field of ['deliverables', 'limits', 'exclusions']) {
            if (!Array.isArray(pack[field]) || pack[field].length === 0) {
                errors.push(`packages.json: '${id}' no declara ${field}`);
            }
        }
    }
    for (const service of monthlyServices) {
        const label = service.id || 'sin-id';
        if (service.billing !== 'mensual' || service.price_confirmed !== false) {
            errors.push(`packages.json: '${label}' debe declararse mensual con price_confirmed: false`);
        }
        if (!isNonEmptyString(service.price_label) || /\$|\d/.test(service.price_label)) {
            errors.push(`packages.json: '${label}' no debe publicar una tarifa mensual numérica sin aprobar`);
        }
        for (const field of ['id', 'name', 'subtitle', 'price_label', 'purpose', 'revisions', 'timeline', 'payment_terms']) {
            if (!isNonEmptyString(service[field])) errors.push(`packages.json: '${label}' no declara ${field}`);
        }
        for (const field of ['monthly_deliverables', 'limits', 'exclusions']) {
            if (!Array.isArray(service[field]) || service[field].length === 0) {
                errors.push(`packages.json: '${label}' no declara ${field}`);
            }
        }
    }

    if (warnings.length > 0) {
        console.log('\n⚠ Validación de datos:');
        warnings.forEach(w => console.log(`   - ${w}`));
    }
    if (errors.length > 0) {
        console.error('\n✖ Errores de datos:');
        errors.forEach(error => console.error(`   - ${error}`));
        throw new Error(`Los datos tienen ${errors.length} error(es); no se genera un artefacto inválido.`);
    }
    console.log('   ✅ Datos válidos');
}

const publishedProjects = projectsData.projects.filter(p => p.published !== false && p.draft !== true);
const allCategories = [...new Set(publishedProjects.flatMap(p => p.categories || [p.category]))];
const team = siteConfig.team || [];

/* --------------------------------------------------------------------------
   Helpers de presentación
   -------------------------------------------------------------------------- */

function accentFor(category) {
    const c = String(category || '').toLowerCase();
    if (c.includes('foto')) return siteConfig.colors['rojo-intenso'];
    if (c.includes('audio')) return siteConfig.colors['verde-oscuro'];
    return siteConfig.colors['azul-electrico'];
}

function countServices(category) {
    return (category.services || []).filter(service => service.active !== false).length;
}

function studioProfile() {
    return team[0] || {
        name: siteConfig.studio.name,
        roles: [],
        description: siteConfig.studio.description
    };
}

function normalizePath(href) {
    let h = String(href).replace('.php', '');
    if (h !== '/') h = h.replace(/\/+$/, '') + '/';
    return h;
}

/* buildPicture removed: team photographs were retired per directive. */

function mediaFormat(src = '') {
    if (/\.svg$/i.test(src)) return 'vector';
    if (/\.(avif|webp|jpe?g|png)$/i.test(src)) return 'raster';
    return 'unknown';
}

function normalizeMedia(item, fallbackAlt = '') {
    if (!item) return null;
    if (typeof item === 'string') {
        return {
            src: item,
            alt: fallbackAlt,
            format: mediaFormat(item),
            fit: 'contain'
        };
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
    const fallbackAlt = project.cover_alt || `${project.title} — portada`;
    if (project.cover_base) {
        return normalizeMedia({
            base: project.cover_base,
            widths: project.cover_widths,
            width: project.cover_width,
            height: project.cover_height,
            alt: fallbackAlt,
            fit: project.cover_fit || project.fit || 'contain'
        });
    }
    return normalizeMedia({
        src: project.cover,
        width: project.cover_width,
        height: project.cover_height,
        alt: fallbackAlt,
        fit: project.cover_fit || project.fit || 'contain'
    });
}

function mediaHref(media) {
    if (!media) return '';
    if (media.base) {
        const widths = (media.widths && media.widths.length ? media.widths : [480, 960, 1600])
            .slice()
            .sort((a, b) => a - b);
        return asset(`${media.base}-${widths[widths.length - 1]}.webp`);
    }
    return asset(media.src);
}

function mediaPicture(media, options = {}) {
    if (!media) return '';
    const {
        sizes = '100vw',
        className = '',
        imgClass = '',
        loading = 'lazy',
        fetchPriority = '',
        alt = '',
        decoding = 'async'
    } = options;
    const altText = alt || media.alt || '';
    const priority = fetchPriority ? ` fetchpriority="${fetchPriority}"` : '';
    const dimensions = media.width && media.height
        ? ` width="${media.width}" height="${media.height}"`
        : '';
    const pictureClass = className ? ` class="${className}"` : '';
    const imageClass = imgClass ? ` class="${imgClass}"` : '';

    if (media.base) {
        const widths = (media.widths && media.widths.length ? media.widths : [480, 960, 1600])
            .slice()
            .sort((a, b) => a - b);
        const fallback = widths.find(width => width >= 960) || widths[widths.length - 1];
        const srcset = (ext) => widths
            .map(width => `${asset(`${media.base}-${width}.${ext}`)} ${width}w`)
            .join(', ');
        return `<picture${pictureClass}>
            <source type="image/avif" srcset="${srcset('avif')}" sizes="${sizes}">
            <img${imageClass} src="${asset(`${media.base}-${fallback}.webp`)}" srcset="${srcset('webp')}" sizes="${sizes}"${dimensions} alt="${e(altText)}" loading="${loading}" decoding="${decoding}"${priority} data-full="${mediaHref(media)}">
        </picture>`;
    }

    const srcWidth = media.width ? ` width="${media.width}"` : '';
    const srcHeight = media.height ? ` height="${media.height}"` : '';
    return `<img${imageClass} src="${asset(media.src)}"${srcWidth}${srcHeight} alt="${e(altText)}" loading="${loading}" decoding="${decoding}"${priority} data-full="${mediaHref(media)}">`;
}

/* buildTeamPortrait removed: team photographs retired per directive. */

function buildNavigation(currentPath) {
    const current = normalizePath(currentPath);
    return siteConfig.navigation.map((item, index) => {
        const href = normalizePath(item.href);
        return {
            ...item,
            href: asset(href),
            active: href === current,
            index: index + 1
        };
    }).map(item => `
        <li class="nav-item">
            <a href="${item.href}" class="nav-link${item.active ? ' active' : ''}"${item.active ? ' aria-current="page"' : ''}>
                <span class="nav-index" aria-hidden="true">${pad(item.index)}</span>
                <span>${e(item.label)}</span>
            </a>
        </li>
    `).join('');
}

function buildTopbar() {
    const igUrl = siteConfig.studio.instagram;
    return `
<div class="topbar">
    <div class="container topbar-inner">
        <span class="topbar-item">Estudio creativo</span>
        <span class="topbar-item topbar-item--center">${e(siteConfig.studio.location)}</span>
        <a class="topbar-item topbar-item--ig" href="${igUrl}" target="_blank" rel="noopener noreferrer">Instagram @castroso.jpg <span aria-hidden="true">↗</span></a>
    </div>
</div>`;
}

function buildHeader(currentPage = '/') {
    const navItems = buildNavigation(currentPage);
    const logoPath = asset('/assets/logos/Imagotipo/Imagotipo_horizontal_color.svg');
    const igUrl = siteConfig.studio.instagram;

    return `
<header class="site-header" role="banner">
    <div class="container header-inner">
        <a href="${asset('/')}" class="site-logo" aria-label="${e(siteConfig.studio.name)} — Inicio">
            <img src="${logoPath}" alt="${e(siteConfig.studio.name)}" width="180" height="37">
        </a>
        <nav class="main-nav" aria-label="Navegación principal">
            <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="nav-menu" aria-label="Abrir menú">
                <span class="nav-toggle-icon" aria-hidden="true"></span>
            </button>
            <ul id="nav-menu" class="nav-list">
                ${navItems}
                <li class="nav-item nav-item--cta">
                    <a href="${igUrl}" class="btn btn-primary btn-sm" target="_blank" rel="noopener noreferrer" aria-label="Escríbeme por Instagram">Escríbeme <span aria-hidden="true">↗</span></a>
                </li>
            </ul>
        </nav>
    </div>
</header>
`;
}

function buildFooter() {
    const year = new Date().getFullYear();
    const igUrl = siteConfig.studio.instagram;
    const email = siteConfig.studio.email || '';

    return `
<footer class="site-footer" role="contentinfo">
    <div class="container">
        <div class="footer-top">
            <div class="footer-brand">
                <a href="${asset('/')}" class="footer-logo-link" aria-label="${e(siteConfig.studio.name)} — Inicio">
                    <img src="${asset('/assets/logos/Isotipo/Isotipo_color.svg')}" alt="" aria-hidden="true" width="64" height="38" class="footer-logo" loading="lazy">
                </a>
                <p class="footer-tagline">${e(siteConfig.studio.tagline)}</p>
                <p class="footer-desc">${e(siteConfig.studio.description)}</p>
                <address class="footer-location">${e(siteConfig.studio.location)}</address>
            </div>
            <nav class="footer-nav" aria-label="Enlaces del sitio">
                <h2 class="footer-heading">Índice</h2>
                <ul>
                    <li><a href="${asset('/')}">Inicio</a></li>
                    <li><a href="${asset('/proyectos/')}">Portafolio</a></li>
                    <li><a href="${asset('/servicios/')}">Servicios</a></li>
                    <li><a href="${asset('/estudio/')}">Estudio</a></li>
                    <li><a href="${asset('/contacto/')}">Contacto</a></li>
                </ul>
            </nav>
            <nav class="footer-nav" aria-label="Áreas de trabajo">
                <h2 class="footer-heading">Áreas</h2>
                <ul>
                    <li><a href="${asset('/servicios/#desarrollo-web')}">Desarrollo web</a></li>
                    <li><a href="${asset('/servicios/#diseno-grafico')}">Diseño gráfico</a></li>
                    <li><a href="${asset('/servicios/#contenido-digital')}">Contenido digital</a></li>
                    <li><a href="${asset('/servicios/#soluciones-digitales')}">Soluciones digitales para negocios</a></li>
                </ul>
            </nav>
            <div class="footer-contact">
                <h2 class="footer-heading">Contacto</h2>
                <ul>
                    <li><a href="${igUrl}" target="_blank" rel="noopener noreferrer">Instagram <span aria-hidden="true">↗</span></a></li>
                    ${email ? `<li><a href="mailto:${email}">Correo electrónico</a></li>` : ''}
                </ul>
                <a href="${asset('/contacto/')}" class="footer-cta">Iniciar un proyecto <span aria-hidden="true">→</span></a>
                <p class="footer-note">Contacto directo por Instagram: <a href="${igUrl}" target="_blank" rel="noopener noreferrer">@castroso.jpg <span aria-hidden="true">↗</span></a></p>
            </div>
        </div>
        <div class="footer-marquee" aria-hidden="true">
            <div class="footer-marquee-track">
                <span>${e(siteConfig.studio.tagline)}</span><span>${e(siteConfig.studio.tagline)}</span>
                <span>${e(siteConfig.studio.tagline)}</span><span>${e(siteConfig.studio.tagline)}</span>
            </div>
        </div>
        <div class="footer-bottom">
            <p>&copy; ${year} ${e(siteConfig.studio.name)}. Todos los derechos reservados.</p>
            <p class="footer-legal"><a href="${asset('/privacidad/')}">Aviso de privacidad</a></p>
            <a href="#main-content" class="footer-top-link">Volver arriba <span aria-hidden="true">↑</span></a>
        </div>
    </div>
</footer>
`;
}

function buildSEOMeta(page) {
    const title = page.title ? `${e(page.title)} — ${e(siteConfig.studio.name)}` : siteConfig.seo.title;
    const description = page.description || siteConfig.seo.description;
    const url = page.url ? `${SITE_URL}${asset(page.url)}` : SITE_URL;
    const ogImage = page.ogImage ? `${SITE_URL}${asset(page.ogImage)}` : `${SITE_URL}${asset(siteConfig.seo.og_image)}`;
    const type = page.type || 'website';
    const ogAlt = page.ogAlt || `${e(siteConfig.studio.name)} — ${e(siteConfig.studio.tagline)}`;
    const robots = page.robots || 'index,follow';

    let meta = `
    <title>${title}</title>
    <meta name="description" content="${e(description)}">
    <meta name="keywords" content="${e(siteConfig.seo.keywords)}">
    <meta name="author" content="${e(siteConfig.studio.name)}">
    <meta name="robots" content="${robots}">
    <meta name="theme-color" content="${siteConfig.colors['negro-carbon']}">
    <meta name="color-scheme" content="dark light">
    <link rel="canonical" href="${url}">
    <meta property="og:type" content="${type}">
    <meta property="og:url" content="${url}">
    <meta property="og:title" content="${e(page.ogTitle || title)}">
    <meta property="og:description" content="${e(description)}">
    <meta property="og:image" content="${ogImage}">
    <meta property="og:image:alt" content="${ogAlt}">
    <meta property="og:site_name" content="${e(siteConfig.studio.name)}">
    <meta property="og:locale" content="es_MX">
    <meta name="twitter:card" content="${siteConfig.seo.twitter_card}">
    <meta name="twitter:title" content="${e(page.ogTitle || title)}">
    <meta name="twitter:description" content="${e(description)}">
    <meta name="twitter:image" content="${ogImage}">
    <meta name="twitter:image:alt" content="${ogAlt}">`;

    if (page.jsonLd) {
        meta += `\n    <script type="application/ld+json">${JSON.stringify(page.jsonLd, null, 2)}</script>`;
    }

    return meta;
}

function buildSectionHead({ eyebrow, title, link, linkLabel, id }) {
    return `
<header class="section-head">
    <div class="section-head-title">
        <span class="eyebrow">${e(eyebrow)}</span>
        <h2${id ? ` id="${id}"` : ''}>${title}</h2>
    </div>
    ${link ? `<a class="link-arrow" href="${link}">${e(linkLabel || 'Ver más')} <span aria-hidden="true">→</span></a>` : ''}
</header>`;
}

function buildProjectCard(project, index = 0, variant = 'archive') {
    const href = asset(`/proyectos/${project.slug}/`);
    const cover = projectCoverMedia(project);
    const categories = (project.categories || [project.category]).join(' · ');
    const accent = project.accent || accentFor(project.category);
    const fit = cover?.fit || project.fit || 'contain';
    const fitClass = fit === 'bleed' ? ' project-card--bleed' : ' project-card--contain';
    const mediaClass = project.media_type === 'vector' ? ' project-card--vector' : ' project-card--raster';
    const layoutClass = project.layout ? ` project-card--layout-${slugify(project.layout)}` : '';
    const summary = project.summary || project.description;

    return `
<article class="project-card project-card--${variant}${fitClass}${mediaClass}${layoutClass}" data-category="${e(project.category)}" data-project-slug="${e(project.slug)}" style="--accent:${accent}">
    <a href="${href}" class="project-card-link">
        <div class="project-card-media">
            ${mediaPicture(cover, {
                sizes: variant === 'feature' ? '(max-width: 860px) 100vw, 46vw' : '(max-width: 680px) 100vw, (max-width: 1100px) 50vw, 33vw',
                alt: project.cover_alt || `${project.title} — ${project.image_label || 'portada'}`,
                imgClass: 'project-card-image'
            })}
            <span class="project-card-index" aria-hidden="true">${pad(index + 1)}</span>
            <span class="project-card-tag">${e(project.category)}</span>
        </div>
        <div class="project-card-body">
            <div class="project-card-top">
                <span>${e(categories)}</span>
                <span>${e(String(project.year_label || project.year))}</span>
            </div>
            <h3 class="project-card-title">${e(project.title)}</h3>
            <p class="project-card-summary">${e(summary)}</p>
            <span class="project-card-cta">Ver caso <span aria-hidden="true">↗</span></span>
        </div>
    </a>
</article>
`;
}

function buildProjectFilters() {
    const cats = ['Todas', ...allCategories];
    return cats.map((cat, i) => `
        <button class="filter-btn${i === 0 ? ' active' : ''}" data-filter="${i === 0 ? 'all' : slugify(cat)}" aria-pressed="${i === 0 ? 'true' : 'false'}">
            ${e(cat)}
        </button>
    `).join('');
}

function buildProjectJSONLD(project) {
    return {
        "@context": "https://schema.org",
        "@type": "CreativeWork",
        "name": project.title,
        "description": project.description,
        "image": `${SITE_URL}${asset(project.meta?.og_image || project.cover)}`,
        ...(project.year ? { "datePublished": String(project.year) } : {}),
        "creator": {
            "@type": "Organization",
            "name": siteConfig.studio.name,
            "url": `${SITE_URL}${asset('/')}`
        },
        "genre": project.categories || [project.category],
        "url": `${SITE_URL}${asset('/proyectos/' + project.slug + '/')}`
    };
}

function buildOrganizationJSONLD() {
    return {
        "@context": "https://schema.org",
        "@type": "Organization",
        "name": siteConfig.studio.name,
        "url": `${SITE_URL}${asset('/')}`,
        "logo": `${SITE_URL}${asset('/assets/logos/Imagotipo/Imagotipo_horizontal_color.svg')}`,
        "image": `${SITE_URL}${asset('/assets/images/og-default.jpg')}`,
        "sameAs": [siteConfig.studio.instagram].filter(Boolean),
        "address": {
            "@type": "PostalAddress",
            "addressLocality": "Culiacán",
            "addressRegion": "Sinaloa",
            "addressCountry": "MX"
        },
        "description": siteConfig.studio.description,
        "knowsAbout": [
            "Desarrollo web",
            "HTML",
            "CSS",
            "JavaScript",
            "Vue 3",
            "TypeScript",
            "Python",
            "Diseño gráfico",
            "Identidad visual",
            "Contenido digital"
        ]
    };
}

function buildWebSiteJSONLD() {
    return {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "name": siteConfig.studio.name,
        "url": `${SITE_URL}${asset('/')}`,
        "inLanguage": "es-MX"
    };
}

const baseTemplate = (pageContent, pageMeta) => `<!DOCTYPE html>
<html lang="es-MX">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    ${buildSEOMeta(pageMeta)}
    <link rel="preload" as="font" type="font/woff2" crossorigin href="${asset('/assets/fonts/Sora-VariableFont_wght.woff2')}">
    <link rel="preload" as="font" type="font/woff2" crossorigin href="${asset('/assets/fonts/JetBrainsMono-VariableFont_wght.woff2')}">
    <link rel="stylesheet" href="${asset('/assets/css/main.css')}">
    <link rel="stylesheet" href="${asset('/assets/css/stabilization.css')}">
    <link rel="stylesheet" href="${asset('/assets/css/editorial.css')}">
    <link rel="icon" type="image/svg+xml" href="${asset('/assets/icons/favicon.svg')}">
    <link rel="icon" type="image/png" sizes="32x32" href="${asset('/assets/icons/favicon-32.png')}">
    <link rel="icon" type="image/png" sizes="16x16" href="${asset('/assets/icons/favicon-16.png')}">
    <link rel="apple-touch-icon" href="${asset('/assets/icons/apple-touch-icon.png')}">
    <link rel="manifest" href="${asset('/manifest.json')}">
</head>
<body class="${pageMeta.bodyClass || ''}">
    <a class="skip-link" href="#main-content">Saltar al contenido</a>
    ${buildTopbar()}
    ${buildHeader(pageMeta.currentPage || '/')}
    <main id="main-content">
        ${pageContent}
    </main>
    ${buildFooter()}
    <script src="${asset('/assets/js/config.js')}"></script>
    <script src="${asset('/assets/js/main.js')}" defer></script>
</body>
</html>`;

function countArtifactFiles(directory) {
    let count = 0;
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const full = path.join(directory, entry.name);
        if (entry.isDirectory()) count += countArtifactFiles(full);
        else if (entry.isFile()) count += 1;
    }
    return count;
}

function collectMediaManifest() {
    const media = [];
    for (const project of publishedProjects) {
        const addMedia = (role, rawMedia, index = null) => {
            const normalized = normalizeMedia(rawMedia, `${project.title} — ${role}`);
            if (!normalized) return;
            const entry = {
                project: project.slug,
                role,
                format: normalized.format,
                fit: normalized.fit || 'contain',
                width: normalized.width || null,
                height: normalized.height || null,
                full: mediaHref(normalized)
            };
            if (index !== null) entry.index = index;
            if (normalized.base) {
                entry.base = normalized.base;
                entry.widths = normalized.widths;
                entry.files = (normalized.widths || []).flatMap(width =>
                    ['avif', 'webp'].map(ext => `${normalized.base}-${width}.${ext}`)
                );
                entry.bytes = entry.files.reduce((total, file) =>
                    total + (fs.existsSync(path.join(PUBLIC, file)) ? fs.statSync(path.join(PUBLIC, file)).size : 0), 0);
            } else {
                entry.src = normalized.src;
                entry.bytes = fs.existsSync(path.join(PUBLIC, normalized.src))
                    ? fs.statSync(path.join(PUBLIC, normalized.src)).size
                    : 0;
            }
            media.push(entry);
        };

        addMedia('cover', projectCoverMedia(project));
        (project.gallery || []).forEach((item, index) => {
            const fallbackNote = (project.gallery_notes || [])[index]
                || `${project.image_label || 'Pieza'} ${index + 1}`;
            addMedia('gallery', normalizeMedia(item, fallbackNote), index + 1);
        });
        if (project.video) {
            media.push({
                project: project.slug,
                role: 'video',
                format: 'video',
                fit: 'contain',
                src: project.video.src,
                poster: project.video.poster,
                width: project.video.width || null,
                height: project.video.height || null,
                bytes: [project.video.src, project.video.poster].reduce((total, file) =>
                    total + (fs.existsSync(path.join(PUBLIC, file)) ? fs.statSync(path.join(PUBLIC, file)).size : 0), 0)
            });
        }
    }

    return {
        schema: 1,
        generated_at: new Date().toISOString(),
        site_url: SITE_URL,
        base_path: BASE_PATH,
        media
    };
}

function writeBuildInfo(mediaManifest, pageCount) {
    const packageVersion = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
    const info = {
        schema: 1,
        generator: 'castroso-static',
        version: packageVersion,
        generated_at: new Date().toISOString(),
        site_url: SITE_URL,
        base_path: BASE_PATH,
        node: process.version,
        counts: {
            html_pages: pageCount,
            projects: publishedProjects.length,
            media_entries: mediaManifest.media.length
        },
        privacy: {
            contact_endpoints_enabled: contactEndpointsEnabled,
            privacy_approved_for_build: privacyApprovedForBuild,
            newsletter_enabled: false
        },
        project_slugs: publishedProjects.map(project => project.slug),
        ...(process.env.GITHUB_SHA ? { commit: process.env.GITHUB_SHA } : {})
    };
    writeFile(path.join(DIST, 'build-info.json'), `${JSON.stringify(info, null, 2)}\n`);
    return info;
}

function verifyArtifact(pageFiles) {
    const missing = pageFiles.filter(file => !fs.existsSync(path.join(DIST, file)));
    if (missing.length > 0) {
        throw new Error(`El artefacto no contiene las páginas esperadas: ${missing.join(', ')}`);
    }
    for (const file of pageFiles) {
        const html = fs.readFileSync(path.join(DIST, file), 'utf8');
        if (/\[object Object\]|(?:src|href)="(?:undefined|null)"/.test(html)) {
            throw new Error(`El HTML generado contiene valores inválidos: ${file}`);
        }
    }
    return countArtifactFiles(DIST);
}

async function build() {
    const buildStarted = Date.now();
    const stage = (number, label) => console.log(`\n▸ [${number}/7] ${label}`);
    console.log('🏗️  Iniciando build de CASTROSO.JPG...');
    console.log(`   BASE_PATH: "${BASE_PATH}"`);
    console.log(`   SITE_URL: "${SITE_URL}"`);

    stage(1, 'Validando datos y medios');
    validateData();

    stage(2, 'Limpiando dist/ y copiando assets públicos');
    if (fs.existsSync(DIST)) {
        fs.rmSync(DIST, { recursive: true });
    }
    fs.mkdirSync(DIST, { recursive: true });

    copiedFileCount = 0;
    copyDir(PUBLIC, DIST);
    console.log(`   ${copiedFileCount} archivos copiados`);

    stage(3, 'Generando configuración del navegador y manifiesto PWA');

    const clientConfig = {
        basePath: BASE_PATH,
        siteUrl: SITE_URL,
        formspreeEndpoint,
        mainLeadsEndpoint,
        newsletterEndpoint,
        contactEndpointsEnabled,
        privacyApprovedForBuild,
        newsletterEnabled: false,
        serviceCategories: Object.fromEntries(servicesData.categories.flatMap(category =>
            category.services.map(service => [service.id, category.name])
        )),
        studio: siteConfig.studio,
    };
    const configJs = `window.CASTROSO_CONFIG = ${JSON.stringify(clientConfig)};\n`;
    writeFile(path.join(DIST, 'assets/js/config.js'), configJs);

    const manifest = {
        name: siteConfig.studio.name,
        short_name: 'CASTROSO.JPG',
        description: siteConfig.seo.description,
        start_url: asset('/'),
        display: 'standalone',
        background_color: siteConfig.colors['blanco-papel'],
        theme_color: siteConfig.colors['negro-carbon'],
        icons: [
            { src: asset('/assets/icons/favicon-192.png'), sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
            { src: asset('/assets/icons/favicon-512.png'), sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
        ]
    };
    writeFile(path.join(DIST, 'manifest.json'), JSON.stringify(manifest, null, 2));

    const pages = [
        {
            file: 'index.html',
            currentPage: '/',
            title: '',
            description: '',
            url: '/',
            ogImage: siteConfig.seo.og_image,
            bodyClass: 'page-home',
            jsonLd: [buildOrganizationJSONLD(), buildWebSiteJSONLD()],
            content: buildHomePage()
        },
        {
            file: 'proyectos/index.html',
            currentPage: '/proyectos/',
            title: 'Portafolio',
            description: 'Portafolio de CASTROSO.JPG: desarrollo web, diseño gráfico, identidad visual y proyectos digitales documentados desde Culiacán, Sinaloa.',
            url: '/proyectos/',
            ogImage: siteConfig.seo.og_image,
            bodyClass: 'page-projects',
            jsonLd: [buildOrganizationJSONLD()],
            content: buildProyectosPage()
        },
        {
            file: 'servicios/index.html',
            currentPage: '/servicios/',
            title: 'Servicios',
            description: 'Servicios de desarrollo web, diseño gráfico, contenido digital y soluciones digitales para negocios. Estudio independiente CASTROSO.JPG desde Culiacán, Sinaloa.',
            url: '/servicios/',
            ogImage: siteConfig.seo.og_image,
            bodyClass: 'page-services',
            jsonLd: [buildOrganizationJSONLD()],
            content: buildServiciosPage()
        },
        {
            file: 'estudio/index.html',
            currentPage: '/estudio/',
            title: 'Estudio',
            description: 'Conoce CASTROSO.JPG: estudio creativo independiente en Culiacán, Sinaloa. Desarrollo web, diseño gráfico, capacidades, método de trabajo y proyectos demostrables.',
            url: '/estudio/',
            ogImage: siteConfig.seo.og_image,
            bodyClass: 'page-studio',
            jsonLd: [buildOrganizationJSONLD()],
            content: buildEstudioPage()
        },
        {
            file: 'contacto/index.html',
            currentPage: '/contacto/',
            title: 'Contacto',
            description: 'Contacta con CASTROSO.JPG por Instagram para conversar sobre desarrollo web, diseño gráfico, contenido digital o soluciones digitales.',
            url: '/contacto/',
            ogImage: siteConfig.seo.og_image,
            bodyClass: 'page-contact',
            jsonLd: [buildOrganizationJSONLD()],
            content: buildContactoPage()
        },
        {
            file: 'privacidad/index.html',
            currentPage: '/privacidad/',
            title: 'Privacidad',
            description: 'CASTROSO.JPG es un portafolio estático sin formularios, newsletter ni analítica. No recopila datos personales.',
            url: '/privacidad/',
            ogImage: siteConfig.seo.og_image,
            bodyClass: 'page-legal',
            robots: 'noindex,follow',
            jsonLd: [buildOrganizationJSONLD()],
            content: buildPrivacidadPage()
        },
        {
            file: '404.html',
            currentPage: '/404.html',
            title: 'Página no encontrada',
            description: 'La página que buscas no existe o ha sido movida.',
            url: '/404.html',
            ogImage: siteConfig.seo.og_image,
            bodyClass: 'page-error',
            robots: 'noindex,follow',
            jsonLd: [buildOrganizationJSONLD()],
            content: build404Page()
        },
        {
            file: '500.html',
            currentPage: '/500.html',
            title: 'Error del servidor',
            description: 'Ha ocurrido un error inesperado en el servidor.',
            url: '/500.html',
            ogImage: siteConfig.seo.og_image,
            bodyClass: 'page-error',
            robots: 'noindex,follow',
            jsonLd: [buildOrganizationJSONLD()],
            content: build500Page()
        }
    ];

    for (const page of pages) {
        const html = baseTemplate(page.content, page);
        writeFile(path.join(DIST, page.file), html);
        console.log(`   ✅ ${page.file}`);
    }

    stage(4, 'Generando fichas de proyecto');
    for (const project of publishedProjects) {
        const projectPage = {
            file: `proyectos/${project.slug}/index.html`,
            currentPage: `/proyectos/${project.slug}/`,
            title: project.title,
            description: project.meta?.seo_description || project.description,
            url: `/proyectos/${project.slug}/`,
            ogImage: project.meta?.og_image || project.cover,
            ogAlt: `${project.title} — ${siteConfig.studio.name}`,
            bodyClass: 'page-project',
            type: 'article',
            jsonLd: [buildOrganizationJSONLD(), buildProjectJSONLD(project)],
            content: buildProyectoPage(project)
        };
        const html = baseTemplate(projectPage.content, projectPage);
        writeFile(path.join(DIST, projectPage.file), html);
        console.log(`   ✅ proyectos/${project.slug}/index.html`);
    }

    stage(5, 'Generando sitemap, robots y archivos de publicación');
    generateSitemap();
    generateRobots();
    writeFile(path.join(DIST, '.nojekyll'), '');

    if (CUSTOM_DOMAIN) {
        writeFile(path.join(DIST, 'CNAME'), `${CUSTOM_DOMAIN}\n`);
    }

    stage(6, 'Generando manifiestos de medios y build');
    const mediaManifest = collectMediaManifest();
    writeFile(path.join(DIST, 'media-manifest.json'), `${JSON.stringify(mediaManifest, null, 2)}\n`);
    writeBuildInfo(mediaManifest, pages.length + publishedProjects.length);

    stage(7, 'Verificando el artefacto final');
    const pageFiles = [
        ...pages.map(page => page.file),
        ...publishedProjects.map(project => `proyectos/${project.slug}/index.html`)
    ];
    const artifactFiles = verifyArtifact(pageFiles);
    console.log(`   ✅ ${pageFiles.length} HTML y ${artifactFiles} archivos verificados`);

    // macOS puede crear .DS_Store mientras se genera el sitio. Nunca debe
    // publicarse: se limpia al final, después de todas las copias.
    removeOSMetadata(DIST);

    console.log(`\n✨ Build completado en dist/ (${Date.now() - buildStarted} ms)`);
}

/* --------------------------------------------------------------------------
   HOME
   -------------------------------------------------------------------------- */

function buildHomePage() {
    const featured = publishedProjects.filter(project => project.featured).slice(0, 4);
    const heroProjects = featured.slice(0, 2);
    const igUrl = siteConfig.studio.instagram;
    const categories = servicesData.categories.map(category => ({
        ...category,
        activeServices: (category.services || []).filter(service => service.active !== false)
    }));
    const tickerItems = ['Diseño editorial para restaurantes', 'Menús impresos', 'Menús digitales', 'Cartas de temporada', 'Diseño gráfico', 'Identidad visual', 'Desarrollo web', 'Contenido digital'];
    const ticker = [...tickerItems, ...tickerItems].map(item => `<span>${e(item)}</span><i aria-hidden="true"></i>`).join('');
    const totalServices = categories.reduce((total, category) => total + countServices(category), 0);

    return `
<section class="hero hero--home hero--zine" aria-labelledby="hero-title">
    <div class="container hero-zine-rule" aria-hidden="true">
        <span>${e(siteConfig.studio.name)} / Archivo editorial</span>
        <span>N.º 01 — ${new Date().getFullYear()}</span>
        <span>${e(siteConfig.studio.location)}</span>
    </div>
    <div class="container hero-grid">
        <div class="hero-copy">
            <div class="hero-kicker">
                <span class="kicker-index">01</span>
                <span>Diseño editorial para restaurantes · Culiacán</span>
            </div>
            <h1 id="hero-title" class="hero-title">
                <span class="hero-line">Menús claros.</span>
                <span class="hero-line">Diseño con</span>
                <span class="hero-line hero-line--accent">intención<span class="hero-dot">.</span></span>
            </h1>
            <p class="hero-lead">Diseñamos menús impresos y digitales, cartas de temporada y piezas gráficas para restaurantes. También desarrollamos identidades visuales, páginas web y contenido digital para negocios y proyectos independientes.</p>
            <div class="hero-actions">
                <a class="btn btn-primary btn-lg" href="${igUrl}" target="_blank" rel="noopener noreferrer">Cotizar por Instagram <span aria-hidden="true">↗</span></a>
                <a class="link-arrow" href="${asset('/servicios/')}">Ver servicios y planes <span aria-hidden="true">→</span></a>
            </div>
            <p class="hero-direct">Respuesta directa por DM · Culiacán, Sinaloa</p>
            <ul class="hero-disciplines" aria-label="Áreas de trabajo">
                <li><span>01</span> Menús y diseño editorial</li>
                <li><span>02</span> Identidad y diseño gráfico</li>
                <li><span>03</span> Web y contenido digital</li>
            </ul>
        </div>
        <div class="hero-collage" aria-label="Proyectos destacados del portafolio">
            <div class="hero-collage-head">
                <span>Prueba de impresión / 01</span>
                <span>${pad(publishedProjects.length)} proyectos en archivo</span>
            </div>
            <div class="hero-collage-stage">
                <span class="collage-mark collage-mark--tl" aria-hidden="true"></span>
                <span class="collage-mark collage-mark--br" aria-hidden="true"></span>
                ${heroProjects.map((project, index) => `
                <a class="collage-piece collage-piece--${index === 0 ? 'a' : 'b'}" style="--accent:${e(project.accent || accentFor(project.category))}" href="${asset('/proyectos/' + project.slug + '/')}" aria-label="Ver proyecto ${e(project.title)}">
                    <span class="collage-tape" aria-hidden="true"></span>
                    <figure class="collage-figure">
                        <div class="collage-media">
                            ${mediaPicture(projectCoverMedia(project), {
                                sizes: index === 0 ? '(max-width: 860px) 86vw, 25vw' : '(max-width: 860px) 76vw, 21vw',
                                loading: 'eager',
                                fetchPriority: index === 0 ? 'high' : '',
                                alt: project.cover_alt || `${project.title} — portada`,
                                className: 'collage-picture'
                            })}
                        </div>
                        <figcaption class="collage-caption">
                            <span class="collage-index" aria-hidden="true">${pad(index + 1)}</span>
                            <span class="collage-cat">${e(project.category)}</span>
                            <strong>${e(project.title)}</strong>
                            <span class="collage-case">Ver caso <span aria-hidden="true">↗</span></span>
                        </figcaption>
                    </figure>
                </a>`).join('')}
                <div class="collage-ticket" aria-hidden="true">
                    <span>ARCHIVO</span>
                    <strong>JPG</strong>
                    <span>${new Date().getFullYear()} / CULIACÁN</span>
                </div>
                <span class="collage-stamp" aria-hidden="true">CREA<br>EXPERIMENTA<br>COMPARTE</span>
            </div>
            <div class="hero-collage-foot">
                <span>CASTROSO.JPG / CULIACÁN, SIN.</span>
                <a href="${asset('/proyectos/')}">Ver portafolio <span aria-hidden="true">↗</span></a>
            </div>
        </div>
    </div>
    <div class="container hero-foot">
        <a class="hero-scroll" href="#manifiesto">
            <span class="hero-scroll-label">Crea. Experimenta. Comparte.</span>
            <span class="hero-scroll-icon" aria-hidden="true">↓</span>
        </a>
        <span class="hero-location">Culiacán, Sinaloa — MX</span>
    </div>
</section>

<div class="ticker" aria-hidden="true">
    <div class="ticker-track">${ticker}</div>
</div>

<section id="manifiesto" class="manifesto section--paper zine-manifesto" aria-labelledby="manifesto-title">
    <div class="container manifesto-grid">
        <div class="section-rail">
            <span class="rail-index">01</span>
            <span class="rail-label">Enfoque</span>
        </div>
        <div class="manifesto-main">
            <div class="manifesto-folio" aria-hidden="true">
                <span>Expediente 01 / Notas de taller</span>
                <span>Pág. 02</span>
            </div>
            <h2 id="manifesto-title">Programar también<br>es <em>diseñar</em>.</h2>
            <div class="manifesto-cols">
                <p><span class="manifesto-dropcap" aria-hidden="true">C</span>ASTROSO.JPG es un estudio creativo independiente en Culiacán. Diseña y desarrolla páginas web, identidades visuales, catálogos y contenido digital para negocios y proyectos que necesitan verse profesionales y explicar bien lo que hacen.</p>
                <p>Trabajas directo con quien diseña y programa: una conversación por Instagram, una propuesta con alcance, tiempos y precio, y entregas por etapas con archivos finales listos para usar.</p>
            </div>
            <div class="manifesto-foot">
                <a class="link-arrow" href="${asset('/servicios/')}">Ver servicios y cómo cotizar <span aria-hidden="true">→</span></a>
                <span class="manifesto-sign" aria-hidden="true">${e(siteConfig.studio.name)} / Culiacán, Sin.</span>
            </div>
        </div>
        <aside class="manifesto-aside" aria-label="Datos del estudio">
            <div class="manifesto-block">
                <span class="mono">Archivo</span>
                <strong>JPG</strong>
                <span class="mono">Culiacán, Sin.<br>México</span>
            </div>
            <p class="manifesto-aside-quote">“Crea. Experimenta. Comparte.”</p>
            <ul class="manifesto-list">
                ${categories.map(category => `
                <li><span>${e(category.name)}</span><span>${pad(countServices(category))}</span></li>`).join('')}
            </ul>
        </aside>
    </div>
</section>

<section class="featured-projects zine-featured" aria-labelledby="featured-title">
    <div class="container">
        <header class="section-head zine-head">
            <div class="section-head-title">
                <span class="eyebrow">02 / Portafolio — prueba de impresión</span>
                <h2 id="featured-title">Trabajo <em>reciente</em></h2>
            </div>
            <a class="link-arrow" href="${asset('/proyectos/')}">Ver todo el archivo <span aria-hidden="true">→</span></a>
        </header>
        <p class="zine-deck">Identidad visual y sistema gráfico editorial del estudio. Una selección del archivo CASTROSO.JPG.</p>
        <div class="projects-grid projects-grid--featured zine-contact-sheet">
            ${featured.map((project, index) => buildProjectCard(project, index, 'feature')).join('')}
        </div>
        <div class="zine-featured-foot">
            <span class="mono">Archivo completo: ${pad(publishedProjects.length)} proyectos</span>
            <span class="mono">Culiacán, Sin. / ${new Date().getFullYear()}</span>
        </div>
    </div>
</section>

<section class="services-preview section--paper zine-services" aria-labelledby="services-title">
    <div class="container">
        ${buildSectionHead({
            eyebrow: '03 / Servicios — índice',
            title: 'Qué se puede <em>hacer</em>',
            link: asset('/servicios/'),
            linkLabel: 'Ver servicios',
            id: 'services-title'
        })}
        <p class="zine-deck zine-deck--paper">${pad(totalServices)} servicios en ${pad(categories.length)} áreas para resolver página web, identidad, contenido o presencia digital de un negocio. Cada uno con alcance y precio cotizado por escrito.</p>
        <div class="discipline-list">
            ${categories.map((category, index) => `
            <a class="discipline-row" href="${asset('/servicios/#' + category.id)}" style="--accent:${accentFor(category.name)}">
                <span class="discipline-index">${pad(index + 1)}</span>
                <span class="discipline-name">${e(category.name)}</span>
                <span class="discipline-desc">${e(category.description)}</span>
                <span class="discipline-count">${pad(countServices(category))} servicios</span>
                <span class="discipline-arrow" aria-hidden="true">↗</span>
            </a>`).join('')}
        </div>
    </div>
</section>

<section class="studio-teaser section--paper zine-studio" aria-labelledby="studio-teaser-title">
    <div class="container">
        <header class="section-head zine-head">
            <div class="section-head-title">
                <span class="eyebrow">04 / Estudio — ficha de archivo</span>
                <h2 id="studio-teaser-title">Una práctica.<br>Varias disciplinas.</h2>
            </div>
            <a class="link-arrow" href="${asset('/estudio/')}">Conocer el estudio <span aria-hidden="true">→</span></a>
        </header>
        <div class="studio-teaser-grid">
            <div class="studio-teaser-type" aria-hidden="true">
                <div class="studio-fiche">
                    <span class="studio-fiche-top">Ficha de estudio / 01</span>
                    <span class="big-num">JPG</span>
                    <span class="studio-fiche-bottom">CULIACÁN · SINALOA · MX</span>
                </div>
            </div>
            <div class="studio-teaser-copy">
                <p class="studio-lead">Un solo estudio para web, diseño y contenido. Cada entrega se trabaja con alcance claro, avances revisables, archivos finales y una guía básica de uso.</p>
                <ul class="studio-tags" aria-label="Áreas de trabajo">
                    <li><span>01</span> Desarrollo web</li>
                    <li><span>02</span> Diseño gráfico</li>
                    <li><span>03</span> Contenido digital</li>
                    <li><span>04</span> Soluciones para negocios</li>
                </ul>
                <div class="studio-teaser-actions">
                    <span class="studio-teaser-note">Proyectos locales y remotos</span>
                    <span class="studio-seal" aria-hidden="true">ARCHIVO ABIERTO / ${new Date().getFullYear()}</span>
                </div>
            </div>
        </div>
    </div>
</section>

<section class="how-to-start zine-process" aria-labelledby="how-to-start-title">
    <div class="container">
        ${buildSectionHead({
            eyebrow: '05 / Cómo empezar',
            title: 'Tres pasos para trabajar juntos',
            link: asset('/contacto/'),
            linkLabel: 'Iniciar una conversación',
            id: 'how-to-start-title'
        })}
        <p class="zine-deck zine-deck--dark">Conversación por Instagram, propuesta con alcance y precio, y entrega por etapas.</p>
        <div class="steps-grid">
            <div class="step">
                <span class="step-num">01</span>
                <h3>Cuéntame qué necesitas</h3>
                <p>Escríbeme por Instagram y cuéntame qué vende tu negocio, qué necesitas y para cuándo. Si tienes referencias o material, mejor.</p>
            </div>
            <div class="step">
                <span class="step-num">02</span>
                <h3>Recibes una propuesta</h3>
                <p>Reviso el alcance y te respondo con entregables, tiempos y precio por escrito. Si algo no encaja, te lo digo antes de cotizar.</p>
            </div>
            <div class="step">
                <span class="step-num">03</span>
                <h3>Se construye y se entrega</h3>
                <p>Trabajo por etapas con avances revisables. Al final recibes archivos finales, una guía básica de uso y acompañamiento directo.</p>
            </div>
        </div>
    </div>
</section>

<section class="cta-section zine-cta" aria-labelledby="cta-title">
    <div class="container cta-grid">
        <div class="cta-copy">
            <span class="eyebrow">06 / Contacto</span>
            <h2 id="cta-title">¿Construimos<br>algo juntos?</h2>
            <p>¿Necesitas una página web, una identidad visual o contenido para tu negocio? Escríbeme por Instagram y te respondo con alcance, tiempos y precio.</p>
            <a class="btn btn-paper" href="${igUrl}" target="_blank" rel="noopener noreferrer">Escríbeme por Instagram <span aria-hidden="true">↗</span></a>
        </div>
        <div class="cta-meta">
            <span class="mono">Culiacán, Sinaloa</span>
            <a href="${igUrl}" target="_blank" rel="noopener noreferrer">@castroso.jpg <span aria-hidden="true">↗</span></a>
            <span class="mono">Crea. Experimenta. Comparte.</span>
        </div>
    </div>
</section>
`;
}

/* --------------------------------------------------------------------------
   PROYECTOS
   -------------------------------------------------------------------------- */

function buildProyectosPage() {
    const total = publishedProjects.length;
    return `
<section class="page-hero page-hero--archive" aria-labelledby="page-title">
    <div class="container">
        <div class="page-hero-top">
            <span class="eyebrow">Archivo / ${new Date().getFullYear()}</span>
            <span class="mono">${pad(total)} ${total === 1 ? 'proyecto' : 'proyectos'}</span>
        </div>
        <h1 id="page-title" class="page-title">Portafolio</h1>
        <div class="page-hero-bottom">
            <p class="page-subtitle">Desarrollo web, diseño gráfico y contenido digital. Una selección de proyectos propios del estudio, con sus piezas y recursos originales.</p>
            <p class="page-hero-note">Cada ficha muestra contexto, entregables, imágenes y créditos para que veas cómo se resolvió el proyecto.</p>
        </div>
    </div>
</section>

<section class="projects-section" aria-labelledby="projects-list-title">
    <div class="container">
        <div class="projects-toolbar">
            <h2 id="projects-list-title" class="sr-only">Lista de proyectos</h2>
            <div class="filters" role="group" aria-label="Filtrar por categoría">
                ${buildProjectFilters()}
            </div>
            <p class="projects-count" aria-live="polite">${pad(total)} ${total === 1 ? 'proyecto' : 'proyectos'}</p>
        </div>
        <div class="projects-grid projects-grid--archive" id="projects-grid">
            ${publishedProjects.map((project, index) => buildProjectCard(project, index, 'archive')).join('')}
        </div>
        <div class="projects-empty" id="projects-empty" hidden>
            <p class="eyebrow">Sin resultados</p>
            <p>No hay proyectos en esta categoría. Prueba con otra o ve el archivo completo.</p>
            <a href="${asset('/proyectos/')}" class="link-arrow">Ver todos <span aria-hidden="true">→</span></a>
        </div>
        <nav class="pagination" id="pagination" aria-label="Paginación de proyectos" hidden>
            <button class="page-btn" data-page="prev" aria-label="Página anterior">← Anterior</button>
            <span class="page-info" aria-live="polite"></span>
            <button class="page-btn" data-page="next" aria-label="Página siguiente">Siguiente →</button>
        </nav>
    </div>
</section>

<script>
window.PROJECTS_DATA = ${JSON.stringify(publishedProjects).replace(/</g, '\\u003c')};
window.PROJECTS_PER_PAGE = 9;
</script>
`;
}

function buildProyectoPage(project) {
    const index = publishedProjects.findIndex(item => item.slug === project.slug);
    const prevProject = index > 0 ? publishedProjects[index - 1] : null;
    const nextProject = index >= 0 && index < publishedProjects.length - 1 ? publishedProjects[index + 1] : null;
    const accent = project.accent || accentFor(project.category);
    const categories = project.categories || [project.category];
    const caseStudy = project.case_study || {};
    const cover = projectCoverMedia(project);
    const coverFit = cover?.fit || project.fit || 'contain';
    const mediaType = project.media_type === 'vector' ? 'vector' : 'raster';
    const coverShape = cover?.width && cover?.height
        ? (cover.width / cover.height < 0.8 ? 'portrait' : 'landscape')
        : 'standard';
    const galleryItems = (project.gallery || []).map((item, itemIndex) => {
        const fallbackNote = (project.gallery_notes || [])[itemIndex]
            || (typeof item === 'object' && item?.alt)
            || `${project.image_label || 'Pieza'} ${itemIndex + 1}`;
        const media = normalizeMedia(item, fallbackNote);
        return { media, itemIndex, note: item?.note || fallbackNote };
    });
    const deliverables = Array.isArray(project.deliverables) ? project.deliverables.filter(Boolean) : [];
    const chapters = [
        { id: 'contexto', title: 'Contexto', body: project.context },
        { id: 'introduccion', title: 'Introducción', body: caseStudy.intro || project.description },
        { id: 'objetivo', title: 'Objetivo', body: caseStudy.objective },
        { id: 'concepto', title: 'Concepto', body: caseStudy.concept },
        { id: 'direccion-visual', title: 'Dirección visual', body: caseStudy.visual_direction },
        { id: 'desarrollo', title: 'Desarrollo', body: caseStudy.development },
        { id: 'aplicaciones', title: 'Aplicaciones', body: caseStudy.applications },
        { id: 'resultado', title: 'Resultado', body: caseStudy.result }
    ].filter(chapter => chapter.body);

    const chapterMarkup = chapters.map((chapter, chapterIndex) => `
        <section class="case-section" id="${chapter.id}" aria-labelledby="${chapter.id}-title">
            <div class="case-section-head">
                <span class="case-num" aria-hidden="true">${pad(chapterIndex + 1)}</span>
                <h2 id="${chapter.id}-title">${e(chapter.title)}</h2>
            </div>
            <div class="case-section-body">
                <p>${e(chapter.body)}</p>
            </div>
        </section>
    `).join('');

    const deliverablesMarkup = deliverables.length > 0 ? `
        <section class="case-deliverables" id="entregables" aria-labelledby="entregables-title">
            <div class="case-section-head">
                <span class="case-num" aria-hidden="true">${pad(chapters.length + 1)}</span>
                <h2 id="entregables-title">Entregables</h2>
            </div>
            <ul class="deliverables-list">
                ${deliverables.map(item => `<li>${e(item)}</li>`).join('')}
            </ul>
        </section>` : '';

    const videoMarkup = project.video ? `
        <figure class="case-video">
            <video controls muted loop playsinline preload="metadata"
                poster="${asset(project.video.poster)}"
                width="${project.video.width}" height="${project.video.height}"
                aria-label="${e(project.video.label)}">
                <source src="${asset(project.video.src)}" type="video/mp4">
                Tu navegador no admite la reproducción de video.
            </video>
            <figcaption class="mono">${e(project.video.label)}</figcaption>
        </figure>` : '';

    const galleryMarkup = galleryItems.length > 0 ? `
        <div class="case-gallery-wrap" id="galeria">
            <div class="case-gallery-head">
                <h2 class="eyebrow">Galería / piezas</h2>
                <span class="mono">${pad(galleryItems.length)} piezas</span>
            </div>
            ${videoMarkup}
            <div class="project-gallery project-gallery--${e(slugify(project.layout || 'mosaic'))}" role="list" aria-label="Galería del proyecto">
                ${galleryItems.map(({ media, itemIndex, note }) => {
                    const fit = media.fit === 'bleed' ? 'bleed' : 'contain';
                    const ratio = media.width && media.height ? media.width / media.height : null;
                    const shape = ratio === null ? 'standard' : ratio < 0.8 ? 'portrait' : ratio > 1.4 ? 'landscape' : 'square';
                    const span = media.span === 'full' || (shape === 'landscape' && project.layout !== 'stories') ? 'full' : 'half';
                    const sizes = span === 'full'
                        ? '(max-width: 860px) 100vw, 72vw'
                        : project.layout === 'stories'
                            ? '(max-width: 640px) 46vw, (max-width: 1100px) 24vw, 17vw'
                            : '(max-width: 640px) 100vw, (max-width: 1100px) 50vw, 34vw';
                    return `
                <figure class="gallery-item gallery-item--${fit} gallery-item--${shape} gallery-item--span-${span}" role="listitem">
                    <a href="${mediaHref(media)}" class="gallery-link" data-lightbox="${e(project.slug)}" aria-label="Ver imagen ${itemIndex + 1} de ${galleryItems.length}">
                        ${mediaPicture(media, {
                            sizes,
                            alt: media.alt || note,
                            imgClass: 'gallery-image'
                        })}
                        <span class="gallery-index" aria-hidden="true">${pad(itemIndex + 1)}</span>
                    </a>
                    <figcaption>${e(note)}</figcaption>
                </figure>`;
                }).join('')}
            </div>
        </div>` : '';

    const metaRows = [
        project.year_label || project.year ? ['Año', String(project.year_label || project.year)] : null,
        ['Categoría', project.category],
        ['Disciplinas', categories.join(' · ')]
    ].filter(Boolean);

    return `
<article class="project-detail project-detail--${coverFit} project-detail--${mediaType}" style="--accent:${accent}">
    <header class="project-hero">
        <div class="container">
            <nav class="breadcrumb" aria-label="Ruta de navegación">
                <a href="${asset('/')}">Inicio</a>
                <span aria-hidden="true">/</span>
                <a href="${asset('/proyectos/')}">Proyectos</a>
                <span aria-hidden="true">/</span>
                <span aria-current="page">${e(project.title)}</span>
            </nav>
            <div class="project-header-grid">
                <div class="project-header-main">
                    <span class="project-category">${e(project.category)}</span>
                    <h1 class="project-title">${e(project.title)}</h1>
                </div>
                <div class="project-header-meta">
                    <p class="project-summary">${e(project.summary || project.description)}</p>
                    <dl class="project-meta-list">
                        ${metaRows.map(([label, value]) => `<div><dt>${e(label)}</dt><dd>${e(value)}</dd></div>`).join('')}
                    </dl>
                </div>
            </div>
        </div>
        <figure class="project-cover project-cover--${coverFit} project-cover--${mediaType} project-cover--${coverShape}">
            ${mediaPicture(cover, {
                sizes: '(max-width: 860px) 100vw, 72vw',
                loading: 'eager',
                fetchPriority: 'high',
                alt: project.cover_alt || `${project.title} — ${project.image_label || 'imagen principal'}`,
                className: 'project-cover-picture',
                imgClass: 'project-cover-image'
            })}
            ${mediaType === 'vector' ? '<figcaption class="project-cover-badge">Vector</figcaption>' : ''}
        </figure>
    </header>

    ${project.image_note ? `
    <div class="container">
        <p class="project-media-note"><strong>${e(project.image_label || 'Nota')}</strong> ${e(project.image_note)}</p>
    </div>` : ''}

    <section class="case-study" aria-label="Caso de estudio">
        <div class="container case-layout">
            <aside class="case-aside">
                <div class="case-toc">
                    <span class="eyebrow">Caso de estudio</span>
                    <ol>
                        ${chapters.map((chapter, chapterIndex) => `<li><a href="#${chapter.id}"><span>${pad(chapterIndex + 1)}</span>${e(chapter.title)}</a></li>`).join('')}
                        ${galleryMarkup ? `<li><a href="#galeria"><span>${pad(chapters.length + (deliverables.length ? 2 : 1))}</span>Galería</a></li>` : ''}
                    </ol>
                </div>
                <a href="${siteConfig.studio.instagram}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-block">Quiero algo así <span aria-hidden="true">↗</span></a>
                <a href="${asset('/proyectos/')}" class="link-arrow">← Volver al archivo</a>
            </aside>

            <div class="case-body">
                ${chapterMarkup}
                ${deliverablesMarkup}
                ${galleryMarkup}

                ${Object.keys(project.credits || {}).length > 0 ? `
                <div class="case-credits">
                    <h2 class="eyebrow">Créditos</h2>
                    <dl class="project-credits">
                        ${Object.entries(project.credits).map(([role, name]) => `
                        <div class="credit">
                            <dt class="credit-label">${e(role.replace(/_/g, ' '))}</dt>
                            <dd class="credit-value">${e(name)}</dd>
                        </div>
                        `).join('')}
                    </dl>
                </div>` : ''}
            </div>
        </div>
    </section>

    <nav class="project-pagination" aria-label="Navegación entre proyectos">
        <div class="container project-pagination-inner">
            ${prevProject ? `
            <a href="${asset('/proyectos/' + prevProject.slug + '/')}" class="project-nav-link prev">
                <span class="project-nav-label">← Anterior</span>
                <span class="project-nav-title">${e(prevProject.title)}</span>
            </a>` : '<span class="project-nav-spacer"></span>'}
            ${nextProject ? `
            <a href="${asset('/proyectos/' + nextProject.slug + '/')}" class="project-nav-link next">
                <span class="project-nav-label">Siguiente →</span>
                <span class="project-nav-title">${e(nextProject.title)}</span>
            </a>` : '<span class="project-nav-spacer"></span>'}
        </div>
    </nav>
</article>
`;
}

/* --------------------------------------------------------------------------
   SERVICIOS
   -------------------------------------------------------------------------- */

function serviceCode(categoryName, index) {
    const c = String(categoryName || '').toLowerCase();
    const prefix = c.includes('foto') ? 'F' : c.includes('audio') ? 'A' : 'D';
    return `${prefix}-${pad(index + 1)}`;
}

function buildServicesList() {
    const igUrl = siteConfig.studio.instagram;
    return servicesData.categories.map((category, categoryIndex) => {
        const services = (category.services || []).filter(service => service.active !== false);
        const accent = accentFor(category.name);
        return `
        <section id="${category.id}" class="service-chapter" style="--accent:${accent}" aria-labelledby="${category.id}-title">
            <div class="service-chapter-grid">
                <header class="service-chapter-head">
                    <span class="chapter-index" aria-hidden="true">${pad(categoryIndex + 1)}</span>
                    <h2 id="${category.id}-title">${e(category.name)}</h2>
                    <p>${e(category.description)}</p>
                    <span class="chapter-count">${pad(services.length)} servicios</span>
                </header>
                <div class="service-ledger">
                    ${services.map((service, serviceIndex) => `
                    <article class="service-item" data-service="${service.id}">
                        <div class="service-item-head">
                            <span class="service-code" aria-hidden="true">${serviceCode(category.name, serviceIndex)}</span>
                            <div class="service-item-title">
                                <h3>${e(service.name)}</h3>
                                <span class="service-modalidad">${e(service.modalidad)}</span>
                            </div>
                        </div>
                        <p class="service-desc">${e(service.description)}</p>
                        <dl class="service-brief">
                            <div>
                                <dt>Problema que resuelve</dt>
                                <dd>${e(service.problem)}</dd>
                            </div>
                            <div>
                                <dt>Para quién es</dt>
                                <dd>${e(service.for_who)}</dd>
                            </div>
                            <div>
                                <dt>Qué entrega</dt>
                                <dd>${e(service.delivers)}</dd>
                            </div>
                        </dl>
                        <details class="service-includes">
                            <summary>Ver entregables completos</summary>
                            <ul>${(service.includes || []).map(item => `<li>${e(item)}</li>`).join('')}</ul>
                        </details>
                        ${service.examples && service.examples.length > 0 ? `<p class="service-examples"><span>Ejemplo</span> ${service.examples.map(e).join(' · ')}</p>` : ''}
                        <a href="${igUrl}" target="_blank" rel="noopener noreferrer" class="link-arrow service-cta">${e(service.cta_text || 'Cotizar')} <span aria-hidden="true">↗</span></a>
                    </article>
                    `).join('')}
                </div>
            </div>
        </section>
        `;
    }).join('');
}

function buildPackagesSection() {
    const projects = packagesData.projects || [];
    const monthlyServices = packagesData.monthly_services || [];
    const igUrl = siteConfig.studio.instagram;
    const renderList = (items) => (items || []).map(item => `<li>${e(item)}</li>`).join('');
    const renderTerms = (items) => items
        .filter(Boolean)
        .map(([label, value]) => `<div><dt>${e(label)}</dt><dd>${e(value)}</dd></div>`)
        .join('');

    return `
<section id="paquetes" class="packages-section" aria-labelledby="packages-title">
    <div class="container">
        <header class="packages-head">
            <span class="eyebrow">Formas de trabajo</span>
            <h2 id="packages-title">Proyectos y servicios propuestos</h2>
            <p>${e(packagesData.status_note || '')}</p>
        </header>

        <div class="packages-group" aria-labelledby="projects-title">
            <header class="packages-group-head">
                <h3 id="projects-title">Proyectos de pago único</h3>
                <p>Se cobran una sola vez. Cada proyecto define entregables, límites, revisiones, plazo y forma de pago; el precio sigue pendiente de confirmación.</p>
            </header>
            <div class="packages-grid packages-grid--projects">
                ${projects.map((pack, index) => `
                <article class="package-card" data-package="${e(pack.id)}" data-billing="pago_unico">
                    <header class="package-card-head">
                        <span class="package-index" aria-hidden="true">${pad(index + 1)}</span>
                        <div class="package-title-wrap">
                            <h3>${e(pack.name)}</h3>
                            <p class="package-subtitle">${e(pack.subtitle)}</p>
                        </div>
                        <p class="package-price">${e(pack.price_label)}</p>
                        <p class="package-price-note">Tarifa propuesta · precio no confirmado</p>
                    </header>
                    <p class="package-purpose">${e(pack.purpose)}</p>
                    <div class="package-block">
                        <h4>Entregables</h4>
                        <ul>${renderList(pack.deliverables)}</ul>
                    </div>
                    <div class="package-block">
                        <h4>Límites del servicio</h4>
                        <ul>${renderList(pack.limits)}</ul>
                    </div>
                    <dl class="package-terms">
                        ${renderTerms([
                            ['Revisiones', pack.revisions],
                            ['Plazo propuesto', pack.timeline],
                            ['Forma de pago propuesta', pack.payment_terms]
                        ])}
                    </dl>
                    <div class="package-block package-block--exclusions">
                        <h4>No incluye</h4>
                        <ul>${renderList(pack.exclusions)}</ul>
                    </div>
                    <a href="${igUrl}" target="_blank" rel="noopener noreferrer" class="link-arrow package-cta">Cotizar por Instagram <span aria-hidden="true">↗</span></a>
                </article>`).join('')}
            </div>
        </div>

        <div class="packages-group" aria-labelledby="monthly-title">
            <header class="packages-group-head">
                <h3 id="monthly-title">Servicios mensuales</h3>
                <p>Se renuevan cada mes. Cada plan indica qué recibes en cada periodo; la tarifa mensual está pendiente de confirmación.</p>
            </header>
            <div class="packages-grid packages-grid--monthly">
                ${monthlyServices.map((service, index) => `
                <article class="package-card package-card--monthly" data-package="${e(service.id)}" data-billing="mensual">
                    <header class="package-card-head">
                        <span class="package-index" aria-hidden="true">M${pad(index + 1)}</span>
                        <div class="package-title-wrap">
                            <h3>${e(service.name)}</h3>
                            <p class="package-subtitle">${e(service.subtitle)}</p>
                        </div>
                        <p class="package-price">${e(service.price_label)}</p>
                        <p class="package-price-note">Propuesta pendiente de confirmación</p>
                    </header>
                    <p class="package-purpose">${e(service.purpose)}</p>
                    <div class="package-block">
                        <h4>Cada mes recibes</h4>
                        <ul>${renderList(service.monthly_deliverables)}</ul>
                    </div>
                    <div class="package-block">
                        <h4>Límites del servicio</h4>
                        <ul>${renderList(service.limits)}</ul>
                    </div>
                    <dl class="package-terms">
                        ${renderTerms([
                            ['Revisiones', service.revisions],
                            ['Entrega', service.timeline],
                            ['Forma de pago', service.payment_terms]
                        ])}
                    </dl>
                    <div class="package-block package-block--exclusions">
                        <h4>No incluye</h4>
                        <ul>${renderList(service.exclusions)}</ul>
                    </div>
                    <a href="${igUrl}" target="_blank" rel="noopener noreferrer" class="link-arrow package-cta">Cotizar por Instagram <span aria-hidden="true">↗</span></a>
                </article>`).join('')}
            </div>
        </div>

        <p class="packages-footnote">Los precios son propuestas de lanzamiento y no están confirmados. Los proyectos de pago único se cobran una sola vez; los servicios mensuales se renuevan cada mes. Los servicios mensuales incluyen diseño y edición; no incluyen administración de cuentas ni publicación automática. Cada trabajo requiere conversación y cotización escrita antes de comenzar.</p>
    </div>
</section>`;
}

function buildServiciosPage() {
    const totalServices = servicesData.categories.reduce((total, category) => total + countServices(category), 0);
    const igUrl = siteConfig.studio.instagram;
    return `
<section class="page-hero page-hero--services" aria-labelledby="page-title">
    <div class="container">
        <div class="page-hero-top">
            <span class="eyebrow">Diseño editorial / Restaurantes / Negocios</span>
            <span class="mono">${pad(totalServices)} servicios / ${pad(servicesData.categories.length)} disciplinas</span>
        </div>
        <h1 id="page-title" class="page-title">Servicios</h1>
        <div class="page-hero-bottom">
            <p class="page-subtitle">Diseño editorial para restaurantes: menús impresos y digitales, cartas de temporada y piezas gráficas. También trabajamos identidad visual, desarrollo web y contenido digital. Cada proyecto se cotiza por escrito según alcance.</p>
            <p class="page-hero-note">Trabajo de forma directa: hablas con quien diseña y programa. Si algo no encaja con lo que ofrezco, te lo digo antes de cotizar.</p>
            <p class="page-hero-note"><a class="link-arrow" href="#paquetes">Ver proyectos y servicios propuestos <span aria-hidden="true">→</span></a></p>
        </div>
    </div>
</section>

<section class="services-full" aria-labelledby="services-list-title">
    <div class="container">
        <h2 id="services-list-title" class="sr-only">Lista de servicios</h2>
        <nav class="services-index" aria-label="Índice de disciplinas">
            ${servicesData.categories.map((category, index) => `
            <a href="#${category.id}" style="--accent:${accentFor(category.name)}">
                <span class="services-index-num">${pad(index + 1)}</span>
                <span>${e(category.name)}</span>
                <span class="services-index-count">${pad(countServices(category))}</span>
            </a>`).join('')}
        </nav>
        ${buildServicesList()}
        <p class="services-note-text">${e(servicesData.note || '')}</p>
    </div>
</section>

${buildPackagesSection()}

<section class="services-cta" aria-labelledby="services-cta-title">
    <div class="container cta-grid">
        <div class="cta-copy">
            <span class="eyebrow">A medida</span>
            <h2 id="services-cta-title">¿No ves lo que necesitas?</h2>
            <p>Puedo combinar disciplinas: una web con identidad propia, un catálogo digital, una presentación o piezas de contenido coordinadas. Cuéntame qué necesitas y te digo si encaja.</p>
            <a href="${igUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-paper">Escribir por Instagram <span aria-hidden="true">↗</span></a>
        </div>
        <div class="cta-meta">
            <span class="mono">Del alcance a la entrega</span>
            <span class="mono">Web / Diseño / Contenido</span>
            <a href="${igUrl}" target="_blank" rel="noopener noreferrer">@castroso.jpg <span aria-hidden="true">↗</span></a>
        </div>
    </div>
</section>

<script>
window.SERVICES_DATA = ${JSON.stringify(servicesData).replace(/</g, '\\u003c')};
</script>
`;
}

/* --------------------------------------------------------------------------
   ESTUDIO
   -------------------------------------------------------------------------- */

function buildEstudioPage() {
    const profile = studioProfile();
    const totalServices = servicesData.categories.reduce((total, category) => total + countServices(category), 0);
    const igUrl = siteConfig.studio.instagram;

    return `
<section class="studio-hero" aria-labelledby="page-title">
    <div class="container">
        <div class="page-hero-top">
            <span class="eyebrow">Estudio / ${new Date().getFullYear()}</span>
            <span class="mono">${e(siteConfig.studio.location)}</span>
        </div>
        <h1 id="page-title" class="studio-title">CASTROSO.JPG.<br>Diseño editorial<br>y desarrollo digital.</h1>
        <div class="studio-hero-bottom">
            <p class="studio-hero-lead">${e(siteConfig.studio.description)}</p>
            <span class="mono">01 práctica / ${pad(servicesData.categories.length)} disciplinas / ${pad(totalServices)} servicios</span>
        </div>
    </div>
</section>

<section class="studio-diptych section--paper" aria-labelledby="profile-title">
    <div class="container">
        <div class="section-rail">
            <span class="rail-index">01</span>
            <span class="rail-label">Perfil</span>
        </div>
        <h2 id="profile-title">Quién está detrás<br>del archivo.</h2>
        <div class="diptych-grid">
            <div class="diptych-item">
                <span class="diptych-initiale" aria-hidden="true">${e((profile.name || 'C').charAt(0))}</span>
                <div class="diptych-details">
                    <h3>${e(profile.name || siteConfig.studio.name)}</h3>
                    <p>${e(profile.description || '')}</p>
                    <ul class="diptych-roles">
                        ${(profile.roles || []).map(role => `<li>${e(role)}</li>`).join('')}
                    </ul>
                </div>
            </div>
            <div class="diptych-item">
                <span class="diptych-initiale" aria-hidden="true">↗</span>
                <div class="diptych-details">
                    <h3>Cómo se trabaja</h3>
                    <p>Cada proyecto empieza por entender el problema: se define un alcance pequeño y verificable y se construye por partes. Documento las decisiones y pruebo lo que entrego antes de publicar. Si algo no encaja, te lo digo antes de aceptar.</p>
                    <ul class="diptych-roles">
                        <li>Alcances claros</li>
                        <li>Documentación del proceso</li>
                        <li>Pruebas antes de entregar</li>
                        <li>Comunicación directa</li>
                    </ul>
                </div>
            </div>
        </div>
    </div>
</section>

<section class="studio-story section--paper" aria-labelledby="story-title">
    <div class="container">
        <div class="section-rail">
            <span class="rail-index">02</span>
            <span class="rail-label">Historia</span>
        </div>
        <div class="studio-story-grid">
            <div class="studio-story-head">
                <h2 id="story-title">Un archivo que se sigue escribiendo.</h2>
            </div>
            <div class="studio-story-body">
                <p class="story-lead">CASTROSO.JPG nace en Culiacán, Sinaloa, como un espacio independiente de experimentación visual y desarrollo. Con el tiempo se convirtió también en el lugar donde se prueban herramientas, se publican proyectos y se aprende haciendo.</p>
                <p>La prioridad actual es el desarrollo web: páginas estáticas, interfaces con Vue 3 y TypeScript, pequeñas herramientas en Python y mejoras sobre proyectos existentes. El diseño gráfico y el contenido digital siguen presentes como parte del mismo oficio.</p>
                <p>Hoy el estudio trabaja en proyectos de desarrollo web, identidad visual y contenido digital para negocios y proyectos independientes. El alcance, los tiempos y el precio se acuerdan por escrito antes de empezar.</p>
            </div>
            <div class="studio-story-mark" aria-hidden="true">
                <span>CREA.</span>
                <span>EXPERIMENTA.</span>
                <span>COMPARTE.</span>
            </div>
        </div>
    </div>
</section>

<section class="studio-values section--paper" aria-labelledby="values-title">
    <div class="container">
        <div class="section-rail">
            <span class="rail-index">03</span>
            <span class="rail-label">Capacidades</span>
        </div>
        <header class="section-head">
            <div class="section-head-title">
                <h2 id="values-title">Con qué se trabaja</h2>
            </div>
            <p class="section-head-note">Herramientas y capacidades con las que se resuelven páginas web, identidades y contenido.</p>
        </header>
        <ol class="values-grid">
            <li class="value-item">
                <span class="value-num" aria-hidden="true">01</span>
                <h3>Web frontend</h3>
                <p>HTML semántico, CSS responsive, JavaScript, Vue 3, TypeScript y Vite. Interfaces estáticas y componentes.</p>
            </li>
            <li class="value-item">
                <span class="value-num" aria-hidden="true">02</span>
                <h3>Python y herramientas</h3>
                <p>Scripts, automatizaciones pequeñas y prototipos. Pyodide y Web Workers en proyectos de laboratorio.</p>
            </li>
            <li class="value-item">
                <span class="value-num" aria-hidden="true">03</span>
                <h3>Diseño gráfico</h3>
                <p>Identidad visual, sistemas editoriales, cartelería y aplicaciones de marca. Diseño con criterio de producción.</p>
            </li>
            <li class="value-item">
                <span class="value-num" aria-hidden="true">04</span>
                <h3>Método</h3>
                <p>Pruebas antes de publicar, documentación básica y guía de uso. Cada entrega se revisa en celular y escritorio.</p>
            </li>
        </ol>
    </div>
</section>

<section class="studio-process" aria-labelledby="process-title">
    <div class="container">
        <header class="section-head">
            <div class="section-head-title">
                <span class="eyebrow">04 / Método</span>
                <h2 id="process-title">Proceso</h2>
            </div>
            <p class="section-head-note">Un método sencillo, ajustado al tamaño real de cada proyecto.</p>
        </header>
        <ol class="process-steps">
            <li class="process-step">
                <span class="step-number" aria-hidden="true">01</span>
                <h3>Entender</h3>
                <p>Conversación inicial para entender el negocio, sus objetivos y límites.</p>
            </li>
            <li class="process-step">
                <span class="step-number" aria-hidden="true">02</span>
                <h3>Definir</h3>
                <p>Alcance, entregables, tiempos y criterios de aceptación por escrito.</p>
            </li>
            <li class="process-step">
                <span class="step-number" aria-hidden="true">03</span>
                <h3>Construir</h3>
                <p>Desarrollo, diseño o edición por etapas, con avances revisables.</p>
            </li>
            <li class="process-step">
                <span class="step-number" aria-hidden="true">04</span>
                <h3>Entregar</h3>
                <p>Archivos finales, documentación básica y una guía para mantener o actualizar el resultado.</p>
            </li>
        </ol>
    </div>
</section>

<section class="studio-stats" aria-labelledby="stats-title">
    <div class="container">
        <h2 id="stats-title" class="sr-only">Proyecto en cifras</h2>
        <ul class="stats-grid">
            <li><strong>01</strong><span>Práctica</span></li>
            <li><strong>${pad(servicesData.categories.length)}</strong><span>Disciplinas</span></li>
            <li><strong>${pad(totalServices)}</strong><span>Servicios</span></li>
            <li><strong>01</strong><span>Archivo</span></li>
        </ul>
    </div>
</section>

<section class="services-cta" aria-labelledby="studio-cta-title">
    <div class="container cta-grid">
        <div class="cta-copy">
            <span class="eyebrow">Hablemos</span>
            <h2 id="studio-cta-title">¿Empezamos un proyecto?</h2>
            <p>Cuéntame qué necesita tu negocio y te respondo con alcance, tiempos y precio.</p>
            <a href="${igUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-paper">Hablemos por Instagram <span aria-hidden="true">↗</span></a>
        </div>
        <div class="cta-meta">
            <a href="${igUrl}" target="_blank" rel="noopener noreferrer">@castroso.jpg <span aria-hidden="true">↗</span></a>
            <span class="mono">${e(siteConfig.studio.location)}</span>
        </div>
    </div>
</section>
`;
}

/* --------------------------------------------------------------------------
   CONTACTO
   -------------------------------------------------------------------------- */

function buildContactoPage() {
    const igUrl = siteConfig.studio.instagram;

    return `
<section class="page-hero page-hero--contact" aria-labelledby="page-title">
    <div class="container">
        <div class="page-hero-top">
            <span class="eyebrow">Contacto</span>
            <span class="mono">Culiacán, Sinaloa — MX</span>
        </div>
        <h1 id="page-title" class="page-title">Hablemos</h1>
        <div class="page-hero-bottom">
            <p class="page-subtitle">Escríbeme por Instagram para cotizar el diseño de un menú, una carta de temporada o piezas gráficas para tu restaurante. También atendemos proyectos de identidad visual, web y contenido digital.</p>
            <p class="page-hero-note">El contacto es directo por Instagram; este sitio no tiene formularios ni recopila datos.</p>
        </div>
    </div>
</section>

<section class="contact-section" aria-labelledby="contact-info-title">
    <div class="container contact-grid">
        <aside class="contact-info">
            <span class="eyebrow">01 / Datos</span>
            <h2 id="contact-info-title">Empecemos.</h2>
            <p class="contact-intro">Trabajo desde Culiacán, Sinaloa. Atiendo proyectos locales y remotos; la conversación y la cotización son directas por Instagram.</p>
            <ul class="contact-methods">
                <li class="contact-method">
                    <span class="contact-method-icon" aria-hidden="true">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>
                    </span>
                    <span class="contact-method-content">
                        <span class="contact-method-label">Instagram</span>
                        <a href="${igUrl}" target="_blank" rel="noopener noreferrer">@castroso.jpg</a>
                    </span>
                </li>
                ${siteConfig.studio.email ? `
                <li class="contact-method">
                    <span class="contact-method-icon" aria-hidden="true">@</span>
                    <span class="contact-method-content">
                        <span class="contact-method-label">Correo</span>
                        <a href="mailto:${siteConfig.studio.email}">${e(siteConfig.studio.email)}</a>
                    </span>
                </li>` : ''}
            </ul>
            <div class="contact-location">
                <span class="mono">Base</span>
                <address>${e(siteConfig.studio.location)}</address>
            </div>
            <div class="contact-links">
                <span class="mono">Áreas de trabajo</span>
                <ul>
                    <li><a href="${asset('/servicios/#desarrollo-web')}">Desarrollo web</a></li>
                    <li><a href="${asset('/servicios/#diseno-grafico')}">Diseño gráfico</a></li>
                    <li><a href="${asset('/servicios/#contenido-digital')}">Contenido digital</a></li>
                    <li><a href="${asset('/servicios/#soluciones-digitales')}">Soluciones digitales para negocios</a></li>
                </ul>
            </div>
        </aside>

        <div class="contact-start">
            <span class="eyebrow">02 / Cómo empezar</span>
            <h2>Escríbeme por Instagram.</h2>
            <p>Cuéntame qué necesitas y para cuándo. No hace falta un brief perfecto: con la idea inicial puedo decirte si encaja y qué sigue.</p>
            <ol class="contact-steps">
                <li>
                    <div>
                        <strong>Mensaje por DM</strong>
                        <span>Qué necesita tu negocio, para cuándo y qué referencias tienes. Si tienes logo, fotos o textos, mejor.</span>
                    </div>
                </li>
                <li>
                    <div>
                        <strong>Propuesta</strong>
                        <span>Te respondo con entregables, tiempos y precio por escrito. Si algo no encaja, te lo digo con claridad.</span>
                    </div>
                </li>
                <li>
                    <div>
                        <strong>Entrega</strong>
                        <span>Trabajo por etapas con avances revisables. Recibes archivos finales y una guía básica de uso.</span>
                    </div>
                </li>
            </ol>
            <a class="btn btn-primary btn-lg" href="${igUrl}" target="_blank" rel="noopener noreferrer">Escribir por Instagram <span aria-hidden="true">↗</span></a>
            <p class="form-disclaimer">Instagram es una plataforma externa. Su uso se rige por la política de privacidad de Meta.</p>
        </div>
    </div>
</section>
`;
}

/* --------------------------------------------------------------------------
   PRIVACIDAD
   -------------------------------------------------------------------------- */

function buildPrivacidadPage() {
    const studioName = siteConfig.studio.name;
    const igUrl = siteConfig.studio.instagram;
    return `
<section class="page-hero" aria-labelledby="page-title">
    <div class="container">
        <h1 id="page-title" class="page-title">Privacidad</h1>
        <p class="page-subtitle">Este sitio no recopila datos personales.</p>
    </div>
</section>

<section class="privacy-content" aria-labelledby="privacy-title">
    <div class="container">
        <div class="privacy-notice">
            <strong>Resumen:</strong> ${e(studioName)} es un portafolio estático. No hay formularios, newsletter, analítica ni rastreadores. No se reciben ni almacenan datos personales desde este sitio.
        </div>

        <article class="privacy-section">
            <h2 id="privacy-title">1. Qué es este sitio</h2>
            <p>Este es un portafolio informativo de ${e(studioName)}. Su único propósito es mostrar proyectos, servicios y formas de contacto. No ofrece cuentas, compras, suscripciones ni áreas privadas.</p>
        </article>

        <article class="privacy-section">
            <h2>2. Datos que no recopilamos</h2>
            <p>El sitio no incluye formularios de contacto, campos de correo, newsletter, cookies propias, píxeles publicitarios ni herramientas de analítica. No se solicitan nombre, correo, teléfono, presupuesto ni ningún otro dato personal.</p>
            <ul>
                <li>No hay envío de datos a un servidor propio.</li>
                <li>No hay base de datos ni sistema de gestión de clientes.</li>
                <li>No hay seguimiento entre sitios ni perfiles publicitarios.</li>
            </ul>
        </article>

        <article class="privacy-section">
            <h2>3. Contacto por Instagram</h2>
            <p>El botón de contacto abre Instagram en una pestaña externa. Si decides escribir por ahí, la conversación ocurre dentro de Meta y se rige por sus propias políticas. ${e(studioName)} solo verá lo que tú decidas compartir en ese mensaje.</p>
            <p><a href="${igUrl}" target="_blank" rel="noopener noreferrer">Abrir @castroso.jpg en Instagram ↗</a></p>
        </article>

        <article class="privacy-section">
            <h2>4. Alojamiento y registros técnicos</h2>
            <p>El sitio se publica como archivos estáticos. El proveedor de alojamiento puede generar registros técnicos básicos (dirección IP, fecha y recurso solicitado) por motivos de seguridad y disponibilidad. Esos registros los controla el proveedor, no este portafolio.</p>
        </article>

        <article class="privacy-section">
            <h2>5. Enlaces externos</h2>
            <p>Algunos enlaces llevan a sitios de terceros, como Instagram. Al abrirlos, aplican sus términos y políticas de privacidad. Este sitio no controla ni se hace responsable de su contenido o prácticas.</p>
        </article>

        <article class="privacy-section">
            <h2>6. Cambios</h2>
            <p>Si en el futuro se añadiera alguna función que recopile datos, este aviso se actualizaría antes de activarla. La versión vigente es siempre la publicada en esta página.</p>
        </article>

        <div class="privacy-meta">
            <p><strong>Última actualización:</strong> ${new Date().toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
            <p><strong>Versión:</strong> 2.0 — sitio estático sin recopilación de datos</p>
        </div>
    </div>
</section>
`;
}

/* --------------------------------------------------------------------------
   ERRORES
   -------------------------------------------------------------------------- */

function build404Page() {
    return `
<section class="error-page" aria-labelledby="error-title">
    <div class="container error-content">
        <p class="error-code" aria-hidden="true">404</p>
        <span class="eyebrow">Archivo no encontrado</span>
        <h1 id="error-title" class="error-title">Esta página no está en el archivo.</h1>
        <p class="error-desc">Puede que el enlace haya cambiado o que la pieza todavía no exista. Vuelve al inicio o revisa los proyectos publicados.</p>
        <div class="error-actions">
            <a href="${asset('/')}" class="btn btn-primary">Volver al inicio</a>
            <a href="${asset('/proyectos/')}" class="btn btn-outline">Ver proyectos</a>
        </div>
    </div>
</section>
`;
}

function build500Page() {
    return `
<section class="error-page" aria-labelledby="error-title">
    <div class="container error-content">
        <p class="error-code" aria-hidden="true">500</p>
        <span class="eyebrow">Error del servidor</span>
        <h1 id="error-title" class="error-title">Algo se rompió en el proceso.</h1>
        <p class="error-desc">Ha ocurrido un error inesperado al procesar la página.</p>
        <p class="error-desc">Este sitio se aloja en GitHub Pages como sitio estático; GitHub Pages no genera respuestas automáticas de error 500 del servidor.</p>
        <div class="error-actions">
            <a href="${asset('/')}" class="btn btn-primary">Volver al inicio</a>
            <a href="${asset('/proyectos/')}" class="btn btn-outline">Ver proyectos</a>
        </div>
    </div>
</section>
`;
}

/* --------------------------------------------------------------------------
   SITEMAP / ROBOTS
   -------------------------------------------------------------------------- */

function generateSitemap() {
    const today = new Date().toISOString().split('T')[0];
    const urls = [
        { url: `${SITE_URL}${asset('/')}`, changefreq: 'weekly', priority: 1.0 },
        { url: `${SITE_URL}${asset('/proyectos/')}`, changefreq: 'weekly', priority: 0.8 },
        { url: `${SITE_URL}${asset('/servicios/')}`, changefreq: 'monthly', priority: 0.8 },
        { url: `${SITE_URL}${asset('/estudio/')}`, changefreq: 'monthly', priority: 0.6 },
        { url: `${SITE_URL}${asset('/contacto/')}`, changefreq: 'yearly', priority: 0.5 }
    ];
    // La página /privacidad/ se publica con noindex y robots.txt la excluye.
    // Por coherencia, no debe anunciarse en el sitemap.

    for (const project of publishedProjects) {
        urls.push({
            url: `${SITE_URL}${asset('/proyectos/' + project.slug + '/')}`,
            changefreq: 'monthly',
            priority: 0.7
        });
    }

    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url>
    <loc>${e(u.url)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`).join('\n')}
</urlset>`;

    writeFile(path.join(DIST, 'sitemap.xml'), sitemap);
    console.log('   ✅ sitemap.xml');
}

function generateRobots() {
    const basePrefix = BASE_PATH.replace(/\/+$/, '');
    const rootPath = `${basePrefix}/`;
    const robots = `User-agent: *
Allow: ${rootPath}

Sitemap: ${SITE_URL}${asset('/sitemap.xml')}

# No indexar páginas legales y de error
Disallow: ${rootPath}privacidad/
Disallow: ${rootPath}404.html
Disallow: ${rootPath}500.html`;
    writeFile(path.join(DIST, 'robots.txt'), robots);
    console.log('   ✅ robots.txt');
}

build().catch(err => {
    console.error('❌ Error en build:', err);
    process.exit(1);
});
