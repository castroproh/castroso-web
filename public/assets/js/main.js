/**
 * CASTROSO.JPG — Main JavaScript
 * Interacciones: navegación responsive, filtros, animaciones y galería
 */

(() => {
    'use strict';

    // Marca el documento como "JS activo" para animaciones de entrada seguras
    document.documentElement.classList.add('js');

    // ==========================================================================
    // Configuración desde config.js
    // ==========================================================================

    const CONFIG = window.CASTROSO_CONFIG || {
        basePath: '',
        siteUrl: '',
        studio: {}
    };

    // ==========================================================================
    // Utilidades
    // ==========================================================================

    const $ = (selector, context = document) => context.querySelector(selector);
    const $$ = (selector, context = document) => Array.from(context.querySelectorAll(selector));

    const debounce = (fn, delay) => {
        let timeoutId;
        return (...args) => {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => fn.apply(null, args), delay);
        };
    };

    const prefersReducedMotion = () => 
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ==========================================================================
    // Navegación Responsive
    // ==========================================================================

    const initMobileNav = () => {
        const toggle = $('.nav-toggle');
        const navList = $('.nav-list');
        const nav = $('.main-nav');
        const body = document.body;
        const mobileBreakpoint = 860;

        if (!toggle || !navList || !nav) return;

        const openMenu = () => {
            toggle.setAttribute('aria-expanded', 'true');
            toggle.setAttribute('aria-label', 'Cerrar menú');
            navList.classList.add('nav-list--open');
            body.style.overflow = 'hidden';
            navList.querySelector('a')?.focus();
        };

        const closeMenu = () => {
            toggle.setAttribute('aria-expanded', 'false');
            toggle.setAttribute('aria-label', 'Abrir menú');
            navList.classList.remove('nav-list--open');
            body.style.overflow = '';
        };

        const handleKeydown = (e) => {
            const isOpen = toggle.getAttribute('aria-expanded') === 'true';

            if (e.key === 'Escape' && isOpen) {
                closeMenu();
                toggle.focus();
            }
            
            if (e.key === 'Tab' && isOpen) {
                const focusableElements = navList.querySelectorAll(
                    'a[href], button, [tabindex]:not([tabindex="-1"])'
                );
                const firstElement = focusableElements[0];
                const lastElement = focusableElements[focusableElements.length - 1];
                
                if (firstElement && e.shiftKey && document.activeElement === firstElement) {
                    e.preventDefault();
                    lastElement.focus();
                } else if (lastElement && !e.shiftKey && document.activeElement === lastElement) {
                    e.preventDefault();
                    firstElement.focus();
                }
            }
        };

        toggle.addEventListener('click', () => {
            const isExpanded = toggle.getAttribute('aria-expanded') === 'true';
            if (isExpanded) {
                closeMenu();
            } else {
                openMenu();
            }
        });

        // Close on link click
        $$('a', navList).forEach(link => {
            link.addEventListener('click', closeMenu);
        });

        // Close on click outside the navigation
        document.addEventListener('click', (e) => {
            if (toggle.getAttribute('aria-expanded') === 'true' && !nav.contains(e.target)) {
                closeMenu();
            }
        });

        // Keyboard handling
        document.addEventListener('keydown', handleKeydown);

        // Handle resize
        const handleResize = debounce(() => {
            if (window.innerWidth > mobileBreakpoint && toggle.getAttribute('aria-expanded') === 'true') {
                closeMenu();
            }
        }, 250);

        window.addEventListener('resize', handleResize);
    };

    // ==========================================================================
    // Header Scroll Effect
    // ==========================================================================

    const initHeaderScroll = () => {
        const header = $('.site-header');
        if (!header) return;

        let lastScroll = 0;
        const threshold = 100;

        const handleScroll = debounce(() => {
            const currentScroll = window.scrollY;
            
            if (currentScroll > threshold) {
                header.classList.add('scrolled');
            } else {
                header.classList.remove('scrolled');
            }
            
            lastScroll = currentScroll;
        }, 50);

        window.addEventListener('scroll', handleScroll, { passive: true });
    };

    // ==========================================================================
    // Project Filters & Pagination
    // ==========================================================================

    const initProjectFilters = () => {
        const filterBar = $('.filters');
        const grid = $('#projects-grid');
        const emptyState = $('#projects-empty');
        const pagination = $('#pagination');
        
        if (!filterBar || !grid) return;

        const buttons = $$('.filter-btn', filterBar);
        const cards = $$('.project-card', grid);
        const projectsData = window.PROJECTS_DATA || [];
        const perPage = window.PROJECTS_PER_PAGE || 9;
        let currentPage = 1;
        let currentFilter = 'all';
        let filteredProjects = [...projectsData];

        if (buttons.length === 0 || cards.length === 0) return;

        const renderProjects = () => {
            const start = (currentPage - 1) * perPage;
            const end = start + perPage;
            const pageProjects = filteredProjects.slice(start, end);
            
            // Hide all cards
            cards.forEach(card => card.hidden = true);
            
            // Show current page projects
            pageProjects.forEach((project, index) => {
                const card = cards.find(c => c.dataset.projectSlug === project.slug);
                if (card) {
                    card.hidden = false;
                    card.style.animation = 'fadeInUp 0.4s ease forwards';
                    card.style.animationDelay = `${index * 0.05}s`;
                }
            });
            
            // Show/hide empty state
            if (emptyState) {
                emptyState.hidden = filteredProjects.length > 0;
            }
            
            // Update pagination
            updatePagination(filteredProjects.length);
            
            // Update URL
            const params = new URLSearchParams();
            if (currentFilter !== 'all') params.set('category', currentFilter);
            if (currentPage > 1) params.set('page', currentPage.toString());
            const newUrl = `${window.location.pathname}${params.toString() ? '?' + params.toString() : ''}`;
            window.history.replaceState({}, '', newUrl);
        };

        const filterProjects = (category) => {
            currentFilter = category;
            currentPage = 1;
            
            buttons.forEach(btn => {
                const isActive = btn.dataset.filter === category;
                btn.classList.toggle('active', isActive);
                btn.setAttribute('aria-pressed', isActive);
            });

            filteredProjects = category === 'all' 
                ? [...projectsData] 
                : projectsData.filter(p => slugify(p.category) === category || (p.categories || []).some(c => slugify(c) === category));
            
            renderProjects();
        };

        const updatePagination = (totalItems) => {
            if (!pagination) return;
            
            const totalPages = Math.ceil(totalItems / perPage);
            const pageInfo = pagination.querySelector('.page-info');
            const prevBtn = pagination.querySelector('[data-page="prev"]');
            const nextBtn = pagination.querySelector('[data-page="next"]');
            
            if (totalPages <= 1) {
                pagination.hidden = true;
                return;
            }
            
            pagination.hidden = false;
            
            if (pageInfo) {
                pageInfo.textContent = `Página ${currentPage} de ${totalPages}`;
            }
            
            if (prevBtn) {
                prevBtn.disabled = currentPage === 1;
                prevBtn.setAttribute('aria-disabled', currentPage === 1);
            }
            
            if (nextBtn) {
                nextBtn.disabled = currentPage === totalPages;
                nextBtn.setAttribute('aria-disabled', currentPage === totalPages);
            }
        };

        const goToPage = (page) => {
            const totalPages = Math.ceil(filteredProjects.length / perPage);
            if (page < 1 || page > totalPages) return;
            currentPage = page;
            renderProjects();
            window.scrollTo({ top: grid.offsetTop - 100, behavior: 'smooth' });
        };

        buttons.forEach(btn => {
            btn.addEventListener('click', () => {
                const category = btn.dataset.filter || 'all';
                filterProjects(category);
            });
        });

        pagination?.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-page]');
            if (!btn) return;
            
            const page = btn.dataset.page;
            if (page === 'prev') goToPage(currentPage - 1);
            else if (page === 'next') goToPage(currentPage + 1);
        });

        // Check URL for initial state
        const urlParams = new URLSearchParams(window.location.search);
        const initialCategory = urlParams.get('category') || 'all';
        const initialPage = parseInt(urlParams.get('page') || '1', 10);
        
        const validCategories = ['all', ...buttons.map(b => b.dataset.filter).filter(Boolean)];
        if (validCategories.includes(initialCategory)) {
            filterProjects(initialCategory);
            if (initialPage > 1) {
                currentPage = initialPage;
                renderProjects();
            }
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
    };

    // ==========================================================================
    // Intersection Observer for Animations
    // ==========================================================================

    const initScrollAnimations = () => {
        const targets = $$('.animate-entrance');

        if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
            targets.forEach(el => el.classList.add('is-visible'));
            return;
        }

        const observerOptions = {
            root: null,
            rootMargin: '0px 0px -8% 0px',
            threshold: 0.08
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    observer.unobserve(entry.target);
                }
            });
        }, observerOptions);

        targets.forEach(el => observer.observe(el));
    };

    // ==========================================================================
    // Gallery Lightbox
    // ==========================================================================

    const initGalleryLightbox = () => {
        // Solo la galería: el cover ya se muestra en el encabezado del proyecto.
        const galleryImages = $$('[data-lightbox] img, .gallery-item img');
        if (galleryImages.length === 0) return;

        let lightbox = null;
        let currentIndex = 0;
        const images = Array.from(galleryImages).map(img => ({
            src: img.closest('a')?.href || img.dataset.full || img.src,
            alt: img.alt || ''
        }));

        const createLightbox = () => {
            lightbox = document.createElement('div');
            lightbox.className = 'lightbox';
            lightbox.hidden = true;
            lightbox.innerHTML = `
                <div class="lightbox-overlay" data-lightbox-close></div>
                <button class="lightbox-close" data-lightbox-close aria-label="Cerrar">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
                <button class="lightbox-prev" data-lightbox-prev aria-label="Anterior">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="15 18 9 12 15 6"></polyline>
                    </svg>
                </button>
                <button class="lightbox-next" data-lightbox-next aria-label="Siguiente">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="9 18 15 12 9 6"></polyline>
                    </svg>
                </button>
                <div class="lightbox-content">
                    <img class="lightbox-image" src="" alt="">
                    <div class="lightbox-caption"></div>
                </div>
                <div class="lightbox-counter"></div>
            `;
            document.body.appendChild(lightbox);

            lightbox.querySelectorAll('[data-lightbox-close]').forEach(el => {
                el.addEventListener('click', closeLightbox);
            });

            lightbox.querySelector('[data-lightbox-prev]')?.addEventListener('click', () => navigate(-1));
            lightbox.querySelector('[data-lightbox-next]')?.addEventListener('click', () => navigate(1));

            document.addEventListener('keydown', handleLightboxKeydown);
        };

        const handleLightboxKeydown = (e) => {
            if (!lightbox || lightbox.hidden) return;
            
            switch (e.key) {
                case 'Escape': closeLightbox(); break;
                case 'ArrowLeft': navigate(-1); break;
                case 'ArrowRight': navigate(1); break;
            }
        };

        const openLightbox = (index) => {
            if (!lightbox) createLightbox();
            
            currentIndex = index;
            updateLightboxContent();
            lightbox.hidden = false;
            document.body.style.overflow = 'hidden';
            
            setTimeout(() => {
                lightbox.querySelector('.lightbox-close')?.focus();
            }, 100);
        };

        const closeLightbox = () => {
            if (lightbox) {
                lightbox.hidden = true;
                document.body.style.overflow = '';
            }
        };

        const navigate = (direction) => {
            currentIndex = (currentIndex + direction + images.length) % images.length;
            updateLightboxContent();
        };

        const updateLightboxContent = () => {
            if (!lightbox) return;
            
            const image = images[currentIndex];
            const imgEl = lightbox.querySelector('.lightbox-image');
            const captionEl = lightbox.querySelector('.lightbox-caption');
            const counterEl = lightbox.querySelector('.lightbox-counter');
            
            imgEl.src = image.src;
            imgEl.alt = image.alt;
            captionEl.textContent = image.alt;
            counterEl.textContent = `${currentIndex + 1} / ${images.length}`;
        };

        galleryImages.forEach((img, index) => {
            img.style.cursor = 'zoom-in';
            const link = img.closest('a');
            if (link) {
                // Los enlaces de galería apuntan al recurso completo:
                // se abre el lightbox en lugar de navegar fuera de la página.
                link.addEventListener('click', (e) => {
                    e.preventDefault();
                    openLightbox(index);
                });
            } else {
                img.addEventListener('click', () => openLightbox(index));
            }
        });
    };

    // ==========================================================================
    // Smooth Scroll for Anchor Links
    // ==========================================================================

    const initSmoothScroll = () => {
        // El foco se mueve al destino solo después de saltar. Se añade
        // tabindex="-1" únicamente cuando el destino no es focusable y se
        // retira al salir, para no dejar el DOM sembrado de tabindex.
        const focusTarget = (target) => {
            if (!target || typeof target.focus !== 'function') return;
            const nativelyFocusable = target.matches(
                'a[href], button, input, select, textarea, summary, [contenteditable="true"]'
            );
            const hadTabindex = target.hasAttribute('tabindex');
            if (!nativelyFocusable && !hadTabindex) {
                target.setAttribute('tabindex', '-1');
                target.addEventListener('blur', () => {
                    if (!hadTabindex) target.removeAttribute('tabindex');
                }, { once: true });
            }
            target.focus({ preventScroll: true });
        };

        document.addEventListener('click', (e) => {
            // Respeta clics modificados y enlaces que ya gestiona otro script.
            if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

            const link = e.target.closest('a[href]');
            if (!link) return;

            const href = link.getAttribute('href');
            if (!href || href === '#' || !href.startsWith('#')) return;

            let target;
            try {
                target = document.getElementById(decodeURIComponent(href.slice(1)));
            } catch {
                return;
            }
            if (!target) return;

            e.preventDefault();

            // scrollIntoView respeta scroll-margin-top, que compensa el
            // encabezado sticky sin repetir alturas mágicas en JavaScript.
            target.scrollIntoView({
                behavior: prefersReducedMotion() ? 'auto' : 'smooth',
                block: 'start'
            });

            // Actualiza la URL sin provocar un segundo salto nativo.
            if (window.history?.pushState) {
                window.history.pushState(null, '', href);
            }

            focusTarget(target);
        });
    };

    // ==========================================================================
    // Lazy Loading Enhancement
    // ==========================================================================

    const initLazyLoading = () => {
        if (!('IntersectionObserver' in window)) return;

        const lazyImages = $$('img[loading="lazy"]');
        if (lazyImages.length === 0) return;

        const imageObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const img = entry.target;
                    img.removeAttribute('loading');
                    observer.unobserve(img);
                }
            });
        }, {
            rootMargin: '100px 0px',
            threshold: 0.01
        });

        lazyImages.forEach(img => imageObserver.observe(img));
    };

    // ==========================================================================
    // Initialize All
    // ==========================================================================

    const init = () => {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', init);
            return;
        }

        initMobileNav();
        initHeaderScroll();
        initProjectFilters();
        initScrollAnimations();
        initGalleryLightbox();
        initSmoothScroll();
        initLazyLoading();

        document.body.classList.add('js-loaded');
    };

    init();
})();
