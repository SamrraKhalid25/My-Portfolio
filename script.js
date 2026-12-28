/* =========================================================
   PARALLAX ENGINE — Samra Khalid Portfolio
   Scroll parallax + pointer depth + scroll reveals
   ========================================================= */

(() => {
    'use strict';

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = window.matchMedia('(pointer: fine)');

    const navbar = document.getElementById('navbar');
    const progressBar = document.getElementById('scrollProgress');
    const navToggle = document.getElementById('navToggle');
    const navLinks = document.getElementById('navLinks');
    const marqueeTrack = document.querySelector('[data-parallax-x]');
    const marqueeGroup = marqueeTrack?.querySelector('.marquee-group');

    let bgLayers = [];
    let parallaxEls = [];
    let mouseEls = [];
    let marqueeWidth = 0;
    let ticking = false;

    /* ---------- Mobile navigation ---------- */
    function setMenu(open) {
        navToggle.setAttribute('aria-expanded', String(open));
        navLinks.classList.toggle('open', open);
        navbar.classList.toggle('menu-open', open);
        document.body.classList.toggle('nav-open', open);
    }

    navToggle.addEventListener('click', () => {
        setMenu(navToggle.getAttribute('aria-expanded') !== 'true');
    });

    navLinks.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => setMenu(false));
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') setMenu(false);
    });

    /* ---------- Measure element positions in the document ----------
       Uses the current --py offset so re-measuring on resize stays exact. */
    function measure() {
        const vh = window.innerHeight;
        parallaxEls.forEach((el) => {
            const currentPy = parseFloat(el.style.getPropertyValue('--py')) || 0;
            el._baseTop = el.getBoundingClientRect().top + window.scrollY - currentPy;
        });
        marqueeWidth = marqueeGroup ? marqueeGroup.getBoundingClientRect().width : 0;
        updateScroll();
    }

    /* ---------- Scroll parallax ---------- */
    function updateScroll() {
        ticking = false;
        const scrollY = window.scrollY;
        const vh = window.innerHeight;
        const maxScroll = document.documentElement.scrollHeight - vh;

        if (progressBar) {
            progressBar.style.width = `${maxScroll > 0 ? (scrollY / maxScroll) * 100 : 0}%`;
        }
        navbar.classList.toggle('scrolled', scrollY > 40);

        if (reducedMotion.matches) return;

        // Fixed layers drift slowly behind the page
        bgLayers.forEach((el) => {
            const speed = parseFloat(el.dataset.bgParallax) || 0;
            el.style.setProperty('--py', `${(scrollY * speed).toFixed(1)}px`);
        });

        // In-flow layers move at different speeds relative to viewport center
        parallaxEls.forEach((el) => {
            const speed = parseFloat(el.dataset.parallax) || 0;
            const centerOffset = (el._baseTop + el.offsetHeight / 2 - (scrollY + vh / 2)) / vh;
            const clamped = Math.max(-2, Math.min(2, centerOffset));
            el.style.setProperty('--py', `${(-clamped * speed * 130).toFixed(1)}px`);
        });

        // Scroll-driven horizontal marquee (seamless loop over two identical groups)
        if (marqueeTrack && marqueeWidth > 0) {
            const speed = parseFloat(marqueeTrack.dataset.parallaxX) || 0;
            const px = -((scrollY * speed) % marqueeWidth);
            marqueeTrack.style.setProperty('--px', `${px.toFixed(1)}px`);
        }
    }

    function onScroll() {
        if (!ticking) {
            ticking = true;
            requestAnimationFrame(updateScroll);
        }
    }

    /* ---------- Pointer parallax (smoothed) ---------- */
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let mouseRaf = null;

    function renderMouse() {
        currentX += (targetX - currentX) * 0.09;
        currentY += (targetY - currentY) * 0.09;

        mouseEls.forEach((el) => {
            const depth = parseFloat(el.dataset.mouse) || 0;
            el.style.setProperty('--mx', `${(currentX * depth).toFixed(1)}px`);
            el.style.setProperty('--my', `${(currentY * depth).toFixed(1)}px`);
        });

        if (Math.abs(targetX - currentX) > 0.002 || Math.abs(targetY - currentY) > 0.002) {
            mouseRaf = requestAnimationFrame(renderMouse);
        } else {
            mouseRaf = null;
        }
    }

    if (finePointer.matches) {
        window.addEventListener('pointermove', (e) => {
            if (reducedMotion.matches) return;
            targetX = (e.clientX / window.innerWidth - 0.5) * 2;
            targetY = (e.clientY / window.innerHeight - 0.5) * 2;
            if (!mouseRaf) mouseRaf = requestAnimationFrame(renderMouse);
        }, { passive: true });

        document.addEventListener('pointerleave', () => {
            targetX = 0;
            targetY = 0;
            if (!mouseRaf) mouseRaf = requestAnimationFrame(renderMouse);
        });
    }

    /* ---------- Scroll reveal ---------- */
    function initReveals() {
        const items = document.querySelectorAll('[data-reveal]');
        if (reducedMotion.matches || !('IntersectionObserver' in window)) {
            items.forEach((el) => el.classList.add('is-visible'));
            return;
        }

        const observer = new IntersectionObserver((entries, obs) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                const el = entry.target;
                const siblings = Array.from(el.parentElement.children).filter((n) => n.hasAttribute('data-reveal'));
                const delay = Math.min(siblings.indexOf(el), 6) * 70;
                setTimeout(() => el.classList.add('is-visible'), delay);
                obs.unobserve(el);
            });
        }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

        items.forEach((el) => observer.observe(el));
    }

    /* ---------- Active navigation link ---------- */
    function initActiveNav() {
        const sections = document.querySelectorAll('[data-section]');
        const links = navLinks.querySelectorAll('.nav-link');
        if (!('IntersectionObserver' in window)) return;

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                const id = `#${entry.target.id}`;
                links.forEach((link) => link.classList.toggle('active', link.getAttribute('href') === id));
            });
        }, { rootMargin: '-42% 0px -52% 0px' });

        sections.forEach((section) => observer.observe(section));
    }

    /* ---------- Init ---------- */
    function cacheElements() {
        bgLayers = Array.from(document.querySelectorAll('[data-bg-parallax]'));
        parallaxEls = Array.from(document.querySelectorAll('[data-parallax]'));
        mouseEls = Array.from(document.querySelectorAll('[data-mouse]'));
    }

    cacheElements();
    initReveals();
    initActiveNav();
    measure();

    window.addEventListener('scroll', onScroll, { passive: true });

    let resizeTimer;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            if (window.innerWidth > 768) setMenu(false);
            measure();
        }, 150);
    });

    window.addEventListener('load', measure);
    document.fonts?.ready.then(measure);

    reducedMotion.addEventListener('change', () => {
        if (reducedMotion.matches) {
            document.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-visible'));
            mouseEls.forEach((el) => {
                el.style.removeProperty('--mx');
                el.style.removeProperty('--my');
            });
        }
        measure();
    });
})();
